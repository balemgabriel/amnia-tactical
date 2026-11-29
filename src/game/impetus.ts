import { classifyRollTier, getDiceSuccesses, rollD6 } from '@/game/dice';
import type { DiceRollResult } from '@/types/game';

/**
 * Ímpeto do Perfeccionista (variante usada pelo placeholder Arcanista).
 *
 * Regra custom do playtest: 1 ponto de Ímpeto re-rola até 2 dados falhos
 * (faces 1–3; 4, 5 e 6 são sucesso), quantas vezes o jogador quiser.
 *
 * Ganho segundo o Codex: 1 espaço quando se causa dano com MoS >= +2 ou
 * quando se derruba um inimigo com um único golpe. Falha em teste não rende
 * Ímpeto; a barra é esvaziada no fim da cena.
 */
export const PERFECTIONIST_IMPETUS = {
  name: 'Ímpeto do Perfeccionista',
  rerollCost: 1,
  maxFailedDicePerReroll: 2,
  /** Barra do beta; o alpha usa 3. Placeholder usa a do beta. */
  spaces: 5,
  /** MoS mínimo para recuperar Ímpeto causando dano. */
  gainMos: 2,
  gainAmount: 1,
} as const;

/** Índices dos dados que não são sucesso, ordenados pelos menores valores. */
export function failedDiceIndices(
  roll: DiceRollResult,
  limit = PERFECTIONIST_IMPETUS.maxFailedDicePerReroll,
): number[] {
  return roll.rolls
    .map((face, index) => ({ face, index }))
    .filter((entry) => entry.face < 4)
    .sort((a, b) => a.face - b.face || a.index - b.index)
    .slice(0, limit)
    .map((entry) => entry.index);
}

export function countFailedDice(roll: DiceRollResult): number {
  return roll.rolls.filter((face) => face < 4).length;
}

/**
 * Re-rola no máximo 2 dados falhos, preservando tamanho do pool, DT e
 * penalidades. `rng` é injetável para testes determinísticos.
 */
export function rerollFailedDice(
  roll: DiceRollResult,
  rng: () => number = rollD6,
): { roll: DiceRollResult; rerolledIndices: number[] } {
  const rerolledIndices = failedDiceIndices(roll);
  const rolls = [...roll.rolls];
  for (const index of rerolledIndices) {
    rolls[index] = rng();
  }
  const extraSuccesses = roll.extraSuccesses ?? 0;
  const successes = getDiceSuccesses(rolls) + extraSuccesses;
  const mos = successes - roll.difficulty;
  return {
    roll: {
      ...roll,
      rolls,
      successes,
      extraSuccesses,
      mos,
      tier: classifyRollTier(mos, rolls),
    },
    rerolledIndices,
  };
}

export function spendImpetus(
  current: number,
  cost: number = PERFECTIONIST_IMPETUS.rerollCost,
): number {
  return Math.max(0, current - cost);
}

export function gainImpetus(current: number, max: number): number {
  return Math.min(max, current + PERFECTIONIST_IMPETUS.gainAmount);
}

interface AttackGainInput {
  mos: number;
  finalDamage: number;
  mookInstantDefeat: boolean;
  defeated: boolean;
  /** Segmentos do relógio antes do golpe — 0 significa derrota em um golpe. */
  clockBefore: number;
}

/** Motivo do ganho de Ímpeto, ou `null` quando o ataque não recupera espaço. */
export function impetusGainReason(input: AttackGainInput): string | null {
  if (
    input.finalDamage > 0 &&
    input.mos >= PERFECTIONIST_IMPETUS.gainMos
  ) {
    return `MoS +${input.mos} com dano`;
  }
  if (input.mookInstantDefeat || (input.defeated && input.clockBefore === 0)) {
    return 'inimigo derrubado em um único golpe';
  }
  return null;
}
