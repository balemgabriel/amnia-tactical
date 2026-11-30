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
