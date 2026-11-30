import type { SpellForm } from '@/game/spellCreation';
import type { ShopLoadout } from '@/types/shop';
import type { PlayerStats } from '@/types/game';

/** Versões entendidas pelo código exportado pelo app Amnia v2 (Vercel). */
export const EXTERNAL_SHEET_FORMAT_VERSION = 1;
export const EXTERNAL_SHEET_CURRENT_VERSION = 10;

export type ExternalAttributeKey =
  | 'forca'
  | 'destreza'
  | 'carisma'
  | 'inteligencia'
  | 'vontade';

export interface ExternalAttributes {
  forca: number;
  destreza: number;
  carisma: number;
  inteligencia: number;
  vontade: number;
}

export interface ExternalStatModifier {
  statId: string;
  value: number;
  source: string;
}

export interface ExternalAdvantage {
  id: string;
  sourceId?: string;
  name: string;
  kind: 'vantagem' | 'desvantagem';
  points: number;
  description: string;
}

export interface ExternalSpecialization {
  id: string;
  skillId: string;
  name: string;
}

export interface ExternalXpPurchaseEffect {
  kind: string;
  targetId: string;
  previous?: number;
  recordId?: string;
}

export interface ExternalXpPurchase {
  id: string;
  itemId: string;
  label: string;
  detail: string;
  cost: number;
  effect?: ExternalXpPurchaseEffect;
}

export interface ExternalInventoryEntry {
  id: string;
  itemId: string;
  quantity: number;
  quality: 'comum' | 'boa' | 'obra-prima' | 'lendaria' | string;
  qualityBonus: 'dice' | 'damage' | string;
  mods: string[];
  enchants: string[];
  choices: Record<string, string>;
  equipped: boolean;
  paid: number;
  days?: number;
}

export interface ExternalSpellRuneCondition {
  id: string;
  text: string;
  weight: 'leve' | 'moderada' | 'severa' | 'extrema' | 'absoluta' | string;
  mode?: 'levels' | 'pm' | 'cx';
}

export interface ExternalSpellRune {
  runeId: string;
  level: number;
  conditions: ExternalSpellRuneCondition[];
  targetRuneId: string | null;
}

export interface ExternalSpell {
  id: string;
  name: string;
  effect: string;
  runes: ExternalSpellRune[];
  targets: string;
  duration: string;
  area: string;
  range: string;
  targetDescription: string;
  personal: boolean;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

/**
 * Contrato normalizado da ficha exportada pelo app externo.
 * As chaves abaixo são as chaves reais do envelope `AMNIA1-Z...`.
 */
export interface ExternalCharacter {
  id: string;
  name: string;
  concept: string;
  age: string;
  appearance: string;
  history: string;
  portrait: string;
  ancestryId: string | null;
  sublineageId: string | null;
  casteId: string | null;
  ancestryTraits: string[];
  negativeTraits: string[];
  desire: string;
  ambition: string;
  convictions: string[];
  pillars: string[];
  attributes: ExternalAttributes;
  keyAttribute: ExternalAttributeKey | null;
  innateCircle: string | null;
  knownRunes: string[];
  autoGrantedRunes: string[];
  channelingMethodId: string | null;
  channelingLevel: 1 | 2;
  spells: ExternalSpell[];
  classId: string | null;
  classAbilityId: string | null;
  classTalentId: string | null;
  impulseId: string | null;
  skillDistributionId: string | null;
  skills: Record<string, number>;
  specializations: ExternalSpecialization[];
  advantages: ExternalAdvantage[];
  xpPurchases: ExternalXpPurchase[];
  xpEarned: number;
  inventory: ExternalInventoryEntry[];
  zigs: number;
  notes: string;
  modifiers: ExternalStatModifier[];
  createdAt: number;
  updatedAt: number;
  /** Campo opcional para futuras versões do app externo. */
  level?: number;
}

export interface ExternalCharacterSheetSchema {
  format: typeof EXTERNAL_SHEET_FORMAT_VERSION;
  sheetVersion: number;
  rulesVersion: string;
  character: ExternalCharacter;
}

export interface ParsedExternalSheet {
  sheet: ExternalCharacterSheetSchema;
  source: 'code' | 'json' | 'query' | 'fetch';
  checksumValid: boolean;
}

export interface ImportedSpellRuneSummary {
  externalRuneId: string;
  level: number;
  internalRunaId?: string;
}

export interface ImportedSpellSummary {
  id: string;
  name: string;
  runes: ImportedSpellRuneSummary[];
  /** IDs internos das runas, em ordem, para conjurar a magia como uma ação só. */
  runaIds: string[];
  /** Soma do custo base das runas reconhecidas (mínimo 1). */
  basePmCost: number;
  /** Forma escolhida na criação; magias antigas sem forma são consideradas Toque. */
  form?: SpellForm;
  /** Espaços da forma; `null` para Toque. Limitado ao atributo-chave da ficha. */
  size?: number | null;
  /** Condições do modelo de criação (sem UI própria nesta etapa). */
  conditions?: string[];
}

/** Habilidade externa sem regra implementada: serve como possibilidade no HUD. */
export interface ImportedAbilitySummary {
  id: string;
  label: string;
  source: 'classe' | 'talento' | 'impulso' | 'pericia';
  description: string;
}

export interface ImportedEquipmentSummary {
  id: string;
  itemId: string;
  name: string;
  quantity: number;
  quality: string;
  equipped: boolean;
}

export interface ImportedCharacterMetadata {
  sourceName: string;
  sheetVersion: number;
  rulesVersion: string;
  level?: number;
  className?: string;
  classId?: string | null;
  /** Id da habilidade central escolhida na ficha (uma por classe). */
  classAbilityId?: string | null;
  ancestryId?: string | null;
  concept?: string;
  keyAttribute?: ExternalAttributeKey | null;
  channelingLevel: 1 | 2;
  impulseId?: string | null;
  xpEarned: number;
  equipment: ImportedEquipmentSummary[];
}

/** Resultado puro do adapter: pronto para ser aplicado por TacticalScene. */
export interface ImportedCharacterLoadout {
  stats: PlayerStats;
  runaIds: string[];
  spells: ImportedSpellSummary[];
  abilities: ImportedAbilitySummary[];
  /** Deslocamento em grid: até 1 + DES espaços por 1 PA de Mover. */
  movementTilesPerPa: number;
  /** Limiar recuperado por Supressão (2 + atributo-chave). */
  suppressionRecovery: number;
  /** Perícias já normalizadas (luta → briga). */
  skills: Record<string, number>;
  /** Especializações das perícias; cada uma aplicável soma +1d6. */
  specializations: ExternalSpecialization[];
  /** Carteira e compras da loja da arena (opcional para fichas antigas). */
  zigs?: number;
  shop?: ShopLoadout;
  metadata: ImportedCharacterMetadata;
  warnings: string[];
}
