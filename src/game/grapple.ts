import type { DiceRollResult } from '@/types/game';

/** Distância máxima de arremesso: 1 + FOR (mínimo 1). */
export function getThrowDistance(forca: number): number {
  return Math.max(1, 1 + Math.floor(Math.max(0, forca)));
}

/** Pool do alvo em disputas de agarrão (FOR + Atletismo aproximado pelo ataque). */
export function getGrappleEnemyDice(attackDice: number): number {
  return Math.max(1, attackDice);
}

export interface GrappleContestResult {
  playerSuccesses: number;
  enemySuccesses: number;
  /** O alvo é arrastado quando não supera o jogador na disputa. */
  dragged: boolean;
}

/**
 * Disputa ao mover carregando um alvo agarrado: só o alvo vence quando faz
 * mais sucessos que o jogador. Empate mantém o agarrão e arrasta o alvo.
 */
export function resolveGrappleContest(
  playerRoll: DiceRollResult,
  enemyRoll: DiceRollResult,
): GrappleContestResult {
  const playerSuccesses = Math.max(0, playerRoll.successes);
  const enemySuccesses = Math.max(0, enemyRoll.successes);
  return {
    playerSuccesses,
    enemySuccesses,
    dragged: enemySuccesses <= playerSuccesses,
  };
}

export interface ThrowPlan {
  valid: boolean;
  reason?: string;
  distance: number;
  maxDistance: number;
  /** O destino tem outro inimigo: resolve colisão como a queda de um pulo. */
  collision: boolean;
}

/** Valida o tile de destino de um Arremessar sem depender da cena. */
export function planThrow(params: {
  from: { col: number; row: number };
  to: { col: number; row: number };
  maxDistance: number;
  blocked?: boolean;
  occupiedByPlayer?: boolean;
  occupiedByAlly?: boolean;
  hasLineOfSight?: boolean;
  hasEnemy?: boolean;
}): ThrowPlan {
  const {
    from,
    to,
    maxDistance,
    blocked = false,
    occupiedByPlayer = false,
    occupiedByAlly = false,
    hasLineOfSight = true,
    hasEnemy = false,
  } = params;
  const distance = Math.max(
    Math.abs(to.col - from.col),
    Math.abs(to.row - from.row),
  );
  const base: ThrowPlan = {
    valid: false,
    distance,
    maxDistance,
    collision: hasEnemy,
  };

  if (distance < 1) {
    return { ...base, reason: 'Escolha um tile diferente do seu.' };
  }
  if (distance > maxDistance) {
    return { ...base, reason: `O arremesso alcança até ${maxDistance} espaço(s).` };
  }
  if (blocked) {
    return { ...base, reason: 'O tile de destino está bloqueado.' };
  }
  if (occupiedByPlayer) {
    return { ...base, reason: 'O tile de destino é o seu.' };
  }
  if (occupiedByAlly) {
    return { ...base, reason: 'O tile está ocupado por um aliado.' };
  }
  if (!hasLineOfSight) {
    return { ...base, reason: 'Sem linha de visão para o destino.' };
  }
  return { ...base, valid: true };
}
