import { describe, expect, it } from 'vitest';

import { DEFAULT_PLAYER_STATS } from '@/game/defaultLoadout';
import {
  HEIGHT_STEP_PX,
  MAX_TILE_HEIGHT,
  getAthleticsDice,
  heightLabel,
  planVerticalMove,
  resolveVerticalPlan,
  tileSurfaceYOffsetPx,
} from '@/game/verticality';
import type { DiceRollResult, PlayerStats } from '@/types/game';

function rollWithMos(mos: number, difficulty: number): DiceRollResult {
  return {
    rolls: [],
    diceCount: 0,
    repeatPenalty: 0,
    exhaustedPenalty: 0,
    successes: Math.max(0, mos + difficulty),
    difficulty,
    mos,
    tier: mos < 0 ? 'FAIL' : 'BASIC',
  };
}

function statsWith(overrides: Partial<PlayerStats> = {}): PlayerStats {
  return { ...DEFAULT_PLAYER_STATS, ...overrides };
}

describe('planVerticalMove', () => {
  it('sobe 1 unidade sem teste, gastando 1 PA', () => {
    const plan = planVerticalMove(0, 1);
    expect(plan).toMatchObject({
      kind: 'STEP_UP',
      deltaH: 1,
      paCost: 1,
      difficulty: 0,
      failureDamage: 0,
      label: 'Subir',
    });
  });

  it('pula 2 unidades com DC 2 e 1 de dano na falha', () => {
    const plan = planVerticalMove(0, 2);
    expect(plan).toMatchObject({
      kind: 'JUMP',
      deltaH: 2,
      paCost: 1,
      difficulty: 2,
      failureDamage: 1,
      label: 'Pular',
      heroicMos: 3,
    });
  });

  it('escala superfície escalável com DC 2 + (Δh - 1) e 1 PA por unidade', () => {
    const plan = planVerticalMove(1, 3, { climbable: true });
    expect(plan).toMatchObject({
      kind: 'CLIMB',
      deltaH: 2,
      paCost: 2,
      difficulty: 3,
      failureDamage: 2,
      label: 'Escalar',
    });
  });

  it('prefere Subir quando há apenas 1 unidade mesmo com superfície escalável', () => {
    expect(planVerticalMove(0, 1, { climbable: true })?.kind).toBe('STEP_UP');
  });

  it('não planeja descidas nem paredes sem superfície', () => {
    expect(planVerticalMove(2, 0)).toBeNull();
    expect(planVerticalMove(2, 2)).toBeNull();
    expect(planVerticalMove(0, MAX_TILE_HEIGHT)).toBeNull();
  });
});

describe('resolveVerticalPlan', () => {
  it('Subir sempre dá certo e não causa dano', () => {
    const plan = planVerticalMove(0, 1)!;
    expect(resolveVerticalPlan(plan, rollWithMos(-5, 0))).toEqual({
      success: true,
      heroic: false,
      damage: 0,
      extraHeight: 0,
      heroBonusDice: 0,
    });
  });

  it('Pular com MoS 0 chega ao topo, mas não é heroico', () => {
    const plan = planVerticalMove(0, 2)!;
    expect(resolveVerticalPlan(plan, rollWithMos(0, 2))).toMatchObject({
      success: true,
      heroic: false,
      damage: 0,
      heroBonusDice: 0,
    });
  });

  it('Pular com MoS 3+ concede +1d6 no próximo ataque físico', () => {
    const plan = planVerticalMove(0, 2)!;
    expect(resolveVerticalPlan(plan, rollWithMos(3, 2))).toMatchObject({
      success: true,
      heroic: true,
      damage: 0,
      heroBonusDice: 1,
    });
  });

  it('falha no pulo causa 1 de dano', () => {
    const plan = planVerticalMove(0, 2)!;
    expect(resolveVerticalPlan(plan, rollWithMos(-1, 2))).toMatchObject({
      success: false,
      damage: 1,
      heroBonusDice: 0,
    });
  });

  it('cada sucesso acima do DC na escalada rende 1 unidade extra', () => {
    const plan = planVerticalMove(0, 2, { climbable: true })!;
    expect(resolveVerticalPlan(plan, rollWithMos(2, 3))).toMatchObject({
      success: true,
      extraHeight: 2,
      damage: 0,
    });
  });

  it('falha na escalada causa dano igual a Δh', () => {
    const plan = planVerticalMove(0, 3, { climbable: true })!;
    expect(resolveVerticalPlan(plan, rollWithMos(-1, 4))).toMatchObject({
      success: false,
      damage: 3,
      extraHeight: 0,
    });
  });
});

describe('getAthleticsDice', () => {
  it('soma FOR, Atletismo, loja, reforço e Descanso', () => {
    const stats = statsWith({
      attribute: 3,
      forcaBuffDice: 1,
      shopSkillDice: { atletismo: 1 },
      restBonuses: { physicalBonus: 1 },
    });
    expect(getAthleticsDice(stats, { atletismo: 2 })).toBe(8);
  });

  it('normaliza a grafia da perícia e nunca cai abaixo de 1 dado', () => {
    const stats = statsWith({ attribute: 0 });
    expect(getAthleticsDice(stats, { Atletismo: 2 })).toBe(2);
    expect(getAthleticsDice(stats)).toBe(1);
  });
});

describe('helpers de altura', () => {
  it('rotula os degraus e mantém o passo visual constante', () => {
    expect([0, 1, 2, 3].map(heightLabel)).toEqual(['chão', 'caixa', 'plataforma', 'parede']);
    expect(HEIGHT_STEP_PX).toBeGreaterThan(0);
  });

  it('apoia o sprite na face superior do obstáculo, não no meio do pilar', () => {
    expect(tileSurfaceYOffsetPx(0)).toBe(0);
    expect(tileSurfaceYOffsetPx(1)).toBeGreaterThan(HEIGHT_STEP_PX);
    expect(tileSurfaceYOffsetPx(2)).toBeGreaterThan(tileSurfaceYOffsetPx(1));
    expect(tileSurfaceYOffsetPx(3)).toBeGreaterThan(tileSurfaceYOffsetPx(2));
  });
});
