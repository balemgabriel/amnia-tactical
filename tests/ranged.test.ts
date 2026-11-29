import { describe, expect, it } from 'vitest';

import { RUNAS_DATABASE, type Runa } from '@/data/runas';
import { isProjectileSpell } from '@/game/magicRules';
import {
  describeRangedPenalty,
  effectivePrecisionDice,
  getEquippedRangedAttack,
  rangedPenaltyDice,
  RANGED_ATTACK_RANGE_TILES,
} from '@/game/rangedRules';

function runa(id: string): Runa {
  const found = RUNAS_DATABASE.find((entry) => entry.id === id);
  if (!found) throw new Error(`Runa de teste não encontrada: ${id}`);
  return found;
}

describe('Precisão Efetiva e penalidade de distância', () => {
  it('soma Precisão e DES sem conflitar com a perícia original', () => {
    expect(effectivePrecisionDice({ precisionDice: 3, destreza: 2 })).toBe(5);
    expect(effectivePrecisionDice({ precisionDice: 0, destreza: 4 })).toBe(4);
    expect(effectivePrecisionDice({ precisionDice: -2, destreza: -1 })).toBe(0);
  });

  it('não penaliza dentro da Precisão Efetiva e reduz 1 dado a cada 2 espaços além', () => {
    expect(rangedPenaltyDice(5, 5)).toBe(0);
    expect(rangedPenaltyDice(6, 5)).toBe(0);
    expect(rangedPenaltyDice(7, 5)).toBe(1);
    expect(rangedPenaltyDice(8, 5)).toBe(1);
    expect(rangedPenaltyDice(9, 5)).toBe(2);
    expect(rangedPenaltyDice(10, 5)).toBe(2);
    expect(rangedPenaltyDice(11, 5)).toBe(3);
  });

  it('arredonda para baixo e nunca devolve penalidade negativa', () => {
    expect(rangedPenaltyDice(8, 3)).toBe(2);
    expect(rangedPenaltyDice(2, 8)).toBe(0);
    expect(rangedPenaltyDice(-4, 1)).toBe(0);
  });

  it('descreve a regra para o HUD e o log', () => {
    expect(describeRangedPenalty(5, 7)).toBe('7 espaços (Precisão Efetiva 5): -1d6');
    expect(describeRangedPenalty(5, 3)).toBe('dentro da Precisão Efetiva 5');
  });
});

describe('categorias de ataque à distância', () => {
  it('reconhece armas à distância equipadas pela loja', () => {
    expect(getEquippedRangedAttack({ equippedIds: ['arco-longo'] })).toBe('ranged');
    expect(getEquippedRangedAttack({ equippedIds: ['besta', 'adaga'] })).toBe('ranged');
  });

  it('reconhece armas de arremesso e prioriza a arma de maior alcance', () => {
    expect(getEquippedRangedAttack({ equippedIds: ['machadinha'] })).toBe('thrown');
    expect(getEquippedRangedAttack({ equippedIds: ['machadinha', 'arco-curto'] })).toBe(
      'ranged',
    );
  });

  it('não transforma armadura, acessório ou item corpo a corpo em ataque ranged', () => {
    expect(getEquippedRangedAttack({ equippedIds: ['armadura-placas'] })).toBeNull();
    expect(getEquippedRangedAttack({ equippedIds: ['cinto-fivelas'] })).toBeNull();
    expect(getEquippedRangedAttack({ equippedIds: ['espada-longa'] })).toBeNull();
    expect(getEquippedRangedAttack({})).toBeNull();
  });

  it('também lê o equipamento da ficha externa importada', () => {
    expect(
      getEquippedRangedAttack({
        equipment: [
          { itemId: 'arco_longo', name: 'Arco Longo', equipped: true },
          { itemId: 'escudo', name: 'Escudo', equipped: true },
        ],
      }),
    ).toBe('ranged');
    expect(
      getEquippedRangedAttack({
        equipment: [{ itemId: 'machadinha', name: 'Machadinha', equipped: true }],
      }),
    ).toBe('thrown');
    expect(
      getEquippedRangedAttack({
        equipment: [{ itemId: 'arco_longo', name: 'Arco Longo', equipped: false }],
      }),
    ).toBeNull();
  });

  it('usa alcance maior para armas de distância do que para arremessos', () => {
    expect(RANGED_ATTACK_RANGE_TILES.ranged).toBeGreaterThan(
      RANGED_ATTACK_RANGE_TILES.thrown,
    );
  });
});

describe('magias de projétil', () => {
  it('classifica magias ofensivas de dano como projéteis', () => {
    expect(isProjectileSpell([runa('elemento_fogo_n2')])).toBe(true);
    expect(isProjectileSpell([runa('elemento_raio_n1')])).toBe(true);
    expect(isProjectileSpell([runa('elemento_fogo_n2'), runa('elemento_gelo_n2')])).toBe(
      true,
    );
  });

  it('exclui cura, reforço, magias sem dano e efeitos de área', () => {
    expect(isProjectileSpell([runa('reforco_forca_n2')])).toBe(false);
    expect(isProjectileSpell([runa('miscelaneas_cura_n2')])).toBe(false);
    expect(isProjectileSpell([runa('projecao_focal_n2')])).toBe(false);

    const areaDamage: Runa = {
      ...runa('elemento_fogo_n2'),
      efeitos: [
        ...runa('elemento_fogo_n2').efeitos,
        { tipo: 'AREA', raio: 1, unidade: 'METROS' },
      ],
    };
    expect(isProjectileSpell([areaDamage])).toBe(false);
    expect(isProjectileSpell([])).toBe(false);
  });
});
