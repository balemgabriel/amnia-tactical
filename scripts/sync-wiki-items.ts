import fs from 'node:fs';
import path from 'node:path';

type RawItem = {
  id?: string;
  name: string;
  category: string;
  slot?: string;
  bonusDamage?: number;
  diceBonus?: number;
  diceBonusTarget?: string;
  tags?: string[] | string;
  icon?: string;
  description?: string;
  stackable?: boolean;
  maxStack?: number;
};

type CsvRow = Record<string, string>;

const COLUMNS = [
  'id', 'name', 'category', 'slot', 'bonusDamage', 'diceBonus', 'diceBonusTarget',
  'tags', 'icon', 'description', 'stackable', 'maxStack',
] as const;
const DELIM = ';';

function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseCsv(text: string, delimiter = DELIM): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;
  const pushField = () => { current.push(field); field = ''; };
  const pushRow = () => { rows.push(current); current = []; };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') { field += '"'; i++; }
      else if (char === '"') inQuotes = false;
      else field += char;
      continue;
    }
    if (char === '"') { inQuotes = true; continue; }
    if (char === delimiter) { pushField(); continue; }
    if (char === '\r') { if (next === '\n') i++; pushField(); pushRow(); continue; }
    if (char === '\n') { pushField(); pushRow(); continue; }
    field += char;
  }
  if (field.length > 0 || current.length > 0) { pushField(); pushRow(); }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function csvEscape(value: string): string {
  let v = value ?? '';
  if (v.includes('"')) v = v.replace(/"/g, '""');
  if (v.includes(DELIM) || v.includes('"') || v.includes('\n') || v.includes('\r')) return `"${v}"`;
  return v;
}

function toCsv(rows: CsvRow[]): string {
  const header = COLUMNS.join(DELIM);
  const lines = rows.map((row) => COLUMNS.map((col) => csvEscape(row[col] ?? '')).join(DELIM));
  return '\uFEFF' + [header, ...lines].join('\n') + '\n';
}

function readCsvFile(filePath: string): CsvRow[] {
  if (!fs.existsSync(filePath)) return [];
  const text = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const rows = parseCsv(text, DELIM);
  if (rows.length === 0) return [];
  const header = rows[0].map((h) => h.trim());
  return rows.slice(1).map((row) => {
    const out: CsvRow = {};
    header.forEach((col, i) => { out[col] = row[i] ?? ''; });
    return out;
  });
}

function normalizeTags(tags: RawItem['tags']): string {
  if (Array.isArray(tags)) return tags.map((t) => slugify(String(t))).filter(Boolean).join('|');
  if (typeof tags === 'string') return tags.split(/[|,]/).map((t) => slugify(t)).filter(Boolean).join('|');
  return '';
}

function normalizeTarget(target: string | undefined): string {
  if (!target) return 'none';
  return target.split(/[|,]/).map((p) => slugify(p)).filter(Boolean).join('|') || 'none';
}

function toRow(item: RawItem): CsvRow {
  const id = slugify(item.id ?? item.name);
  const category = slugify(item.category || 'misc');
  const allowed = new Set(['weapon', 'armor', 'tool', 'consumable', 'disguise', 'misc']);
  return {
    id,
    name: (item.name ?? '').trim(),
    category: allowed.has(category) ? category : 'misc',
    slot: (item.slot ?? 'none').trim() || 'none',
    bonusDamage: String(item.bonusDamage ?? 0),
    diceBonus: String(item.diceBonus ?? 0),
    diceBonusTarget: normalizeTarget(item.diceBonusTarget),
    tags: normalizeTags(item.tags),
    icon: item.icon ?? `icon_${id.replace(/-/g, '_')}`,
    description: (item.description ?? '').trim(),
    stackable: String(Boolean(item.stackable)).toLowerCase(),
    maxStack: String(Math.max(1, Math.floor(item.maxStack ?? 1))),
  };
}

function mergeRows(existing: CsvRow[], incoming: CsvRow[]) {
  const byId = new Map(existing.map((r) => [r.id, r]));
  const created: string[] = [];
  const updated: string[] = [];
  const preservedManual: string[] = [];
  for (const row of incoming) {
    const prev = byId.get(row.id);
    if (!prev) { byId.set(row.id, row); created.push(row.id); continue; }
    const merged: CsvRow = { ...prev, ...row };
    if (prev.icon && prev.icon.trim() && (!row.icon || row.icon.startsWith('icon_'))) {
      merged.icon = prev.icon; preservedManual.push(`${row.id}.icon`);
    }
    if (prev.description && prev.description.trim() && !row.description.trim()) {
      merged.description = prev.description; preservedManual.push(`${row.id}.description`);
    }
    if (prev.tags && prev.tags.trim() && !row.tags.trim()) {
      merged.tags = prev.tags; preservedManual.push(`${row.id}.tags`);
    }
    byId.set(row.id, merged);
    updated.push(row.id);
  }
  return { merged: [...byId.values()], created, updated, preservedManual };
}

function parseWikiText(text: string): RawItem[] {
  // Heurística para o texto copiado do codex (Nome - 10zg; descrição).
  const items: RawItem[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let section = '';
  const sectionCategory: Record<string, RawItem['category']> = {
    'armas corpo a corpo': 'weapon',
    'armas á distância': 'weapon',
    'armas a distância': 'weapon',
    'munições': 'consumable',
    'municoes': 'consumable',
    'armaduras': 'armor',
    'equipamento': 'tool',
    'acessórios': 'tool',
    'acessorios': 'tool',
    'poções': 'consumable',
    'pocoes': 'consumable',
    'itens miscelâneos': 'tool',
    'itens miscelaneos': 'tool',
    'aliados & companheiros': 'misc',
    'companheiros': 'misc',
  };
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (sectionCategory[lower]) { section = lower; continue; }
    if (!line.includes(' - ') && !line.includes(' – ')) continue;
    if (lower.startsWith('todo equipamento') || lower.startsWith('o aumento de qualidade') || lower.startsWith('não é possível')) continue;
    const m = line.match(/^(.+?)\s+[–-]\s+(\d+)\s*z(?:ig|gs|g)?(?:\/dia)?(?:;|\.|:)?\s*(.*)$/i);
    if (!m) continue;
    const [, nameRaw, , rest] = m;
    const name = nameRaw.trim();
    if (!name || name.length > 90) continue;
    const category = sectionCategory[section] ?? 'misc';
    const desc = rest.trim();
    const lowerDesc = desc.toLowerCase();
    const tags: string[] = [slugify(section || 'item')];
    let bonusDamage = 0;
    let diceBonus = 0;
    let diceBonusTarget = category === 'weapon' ? 'ataque' : 'none';
    const dmgMatch = lowerDesc.match(/([+\-]\d+)\s*(?:de\s*)?dano/);
    if (dmgMatch) bonusDamage = Number(dmgMatch[1]);
    const diceMatch = lowerDesc.match(/([+\-]?\d+)d6/);
    if (diceMatch) {
      diceBonus = Number(diceMatch[1]);
      const alvo = lowerDesc.match(/\+?\d+d6\s+(?:em|na|no|para)\s+([^.;()]+)/i);
      diceBonusTarget = alvo ? alvo[1].trim() : (category === 'weapon' ? 'ataque' : 'pericia');
    }
    if (lowerDesc.includes('furtividade')) tags.push('furtividade');
    if (lowerDesc.includes('perfurante')) tags.push('perfurante');
    if (lowerDesc.includes('sangramento')) tags.push('sangramento');
    if (lowerDesc.includes('venen')) tags.push('veneno');
    items.push({
      name,
      category,
      slot: category === 'armor' ? 'body' : category === 'weapon' ? 'main_hand' : 'none',
      bonusDamage,
      diceBonus,
      diceBonusTarget,
      tags,
      description: desc || name,
      stackable: category === 'consumable',
      maxStack: category === 'consumable' ? 99 : 1,
      icon: `icon_${slugify(name).replace(/-/g, '_')}`,
    });
  }
  return items;
}

async function loadSource(source: string): Promise<RawItem[]> {
  if (/^https?:\/\//i.test(source)) {
    const res = await fetch(source);
    const contentType = res.headers.get('content-type') ?? '';
    const body = await res.text();
    if (contentType.includes('application/json') || source.endsWith('.json')) {
      const parsed = JSON.parse(body);
      return Array.isArray(parsed) ? parsed : (parsed.items ?? []);
    }
    if (body.includes('<div id="root">') && body.length < 5000) {
      throw new Error('A URL é uma SPA renderizada no cliente. Use --source com um .txt/.md/.json exportado da wiki.');
    }
    return parseWikiText(body);
  }
  const full = path.resolve(source);
  const ext = path.extname(full).toLowerCase();
  const raw = fs.readFileSync(full, 'utf8');
  if (ext === '.json') { const parsed = JSON.parse(raw); return Array.isArray(parsed) ? parsed : (parsed.items ?? []); }
  if (ext === '.csv') {
    return readCsvFile(full).map((r) => ({
      id: r.id, name: r.name, category: r.category, slot: r.slot,
      bonusDamage: Number(r.bonusDamage || 0), diceBonus: Number(r.diceBonus || 0),
      diceBonusTarget: r.diceBonusTarget, tags: r.tags, icon: r.icon, description: r.description,
      stackable: r.stackable === 'true', maxStack: Number(r.maxStack || 1),
    }));
  }
  return parseWikiText(raw);
}

function argValue(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  return idx === -1 ? undefined : process.argv[idx + 1];
}

async function main() {
  const source = argValue('--source') ?? argValue('--url') ?? process.env.WIKI_ITEMS_SOURCE;
  const outPath = path.resolve(argValue('--out') ?? 'data/items.csv');
  const dryRun = process.argv.includes('--dry-run');
  const existing = readCsvFile(outPath);
  let incoming: RawItem[] = [];
  if (source) {
    incoming = await loadSource(source);
    if (incoming.length === 0) console.warn('Aviso: nenhuma entrada interpretada da fonte.');
  } else {
    console.log('Sem --source. Validando CSV existente e gerando JSON.');
    console.log('Ex.: npx tsx scripts/sync-wiki-items.ts --source ./export/wiki-items.txt');
  }
  const { merged, created, updated, preservedManual } = mergeRows(existing, incoming.map(toRow));
  merged.sort((a, b) => (a.category.localeCompare(b.category) || a.name.localeCompare(b.name, 'pt-BR')));
  const jsonPath = outPath.replace(/\.csv$/i, '.catalog.json');
  const shouldWriteCsv = !dryRun && (incoming.length > 0 || !fs.existsSync(outPath));
  if (!dryRun) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    if (shouldWriteCsv) fs.writeFileSync(outPath, toCsv(merged), 'utf8');
    const sourceRows = shouldWriteCsv ? merged : existing;
    const jsonItems = sourceRows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      slot: r.slot,
      bonusDamage: Number(r.bonusDamage || 0),
      diceBonus: Number(r.diceBonus || 0),
      diceBonusTarget: r.diceBonusTarget || 'none',
      tags: (r.tags || '').split('|').map((t) => t.trim()).filter(Boolean),
      icon: r.icon,
      description: r.description,
      stackable: r.stackable === 'true',
      maxStack: Number(r.maxStack || 1),
    }));
    fs.writeFileSync(jsonPath, JSON.stringify({ version: 1, generatedAt: new Date().toISOString(), items: jsonItems }, null, 2) + '\n', 'utf8');
  }
  console.log(`Itens no CSV: ${merged.length}`);
  console.log(`Novos: ${created.length}`);
  console.log(`Atualizados: ${updated.length}`);
  console.log(`Campos manuais preservados: ${[...new Set(preservedManual)].length}`);
  if (!dryRun) console.log(`JSON: ${jsonPath}`);
  if (dryRun) console.log('(dry-run)');
}

main().catch((err) => { console.error(err instanceof Error ? err.message : err); process.exit(1); });
