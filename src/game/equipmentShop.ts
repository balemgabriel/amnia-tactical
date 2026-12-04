import {
  getShopItem,
  isCompanionItem,
  isEquippable,
  scaleEffectForQuality,
} from '@/data/shop';
import type { PlayerStats } from '@/types/game';
import type {
  CompanionDefinition,
  ShopBonuses,
  ShopEffect,
  ShopItem,
  ShopLoadout,
  ShopQuality,
  ShopResult,
  ShopState,
} from '@/types/shop';
import { MAX_COMPANIONS, QUALITY_LEVEL } from '@/types/shop';
import type { CatalogItem } from '@/systems/items/ItemCatalogLoader';

const STORAGE_KEYS = {
  zigs: 'amnia:shop:zigs',
  purchases: 'amnia:shop:owned',
  equipped: 'amnia:shop:equipped',
  companions: 'amnia:shop:companions',
} as const;

/** Saldo inicial provisório da loja enquanto não existe economia de campanha. */
export const DEFAULT_SHOP_ZIGS = 1000;

export function createShopState(zigs = DEFAULT_SHOP_ZIGS): ShopState {
  return {
    zigs: Math.max(0, Math.floor(Number.isFinite(zigs) ? zigs : 0)),
    purchases: {},
    equipped: [],
    companions: [],
  };
}

export function emptyBonuses(): ShopBonuses {
  return {
    shield: 0,
    attackBonus: 0,
    attackDice: 0,
    defenseDice: 0,
    damageBonus: 0,
    skillDice: {},
    willSaveDice: 0,
    arcaneLimitBonus: 0,
    maxPmBonus: 0,
    runeDice: {},
  };
}

function addEffect(target: ShopBonuses, effect: ShopEffect | undefined) {
  if (!effect) return;
  for (const key of [
    'shield',
    'attackBonus',
    'attackDice',
    'defenseDice',
    'damageBonus',
    'willSaveDice',
    'arcaneLimitBonus',
    'maxPmBonus',
  ] as const) {
    if (effect[key] !== undefined) target[key] += effect[key] ?? 0;
  }
  for (const [skill, value] of Object.entries(effect.skillDice ?? {})) {
    target.skillDice[skill] = (target.skillDice[skill] ?? 0) + value;
  }
  for (const [rune, value] of Object.entries(effect.runeDice ?? {})) {
    target.runeDice[rune] = (target.runeDice[rune] ?? 0) + value;
  }
}

export function applyCatalogItemBonus(target: ShopBonuses, catalogItem: CatalogItem) {
  if (catalogItem.bonusDamage !== 0) target.damageBonus += catalogItem.bonusDamage;

  // Mapeia diceBonusTarget para os campos reais do sistema.
  const targets = catalogItem.diceBonusTarget
    .split(/[|,]/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  const dice = catalogItem.diceBonus;
  if (dice === 0 || targets.length === 0 || targets.includes('none')) return;

  for (const t of targets) {
    if (t === 'ataque' || t === 'ataque_fisico' || t === 'attack') {
      target.attackDice += dice;
    } else if (t === 'defesa' || t === 'defense') {
      target.defenseDice += dice;
    } else if (t === 'save_vontade' || t === 'vontade') {
      target.willSaveDice += dice;
    } else {
      // Perícias/atributos contextuais (furtividade, ladroagem, atletismo, etc.)
      target.skillDice[t] = (target.skillDice[t] ?? 0) + dice;
    }
  }
}

/** Bônus somados apenas dos itens equipados e dos aliados contratados. */
export function getShopBonuses(
  state: ShopState,
  catalogById?: ReadonlyMap<string, CatalogItem>,
): ShopBonuses {
  const bonuses = emptyBonuses();
  for (const itemId of state.equipped) {
    const purchase = state.purchases[itemId];
    const item = getShopItem(itemId);
    if (!purchase || !item || purchase.quantity < 1) continue;
    addEffect(bonuses, scaleEffectForQuality(item.effect, purchase.quality));

    // Ponte opcional com data/items.csv: só aplica quando há vínculo explícito
    // (catalogItemId) para evitar dupla contagem com itens da loja legada.
    if (item.catalogItemId) {
      const catalogItem = catalogById?.get(item.catalogItemId);
      if (catalogItem) applyCatalogItemBonus(bonuses, catalogItem);
    }
  }
  for (const companionId of state.companions) {
    getShopItem(`ally-${companionId}`);
    // Bônus de grupo listadas na wiki como bônus para o próprio grupo.
    if (companionId === 'clérigo') bonuses.willSaveDice += 1;
    if (companionId === 'guia-caravana') {
      bonuses.skillDice.sobrevivencia = (bonuses.skillDice.sobrevivencia ?? 0) + 1;
    }
    if (companionId === 'bardo') {
      bonuses.skillDice.performance = (bonuses.skillDice.performance ?? 0) + 1;
    }
  }
  return bonuses;
}export function getPurchasePrice(item: ShopItem, quality: ShopQuality): number {
  const base = item.priceZigs;
  if (item.category === 'ally' || item.category === 'pet' || item.stackable) return base;
  return base + QUALITY_LEVEL[quality] * 25;
}

function fail(state: ShopState, message: string): ShopResult {
  return { ok: false, state, message };
}

function succeed(state: ShopState, message: string): ShopResult {
  return { ok: true, state, message };
}

/**
 * Compra pura: debita zigs, registra posse e equipa automaticamente itens
 * de equipamento. Consumíveis empilham; aliados respeitam o limite de 2.
 */
export function buyShopItem(
  state: ShopState,
  itemId: string,
  quality: ShopQuality = 'comum',
): ShopResult {
  const item = getShopItem(itemId);
  if (!item || item.available === false) {
    return fail(state, 'Item indisponível na loja.');
  }
  if (isCompanionItem(item)) {
    if (state.companions.length >= MAX_COMPANIONS) {
      return fail(state, `Limite de ${MAX_COMPANIONS} companheiros atingido.`);
    }
    if (state.companions.includes(item.companion!.id)) {
      return fail(state, 'Esse aliado já está na equipe.');
    }
  }
  if (!item.stackable && !isCompanionItem(item) && state.purchases[itemId]) {
    return fail(state, 'Este item único já foi comprado.');
  }

  const price = getPurchasePrice(item, quality);
  if (state.zigs < price) {
    return fail(state, `Zigs insuficientes: faltam ${price - state.zigs}zg.`);
  }

  const purchases = { ...state.purchases };
  const previous = purchases[itemId];
  purchases[itemId] = {
    itemId,
    quality: item.stackable || isCompanionItem(item) ? 'comum' : quality,
    quantity: (previous?.quantity ?? 0) + 1,
  };

  const equipped = [...state.equipped];
  if (isEquippable(item) && !equipped.includes(itemId)) equipped.push(itemId);

  const companions = [...state.companions];
  if (isCompanionItem(item)) companions.push(item.companion!.id);

  return succeed(
    {
      ...state,
      zigs: state.zigs - price,
      purchases,
      equipped,
      companions,
    },
    `${item.name} comprado por ${price}zg.`,
  );
}

export function equipShopItem(state: ShopState, itemId: string): ShopResult {
  const item = getShopItem(itemId);
  if (!item || !isEquippable(item) || !state.purchases[itemId]) {
    return fail(state, 'Item não pode ser equipado.');
  }
  if (state.equipped.includes(itemId)) return fail(state, 'Item já está equipado.');
  return succeed(
    { ...state, equipped: [...state.equipped, itemId] },
    `${item.name} equipado.`,
  );
}

export function unequipShopItem(state: ShopState, itemId: string): ShopResult {
  if (!state.equipped.includes(itemId)) return fail(state, 'Item não está equipado.');
  return succeed(
    { ...state, equipped: state.equipped.filter((id) => id !== itemId) },
    `${getShopItem(itemId)?.name ?? 'Item'} guardado.`,
  );
}

/** Consome uma unidade; o efeito em combate é aplicado pela cena. */
export function consumeShopItem(state: ShopState, itemId: string): ShopResult {
  const purchase = state.purchases[itemId];
  const item = getShopItem(itemId);
  if (!purchase || !item?.stackable || purchase.quantity < 1) {
    return fail(state, 'Item consumível indisponível.');
  }
  const purchases = { ...state.purchases };
  const quantity = purchase.quantity - 1;
  if (quantity <= 0) delete purchases[itemId];
  else purchases[itemId] = { ...purchase, quantity };
  return succeed({ ...state, purchases }, `${item.name} usado.`);
}

export function getCompanionDefinitions(state: ShopState): CompanionDefinition[] {
  return state.companions
    .map((id) => getShopItem(`ally-${id}`)?.companion)
    .filter((entry): entry is CompanionDefinition => Boolean(entry))
    .slice(0, MAX_COMPANIONS);
}

export function getConsumables(state: ShopState): { itemId: string; quantity: number }[] {
  return Object.values(state.purchases)
    .filter((purchase) => {
      const item = getShopItem(purchase.itemId);
      return Boolean(item?.stackable) && purchase.quantity > 0;
    })
    .map(({ itemId, quantity }) => ({ itemId, quantity }));
}

/** Loadout puro entregue à cena; nenhum objeto do estado é compartilhado. */
export function getShopLoadout(
  state: ShopState,
  catalogById?: ReadonlyMap<string, CatalogItem>,
): ShopLoadout {
  const bonuses = getShopBonuses(state, catalogById);
  return {
    zigs: state.zigs,
    purchases: Object.values(state.purchases).map((purchase) => ({ ...purchase })),
    equipped: [...state.equipped],
    companions: getCompanionDefinitions(state),
    consumables: getConsumables(state),
    bonuses,
  };
}

/**
 * Aplica os bônus da loja sobre uma cópia dos stats base. Nunca muta a entrada:
 * o loadout original é a fonte da verdade para recompras e resets.
 */
export function applyShopBonuses(stats: PlayerStats, bonuses: ShopBonuses): PlayerStats {
  const restBonuses = {
    ...(stats.restBonuses ?? {}),
    weaponDamageBonus:
      (stats.restBonuses?.weaponDamageBonus ?? 0) + bonuses.damageBonus,
    weaponRollBonus:
      (stats.restBonuses?.weaponRollBonus ?? 0) + bonuses.attackDice,
  };
  const runeBonusDice = { ...(stats.runeBonusDice ?? {}) };
  for (const [rune, value] of Object.entries(bonuses.runeDice)) {
    runeBonusDice[rune] = (runeBonusDice[rune] ?? 0) + value;
  }
  const shopSkillDice = { ...(stats.shopSkillDice ?? {}) };
  for (const [skill, value] of Object.entries(bonuses.skillDice)) {
    shopSkillDice[skill] = (shopSkillDice[skill] ?? 0) + value;
  }
  const maxPm = Math.max(0, stats.maxPm + bonuses.maxPmBonus);
  return {
    ...stats,
    shield: Math.min(3, Math.max(0, (stats.shield ?? 0) + bonuses.shield)),
    attackBonus: stats.attackBonus + bonuses.attackBonus,
    defenseDice: stats.defenseDice + bonuses.defenseDice,
    maxPm,
    pm: Math.min(maxPm, stats.pm + Math.max(0, bonuses.maxPmBonus)),
    arcaneLimit: Math.max(1, stats.arcaneLimit + bonuses.arcaneLimitBonus),
    restBonuses,
    runeBonusDice,
    shopSkillDice,
    shopWillSaveDice:
      (stats.shopWillSaveDice ?? 0) + bonuses.willSaveDice,
  };
}

interface ImportedEquipmentLike {
  itemId: string;
  quality: string;
  quantity: number;
  equipped: boolean;
}

function normalizeItemId(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Itens já possuídos na ficha externa entram na loja sem cobrar zigs.
 * Qualquer ID desconhecido é ignorado; a carteira continua com o saldo da ficha.
 */
export function shopStateFromSheet(
  zigs: number,
  equipment: ImportedEquipmentLike[],
): ShopState {
  const state = createShopState(zigs);
  for (const entry of equipment) {
    const itemId = normalizeItemId(entry.itemId);
    const item = getShopItem(itemId);
    if (!item || item.available === false) continue;
    const quality: ShopQuality =
      entry.quality === 'boa' ||
      entry.quality === 'obra-prima' ||
      entry.quality === 'lendaria'
        ? entry.quality
        : 'comum';
    state.purchases[itemId] = {
      itemId,
      quality: item.stackable ? 'comum' : quality,
      quantity: item.stackable ? Math.max(1, entry.quantity) : 1,
    };
    if (entry.equipped && isEquippable(item) && !state.equipped.includes(itemId)) {
      state.equipped.push(itemId);
    }
  }
  return state;
}

export function loadShopState(): ShopState {
  const state = createShopState();
  try {
    const zigs = Number(window.localStorage.getItem(STORAGE_KEYS.zigs));
    if (Number.isFinite(zigs)) state.zigs = Math.max(0, Math.floor(zigs));
    const purchasesRaw = window.localStorage.getItem(STORAGE_KEYS.purchases);
    if (purchasesRaw) {
      const parsed: unknown = JSON.parse(purchasesRaw);
      if (parsed && typeof parsed === 'object') {
        for (const [itemId, value] of Object.entries(parsed as Record<string, unknown>)) {
          const item = getShopItem(itemId);
          const purchase = value as { quality?: string; quantity?: number } | null;
          if (!item || !purchase || typeof purchase.quantity !== 'number') continue;
          const quality: ShopQuality =
            purchase.quality === 'boa' ||
            purchase.quality === 'obra-prima' ||
            purchase.quality === 'lendaria'
              ? purchase.quality
              : 'comum';
          state.purchases[itemId] = {
            itemId,
            quality,
            quantity: Math.max(0, Math.floor(purchase.quantity)),
          };
        }
      }
    }
    const equippedRaw = window.localStorage.getItem(STORAGE_KEYS.equipped);
    if (equippedRaw) {
      const parsed: unknown = JSON.parse(equippedRaw);
      if (Array.isArray(parsed)) {
        state.equipped = parsed.filter(
          (id): id is string => typeof id === 'string' && Boolean(state.purchases[id]),
        );
      }
    }
    const companionsRaw = window.localStorage.getItem(STORAGE_KEYS.companions);
    if (companionsRaw) {
      const parsed: unknown = JSON.parse(companionsRaw);
      if (Array.isArray(parsed)) {
        state.companions = parsed
          .filter((id): id is string => typeof id === 'string')
          .filter((id) => Boolean(getShopItem(`ally-${id}`)))
          .slice(0, MAX_COMPANIONS);
      }
    }
  } catch {
    // Preferência não crítica: segue com o estado padrão.
  }
  return state;
}

export function saveShopState(state: ShopState): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.zigs, String(state.zigs));
    window.localStorage.setItem(
      STORAGE_KEYS.purchases,
      JSON.stringify(state.purchases),
    );
    window.localStorage.setItem(
      STORAGE_KEYS.equipped,
      JSON.stringify(state.equipped),
    );
    window.localStorage.setItem(
      STORAGE_KEYS.companions,
      JSON.stringify(state.companions),
    );
  } catch {
    // Armazenamento indisponível: a loja continua funcional na sessão.
  }
}
