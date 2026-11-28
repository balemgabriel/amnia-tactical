import { normalizeSkillId } from '@/data/pericias';
import {
  EXTERNAL_SHEET_CURRENT_VERSION,
  EXTERNAL_SHEET_FORMAT_VERSION,
  type ExternalAdvantage,
  type ExternalAttributeKey,
  type ExternalAttributes,
  type ExternalCharacter,
  type ExternalCharacterSheetSchema,
  type ExternalInventoryEntry,
  type ExternalSpecialization,
  type ExternalSpell,
  type ExternalSpellRune,
  type ExternalSpellRuneCondition,
  type ExternalStatModifier,
  type ExternalXpPurchase,
  type ParsedExternalSheet,
} from '@/types/characterImport';

/** Origem do app externo; usada apenas como dica/endpoint futuro. */
export const EXTERNAL_APP_ORIGIN = 'https://amnia-rpg-v2.vercel.app';

const SHEET_CODE_PATTERN = /^AMNIA1-([ZP])\.([A-Za-z0-9_-]+)\.([a-z0-9]+)$/;
const BASE64URL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const ATTRIBUTE_KEYS: ExternalAttributeKey[] = [
  'forca',
  'destreza',
  'carisma',
  'inteligencia',
  'vontade',
];
const SHEET_QUERY_KEYS = ['sheet', 'code', 'ficha', 'character'];

export class SheetImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SheetImportError';
  }
}

type DecompressionStreamCtor = typeof DecompressionStream;

/**
 * Parser puro: não conhece Phaser, React nem o DOM da aplicação.
 * Aceita código AMNIA1, JSON bruto (envelope ou character) e Base64/UTF-8 sem prefixo.
 */
export async function parseExternalSheetInput(
  rawInput: string,
  source: ParsedExternalSheet['source'] = 'code',
): Promise<ParsedExternalSheet> {
  const raw = stripCodeFences(rawInput).trim();
  if (!raw) {
    throw new SheetImportError('Cole o código ou o JSON da ficha.');
  }

  if (raw.toUpperCase().startsWith('AMNIA1-')) {
    return parseSheetCode(raw, source);
  }

  if (raw.startsWith('{') || raw.startsWith('[')) {
    return {
      sheet: normalizeSheet(parseJson(raw)),
      source,
      checksumValid: true,
    };
  }

  if (isLikelyBase64Url(raw)) {
    try {
      const json = decodeUtf8(base64UrlToBytes(raw));
      return {
        sheet: normalizeSheet(parseJson(json)),
        source,
        checksumValid: true,
      };
    } catch {
      // Abaixo aparece a mensagem de formato inválido mais útil.
    }
  }

  throw new SheetImportError(
    'Formato não reconhecido. Esperado um código AMNIA1-Z..., um JSON ou um Base64/UTF-8 válido.',
  );
}

/** Decodifica o envelope real gerado pelo app externo. */
export async function parseSheetCode(
  rawInput: string,
  source: ParsedExternalSheet['source'] = 'code',
): Promise<ParsedExternalSheet> {
  const code = stripCodeFences(rawInput).replace(/\s+/g, '');
  const match = SHEET_CODE_PATTERN.exec(code);
  if (!match) {
    throw new SheetImportError(
      'Código de ficha inválido. Confira se copiou o código inteiro (AMNIA1-Z...).',
    );
  }

  const [, compression, payload, checksum] = match;
  let bytes = base64UrlToBytes(payload);
  if (compression === 'Z') {
    bytes = await inflateDeflate(bytes);
  }

  const json = decodeUtf8(bytes);
  if (fnv1aBase36(json) !== checksum) {
    throw new SheetImportError(
      'Código de ficha corrompido. Copie o código novamente.',
    );
  }

  return {
    sheet: normalizeSheet(parseJson(json)),
    source,
    checksumValid: true,
  };
}

/** Lê um código/JSON vindo de ?sheet=, ?code=, ?ficha= ou ?character=. */
export function extractSheetCodeFromQuery(query: string): string | null {
  const normalized = query.startsWith('?') ? query.slice(1) : query;
  const params = new URLSearchParams(normalized);
  for (const key of SHEET_QUERY_KEYS) {
    const value = params.get(key);
    if (value?.trim()) return value;
  }
  return null;
}

/** Ponte opcional para um futuro endpoint da Vercel. Nenhuma chamada automática. */
export async function fetchExternalSheet(
  url: string,
  init?: RequestInit,
): Promise<ParsedExternalSheet> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new SheetImportError('Não foi possível buscar a ficha no endereço informado.');
  }
  if (!response.ok) {
    throw new SheetImportError(`Falha ao buscar a ficha (HTTP ${response.status}).`);
  }
  return parseExternalSheetInput(await response.text(), 'fetch');
}

// ---------------------------------------------------------------------------
// Envelope: base64url + deflate + FNV-1a
// ---------------------------------------------------------------------------

function stripCodeFences(input: string): string {
  return input
    .replace(/^\s*```(?:[a-z0-9_-]+)?\s*/i, '')
    .replace(/\s*```\s*$/i, '');
}

function isLikelyBase64Url(value: string): boolean {
  return /^[A-Za-z0-9_-]{40,}$/.test(value);
}

function base64UrlToBytes(input: string): Uint8Array {
  const clean = input.replace(/\s+/g, '').replace(/=+$/, '');
  if (!clean || clean.length % 4 === 1) {
    throw new SheetImportError('Base64 da ficha inválido.');
  }

  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (const char of clean) {
    const value = BASE64URL_ALPHABET.indexOf(char);
    if (value < 0) {
      throw new SheetImportError('Base64 da ficha inválido.');
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }

  return new Uint8Array(bytes);
}

async function inflateDeflate(bytes: Uint8Array): Promise<Uint8Array> {
  const Ctor = (
    globalThis as unknown as { DecompressionStream?: DecompressionStreamCtor }
  ).DecompressionStream;

  if (!Ctor) {
    throw new SheetImportError(
      'Este navegador não abre códigos comprimidos. Atualize o navegador ou use um código compatível.',
    );
  }

  try {
    // O pipeThrough evita o backpressure que trava um writer sem leitor ativo.
    const buffer = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.byteLength,
    ) as ArrayBuffer;
    const stream = new Blob([buffer])
      .stream()
      .pipeThrough(new Ctor('deflate'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    throw new SheetImportError('Não foi possível descomprimir o código da ficha.');
  }
}

function decodeUtf8(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new SheetImportError('A ficha não está em UTF-8 válido.');
  }
}

function fnv1aBase36(input: string): string {
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(36);
}

function parseJson(json: string): unknown {
  try {
    return JSON.parse(json) as unknown;
  } catch {
    throw new SheetImportError('JSON da ficha inválido.');
  }
}

// ---------------------------------------------------------------------------
// Validação estrutural (substitui o zod do app externo sem nova dependência)
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new SheetImportError(`Campo inválido: ${path} deve ser um objeto.`);
  }
  return value;
}

function requiredString(
  source: Record<string, unknown>,
  key: string,
  path: string,
  fallback?: string,
): string {
  const value = source[key];
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== 'string' || value.trim() === '') {
    throw new SheetImportError(
      `Campo obrigatório ausente ou inválido: ${path}.`,
    );
  }
  return value;
}

function optionalString(
  source: Record<string, unknown>,
  key: string,
  path: string,
  fallback = '',
): string {
  const value = source[key];
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string') {
    throw new SheetImportError(`Campo inválido: ${path} deve ser texto.`);
  }
  return value;
}

function nullableString(
  source: Record<string, unknown>,
  key: string,
  path: string,
): string | null {
  const value = source[key];
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    throw new SheetImportError(`Campo inválido: ${path} deve ser texto ou nulo.`);
  }
  return value;
}

function requiredInt(
  source: Record<string, unknown>,
  key: string,
  path: string,
  options: { min?: number; max?: number; fallback?: number } = {},
): number {
  const value = source[key];
  if (value === undefined && options.fallback !== undefined) return options.fallback;
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new SheetImportError(`Campo obrigatório inválido: ${path}.`);
  }
  if (options.min !== undefined && value < options.min) {
    throw new SheetImportError(`${path} não pode ser menor que ${options.min}.`);
  }
  if (options.max !== undefined && value > options.max) {
    throw new SheetImportError(`${path} não pode ser maior que ${options.max}.`);
  }
  return value;
}

function requiredBoolean(
  source: Record<string, unknown>,
  key: string,
  path: string,
  fallback = false,
): boolean {
  const value = source[key];
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') {
    throw new SheetImportError(`Campo inválido: ${path} deve ser verdadeiro/falso.`);
  }
  return value;
}

function requiredArray(
  source: Record<string, unknown>,
  key: string,
  path: string,
  fallback: unknown[] = [],
): unknown[] {
  const value = source[key];
  if (value === undefined) return fallback;
  if (!Array.isArray(value)) {
    throw new SheetImportError(`Campo inválido: ${path} deve ser uma lista.`);
  }
  return value;
}

function stringArray(
  source: Record<string, unknown>,
  key: string,
  path: string,
  fallback: string[] = [],
): string[] {
  return requiredArray(source, key, path, fallback).map((item, index) => {
    if (typeof item !== 'string') {
      throw new SheetImportError(`Campo inválido: ${path}[${index}] deve ser texto.`);
    }
    return item;
  });
}

/** Normaliza IDs de perícias: "luta" e "briga" viram a mesma perícia. */
function normalizeSkillRecord(source: unknown): Record<string, number> {
  const raw = numberRecord(source, 'ficha.character.skills');
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    const id = normalizeSkillId(key);
    // Se a ficha trouxer ambos os nomes, preserva o maior valor.
    result[id] = Math.max(result[id] ?? 0, value);
  }
  return result;
}

function numberRecord(
  source: unknown,
  path: string,
  fallback: Record<string, number> = {},
): Record<string, number> {
  if (source === undefined) return fallback;
  const record = asRecord(source, path);
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new SheetImportError(`Campo inválido: ${path}.${key} deve ser número.`);
    }
    result[key] = value;
  }
  return result;
}

function stringRecord(
  source: unknown,
  path: string,
): Record<string, string> {
  if (source === undefined) return {};
  const record = asRecord(source, path);
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    if (typeof value !== 'string') {
      throw new SheetImportError(`Campo inválido: ${path}.${key} deve ser texto.`);
    }
    result[key] = value;
  }
  return result;
}

function normalizeSheet(value: unknown): ExternalCharacterSheetSchema {
  const hasEnvelope = isRecord(value) && 'character' in value;
  const envelope = hasEnvelope ? asRecord(value, 'ficha') : {};
  const characterValue = hasEnvelope ? envelope.character : value;

  const format = requiredInt(envelope, 'format', 'ficha.format', {
    fallback: EXTERNAL_SHEET_FORMAT_VERSION,
  });
  if (format !== EXTERNAL_SHEET_FORMAT_VERSION) {
    throw new SheetImportError(
      `Formato de ficha incompatível: ${format}. Esperado ${EXTERNAL_SHEET_FORMAT_VERSION}.`,
    );
  }

  const sheetVersion = requiredInt(envelope, 'sheetVersion', 'ficha.sheetVersion', {
    min: 1,
    fallback: EXTERNAL_SHEET_CURRENT_VERSION,
  });
  if (sheetVersion > EXTERNAL_SHEET_CURRENT_VERSION) {
    throw new SheetImportError(
      'Esta ficha foi criada numa versão mais nova do app externo. Atualize o importador.',
    );
  }

  return {
    format: EXTERNAL_SHEET_FORMAT_VERSION,
    sheetVersion,
    rulesVersion: optionalString(envelope, 'rulesVersion', 'ficha.rulesVersion', 'desconhecida'),
    character: normalizeCharacter(characterValue),
  };
}

function normalizeCharacter(value: unknown): ExternalCharacter {
  const raw = asRecord(value, 'ficha.character');
  const attributesRaw = asRecord(raw.attributes, 'ficha.character.attributes');
  const attributes: ExternalAttributes = {
    forca: requiredInt(attributesRaw, 'forca', 'ficha.character.attributes.forca', {
      min: 0,
      max: 10,
    }),
    destreza: requiredInt(attributesRaw, 'destreza', 'ficha.character.attributes.destreza', {
      min: 0,
      max: 10,
    }),
    carisma: requiredInt(attributesRaw, 'carisma', 'ficha.character.attributes.carisma', {
      min: 0,
      max: 10,
    }),
    inteligencia: requiredInt(
      attributesRaw,
      'inteligencia',
      'ficha.character.attributes.inteligencia',
      { min: 0, max: 10 },
    ),
    vontade: requiredInt(attributesRaw, 'vontade', 'ficha.character.attributes.vontade', {
      min: 0,
      max: 10,
    }),
  };

  const keyAttributeRaw = nullableString(raw, 'keyAttribute', 'ficha.character.keyAttribute');
  if (
    keyAttributeRaw !== null &&
    !ATTRIBUTE_KEYS.includes(keyAttributeRaw as ExternalAttributeKey)
  ) {
    throw new SheetImportError(
      `Atributo chave desconhecido na ficha: ${keyAttributeRaw}.`,
    );
  }
  const keyAttribute = keyAttributeRaw as ExternalAttributeKey | null;

  const channelingLevel = requiredInt(raw, 'channelingLevel', 'ficha.character.channelingLevel', {
    min: 1,
    max: 2,
    fallback: 1,
  }) as 1 | 2;

  const levelRaw = raw.level;
  const level =
    levelRaw === undefined
      ? undefined
      : requiredInt(raw, 'level', 'ficha.character.level', { min: 1 });

  return {
    id: requiredString(raw, 'id', 'ficha.character.id', 'ficha-importada'),
    name: requiredString(raw, 'name', 'ficha.character.name'),
    concept: optionalString(raw, 'concept', 'ficha.character.concept'),
    age: optionalString(raw, 'age', 'ficha.character.age'),
    appearance: optionalString(raw, 'appearance', 'ficha.character.appearance'),
    history: optionalString(raw, 'history', 'ficha.character.history'),
    portrait: optionalString(raw, 'portrait', 'ficha.character.portrait'),
    ancestryId: nullableString(raw, 'ancestryId', 'ficha.character.ancestryId'),
    sublineageId: nullableString(raw, 'sublineageId', 'ficha.character.sublineageId'),
    casteId: nullableString(raw, 'casteId', 'ficha.character.casteId'),
    ancestryTraits: stringArray(raw, 'ancestryTraits', 'ficha.character.ancestryTraits'),
    negativeTraits: stringArray(raw, 'negativeTraits', 'ficha.character.negativeTraits'),
    desire: optionalString(raw, 'desire', 'ficha.character.desire'),
    ambition: optionalString(raw, 'ambition', 'ficha.character.ambition'),
    convictions: stringArray(raw, 'convictions', 'ficha.character.convictions'),
    pillars: stringArray(raw, 'pillars', 'ficha.character.pillars'),
    attributes,
    keyAttribute,
    innateCircle: nullableString(raw, 'innateCircle', 'ficha.character.innateCircle'),
    knownRunes: stringArray(raw, 'knownRunes', 'ficha.character.knownRunes'),
    autoGrantedRunes: stringArray(raw, 'autoGrantedRunes', 'ficha.character.autoGrantedRunes'),
    channelingMethodId: nullableString(
      raw,
      'channelingMethodId',
      'ficha.character.channelingMethodId',
    ),
    channelingLevel,
    spells: requiredArray(raw, 'spells', 'ficha.character.spells').map((spell, index) =>
      normalizeSpell(spell, `ficha.character.spells[${index}]`),
    ),
    classId: nullableString(raw, 'classId', 'ficha.character.classId'),
    classAbilityId: nullableString(raw, 'classAbilityId', 'ficha.character.classAbilityId'),
    classTalentId: nullableString(raw, 'classTalentId', 'ficha.character.classTalentId'),
    impulseId: nullableString(raw, 'impulseId', 'ficha.character.impulseId'),
    skillDistributionId: nullableString(
      raw,
      'skillDistributionId',
      'ficha.character.skillDistributionId',
    ),
    skills: normalizeSkillRecord(raw.skills),
    specializations: requiredArray(
      raw,
      'specializations',
      'ficha.character.specializations',
    ).map((entry, index) =>
      normalizeSpecialization(entry, `ficha.character.specializations[${index}]`),
    ),
    advantages: requiredArray(raw, 'advantages', 'ficha.character.advantages').map(
      (entry, index) => normalizeAdvantage(entry, `ficha.character.advantages[${index}]`),
    ),
    xpPurchases: requiredArray(raw, 'xpPurchases', 'ficha.character.xpPurchases').map(
      (entry, index) => normalizeXpPurchase(entry, `ficha.character.xpPurchases[${index}]`),
    ),
    xpEarned: requiredInt(raw, 'xpEarned', 'ficha.character.xpEarned', {
      min: 0,
      fallback: 0,
    }),
    inventory: requiredArray(raw, 'inventory', 'ficha.character.inventory').map(
      (entry, index) => normalizeInventoryEntry(entry, `ficha.character.inventory[${index}]`),
    ),
    zigs: requiredInt(raw, 'zigs', 'ficha.character.zigs', { min: 0, fallback: 0 }),
    notes: optionalString(raw, 'notes', 'ficha.character.notes'),
    modifiers: requiredArray(raw, 'modifiers', 'ficha.character.modifiers').map(
      (entry, index) => normalizeModifier(entry, `ficha.character.modifiers[${index}]`),
    ),
    createdAt: requiredInt(raw, 'createdAt', 'ficha.character.createdAt', { fallback: 0 }),
    updatedAt: requiredInt(raw, 'updatedAt', 'ficha.character.updatedAt', { fallback: 0 }),
    ...(level === undefined ? {} : { level }),
  };
}

function normalizeSpell(value: unknown, path: string): ExternalSpell {
  const raw = asRecord(value, path);
  return {
    id: requiredString(raw, 'id', `${path}.id`),
    name: requiredString(raw, 'name', `${path}.name`),
    effect: optionalString(raw, 'effect', `${path}.effect`),
    runes: requiredArray(raw, 'runes', `${path}.runes`).map((rune, index) =>
      normalizeSpellRune(rune, `${path}.runes[${index}]`),
    ),
    targets: optionalString(raw, 'targets', `${path}.targets`, 'single'),
    duration: optionalString(raw, 'duration', `${path}.duration`, 'instant'),
    area: optionalString(raw, 'area', `${path}.area`, 'none'),
    range: optionalString(raw, 'range', `${path}.range`),
    targetDescription: optionalString(raw, 'targetDescription', `${path}.targetDescription`),
    personal: requiredBoolean(raw, 'personal', `${path}.personal`),
    notes: optionalString(raw, 'notes', `${path}.notes`),
    createdAt: requiredInt(raw, 'createdAt', `${path}.createdAt`, { fallback: 0 }),
    updatedAt: requiredInt(raw, 'updatedAt', `${path}.updatedAt`, { fallback: 0 }),
  };
}

function normalizeSpellRune(value: unknown, path: string): ExternalSpellRune {
  const raw = asRecord(value, path);
  return {
    runeId: requiredString(raw, 'runeId', `${path}.runeId`),
    level: requiredInt(raw, 'level', `${path}.level`, { min: 1, max: 7 }),
    conditions: requiredArray(raw, 'conditions', `${path}.conditions`).map(
      (condition, index) => normalizeCondition(condition, `${path}.conditions[${index}]`),
    ),
    targetRuneId: nullableString(raw, 'targetRuneId', `${path}.targetRuneId`),
  };
}

function normalizeCondition(value: unknown, path: string): ExternalSpellRuneCondition {
  const raw = asRecord(value, path);
  const modeRaw = nullableString(raw, 'mode', `${path}.mode`);
  if (modeRaw !== null && !['levels', 'pm', 'cx'].includes(modeRaw)) {
    throw new SheetImportError(`Condição de magia inválida em ${path}.mode.`);
  }
  return {
    id: requiredString(raw, 'id', `${path}.id`, 'condicao'),
    text: optionalString(raw, 'text', `${path}.text`),
    weight: optionalString(raw, 'weight', `${path}.weight`, 'leve'),
    ...(modeRaw === null ? {} : { mode: modeRaw as 'levels' | 'pm' | 'cx' }),
  };
}

function normalizeSpecialization(value: unknown, path: string): ExternalSpecialization {
  const raw = asRecord(value, path);
  return {
    id: requiredString(raw, 'id', `${path}.id`),
    skillId: requiredString(raw, 'skillId', `${path}.skillId`),
    name: requiredString(raw, 'name', `${path}.name`),
  };
}

function normalizeAdvantage(value: unknown, path: string): ExternalAdvantage {
  const raw = asRecord(value, path);
  const kind = requiredString(raw, 'kind', `${path}.kind`);
  if (kind !== 'vantagem' && kind !== 'desvantagem') {
    throw new SheetImportError(`Tipo de vantagem desconhecido em ${path}.`);
  }
  return {
    id: requiredString(raw, 'id', `${path}.id`),
    sourceId: nullableString(raw, 'sourceId', `${path}.sourceId`) ?? undefined,
    name: requiredString(raw, 'name', `${path}.name`),
    kind,
    points: requiredInt(raw, 'points', `${path}.points`, { min: 1 }),
    description: optionalString(raw, 'description', `${path}.description`),
  };
}

function normalizeXpPurchase(value: unknown, path: string): ExternalXpPurchase {
  const raw = asRecord(value, path);
  const effectRaw = raw.effect;
  let effect: ExternalXpPurchase['effect'];
  if (effectRaw !== undefined && effectRaw !== null) {
    const effectRecord = asRecord(effectRaw, `${path}.effect`);
    effect = {
      kind: requiredString(effectRecord, 'kind', `${path}.effect.kind`),
      targetId: requiredString(effectRecord, 'targetId', `${path}.effect.targetId`),
      previous:
        effectRecord.previous === undefined
          ? undefined
          : requiredInt(effectRecord, 'previous', `${path}.effect.previous`),
      recordId: nullableString(effectRecord, 'recordId', `${path}.effect.recordId`) ?? undefined,
    };
  }
  return {
    id: requiredString(raw, 'id', `${path}.id`),
    itemId: requiredString(raw, 'itemId', `${path}.itemId`),
    label: requiredString(raw, 'label', `${path}.label`),
    detail: optionalString(raw, 'detail', `${path}.detail`),
    cost: requiredInt(raw, 'cost', `${path}.cost`, { min: 0 }),
    ...(effect === undefined ? {} : { effect }),
  };
}

function normalizeInventoryEntry(value: unknown, path: string): ExternalInventoryEntry {
  const raw = asRecord(value, path);
  const daysRaw = raw.days;
  return {
    id: requiredString(raw, 'id', `${path}.id`),
    itemId: requiredString(raw, 'itemId', `${path}.itemId`),
    quantity: requiredInt(raw, 'quantity', `${path}.quantity`, { min: 1, fallback: 1 }),
    quality: optionalString(raw, 'quality', `${path}.quality`, 'comum'),
    qualityBonus: optionalString(raw, 'qualityBonus', `${path}.qualityBonus`, 'dice'),
    mods: stringArray(raw, 'mods', `${path}.mods`),
    enchants: stringArray(raw, 'enchants', `${path}.enchants`),
    choices: stringRecord(raw.choices, `${path}.choices`),
    equipped: requiredBoolean(raw, 'equipped', `${path}.equipped`),
    paid: requiredInt(raw, 'paid', `${path}.paid`, { min: 0, fallback: 0 }),
    ...(daysRaw === undefined
      ? {}
      : { days: requiredInt(raw, 'days', `${path}.days`, { min: 1 }) }),
  };
}

function normalizeModifier(value: unknown, path: string): ExternalStatModifier {
  const raw = asRecord(value, path);
  return {
    statId: requiredString(raw, 'statId', `${path}.statId`),
    value: requiredInt(raw, 'value', `${path}.value`),
    source: optionalString(raw, 'source', `${path}.source`),
  };
}
