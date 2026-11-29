import type { DiceRollResult, MoSTier } from '@/types/game';

/**
 * Amostragem por rejeição: o navegador entrega bytes (0..255), mas 256 não é
 * múltiplo de `sides`. Descartamos os valores acima do último múltiplo para que
 * cada face tenha exatamente a mesma probabilidade (sem viés de módulo).
 */
export function rollDice(sides: number, count = 1): number[] {
  if (!Number.isInteger(sides) || sides < 2) {
    throw new RangeError('sides deve ser um inteiro >= 2');
  }
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError('count deve ser um inteiro >= 1');
  }

  const maxUnbiasedValue = Math.floor(256 / sides) * sides - 1;
  const results: number[] = [];

  while (results.length < count) {
    const bytes = new Uint8Array(Math.min(count - results.length, 64));
    crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte > maxUnbiasedValue) continue; // rejeitado: evita favorecer as primeiras faces
      results.push((byte % sides) + 1);
      if (results.length === count) break;
    }
  }

  return results;
}

export function rollD6(): number {
  return rollDice(6)[0];
}

export function getRepeatPenaltyDice(timesUsedThisTurn: number): number {
  return Math.min(3, Math.max(0, timesUsedThisTurn));
}

/** Cada par de 6 concede +2 sucessos além dos dois sucessos naturais. */
export function getDoubleSixBonus(rolls: number[]): number {
  const sixes = rolls.filter((face) => face === 6).length;
  return Math.floor(sixes / 2) * 2;
}

/** Pelo menos dois 6 na pool: condição de crítico, independente da MoS. */
export function hasDoubleSix(rolls: number[]): boolean {
  return getDoubleSixBonus(rolls) > 0;
}

/** 6 vale 1 sucesso; cada par de 6 vale mais 2 (dois 6 = 4 sucessos). */
export function getDiceSuccesses(rolls: number[]): number {
  const sixes = rolls.filter((face) => face === 6).length;
  return sixes + getDoubleSixBonus(rolls);
}

/** MoS só separa falha de sucesso; não há graus de sucesso no sistema. */
export function classifyMoS(mos: number): MoSTier {
  return mos < 0 ? 'FAIL' : 'BASIC';
}

/** CRITICAL existe somente com dupla de 6; MoS alta sem dupla é BASIC. */
export function classifyRollTier(mos: number, rolls: number[]): MoSTier {
  return hasDoubleSix(rolls) ? 'CRITICAL' : classifyMoS(mos);
}

export function rollDicePool(
  params: {
    baseDice: number;
    difficulty: number;
    repeatPenalty?: number;
    exhaustedPenalty?: number;
    extraSuccesses?: number;
  },
  rng: () => number = rollD6,
): DiceRollResult {
  const repeatPenalty = params.repeatPenalty ?? 0;
  const exhaustedPenalty = params.exhaustedPenalty ?? 0;
  const extraSuccesses = params.extraSuccesses ?? 0;
  const diceCount = Math.max(0, params.baseDice - repeatPenalty - exhaustedPenalty);

  const rolls = diceCount > 0 ? Array.from({ length: diceCount }, rng) : [];
  const successes = getDiceSuccesses(rolls) + extraSuccesses;
  const mos = successes - params.difficulty;

  return {
    rolls,
    diceCount,
    repeatPenalty,
    exhaustedPenalty,
    successes,
    extraSuccesses,
    difficulty: params.difficulty,
    mos,
    tier: classifyRollTier(mos, rolls),
  };
}

export function computeDamageFromMoS(
  mos: number,
  kind: 'BASIC_ATTACK' | 'MAGIC' | 'ENEMY_ATTACK',
): number {
  if (mos < 0) return 0;

  if (kind === 'MAGIC') {
    if (mos === 0) return 2;
    if (mos <= 2) return 3 + mos;
    return 5 + mos;
  }

  if (mos === 0) return 1;
  if (mos <= 2) return 2 + mos;
  return 4 + mos;
}
