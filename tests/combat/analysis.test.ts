import { describe, expect, it } from 'vitest';

import { EXAMPLE_ENEMIES } from '@/data/enemies';
import {
  availableEnemySecrets,
  describeEnemySecret,
  nextEnemySecret,
} from '@/game/combat/analysis';
import { createEnemyState } from '@/game/combat/enemies';
import type { EnemyStats } from '@/types/game';

const lendario: EnemyStats = {
  ...createEnemyState(EXAMPLE_ENEMIES[3]),
  pv: 1,
  maxPv: 1,
  pa: 2,
  maxPa: 2,
  difficulty: 2,
  attackDice: 9,
  burningTurns: 0,
  numbedPA: 0,
  rd: 0,
};

describe('Analisar criatura', () => {
  it('revela uma informação por vez, em ordem fixa', () => {
    expect(availableEnemySecrets(lendario)).toEqual([
      'RESISTANCE',
      'WEAKNESS',
      'SPECIAL_ATTACK',
    ]);
    expect(nextEnemySecret(lendario)).toBe('RESISTANCE');
    expect(nextEnemySecret(lendario, ['RESISTANCE'])).toBe('WEAKNESS');
    expect(nextEnemySecret(lendario, ['RESISTANCE', 'WEAKNESS'])).toBe(
      'SPECIAL_ATTACK',
    );
    expect(
      nextEnemySecret(lendario, [
        'RESISTANCE',
        'WEAKNESS',
        'SPECIAL_ATTACK',
      ]),
    ).toBeNull();
  });

  it('descreve resistência, fraqueza e ataque especial', () => {
    expect(describeEnemySecret(lendario, 'RESISTANCE')).toContain('Resilience');
    expect(describeEnemySecret(lendario, 'WEAKNESS')).toContain('Cabeça');
    expect(describeEnemySecret(lendario, 'SPECIAL_ATTACK')).toContain(
      'ataque de área',
    );
  });
});
