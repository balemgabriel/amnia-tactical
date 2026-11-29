import { createDefaultLoadout } from '@/game/defaultLoadout';
import { applyShopBonuses } from '@/game/equipmentShop';
import type { ImportedCharacterLoadout } from '@/types/characterImport';
import type { ShopLoadout } from '@/types/shop';

/**
 * Monta o loadout final da arena a partir da ficha-base (ou do playtest) e
 * do estado da loja. Sempre deriva da base: reaplicar sobre um loadout já
 * buffado duplicaria os bônus dos equipamentos.
 */
export function withShopLoadout(
  base: ImportedCharacterLoadout | null,
  shop: ShopLoadout,
): ImportedCharacterLoadout {
  const source = base ?? createDefaultLoadout();
  const stats = applyShopBonuses(source.stats, shop.bonuses);
  return {
    ...source,
    stats,
    zigs: shop.zigs,
    shop: {
      zigs: shop.zigs,
      purchases: shop.purchases.map((purchase) => ({ ...purchase })),
      equipped: [...shop.equipped],
      companions: shop.companions.map((companion) => ({ ...companion })),
      consumables: shop.consumables.map((entry) => ({ ...entry })),
      bonuses: {
        ...shop.bonuses,
        skillDice: { ...shop.bonuses.skillDice },
        runeDice: { ...shop.bonuses.runeDice },
      },
    },
    metadata: { ...source.metadata },
    skills: { ...source.skills },
    specializations: [...source.specializations],
    spells: [...source.spells],
    abilities: [...source.abilities],
    runaIds: [...source.runaIds],
    warnings: [...source.warnings],
  };
}
