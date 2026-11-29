import { describe, expect, it } from 'vitest';

import {
  PERFECTIONIST_IMPETUS,
  countFailedDice,
  failedDiceIndices,
  gainImpetus,
  impetusGainReason,
  rerollFailedDice,
  spendImpetus,
} from '@/game/impetus';
import { classifyRollTier, getDiceSuccesses, rollDicePool } from '@/game/dice';
import type { DiceRollResult } from '@/types/game';

function makeRoll(rolls: number[], difficulty = 1): DiceRollResult {
  const successes = getDiceSuccesses(rolls);
  const mos = successes - difficulty;
  return {
    rolls,
    diceCount: rolls.length,
    repeatPenalty: 0,
    exhaustedPenalty: 0,
    successes,
    difficulty,
    mos,
    tier: classifyRollTier(mos, rolls),
  };
}

describe('Ímpeto do Perfeccionista', () => {
  it('usa a barra do beta e custa 1 ponto por re-rolagem', () => {
    expect(PERFECTIONIST_IMPETUS.spaces).toBe(5);
    expect(PERFECTIONIST_IMPETUS.rerollCost).toBe(1);
    expect(PERFECTIONIST_IMPETUS.maxFailedDicePerReroll).toBe(2);
  });

  it('escolhe até 2 dados falhos, priorizando os menores valores', () => {
    const roll = makeRoll([2, 6, 1, 5, 6, 4]);
    expect(failedDiceIndices(roll)).toEqual([2, 0]);
    expect(countFailedDice(roll)).toBe(2);
  });

  it('não re-rola quando todos os dados são sucesso', () => {
    const roll = makeRoll([6, 6], 1);
    expect(failedDiceIndices(roll)).toEqual([]);
    expect(rerollFailedDice(roll, () => 2).rerolledIndices).toEqual([]);
    expect(rerollFailedDice(roll, () => 2).roll.rolls).toEqual([6, 6]);
  });

  it('troca só os dados falhos e recalcula MoS/tier', () => {
    const roll = rollDicePool({ baseDice: 5, difficulty: 2 });
    roll.rolls = [6, 1, 4, 6, 2];
    roll.successes = 4;
    roll.mos = 2;
    roll.tier = classifyRollTier(roll.mos, roll.rolls);

    const faces = [6, 3];
    let cursor = 0;
    const result = rerollFailedDice(roll, () => faces[cursor++]);

    expect(result.rerolledIndices).toEqual([1, 4]);
    expect(result.roll.rolls).toEqual([6, 6, 4, 6, 3]);
    expect(result.roll.successes).toBe(6);
    expect(result.roll.mos).toBe(4);
    expect(result.roll.tier).toBe('CRITICAL');
    expect(result.roll.diceCount).toBe(roll.diceCount);
    expect(result.roll.difficulty).toBe(roll.difficulty);
    expect(result.roll.repeatPenalty).toBe(roll.repeatPenalty);
    expect(result.roll.exhaustedPenalty).toBe(roll.exhaustedPenalty);
    // O pool original não é mutado: a decisão final ainda pode ser confirmada.
    expect(roll.rolls).toEqual([6, 1, 4, 6, 2]);
  });

  it('permite re-rolagens repetidas enquanto houver Ímpeto', () => {
    let impetus: number = PERFECTIONIST_IMPETUS.spaces;
    let roll = makeRoll([1, 2, 3], 2);

    const faces = [6, 1, 6, 5];
    let cursor = 0;
    for (let i = 0; i < 2; i += 1) {
      expect(impetus).toBeGreaterThanOrEqual(PERFECTIONIST_IMPETUS.rerollCost);
      impetus = spendImpetus(impetus);
      roll = rerollFailedDice(roll, () => faces[cursor++]).roll;
    }

    expect(impetus).toBe(3);
    expect(roll.rolls).toEqual([6, 6, 5]);
    expect(roll.successes).toBe(5);
    expect(roll.mos).toBe(3);
    expect(roll.tier).toBe('CRITICAL');
  });

  it('não gasta Ímpeto abaixo de zero', () => {
    expect(spendImpetus(0)).toBe(0);
    expect(spendImpetus(1)).toBe(0);
  });

  it('recupera 1 espaço até o limite da barra (sem ganho em falha)', () => {
    expect(gainImpetus(2, 5)).toBe(3);
    expect(gainImpetus(5, 5)).toBe(5);
    expect(gainImpetus(9, 5)).toBe(5);
  });

  it('só recupera Ímpeto com dano e MoS >= +2 ou abate em um golpe', () => {
    const base = {
      finalDamage: 3,
      mookInstantDefeat: false,
      defeated: false,
      clockBefore: 0,
    };
    expect(impetusGainReason({ ...base, mos: 1 })).toBeNull();
    expect(impetusGainReason({ ...base, mos: 2 })).toBe('MoS +2 com dano');
    expect(
      impetusGainReason({ ...base, mos: 4, finalDamage: 0 }),
    ).toBeNull();
    expect(
      impetusGainReason({
        ...base,
        mos: 1,
        finalDamage: 0,
        mookInstantDefeat: true,
        defeated: true,
      }),
    ).toBe('inimigo derrubado em um único golpe');
    expect(
      impetusGainReason({
        ...base,
        mos: 1,
        finalDamage: 0,
        defeated: true,
        clockBefore: 3,
      }),
    ).toBeNull();
    expect(
      impetusGainReason({
        ...base,
        mos: 1,
        finalDamage: 0,
        defeated: true,
        clockBefore: 0,
      }),
    ).toBe('inimigo derrubado em um único golpe');
  });
});
