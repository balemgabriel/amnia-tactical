import { normalizeSkillId } from '@/data/pericias';
import type { PlayerStats } from '@/types/game';
import type { DiceRollResult } from '@/types/game';

/**
 * Regras puras do arquivo `Add later/verticalidade.md`.
 *
 * Nota de compatibilidade: a manobra existente `saltar` usa DC 4 e mede metros
 * (`statusEffects.ts`); ela continua intacta. Aqui a verticalidade tile-a-tile
 * segue o documento (Subir automático, Pular DC 2, Escalar DC 2 + Δh - 1) e
 * nunca altera o movimento 2D comum — só é acionada por um tile elevado.
 */
export type VerticalActionKind = 'STEP_UP' | 'JUMP' | 'CLIMB';

export interface VerticalPlan {
  kind: VerticalActionKind;
  /** Diferença de altura entre o tile atual e o destino. */
  deltaH: number;
  /** PA gastos antes da rolagem (confirmada no HUD quando houver teste). */
  paCost: number;
  /** DC do teste de FOR + Atletismo; 0 = sem rolagem. */
  difficulty: number;
  /** Dano recebido em caso de falha. */
  failureDamage: number;
  /** Rótulo curto exibido no menu de contexto e no log. */
  label: string;
  /** MoS necessário para o pulo heroico (+1d6 no próximo ataque). */
  heroicMos: number | null;
}

export interface VerticalResolution {
  success: boolean;
  heroic: boolean;
  damage: number;
  /** Unidades extras conquistadas na escalada (1 por sucesso acima do DC). */
  extraHeight: number;
  /** Dado extra no próximo ataque físico (pulo heroico). */
  heroBonusDice: number;
}

/** Altura máxima modelada; paredes (3+) não são escaláveis sem superfície. */
export const MAX_TILE_HEIGHT = 3;
/** Deslocamento visual por unidade de altura, em pixels do canvas isométrico. */
export const HEIGHT_STEP_PX = 12;
/** Centro da face superior do pilar na textura 64x64 (origem em y=48). */
export const PILLAR_TOP_CENTER_PX = 28;
/** Alongamento vertical aplicado ao pilar por nível de altura. */
export const PILLAR_SCALE_PER_LEVEL = 0.18;

/**
 * Distância vertical entre o centro do tile no chão e o topo do obstáculo.
 *
 * O pilar é deslocado por `HEIGHT_STEP_PX` e também esticado, então subir
 * apenas `HEIGHT_STEP_PX` deixa os pés do personagem dentro do objeto. Usar
 * a face superior como referência mantém o sprite apoiado sobre o topo.
 */
export function tileSurfaceYOffsetPx(height: number): number {
  if (height <= 0) return 0;
  const level = Math.max(0, Math.floor(height) - 1);
  return (
    PILLAR_TOP_CENTER_PX +
    level * (HEIGHT_STEP_PX + PILLAR_TOP_CENTER_PX * PILLAR_SCALE_PER_LEVEL)
  );
}

export function heightLabel(height: number): string {
  if (height <= 0) return 'chão';
  if (height === 1) return 'caixa';
  if (height === 2) return 'plataforma';
  return 'parede';
}

/**
 * Decide a ação necessária para vencer `Δh`.
 * - Δh 1: Subir, automático, 1 PA.
 * - Δh 2 sem superfície escalável: Pular, DC 2, 1 PA.
 * - Δh ≥ 2 com superfície escalável: Escalar, 1 PA por unidade, DC 2 + (Δh - 1).
 * Retorna null para descidas (o jogador apenas caminha) e paredes sem apoio.
 */
export function planVerticalMove(
  fromHeight: number,
  toHeight: number,
  options: { climbable?: boolean } = {},
): VerticalPlan | null {
  const deltaH = Math.max(0, Math.floor(toHeight)) - Math.max(0, Math.floor(fromHeight));
  if (deltaH <= 0) return null;

  if (deltaH === 1) {
    return {
      kind: 'STEP_UP',
      deltaH,
      paCost: 1,
      difficulty: 0,
      failureDamage: 0,
      label: 'Subir',
      heroicMos: null,
    };
  }

  if (options.climbable && deltaH >= 2) {
    return {
      kind: 'CLIMB',
      deltaH,
      paCost: deltaH,
      difficulty: 2 + (deltaH - 1),
      failureDamage: deltaH,
      label: 'Escalar',
      heroicMos: null,
    };
  }

  if (deltaH === 2) {
    return {
      kind: 'JUMP',
      deltaH,
      paCost: 1,
      difficulty: 2,
      failureDamage: 1,
      label: 'Pular',
      heroicMos: 3,
    };
  }

  return null;
}

/** Aplica o resultado confirmado ao plano. Nunca muta `roll`. */
export function resolveVerticalPlan(
  plan: VerticalPlan,
  roll: DiceRollResult,
): VerticalResolution {
  if (plan.kind === 'STEP_UP') {
    return {
      success: true,
      heroic: false,
      damage: 0,
      extraHeight: 0,
      heroBonusDice: 0,
    };
  }

  const success = roll.mos >= 0;
  if (!success) {
    return {
      success: false,
      heroic: false,
      damage: plan.failureDamage,
      extraHeight: 0,
      heroBonusDice: 0,
    };
  }

  const heroic = plan.kind === 'JUMP' && plan.heroicMos !== null && roll.mos >= plan.heroicMos;
  return {
    success: true,
    heroic,
    damage: 0,
    extraHeight: plan.kind === 'CLIMB' ? Math.max(0, roll.mos) : heroic ? 1 : 0,
    heroBonusDice: heroic ? 1 : 0,
  };
}

/** Pool de FOR + Atletismo, incluindo bônus de equipamento da loja. */
export function getAthleticsDice(
  stats: PlayerStats,
  skills: Record<string, number> = {},
): number {
  const atletismoKey = normalizeSkillId('atletismo');
  const valueFor = (entries: Record<string, number> | undefined) =>
    Object.entries(entries ?? {}).find(([id]) => normalizeSkillId(id) === atletismoKey)?.[1] ?? 0;
  return Math.max(
    1,
    (stats.attribute ?? 0) +
      valueFor(skills) +
      valueFor(stats.shopSkillDice) +
      (stats.forcaBuffDice ?? 0) +
      (stats.restBonuses?.physicalBonus ?? 0),
  );
}
