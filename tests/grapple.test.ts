import { describe, expect, it } from 'vitest';

import {
  getGrappleEnemyDice,
  getThrowDistance,
  planThrow,
  resolveGrappleContest,
} from '@/game/grapple';
import type { DiceRollResult } from '@/types/game';

const roll = (successes: number): DiceRollResult => ({
  rolls: [],
  diceCount: 0,
  repeatPenalty: 0,
  exhaustedPenalty: 0,
  successes,
  difficulty: 0,
  mos: successes,
  tier: successes > 0 ? 'BASIC' : 'FAIL',
});

describe('disputa de arrasto do agarrão', () => {
  it('arrasta o alvo quando o jogador faz mais ou os mesmos sucessos', () => {
    expect(resolveGrappleContest(roll(3), roll(2))).toMatchObject({
      dragged: true,
      playerSuccesses: 3,
      enemySuccesses: 2,
    });
    expect(resolveGrappleContest(roll(2), roll(2)).dragged).toBe(true);
  });

  it('rompe o arrasto quando o alvo supera o jogador', () => {
    expect(resolveGrappleContest(roll(1), roll(2))).toMatchObject({
      dragged: false,
      playerSuccesses: 1,
      enemySuccesses: 2,
    });
  });

  it('usa no mínimo 1 dado para o alvo e aproxima FOR+Atletismo pelo ataque', () => {
    expect(getGrappleEnemyDice(0)).toBe(1);
    expect(getGrappleEnemyDice(4)).toBe(4);
  });
});

describe('alcance e destino do arremesso', () => {
  it('calcula 1 + FOR com piso em 1', () => {
    expect(getThrowDistance(4)).toBe(5);
    expect(getThrowDistance(0)).toBe(1);
    expect(getThrowDistance(-3)).toBe(1);
  });

  it('aceita tile livre, tile com inimigo e rejeita fora de alcance', () => {
    expect(
      planThrow({
        from: { col: 2, row: 2 },
        to: { col: 5, row: 2 },
        maxDistance: 5,
      }),
    ).toMatchObject({ valid: true, distance: 3, collision: false });

    expect(
      planThrow({
        from: { col: 2, row: 2 },
        to: { col: 4, row: 2 },
        maxDistance: 5,
        hasEnemy: true,
      }),
    ).toMatchObject({ valid: true, collision: true });

    expect(
      planThrow({
        from: { col: 2, row: 2 },
        to: { col: 8, row: 2 },
        maxDistance: 5,
      }),
    ).toMatchObject({ valid: false });
  });

  it('rejeita destino no próprio tile, bloqueado, ocupado ou sem visão', () => {
    const from = { col: 2, row: 2 };
    const to = { col: 3, row: 2 };

    expect(planThrow({ from, to: from, maxDistance: 5 }).valid).toBe(false);
    expect(planThrow({ from, to, maxDistance: 5, blocked: true }).valid).toBe(false);
    expect(
      planThrow({ from, to, maxDistance: 5, occupiedByPlayer: true }).valid,
    ).toBe(false);
    expect(
      planThrow({ from, to, maxDistance: 5, occupiedByAlly: true }).valid,
    ).toBe(false);
    expect(
      planThrow({ from, to, maxDistance: 5, hasLineOfSight: false }).valid,
    ).toBe(false);
  });
});
