/** Formas de ataque da criação de magias, na ordem exibida no HUD. */
export type SpellForm = 'toque' | 'projatil' | 'linha' | 'cone' | 'area';

/** Acréscimo fixo de PM por forma; o tamanho nunca altera esse valor. */
export const FORM_PM_COST: Record<SpellForm, number> = {
  toque: 0,
  projatil: 1,
  linha: 1,
  cone: 1,
  area: 2,
};

export const SPELL_FORM_LABEL: Record<SpellForm, string> = {
  toque: 'Toque',
  projatil: 'Projétil',
  linha: 'Linha',
  cone: 'Cone',
  area: 'Área',
};

export const SPELL_FORMS: readonly SpellForm[] = [
  'toque',
  'projatil',
  'linha',
  'cone',
  'area',
];

/** Ponto genérico de grade; evita acoplar as regras puras ao Phaser. */
export interface SpellGridPoint {
  col: number;
  row: number;
}

export interface SpellShapeParams {
  form: SpellForm;
  origin: SpellGridPoint;
  /** Tile apontado pelo mouse/clique; dá a direção de Linha e Cone. */
  target?: SpellGridPoint | null;
  /** Tamanho/alcance; Toque ignora. */
  size?: number | null;
  /** Quando informado, descarta tiles fora do tabuleiro. */
  gridSize?: number;
  /** Tabuleiro não quadrado do editor de mapas; tem prioridade sobre `gridSize`. */
  gridCols?: number;
  gridRows?: number;
}

function spellReach(size: number | null | undefined): number {
  const value =
    typeof size === 'number' && Number.isFinite(size) ? Math.round(size) : 1;
  return Math.max(1, value);
}

function tilesInDisc(origin: SpellGridPoint, radius: number): SpellGridPoint[] {
  const tiles: SpellGridPoint[] = [];
  for (let col = origin.col - radius; col <= origin.col + radius; col += 1) {
    for (let row = origin.row - radius; row <= origin.row + radius; row += 1) {
      if (col === origin.col && row === origin.row) continue;
      if (Math.max(Math.abs(col - origin.col), Math.abs(row - origin.row)) > radius) {
        continue;
      }
      tiles.push({ col, row });
    }
  }
  return tiles;
}

/** Linha reta na direção do mouse, estendida até `length` espaços. */
function tilesInLine(
  origin: SpellGridPoint,
  target: SpellGridPoint,
  length: number,
): SpellGridPoint[] {
  const deltaCol = target.col - origin.col;
  const deltaRow = target.row - origin.row;
  const dominant = Math.max(Math.abs(deltaCol), Math.abs(deltaRow));
  if (dominant === 0) return tilesInDisc(origin, length);

  const tiles: SpellGridPoint[] = [];
  const seen = new Set<string>();
  for (let step = 1; step <= length; step += 1) {
    const col = origin.col + Math.round((deltaCol / dominant) * step);
    const row = origin.row + Math.round((deltaRow / dominant) * step);
    const key = `${col},${row}`;
    if (seen.has(key)) continue;
    seen.add(key);
    tiles.push({ col, row });
  }
  return tiles;
}

/** Cone de 90° (45° para cada lado) na direção do mouse. */
function tilesInCone(
  origin: SpellGridPoint,
  target: SpellGridPoint,
  length: number,
): SpellGridPoint[] {
  const deltaCol = target.col - origin.col;
  const deltaRow = target.row - origin.row;
  const magnitude = Math.hypot(deltaCol, deltaRow);
  if (magnitude === 0) return tilesInDisc(origin, length);

  const unitCol = deltaCol / magnitude;
  const unitRow = deltaRow / magnitude;
  // Um epsilon evita que a diagonal exatamente a 45° caia fora por arredondamento.
  const minCos = Math.cos(Math.PI / 4) - 1e-9;
  const tiles: SpellGridPoint[] = [];
  for (let col = origin.col - length; col <= origin.col + length; col += 1) {
    for (let row = origin.row - length; row <= origin.row + length; row += 1) {
      const offsetCol = col - origin.col;
      const offsetRow = row - origin.row;
      if (offsetCol === 0 && offsetRow === 0) continue;
      if (Math.max(Math.abs(offsetCol), Math.abs(offsetRow)) > length) continue;
      const distance = Math.hypot(offsetCol, offsetRow);
      const cos =
        (offsetCol * unitCol + offsetRow * unitRow) / (distance || 1);
      if (cos < minCos) continue;
      tiles.push({ col, row });
    }
  }
  return tiles;
}

/**
 * Tiles cobertos pela forma escolhida. Toque e Área não dependem do mouse;
 * Linha e Cone seguem o tile apontado. Sem hover, as formas direcionais
 * mostram o alcance máximo em disco para o jogador saber até onde pode ir.
 */
export function getSpellShapeTiles({
  form,
  origin,
  target = null,
  size = null,
  gridSize,
  gridCols,
  gridRows,
}: SpellShapeParams): SpellGridPoint[] {
  const reach = spellReach(size);
  let tiles: SpellGridPoint[];
  if (form === 'toque') {
    tiles = tilesInDisc(origin, 1);
  } else if (form === 'area' || form === 'projatil') {
    tiles = tilesInDisc(origin, reach);
  } else if (
    !target ||
    (target.col === origin.col && target.row === origin.row)
  ) {
    tiles = tilesInDisc(origin, reach);
  } else if (form === 'linha') {
    tiles = tilesInLine(origin, target, reach);
  } else {
    tiles = tilesInCone(origin, target, reach);
  }

  const maxCols = gridCols ?? gridSize;
  const maxRows = gridRows ?? gridSize;
  if (typeof maxCols !== 'number' || !Number.isFinite(maxCols)) return tiles;
  if (typeof maxRows !== 'number' || !Number.isFinite(maxRows)) return tiles;
  return tiles.filter(
    (tile) =>
      tile.col >= 0 &&
      tile.col < maxCols &&
      tile.row >= 0 &&
      tile.row < maxRows,
  );
}

/** Texto curto do alcance real da forma, usado no HUD e nos erros de conjuração. */
export function describeSpellReach(
  form: SpellForm,
  size: number | null | undefined,
): string {
  if (form === 'toque') return 'toque (8 casas ao redor)';
  const reach = spellReach(size);
  const spaces = reach === 1 ? '1 espaço' : `${reach} espaços`;
  switch (form) {
    case 'projatil':
      return `projétil (alvo único até ${spaces})`;
    case 'linha':
      return `linha de ${spaces}`;
    case 'cone':
      return `cone de ${spaces}`;
    case 'area':
      return `área de raio ${spaces}`;
    default:
      return SPELL_FORM_LABEL[form];
  }
}

/** Runa/nível/condições/forma/tamanho, conforme o modelo da proposta. */
export interface CreatedSpellDefinition {
  runeId: string;
  level: number;
  conditions: string[];
  form: SpellForm;
  /** `null` quando `form === 'toque'`. */
  size: number | null;
}

/** Draft publicado no HUD; o cap vem do atributo-chave da ficha. */
export interface SpellDraftView {
  form: SpellForm;
  size: number | null;
  sizeCap: number;
}

export function isSpellForm(value: unknown): value is SpellForm {
  return typeof value === 'string' && SPELL_FORMS.includes(value as SpellForm);
}

/** Cap de espaço: o valor do atributo-chave (mínimo 1 para a magia ser utilizável). */
export function getSpellSizeCap(keyAttributeValue: number): number {
  const value =
    typeof keyAttributeValue === 'number' && Number.isFinite(keyAttributeValue)
      ? Math.round(keyAttributeValue)
      : 0;
  return Math.max(1, value);
}

/** Toque nunca tem tamanho; as demais formas ficam entre 1 e o cap. */
export function normalizeSpellSize(
  form: SpellForm,
  size: number | null | undefined,
  keyAttributeValue: number,
): number | null {
  if (form === 'toque') return null;
  const cap = getSpellSizeCap(keyAttributeValue);
  const value =
    typeof size === 'number' && Number.isFinite(size) ? Math.round(size) : 1;
  return Math.max(1, Math.min(cap, value));
}

export function getFormPmCost(form: SpellForm): number {
  return FORM_PM_COST[form] ?? 0;
}

/** Custo final = custo das runas no nível escolhido + taxa fixa da forma. */
export function getSpellPmCost(basePmCost: number, form: SpellForm): number {
  const base =
    typeof basePmCost === 'number' && Number.isFinite(basePmCost)
      ? Math.max(0, Math.round(basePmCost))
      : 0;
  return base + getFormPmCost(form);
}

export function describeSpellForm(form: SpellForm): string {
  return `${SPELL_FORM_LABEL[form]} (+${getFormPmCost(form)} PM)`;
}

/**
 * Nome exibido de uma magia criada. Remove um sufixo de tamanho/forma antigo
 * para que o rótulo acompanhe a revalidação do cap do atributo-chave.
 */
export function formatCreatedSpellName(
  baseName: string,
  form: SpellForm,
  size: number | null,
): string {
  let clean = String(baseName ?? '')
    .trim()
    .replace(/\s+\d+$/, '')
    .trim();
  for (const label of Object.values(SPELL_FORM_LABEL)) {
    const suffix = ` ${label}`;
    if (clean.endsWith(suffix)) {
      clean = clean.slice(0, -suffix.length).trim();
      break;
    }
  }
  const withForm = clean ? `${clean} ${SPELL_FORM_LABEL[form]}` : SPELL_FORM_LABEL[form];
  if (form === 'toque') return withForm;
  const displaySize = typeof size === 'number' && Number.isFinite(size)
    ? Math.max(1, Math.round(size))
    : 1;
  return `${withForm} ${displaySize}`;
}

/**
 * Revalida uma magia salva quando o atributo-chave da ficha muda.
 * Tamanhos acima do novo cap são rebaixados; Toque continua sem tamanho.
 */
export function revalidateCreatedSpell<
  T extends { form?: SpellForm | null; size?: number | null },
>(spell: T, keyAttributeValue: number): T & { form: SpellForm; size: number | null } {
  const form = isSpellForm(spell.form) ? spell.form : 'toque';
  const fallbackSize = form === 'toque' ? null : 1;
  return {
    ...spell,
    form,
    size: normalizeSpellSize(form, spell.size ?? fallbackSize, keyAttributeValue),
  };
}

/** ID estável o bastante para identificar a magia criada na sessão. */
export function createSpellId(seed: string, sequence: number): string {
  const slug = String(seed)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const index =
    typeof sequence === 'number' && Number.isFinite(sequence)
      ? Math.max(1, Math.round(sequence))
      : 1;
  return `custom:${slug || 'magia'}-${index}`;
}
