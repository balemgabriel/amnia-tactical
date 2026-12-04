import { describe, expect, it } from 'vitest';
import { resolveAttack } from '@/game/combat/attack';

describe('ataque com bonusDamage de item (MoS)', () => {
  it('soma bonusDamage ao MoS (sem dano base isolado)', () => {
    const res = resolveAttack({
      mos: 2,
      weaponDamage: 0,
      bonusDamage: 3,
      bonus: 1,
      damageType: 'CORTE',
      tier: 'ROOK',
      flags: {},
      resilienceActive: false,
    });
    // 2 (MoS) + 3 (bônus item) + 1 (outros) = 6
    expect(res.rawDamage).toBe(6);
    expect(res.validAttack).toBe(true);
  });

  it('MoS negativo não causa dano mesmo com bonusDamage', () => {
    const res = resolveAttack({
      mos: -1,
      weaponDamage: 0,
      bonusDamage: 5,
      damageType: 'CORTE',
      tier: 'ROOK',
      flags: {},
      resilienceActive: false,
    });
    expect(res.rawDamage).toBe(0);
    expect(res.validAttack).toBe(false);
  });
});
