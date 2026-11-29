import { describe, expect, it } from 'vitest';

import {
  calculateParabolicArc,
  getJumpContestDice,
  jumpCapacity,
  planJump,
  resolveJumpContest,
} from '@/game/jump';
import { DEFAULT_PLAYER_STATS } from '@/game/defaultLoadout';
import type { DiceRollResult } from '@/types/game';

function contestRoll(successes: number): DiceRollResult {
  return {
    rolls: [],
    diceCount: 0,
    repeatPenalty: 0,
    exhaustedPenalty: 0,
    successes,
    difficulty: 0,
    mos: successes,
    tier: 'BASIC',
  };
}

describe('calculateParabolicArc', () => {
  const start = { x: 100, y: 200 };
  const end = { x: 260, y: 200 };

  it('mantém 20 passos e os mesmos pontos de início/fim do rascunho', () => {
    const arc = calculateParabolicArc(start, end, 3, 1, { pixelScale: 32 });
    expect(arc).toHaveLength(21);
    expect(arc[0]).toEqual(start);
    expect(arc[arc.length - 1]).toEqual(end);
  });

  it('sobe no meio e desce suavemente (pico acima da linha reta)', () => {
    const arc = calculateParabolicArc(start, end, 3, 1, { pixelScale: 32 });
    expect(arc[10].y).toBeLessThan(start.y);
    expect(arc[5].y).toBeLessThan(arc[1].y);
    expect(arc[15].y).toBeCloseTo(arc[5].y, 5);
  });

  it('aumenta o pico quando sobra capacidade, como no cálculo original', () => {
    const excess = calculateParabolicArc(start, end, 3, 1, { pixelScale: 1 })[10].y;
    const noExcess = calculateParabolicArc(start, end, 1, 1, { pixelScale: 1 })[10].y;
    // peakHeight = 0.5 + (capacity - cost) * 0.3
    expect(noExcess - excess).toBeCloseTo(0.6, 5);
  });
});

describe('planJump', () => {
  const from = { col: 2, row: 2 };

  it('custa sempre 1 PA e usa a capacidade de movimento (1 + DES)', () => {
    expect(jumpCapacity(3)).toBe(3);
    const plan = planJump({ from, to: { col: 4, row: 3 }, movementTilesPerPa: 3 });
    expect(plan).toMatchObject({
      valid: true,
      paCost: 1,
      distance: 2,
      capacity: 3,
      contestEnemy: false,
    });
  });

  it('rejeita tiles fora do alcance, ocupados por aliado e elevação alta', () => {
    expect(
      planJump({ from, to: { col: 6, row: 6 }, movementTilesPerPa: 3 }).reason,
    ).toMatch(/alcança/);
    expect(
      planJump({
        from,
        to: { col: 3, row: 2 },
        movementTilesPerPa: 3,
        occupiedByAlly: true,
      }).reason,
    ).toMatch(/aliado/);
    expect(
      planJump({
        from,
        to: { col: 3, row: 2 },
        movementTilesPerPa: 3,
        elevationFrom: 0,
        elevationTo: 3,
      }).reason,
    ).toMatch(/Escalar/);
  });

  it('marca disputa quando há inimigo no destino', () => {
    expect(
      planJump({
        from,
        to: { col: 3, row: 2 },
        movementTilesPerPa: 3,
        contestEnemy: true,
      }).contestEnemy,
    ).toBe(true);
  });
});

describe('disputa ao pular sobre inimigo', () => {
  it('usa FOR + DES da ficha', () => {
    expect(getJumpContestDice(DEFAULT_PLAYER_STATS)).toBe(6); // 4 FOR + 2 DES
  });

  it('derruba o inimigo quando o jogador tem mais sucessos', () => {
    expect(resolveJumpContest(contestRoll(3), contestRoll(1))).toMatchObject({
      outcome: 'player',
      playerProne: false,
      enemyProne: true,
    });
  });

  it('derruba o jogador quando o inimigo tem mais sucessos', () => {
    expect(resolveJumpContest(contestRoll(1), contestRoll(3))).toMatchObject({
      outcome: 'enemy',
      playerProne: true,
      enemyProne: false,
    });
  });

  it('empate não derruba ninguém', () => {
    expect(resolveJumpContest(contestRoll(0), contestRoll(0))).toMatchObject({
      outcome: 'tie',
      playerProne: false,
      enemyProne: false,
    });
  });
});
