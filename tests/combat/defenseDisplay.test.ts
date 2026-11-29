import { describe, expect, it } from 'vitest';

import { createExampleEnemyState } from '@/data/enemies';
import { defenseDisplay } from '@/game/combat/attack';
import { getEnemyAttackDice, getEnemyDifficulty } from '@/game/combat/enemies';

describe('exibição da defesa do Tirano Lendário', () => {
  it('usa 2 sucessos como meta, sem fabricar dados', () => {
    const tirano = createExampleEnemyState('tirano-lendario');

    expect(getEnemyDifficulty(tirano)).toBe(2);
    expect(getEnemyAttackDice(tirano)).toBe(9);

    const display = defenseDisplay(getEnemyDifficulty(tirano));
    expect(display).toEqual({ defenderRoll: null, defenderDifficulty: 2 });
    expect(display.defenderRoll).toBeNull();
    expect(JSON.stringify(display)).not.toContain('6');
  });

  it('mantém a meta de 1 sucesso para os outros tiers', () => {
    for (const id of ['capanga-sombrio', 'sentinela-rook', 'cavaleiro-elite']) {
      expect(getEnemyDifficulty(createExampleEnemyState(id))).toBe(1);
    }
  });

  it('não transforma a dificuldade em quantidade de dados', () => {
    expect(defenseDisplay(0)).toEqual({
      defenderRoll: null,
      defenderDifficulty: 0,
    });
    expect(defenseDisplay(4)).toEqual({
      defenderRoll: null,
      defenderDifficulty: 4,
    });
  });
});
