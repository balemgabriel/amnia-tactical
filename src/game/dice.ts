import type { DiceRollResult, MoSTier } from '@/types/game';

export function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1;
}

export function getRepeatPenaltyDice(timesUsedThisTurn: number): number {
  return Math.min(3, Math.max(0, timesUsedThisTurn));
}

export function classifyMoS(mos: number): MoSTier {
  if (mos < 0) return 'FAIL';
  if (mos === 0) return 'PARTIAL';
  if (mos <= 2) return 'BASIC';
  return 'CRITICAL';
}

export function rollDicePool(params: {
  baseDice: number;
  difficulty: number;
  repeatPenalty?: number;
  exhaustedPenalty?: number;
}): DiceRollResult {
  const repeatPenalty = params.repeatPenalty ?? 0;
  const exhaustedPenalty = params.exhaustedPenalty ?? 0;
  const diceCount = Math.max(0, params.baseDice - repeatPenalty - exhaustedPenalty);

  const rolls = Array.from({ length: diceCount }, () => rollD6());
  const successes = rolls.filter((face) => face === 6).length;
  const mos = successes - params.difficulty;

  return {
    rolls,
    diceCount,
    repeatPenalty,
    exhaustedPenalty,
    successes,
    difficulty: params.difficulty,
    mos,
    tier: classifyMoS(mos),
  };
}

export function computeDamageFromMoS(
  mos: number,
  kind: 'BASIC_ATTACK' | 'MAGIC' | 'COMPLEX_ATTACK' | 'ENEMY_ATTACK',
): number {
  if (mos < 0) return 0;

  if (kind === 'MAGIC') {
    if (mos === 0) return 2;
    if (mos <= 2) return 3 + mos;
    return 5 + mos;
  }

  if (kind === 'COMPLEX_ATTACK') {
    if (mos === 0) return 2;
    if (mos <= 2) return 4 + mos;
    return 6 + mos;
  }

  if (mos === 0) return 1;
  if (mos <= 2) return 2 + mos;
  return 4 + mos;
}
