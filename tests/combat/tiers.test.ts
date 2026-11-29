import { describe, expect, it } from 'vitest';

import {
  TIER_PROFILES,
  type CombatEnemyState,
  type EnemyDefinition,
} from '@/types/combat';
import {
  createEnemyState,
  getClockRatio,
  getEnemyActions,
  getEnemyAttackDice,
  getEnemySpecialDamage,
  hasResilience,
} from '@/game/combat';
import { createExampleEnemyState, EXAMPLE_ENEMIES } from '@/data/enemies';

function makeState(overrides: Partial<EnemyDefinition> = {}): CombatEnemyState {
  return createEnemyState({
    id: 'test-enemy',
    name: 'Inimigo de teste',
    tier: 'ROOK',
    ...overrides,
  });
}

describe('tiers e limites', () => {
  it('define relógio, pilha, dano e ações de cada tier', () => {
    expect(TIER_PROFILES.MOOK).toMatchObject({
      clock: { min: 1, max: 1, default: 1 },
      dicePool: { min: 3, max: 3, default: 3 },
      baseDamage: 1,
      actions: 1,
      specialsPerCombat: 0,
      reactionsPerPlayer: 0,
    });
    expect(TIER_PROFILES.ROOK).toMatchObject({
      clock: { min: 4, max: 6, default: 5 },
      dicePool: { min: 5, max: 5, default: 5 },
      baseDamage: 2,
      actions: 1,
      specialsPerCombat: 1,
    });
    expect(TIER_PROFILES.ELITE).toMatchObject({
      clock: { min: 8, max: 8, default: 8 },
      dicePool: { min: 7, max: 7, default: 7 },
      baseDamage: 3,
      actions: 2,
    });
    expect(TIER_PROFILES.LENDARIO).toMatchObject({
      clock: { min: 12, max: 16, default: 14 },
      dicePool: { min: 9, max: 9, default: 9 },
      baseDamage: 4,
      specialBaseDamage: 5,
      actions: 2,
      reactionsPerPlayer: 1,
    });
  });

  it('clampa valores configuráveis para dentro do intervalo do tier', () => {
    expect(makeState({ tier: 'ROOK', maxClockSegments: 99, dicePool: 1 })).toMatchObject({
      maxClockSegments: 6,
      dicePool: 5,
    });
    expect(makeState({ tier: 'ROOK', maxClockSegments: 1, dicePool: 99 })).toMatchObject({
      maxClockSegments: 4,
      dicePool: 5,
    });
    expect(makeState({ tier: 'LENDARIO', maxClockSegments: 99 }).maxClockSegments).toBe(16);
    expect(makeState({ tier: 'LENDARIO', maxClockSegments: 1 }).maxClockSegments).toBe(12);
    expect(makeState({ tier: 'MOOK', dicePool: 99 }).dicePool).toBe(3);
    expect(makeState({ tier: 'ELITE', dicePool: 99 }).dicePool).toBe(7);
    expect(makeState({ tier: 'LENDARIO', dicePool: 1 }).dicePool).toBe(9);
  });

  it('usa a progressão de dados 3 / 5 / 7 / 9 por tier', () => {
    const progressao = [
      ['capanga-sombrio', 3],
      ['sentinela-rook', 5],
      ['cavaleiro-elite', 7],
      ['tirano-lendario', 9],
    ] as const;

    for (const [id, dados] of progressao) {
      expect(getEnemyAttackDice(createExampleEnemyState(id))).toBe(dados);
    }
  });

  it('inicia o relógio em zero e aplica resilience por tier', () => {
    const mook = makeState({ tier: 'MOOK' });
    const rook = makeState({ tier: 'ROOK' });
    const elite = makeState({ tier: 'ELITE' });
    const legendary = makeState({ tier: 'LENDARIO' });

    expect(mook.clockSegments).toBe(0);
    expect(rook.clockSegments).toBe(0);
    expect(elite.clockSegments).toBe(0);
    expect(legendary.clockSegments).toBe(0);
    expect(getClockRatio(mook)).toBe(0);
    expect(hasResilience(mook)).toBe(false);
    expect(hasResilience(rook)).toBe(false);
    expect(hasResilience(elite)).toBe(true);
    expect(hasResilience(legendary)).toBe(true);
  });

  it('expõe bônus de fase e reação por jogador', () => {
    const state = makeState({ tier: 'LENDARIO' });
    state.bonusDice = 3;
    state.bonusActions = 1;
    expect(getEnemyAttackDice(state)).toBe(12);
    expect(getEnemyAttackDice(state, 1)).toBe(13);
    expect(getEnemyActions(state)).toBe(3);
    expect(getEnemySpecialDamage(state)).toBe(5);
    expect(state.reactionsPerPlayer).toBe(1);

    state.activatedPhases.push('lendario-50');
    expect(hasResilience(state)).toBe(true);
    state.activatedPhases.push('lendario-75');
    expect(hasResilience(state)).toBe(true);
  });

  it('inclui quatro inimigos de exemplo, um por tier', () => {
    expect(EXAMPLE_ENEMIES.map((enemy) => enemy.tier)).toEqual([
      'MOOK',
      'ROOK',
      'ELITE',
      'LENDARIO',
    ]);
    for (const definition of EXAMPLE_ENEMIES) {
      const state = createEnemyState(definition);
      expect(state.spriteKey).toBeTruthy();
      expect(state.maxClockSegments).toBeGreaterThanOrEqual(TIER_PROFILES[state.tier].clock.min);
      expect(state.maxClockSegments).toBeLessThanOrEqual(TIER_PROFILES[state.tier].clock.max);
    }
  });

  it('resilience é removida quando a fase de 50% com LOSE_RESILIENCE dispara', () => {
    const state = makeState({ tier: 'ELITE' });
    const triggered = state.phases.find((phase) =>
      phase.behaviors.some((behavior) => behavior.kind === 'LOSE_RESILIENCE'),
    );
    expect(triggered?.threshold).toBe(0.5);
    state.activatedPhases.push(triggered!.id);
    state.flags.resilience = false;
    expect(hasResilience(state)).toBe(false);
  });
});
