export type ItemCategory = 'weapon' | 'armor' | 'tool' | 'consumable' | 'disguise' | 'misc';

export interface CatalogItem {
  id: string;
  name: string;
  category: ItemCategory;
  slot: string;
  /** Bônus somado ao MoS após um acerto (não é dano base isolado). */
  bonusDamage: number;
  /** Quantidade de d6 extras concedidos. */
  diceBonus: number;
  /** Perícia/atributo/contexto onde diceBonus se aplica (ex.: "ataque", "furtividade"). */
  diceBonusTarget: string;
  tags: string[];
  icon: string;
  description: string;
  stackable: boolean;
  maxStack: number;
}

export interface ItemCatalog {
  items: CatalogItem[];
  byId: Map<string, CatalogItem>;
}

export interface CatalogValidationIssue {
  row: number;
  id?: string;
  message: string;
}

const REQUIRED_COLUMNS = [
  'id',
  'name',
  'category',
  'slot',
  'bonusDamage',
  'diceBonus',
  'diceBonusTarget',
  'tags',
  'icon',
  'description',
  'stackable',
  'maxStack',
] as const;

const CATEGORIES: readonly ItemCategory[] = [
  'weapon',
  'armor',
  'tool',
  'consumable',
  'disguise',
  'misc',
];

function parseBool(value: string, row: number, field: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (['true', '1', 'yes', 'sim'].includes(normalized)) return true;
  if (['false', '0', 'no', 'nao', 'não'].includes(normalized)) return false;
  throw new Error(`Linha ${row}: campo "${field}" inválido (${JSON.stringify(value)}).`);
}

function parseIntField(value: string, row: number, field: string): number {
  const trimmed = value.trim();
  if (!/^[-+]?\d+$/.test(trimmed)) {
    throw new Error(`Linha ${row}: campo "${field}" deve ser inteiro (${JSON.stringify(value)}).`);
  }
  return Number(trimmed);
}

function parseNumberField(value: string, row: number, field: string): number {
  const trimmed = value.trim().replace(',', '.');
  if (!/^[-+]?\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Linha ${row}: campo "${field}" deve ser número (${JSON.stringify(value)}).`);
  }
  return Number(trimmed);
}

/** Parser CSV simples com suporte a aspas e delimitador configurável. */
export function parseCsv(text: string, delimiter = ';'): string[][] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;

  const pushField = () => {
    current.push(field);
    field = '';
  };
  const pushRow = () => {
    // ignora linha vazia final/completamente vazia
    if (current.length === 1 && current[0] === '' && rows.length >= 0) {
      // still could be an empty line; skip only when truly empty
    }
    rows.push(current);
    current = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      continue;
    }
    if (char === delimiter) {
      pushField();
      continue;
    }
    if (char === '\r') {
      if (next === '\n') i += 1;
      pushField();
      pushRow();
      continue;
    }
    if (char === '\n') {
      pushField();
      pushRow();
      continue;
    }
    field += char;
  }
  // último campo/linha
  if (field.length > 0 || current.length > 0) {
    pushField();
    pushRow();
  }

  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

export function parseItemsCsv(csvText: string, delimiter = ';'): CatalogItem[] {
  const rows = parseCsv(csvText.replace(/^\uFEFF/, ''), delimiter);
  if (rows.length === 0) return [];

  const header = rows[0].map((cell) => cell.trim());
  const missing = REQUIRED_COLUMNS.filter((col) => !header.includes(col));
  if (missing.length > 0) {
    throw new Error(`CSV de itens sem colunas obrigatórias: ${missing.join(', ')}`);
  }
  const index = new Map(header.map((name, i) => [name, i]));
  const get = (row: string[], col: string) => row[index.get(col) ?? -1] ?? '';

  const items: CatalogItem[] = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    const line = rowIndex + 1; // 1-based incluindo cabeçalho
    const id = get(row, 'id').trim();
    if (!id) throw new Error(`Linha ${line}: id vazio.`);

    const categoryRaw = get(row, 'category').trim().toLowerCase();
    if (!CATEGORIES.includes(categoryRaw as ItemCategory)) {
      throw new Error(`Linha ${line} (${id}): category inválida (${JSON.stringify(categoryRaw)}).`);
    }

    const tagsRaw = get(row, 'tags').trim();
    const tags = tagsRaw
      ? tagsRaw.split('|').map((tag) => tag.trim()).filter(Boolean)
      : [];

    const item: CatalogItem = {
      id,
      name: get(row, 'name').trim(),
      category: categoryRaw as ItemCategory,
      slot: get(row, 'slot').trim() || 'none',
      bonusDamage: parseNumberField(get(row, 'bonusDamage') || '0', line, 'bonusDamage'),
      diceBonus: parseIntField(get(row, 'diceBonus') || '0', line, 'diceBonus'),
      diceBonusTarget: get(row, 'diceBonusTarget').trim() || 'none',
      tags,
      icon: get(row, 'icon').trim(),
      description: get(row, 'description').trim(),
      stackable: parseBool(get(row, 'stackable') || 'false', line, 'stackable'),
      maxStack: parseIntField(get(row, 'maxStack') || '1', line, 'maxStack'),
    };

    if (!item.name) throw new Error(`Linha ${line} (${id}): name vazio.`);
    if (item.maxStack < 1) throw new Error(`Linha ${line} (${id}): maxStack deve ser >= 1.`);
    if (!item.stackable && item.maxStack !== 1) {
      // normaliza sem quebrar: item não empilhável fica com maxStack 1
      item.maxStack = 1;
    }

    items.push(item);
  }
  return items;
}

export function validateCatalog(items: CatalogItem[]): CatalogValidationIssue[] {
  const issues: CatalogValidationIssue[] = [];
  const seen = new Map<string, number>();
  items.forEach((item, index) => {
    const row = index + 2;
    const prev = seen.get(item.id);
    if (prev !== undefined) {
      issues.push({ row, id: item.id, message: `ID duplicado (também na linha ${prev}).` });
    } else {
      seen.set(item.id, row);
    }
    if (!CATEGORIES.includes(item.category)) {
      issues.push({ row, id: item.id, message: `Categoria inválida: ${item.category}` });
    }
    if (!Number.isFinite(item.bonusDamage)) {
      issues.push({ row, id: item.id, message: 'bonusDamage inválido.' });
    }
    if (!Number.isInteger(item.diceBonus)) {
      issues.push({ row, id: item.id, message: 'diceBonus inválido.' });
    }
    if (item.stackable && item.maxStack < 1) {
      issues.push({ row, id: item.id, message: 'maxStack deve ser >= 1.' });
    }
  });
  return issues;
}

export function createItemCatalog(items: CatalogItem[]): ItemCatalog {
  const issues = validateCatalog(items);
  if (issues.length > 0) {
    const msg = issues.map((i) => `- linha ${i.row}${i.id ? ` (${i.id})` : ''}: ${i.message}`).join('\n');
    throw new Error(`Catálogo de itens inválido:\n${msg}`);
  }
  return { items: [...items], byId: new Map(items.map((item) => [item.id, item])) };
}

export function loadItemsCatalogFromCsvText(csvText: string, delimiter = ';'): ItemCatalog {
  return createItemCatalog(parseItemsCsv(csvText, delimiter));
}

export function getItemById(catalog: ItemCatalog, id: string): CatalogItem | undefined {
  return catalog.byId.get(id);
}

export function getItemsByCategory(catalog: ItemCatalog, category: ItemCategory): CatalogItem[] {
  return catalog.items.filter((item) => item.category === category);
}

export function getItemsByTag(catalog: ItemCatalog, tag: string): CatalogItem[] {
  const needle = tag.trim().toLowerCase();
  return catalog.items.filter((item) => item.tags.some((t) => t.toLowerCase() === needle));
}

export function getCatalogModifiers(catalog: ItemCatalog): CatalogItem[] {
  return getItemsByTag(catalog, 'modificador');
}

export function getCatalogEnchantments(catalog: ItemCatalog): CatalogItem[] {
  return getItemsByTag(catalog, 'encantamento');
}

/** Resolve alvos de diceBonus como lista normalizada (suporta "a|b" e "a, b"). */
export function parseDiceBonusTargets(target: string): string[] {
  return target
    .split(/[|,]/)
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);
}

/** Bônus total de d6 de um item para um contexto/alvo. */
export function getDiceBonusForTarget(item: CatalogItem, target: string): number {
  const needle = target.trim().toLowerCase();
  if (!needle || item.diceBonus === 0) return 0;
  const targets = parseDiceBonusTargets(item.diceBonusTarget);
  if (targets.includes('none')) return 0;
  return targets.includes(needle) || targets.includes('all') || targets.includes('todos')
    ? item.diceBonus
    : 0;
}

/** Soma bônus de dano (MoS) e bônus de dados de uma lista de itens para um alvo. */
export function sumItemBonuses(
  items: readonly CatalogItem[],
  target: string,
): { bonusDamage: number; diceBonus: number } {
  let bonusDamage = 0;
  let diceBonus = 0;
  for (const item of items) {
    bonusDamage += item.bonusDamage;
    diceBonus += getDiceBonusForTarget(item, target);
  }
  return { bonusDamage, diceBonus };
}
