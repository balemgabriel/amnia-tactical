import { describe, expect, it } from 'vitest';
import { loadItemsCatalogFromCsvText } from '@/systems/items/ItemCatalogLoader';
import { applyCatalogItemBonus, createShopState, emptyBonuses, getShopBonuses } from '@/game/equipmentShop';
import type { ShopState } from '@/types/shop';

const CSV = `id;name;category;slot;bonusDamage;diceBonus;diceBonusTarget;tags;icon;description;stackable;maxStack
espada-longa;Espada Longa;weapon;main_hand;1;1;ataque;marcial;icon;dano;false;1
botas;Botas;tool;feet;0;1;furtividade;stealth;icon;silencioso;false;1
`;

describe('ponte catalogo -> shop bonuses', () => {
  it('aplica bonusDamage e diceBonus de ataque do catalogo', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    const bonuses = emptyBonuses();
    applyCatalogItemBonus(bonuses, catalog.byId.get('espada-longa')!);
    expect(bonuses.damageBonus).toBe(1);
    expect(bonuses.attackDice).toBe(1);
  });

  it('aplica diceBonus de pericia em skillDice', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    const bonuses = emptyBonuses();
    applyCatalogItemBonus(bonuses, catalog.byId.get('botas')!);
    expect(bonuses.skillDice.furtividade).toBe(1);
    expect(bonuses.attackDice).toBe(0);
  });

  it('nao duplica bonus quando item da loja ja tem effect (sem catalogItemId)', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    const state: ShopState = {
      ...createShopState(),
      equipped: ['espada-longa'],
      purchases: { 'espada-longa': { itemId: 'espada-longa', quality: 'comum', quantity: 1 } },
    };
    // espada-longa existe na loja legada com effect próprio; ponte não deve duplicar.
    const bonuses = getShopBonuses(state, catalog.byId);
    // Loja legada: attackDice 1, damageBonus 1. Sem duplicar pelo catálogo.
    expect(bonuses.damageBonus).toBe(1);
    expect(bonuses.attackDice).toBe(1);
  });
});
