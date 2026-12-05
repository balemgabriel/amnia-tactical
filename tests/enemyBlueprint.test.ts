import { describe, expect, it } from 'vitest';
import {
  createDefaultBlueprint,
  evaluateCustomBehaviorRules,
  getAvailableAttacks,
  instantiateFromBlueprint,
  isTriggerMet,
} from '@/game/combat/enemyBlueprint';

describe('enemyBlueprint', () => {
  it('instancia blueprint no estado de combate', () => {
    const bp = createDefaultBlueprint();
    const runtime = instantiateFromBlueprint(bp);
    expect(runtime.state.name).toBe(bp.name);
    expect(runtime.state.tier).toBe('ELITE');
    expect(runtime.state.maxClockSegments).toBe(bp.maxClockSegments);
    expect(runtime.attacks.length).toBeGreaterThan(0);
    expect(runtime.stance).toBe('AGRESSIVO');
  });

  it('avalia gatilhos por percentual/passos/restante', () => {
    const enemy = { clockSegments: 4, maxClockSegments: 8 };
    expect(isTriggerMet(enemy, { metric: 'CLOCK_PERCENT_GTE', value: 0.5 })).toBe(true);
    expect(isTriggerMet(enemy, { metric: 'CLOCK_STEP_GTE', value: 5 })).toBe(false);
    expect(isTriggerMet(enemy, { metric: 'REMAINING_LTE', value: 4 })).toBe(true);
  });

  it('desbloqueia ataque por condição e respeita uso único', () => {
    const bp = createDefaultBlueprint();
    const runtime = instantiateFromBlueprint(bp);
    // Erupção Desesperada tem unlockCondition REMAINING_LTE 4
    const locked = getAvailableAttacks(
      { ...runtime, state: { ...runtime.state, clockSegments: 1, maxClockSegments: 8 } },
      1,
      2,
    );
    expect(locked.find((a) => a.id === 'atk-furia')).toBeUndefined();

    const unlocked = getAvailableAttacks(
      { ...runtime, state: { ...runtime.state, clockSegments: 4, maxClockSegments: 8 } },
      1,
      2,
    );
    expect(unlocked.find((a) => a.id === 'atk-furia')).toBeDefined();
  });

  it('aplica regras uma vez e altera estado', () => {
    const bp = createDefaultBlueprint();
    const runtime = instantiateFromBlueprint({
      ...bp,
      rules: [
        { id: 'r1', name: 'Frenesi', trigger: { metric: 'CLOCK_PERCENT_GTE', value: 0.5 }, actionType: 'ADD_DICE', numericValue: 2, once: true },
        { id: 'r2', name: 'Fica frenético', trigger: { metric: 'CLOCK_PERCENT_GTE', value: 0.5 }, actionType: 'CHANGE_STANCE', nextStance: 'FRENETICO', once: true },
      ],
    });
    runtime.state.clockSegments = 4; // 50%
    const first = evaluateCustomBehaviorRules(runtime);
    expect(first.updated.state.bonusDice).toBe(2);
    expect(first.updated.stance).toBe('FRENETICO');
    expect(first.triggeredLogs.length).toBe(2);

    const second = evaluateCustomBehaviorRules(first.updated);
    expect(second.updated.state.bonusDice).toBe(2); // não repete
    expect(second.triggeredLogs.length).toBe(0);
  });
});
