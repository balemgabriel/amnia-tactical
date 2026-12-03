import { describe, expect, it } from 'vitest';

import {
  SHOP_ITEMS,
  getShopItem,
  getShopPrice,
  scaleEffectForQuality,
} from '@/data/shop';
import {
  DEFAULT_SHOP_ZIGS,
  applyShopBonuses,
  buyShopItem,
  consumeShopItem,
  createShopState,
  emptyBonuses,
  equipShopItem,
  getCompanionDefinitions,
  getConsumables,
  getShopBonuses,
  getShopLoadout,
  unequipShopItem,
} from '@/game/equipmentShop';
import type { PlayerStats } from '@/types/game';

const BASE_STATS: PlayerStats = {
  name: 'Teste',
  keyAttribute: null,
  saveDc: 2,
  pv: 20,
  maxPv: 20,
  pm: 10,
  maxPm: 10,
  pa: 4,
  maxPa: 4,
  arcaneHeat: 0,
  arcaneLimit: 7,
  overloaded: false,
  magicLocked: false,
  keyAttributeValue: 0,
  arcanismo: 0,
  impetus: 3,
  maxImpetus: 3,
  attribute: 3,
  destreza: 2,
  attackBonus: 0,
  magicBonus: 1,
  combatSkillId: 'armas-brancas',
  combatSkillNome: 'Armas Brancas',
  combatAttributeDice: 3,
  combatSkillDice: 1,
  combatSpecializationDice: 0,
  defenseDice: 2,
  exhausted: false,
  forcaBuffDice: 0,
};

describe('catálogo da loja (wiki)', () => {
  it('começa com 1000 zigs por padrão', () => {
    expect(DEFAULT_SHOP_ZIGS).toBe(1000);
    expect(createShopState().zigs).toBe(1000);
  });

  it('contém equipamentos, consumíveis e aliados com preços em zigs', () => {
    const categories = new Set(SHOP_ITEMS.map((item) => item.category));
    expect(categories).toContain('melee');
    expect(categories).toContain('armor');
    expect(categories).toContain('consumable');
    expect(categories).toContain('ally');
    expect(getShopItem('espada-longa')?.priceZigs).toBe(25);
    expect(getShopItem('pocao-cura-basica')?.priceZigs).toBe(10);
    expect(getShopItem('rook')).toBeUndefined();
    expect(getShopItem('ally-rook')?.priceZigs).toBe(10);
  });

  it('a qualidade acrescenta zigs e escala o bônus principal', () => {
    const espada = getShopItem('espada-longa')!;
    expect(getShopPrice(espada, 'comum')).toBe(25);
    expect(getShopPrice(espada, 'boa')).toBe(50);
    expect(getShopPrice(espada, 'lendaria')).toBe(275);
    const effect = scaleEffectForQuality(espada.effect, 'boa')!;
    expect(effect.attackDice).toBe(2);
    expect(effect.damageBonus).toBe(2);
  });

  it('pets e montarias ficam marcados como indisponíveis', () => {
    const pets = SHOP_ITEMS.filter((item) => item.category === 'pet');
    expect(pets.length).toBeGreaterThan(0);
    expect(pets.every((item) => item.available === false)).toBe(true);
  });
});

describe('compra e posse', () => {
  it('compra, equipa e debita zigs exatamente uma vez', () => {
    const first = buyShopItem(createShopState(100), 'espada-longa');
    expect(first.ok).toBe(true);
    expect(first.state.zigs).toBe(75);
    expect(first.state.equipped).toContain('espada-longa');

    const duplicate = buyShopItem(first.state, 'espada-longa');
    expect(duplicate.ok).toBe(false);
    expect(duplicate.state).toBe(first.state);
  });

  it('cobra o acréscimo de qualidade e aplica o bônus escalado', () => {
    const bought = buyShopItem(createShopState(100), 'espada-longa', 'boa');
    expect(bought.state.zigs).toBe(50);
    const bonuses = getShopBonuses(bought.state);
    expect(bonuses.attackDice).toBe(2);
    expect(bonuses.damageBonus).toBe(2);
  });

  it('rejeita compra sem zigs', () => {
    const result = buyShopItem(createShopState(5), 'espada-longa');
    expect(result.ok).toBe(false);
    expect(result.state.zigs).toBe(5);
    expect(result.message).toContain('faltam 20zg');
  });

  it('empilha consumíveis e consome uma unidade por vez', () => {
    let state = buyShopItem(createShopState(50), 'pocao-cura-basica').state;
    state = buyShopItem(state, 'pocao-cura-basica').state;
    expect(getConsumables(state)).toEqual([
      { itemId: 'pocao-cura-basica', quantity: 2 },
    ]);
    const used = consumeShopItem(state, 'pocao-cura-basica');
    expect(used.ok).toBe(true);
    expect(getConsumables(used.state)).toEqual([
      { itemId: 'pocao-cura-basica', quantity: 1 },
    ]);
    const empty = consumeShopItem(consumeShopItem(used.state, 'pocao-cura-basica').state, 'pocao-cura-basica');
    expect(empty.ok).toBe(false);
  });

  it('limita companheiros a dois e impede duplicatas', () => {
    let state = buyShopItem(createShopState(100), 'ally-rook').state;
    state = buyShopItem(state, 'ally-arqueiro').state;
    expect(getCompanionDefinitions(state).map((entry) => entry.id)).toEqual([
      'rook',
      'arqueiro',
    ]);
    const third = buyShopItem(state, 'ally-curandeiro');
    expect(third.ok).toBe(false);
    expect(third.message).toContain('Limite de 2');
    expect(buyShopItem(state, 'ally-rook').ok).toBe(false);
  });

  it('equipa e desequipa sem perder a posse', () => {
    const bought = buyShopItem(createShopState(40), 'escudo-madeira');
    expect(getShopBonuses(bought.state).shield).toBe(1);
    const removed = unequipShopItem(bought.state, 'escudo-madeira');
    expect(removed.ok).toBe(true);
    expect(getShopBonuses(removed.state).shield).toBe(0);
    const equipped = equipShopItem(removed.state, 'escudo-madeira');
    expect(equipped.ok).toBe(true);
    expect(getShopBonuses(equipped.state).shield).toBe(1);
  });
});

describe('bônus aplicados aos stats', () => {
  it('soma em campos existentes sem mutar o stats base', () => {
    const bought = buyShopItem(createShopState(200), 'escudo-madeira');
    const withWeapon = buyShopItem(bought.state, 'espada-longa', 'boa');
    const bonuses = getShopBonuses(withWeapon.state);
    const patched = applyShopBonuses(BASE_STATS, bonuses);

    expect(BASE_STATS.shield).toBeUndefined();
    expect(patched.shield).toBe(1);
    expect(patched.defenseDice).toBe(3);
    expect(patched.restBonuses?.weaponRollBonus).toBe(2);
    expect(patched.restBonuses?.weaponDamageBonus).toBe(2);
    expect(BASE_STATS.restBonuses).toBeUndefined();
  });

  it('respeita o teto de RD 3 da wiki', () => {
    const bonuses = emptyBonuses();
    bonuses.shield = 9;
    expect(applyShopBonuses(BASE_STATS, bonuses).shield).toBe(3);
  });

  it('o loadout carrega zigs, itens e companheiros', () => {
    let state = buyShopItem(createShopState(100), 'pocao-cura-superior').state;
    state = buyShopItem(state, 'ally-clérigo').state;
    const loadout = getShopLoadout(state);
    expect(loadout.zigs).toBe(60);
    expect(loadout.consumables[0].quantity).toBe(1);
    expect(loadout.companions).toHaveLength(1);
    expect(loadout.bonuses.willSaveDice).toBe(1);
  });
});
