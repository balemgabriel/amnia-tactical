import { TILE_HEIGHT, chebyshevDistance } from '@/game/isoMath';
import type { DiceRollResult, GridPos, PlayerStats } from '@/types/game';

/** Condição textual exibida no HUD quando o personagem termina no chão. */
export const PRONE_CONDITION = 'Caído';

/** Ponto 2D no canvas isométrico (porta direta de `Vector2` do rascunho). */
export interface JumpPoint {
  x: number;
  y: number;
}

export interface JumpPlan {
  valid: boolean;
  reason?: string;
  from: GridPos;
  to: GridPos;
  /** Distância em spaces (Chebyshev, como o restante do tabuleiro). */
  distance: number;
  /** Capacidade máxima em spaces; vem da mesma fonte do movimento (1 + DES). */
  capacity: number;
  /** Pulo custa sempre 1 PA, independente da distância. */
  paCost: number;
  /** Altura normalizada do arco, calculada como no `Add later/jump.ts`. */
  peakHeight: number;
  /** Há um inimigo no tile de destino: disputa FOR+DES vs dados dele. */
  contestEnemy: boolean;
}

export interface JumpContestResult {
  playerSuccesses: number;
  enemySuccesses: number;
  /** 'player' = inimigo cai; 'enemy' = jogador cai; 'tie' = ninguém cai. */
  outcome: 'player' | 'enemy' | 'tie';
  playerProne: boolean;
  enemyProne: boolean;
}

/**
 * Porta o cálculo de `Add later/jump.ts` para o tabuleiro isométrico.
 *
 * O rascunho trabalha em unidades normalizadas (`peakHeight` ~0,5–1,5); aqui
 * multiplicamos por `TILE_HEIGHT` para que a curva apareça em pixels no Phaser.
 * A fórmula e os 20 passos permanecem os mesmos.
 */
export function calculateParabolicArc(
  start: JumpPoint,
  end: JumpPoint,
  capacity: number,
  cost: number,
  options: { steps?: number; pixelScale?: number } = {},
): JumpPoint[] {
  const steps = options.steps ?? 20;
  const pixelScale = options.pixelScale ?? TILE_HEIGHT;
  const points: JumpPoint[] = [];

  // Altura do pico = capacidade excedente (quanto "sobra" de energia).
  const excess = Math.max(0, capacity - cost);
  const peakHeight = 0.5 + excess * 0.3;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = start.x + (end.x - start.x) * t;
    // Parábola: sobe e desce suavemente até o tile de destino.
    const y =
      start.y +
      (end.y - start.y) * t -
      peakHeight * pixelScale * Math.sin(Math.PI * t);
    points.push({ x, y });
  }

  return points;
}

/** Capacidade de pulo em spaces: a mesma escala de movimento por PA (1 + DES). */
export function jumpCapacity(movementTilesPerPa: number): number {
  return Math.max(1, Math.floor(movementTilesPerPa));
}

/** Pool da disputa ao cair sobre um inimigo: FOR + DES da ficha. */
export function getJumpContestDice(
  stats: Pick<PlayerStats, 'attribute' | 'destreza' | 'forcaBuffDice'>,
): number {
  return Math.max(1, (stats.attribute ?? 0) + (stats.forcaBuffDice ?? 0) + (stats.destreza ?? 0));
}

/** Valida o destino do pulo sem depender de Phaser ou do estado da cena. */
export function planJump(params: {
  from: GridPos;
  to: GridPos;
  movementTilesPerPa: number;
  elevationFrom?: number;
  elevationTo?: number;
  contestEnemy?: boolean;
  occupiedByAlly?: boolean;
}): JumpPlan {
  const {
    from,
    to,
    movementTilesPerPa,
    elevationFrom = 0,
    elevationTo = 0,
    contestEnemy = false,
    occupiedByAlly = false,
  } = params;
  const capacity = jumpCapacity(movementTilesPerPa);
  const distance = chebyshevDistance(from, to);
  const base: JumpPlan = {
    valid: false,
    from,
    to,
    distance,
    capacity,
    paCost: 1,
    peakHeight: 0.5 + Math.max(0, capacity - distance) * 0.3,
    contestEnemy,
  };

  if (distance < 1) {
    return { ...base, reason: 'Você já está neste tile.' };
  }
  if (distance > capacity) {
    return { ...base, reason: `Pulo alcança até ${capacity} espaço(s).` };
  }
  if (elevationTo - elevationFrom > 1) {
    return { ...base, reason: 'Elevação alta demais para pular; use Escalar.' };
  }
  if (occupiedByAlly) {
    return { ...base, reason: 'O tile está ocupado por um aliado.' };
  }

  return { ...base, valid: true };
}

/**
 * Disputa de pulo sobre um inimigo. Quem obtém menos sucessos recebe a
 * condição Caído; empate (inclusive 0 vs 0) não derruba ninguém.
 */
export function resolveJumpContest(
  playerRoll: DiceRollResult,
  enemyRoll: DiceRollResult,
): JumpContestResult {
  const playerSuccesses = Math.max(0, playerRoll.successes);
  const enemySuccesses = Math.max(0, enemyRoll.successes);
  const outcome =
    playerSuccesses > enemySuccesses
      ? 'player'
      : enemySuccesses > playerSuccesses
        ? 'enemy'
        : 'tie';

  return {
    playerSuccesses,
    enemySuccesses,
    outcome,
    playerProne: outcome === 'enemy',
    enemyProne: outcome === 'player',
  };
}
