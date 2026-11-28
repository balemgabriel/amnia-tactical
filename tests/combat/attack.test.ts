import { describe, expect, it } from 'vitest';

import {
  applyAttackToEnemy,
  createEnemyState,
  hasResilience,
  resolveAttack,
  weakPointBonusDice,
} from '@/game/combat';
import type {
  AttackParams,
  CombatEnemyState,
  DamageType,
  EnemyDefinition,
} from '@/types/combat';

function makeState(overrides: Partial<EnemyDefinition> = {}): CombatEnemyState {
  return createEnemyState({
    id: `enemy-${overrides.tier ?? 'ROOK'}`,
    name: 'Alvo de teste',
    tier: 'ROOK',
    ...overrides,
  });
}

function paramsFor(
  state: CombatEnemyState,
  overrides: Partial<AttackParams> = {},
): AttackParams {
  return {
    mos: 2,
    weaponDamage: 3,
    bonus: 0,
    damageType: 'CORTE' as DamageType,
    tier: state.tier,
    flags: state.flags,
    resilienceActive: hasResilience(state),
    segmentsPerDamage: 1,
    ...overrides,
  };
}

describe('pipeline de ataque (9 etapas)', () => {
  it('1/9 e 2/9: MoS negativo é erro e não altera o relógio', () => {
    const state = makeState();
    const params = paramsFor(state, { mos: -1, weaponDamage: 9 });
    const resolution = resolveAttack(params);

    expect(resolution.validAttack).toBe(false);
    expect(resolution.rawDamage).toBe(0);
    expect(resolution.finalDamage).toBe(0);
    expect(resolution.segments).toBe(0);
    expect(resolution.steps[0]).toContain('1/9');
    expect(resolution.steps[1]).toContain('MoS negativo');

    const applied = applyAttackToEnemy(state, params);
    expect(applied.state).toBe(state);
    expect(applied.state.clockSegments).toBe(0);
    expect(applied.resolution.defeated).toBe(false);
  });

  it('3/9: MOOK cai com MoS >= 1; MoS 0 não é acerto imediato', () => {
    const mook = makeState({ tier: 'MOOK' });
    const resolution = resolveAttack(paramsFor(mook, { mos: 1 }));

    expect(resolution.mookInstantDefeat).toBe(true);
    expect(resolution.segments).toBe(0);
    expect(resolution.steps.some((step) => step.includes('MOOK'))).toBe(true);

    const applied = applyAttackToEnemy(mook, paramsFor(mook, { mos: 1 }));
    expect(applied.state.clockSegments).toBe(1);
    expect(applied.state.defeated).toBe(true);
    expect(applied.resolution.clockAfter).toBe(1);
    expect(applied.resolution.steps.some((step) => step.includes('7/9'))).toBe(true);
    expect(applied.resolution.steps.some((step) => step.includes('9/9'))).toBe(true);

    expect(resolveAttack(paramsFor(mook, { mos: 0 })).mookInstantDefeat).toBe(false);
  });

  it('3/9: armadura inata com MoS menor ricocheteia sem dano', () => {
    const state = makeState({ flags: { innateArmor: 4 } });
    const resolution = resolveAttack(paramsFor(state, { mos: 3 }));

    expect(resolution.ricochet).toBe(true);
    expect(resolution.rawDamage).toBe(0);
    expect(resolution.finalDamage).toBe(0);
    expect(resolution.steps.some((step) => step.includes('ricochete'))).toBe(true);

    const penetrating = resolveAttack(paramsFor(state, { mos: 4 }));
    expect(penetrating.ricochet).toBe(false);
    expect(penetrating.rawDamage).toBe(7);
  });

  it('4/9: dano contundente dobra com bluntWeakness', () => {
    const state = makeState({ flags: { bluntWeakness: true } });
    const blunt = resolveAttack(
      paramsFor(state, { damageType: 'CONTUNDENTE', mos: 2, weaponDamage: 3 }),
    );
    const cutting = resolveAttack(
      paramsFor(state, { damageType: 'CORTE', mos: 2, weaponDamage: 3 }),
    );

    expect(blunt.rawDamage).toBe(10);
    expect(cutting.rawDamage).toBe(5);
    expect(blunt.steps.some((step) => step.includes('contundente x2'))).toBe(true);
  });

  it('5/9: resilience divide por 2 (mínimo 1) e 1 SP mantém o dano integral', () => {
    const state = makeState({ flags: { resilience: true } });
    const normal = resolveAttack(paramsFor(state, { mos: 6, weaponDamage: 3 }));
    const pierced = resolveAttack(
      paramsFor(state, {
        mos: 6,
        weaponDamage: 3,
        resilienceActive: true,
        spentSpToIgnoreResilience: true,
      }),
    );
    const minimum = resolveAttack(
      paramsFor(state, { mos: 1, weaponDamage: 0, resilienceActive: true }),
    );

    expect(normal.rawDamage).toBe(9);
    expect(normal.finalDamage).toBe(4);
    expect(pierced.finalDamage).toBe(9);
    expect(minimum.rawDamage).toBe(1);
    expect(minimum.finalDamage).toBe(1);
    expect(pierced.steps.some((step) => step.includes('1 SP'))).toBe(true);
  });

  it('6/9: conversão em segmentos é configurável', () => {
    const state = makeState();
    const scaled = resolveAttack(
      paramsFor(state, { mos: 4, weaponDamage: 3, segmentsPerDamage: 2 }),
    );
    const custom = resolveAttack(
      paramsFor(state, {
        mos: 4,
        weaponDamage: 3,
        damageToSegments: (damage) => Math.ceil(damage / 3),
      }),
    );

    expect(scaled.finalDamage).toBe(7);
    expect(scaled.segments).toBe(3);
    expect(custom.segments).toBe(3);
  });

  it('6/9: soul shield transfere segmentos para um MOOK adjacente', () => {
    const state = makeState({ flags: { soulShield: true } });
    const resolution = resolveAttack(
      paramsFor(state, { soulShieldTargetId: 'mook-adjacente', mos: 2 }),
    );

    expect(resolution.finalDamage).toBe(5);
    expect(resolution.segments).toBe(0);
    expect(resolution.soulShieldTransfer).toEqual({
      targetId: 'mook-adjacente',
      segments: 5,
    });

    const applied = applyAttackToEnemy(
      state,
      paramsFor(state, { soulShieldTargetId: 'mook-adjacente', mos: 2 }),
    );
    expect(applied.state.clockSegments).toBe(0);
  });

  it('8/9: Elite perde resilience aos 50% e não repete a fase', () => {
    let state = makeState({ tier: 'ELITE' });
    const hit = () => {
      const applied = applyAttackToEnemy(
        state,
        paramsFor(state, { mos: 1, weaponDamage: 3 }),
      );
      state = applied.state;
      return applied.resolution;
    };

    expect(hit().triggeredPhaseIds).toEqual([]);
    expect(state.clockSegments).toBe(2);
    expect(hasResilience(state)).toBe(true);

    const phaseHit = hit();
    expect(state.clockSegments).toBe(4);
    expect(phaseHit.triggeredPhaseIds).toEqual(['elite-50']);
    expect(hasResilience(state)).toBe(false);

    const finalHit = hit();
    expect(finalHit.triggeredPhaseIds).toEqual([]);
    expect(state.clockSegments).toBe(8);
    expect(finalHit.defeated).toBe(true);
    expect(finalHit.steps.some((step) => step.includes('Nenhuma nova fase'))).toBe(true);
  });

  it('8/9 e 9/9: Lendário ganha dados/ação aos 50%, área e minions aos 75%', () => {
    let state = makeState({ tier: 'LENDARIO' });
    const phasesTriggered: string[][] = [];
    let lastResolution = resolveAttack(paramsFor(state));

    // Dano de 1 segmento por ataque: 50% = 7/14, 75% = 11/14, derrota = 14/14.
    for (let index = 0; index < 14; index += 1) {
      const applied = applyAttackToEnemy(
        state,
        paramsFor(state, {
          mos: 3,
          weaponDamage: 0,
          damageType: 'ARCANO',
        }),
      );
      state = applied.state;
      lastResolution = applied.resolution;
      if (applied.resolution.triggeredPhaseIds.length > 0) {
        phasesTriggered.push(applied.resolution.triggeredPhaseIds);
      }
    }

    expect(phasesTriggered).toEqual([['lendario-50'], ['lendario-75']]);
    expect(state.bonusDice).toBe(3);
    expect(state.bonusActions).toBe(1);
    expect(state.areaAttackUnlocked).toBe(true);
    expect(state.summonedMinions).toBe(2);
    expect(state.clockSegments).toBe(14);
    expect(state.defeated).toBe(true);
    expect(lastResolution.defeated).toBe(true);
    expect(lastResolution.steps.some((step) => step.includes('Relógio cheio'))).toBe(true);
  });

  it('permite pontos fracos apenas como bônus de dados configurado', () => {
    const flags = { weakPoints: { head: 2, wings: 1 } };
    expect(weakPointBonusDice(flags, 'head')).toBe(2);
    expect(weakPointBonusDice(flags, 'wings')).toBe(1);
    expect(weakPointBonusDice(flags, 'tail')).toBe(0);
    expect(weakPointBonusDice(flags)).toBe(0);
    expect(weakPointBonusDice({ weakPoints: { head: 5 } }, 'head')).toBe(2);
  });
});
