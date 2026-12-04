import type { PlayerStats } from '@/types/game';

/** Qualidades da wiki; o bônus principal escala com `qualityLevel`. */
export type ShopQuality = 'comum' | 'boa' | 'obra-prima' | 'lendaria';

export type ShopCategory =
  | 'melee'
  | 'ranged'
  | 'ammunition'
  | 'armor'
  | 'equipment'
  | 'accessory'
  | 'consumable'
  | 'ally'
  | 'pet';

/**
 * Efeitos que o Tactical consegue representar hoje. Campos ausentes não
 * alteram o combate; a descrição completa continua visível na loja.
 */
export interface ShopEffect {
  /** RD base concedida por escudos/armaduras (limitada a 3 pela wiki). */
  shield?: number;
  /** Dados extras no pool de ataque físico (weaponRollBonus). */
  attackDice?: number;
  /** Sucesso automático em ataques (não rola dado extra). */
  attackBonus?: number;
  /** Dados extras na defesa. */
  defenseDice?: number;
  /** Dano base extra em ataques físicos. */
  damageBonus?: number;
  /** Dados extras em perícias (IDs normalizados: atletismo, furtividade...). */
  skillDice?: Record<string, number>;
  /** Dados extras em Saves de Vontade contra magia. */
  willSaveDice?: number;
  /** LimiarArcano/Limiar máximo extra enquanto equipado. */
  arcaneLimitBonus?: number;
  /** PM máximos extras enquanto equipado. */
  maxPmBonus?: number;
  /** Bônus por runa (slug normalizado → dados). */
  runeDice?: Record<string, number>;
  /** Cura imediata ao usar o consumível. */
  healPv?: number;
  /** PM temporários ao usar o consumível. */
  tempPm?: number;
  /** Ímpeto recuperado ao usar o consumível. */
  impetus?: number;
}

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  /** Preço base em zigs da wiki, antes do acréscimo de qualidade. */
  priceZigs: number;
  description: string;
  effect?: ShopEffect;
  /** Consumíveis empilháveis; itens de equipamento são únicos. */
  stackable?: boolean;
  /** Aliados ajudantes têm ficha própria; pets/montarias ficam para depois. */
  companion?: CompanionDefinition;
  /** `false` marca conteúdo planejado (pets/montarias), ainda não comprável. */
  available?: boolean;
  /** ID correspondente em data/items.csv (catálogo da wiki). */
  catalogItemId?: string;
}

/** Estatísticas do NPC ajudante, extraídas da wiki (Aliados & Companheiros). */
export interface CompanionDefinition {
  id: string;
  name: string;
  pv: number;
  /** Dados na pilha de ataque/perícia. */
  dice: number;
  damage: number;
  /** Alcance em tiles; 1 = corpo a corpo. */
  range: number;
  /** Papel na cena: ataca ou estabiliza/cura aliados. */
  role: 'attacker' | 'healer' | 'support';
  salaryZigsPerDay: number;
  description: string;
}

export interface ShopPurchase {
  itemId: string;
  quality: ShopQuality;
  quantity: number;
}

/** Estado puro e serializável da loja; persistido em `amnia:shop:*`. */
export interface ShopState {
  zigs: number;
  purchases: Record<string, ShopPurchase>;
  /** IDs de itens de equipamento atualmente equipados. */
  equipped: string[];
  /** IDs de aliados contratados (máximo 2). */
  companions: string[];
}

/** Bônus agregado dos itens equipados, pronto para `PlayerStats`. */
export interface ShopBonuses {
  shield: number;
  attackBonus: number;
  attackDice: number;
  defenseDice: number;
  damageBonus: number;
  skillDice: Record<string, number>;
  willSaveDice: number;
  arcaneLimitBonus: number;
  maxPmBonus: number;
  runeDice: Record<string, number>;
}

export interface ShopResult {
  ok: boolean;
  state: ShopState;
  message: string;
}

/** Parte do loadout que a cena usa para aplicar a loja e os companheiros. */
export interface ShopLoadout {
  zigs: number;
  purchases: ShopPurchase[];
  equipped: string[];
  companions: CompanionDefinition[];
  consumables: { itemId: string; quantity: number }[];
  /** Bônus agregados dos itens equipados, já prontos para `PlayerStats`. */
  bonuses: ShopBonuses;
}

export interface ShopCatalogEntry {
  item: ShopItem;
  /** Preço efetivo com a qualidade escolhida. */
  priceZigs: number;
}

/** Bônus de equipamento aplicados a uma ficha já mapeada. */
export type ShopStatsPatch = Partial<PlayerStats> & {
  maxPmBonus?: number;
  arcaneLimitBonus?: number;
  willSaveDice?: number;
};

export const MAX_COMPANIONS = 2;

export const QUALITY_SURCHARGE: Record<ShopQuality, number> = {
  comum: 0,
  boa: 25,
  'obra-prima': 75,
  lendaria: 250,
};

export const QUALITY_LEVEL: Record<ShopQuality, number> = {
  comum: 0,
  boa: 1,
  'obra-prima': 2,
  lendaria: 3,
};
