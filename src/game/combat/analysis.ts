import type { EnemySecretKind, EnemyStats } from '@/types/game';
import type { WeakPoint } from '@/types/combat';

const SECRET_ORDER: EnemySecretKind[] = [
  'RESISTANCE',
  'WEAKNESS',
  'SPECIAL_ATTACK',
];

const WEAK_POINT_LABELS: Record<WeakPoint, string> = {
  head: 'Cabeça',
  wings: 'Asas',
  tail: 'Cauda',
};

/** Só oferece segredos que realmente existem na criatura. */
export function availableEnemySecrets(enemy: EnemyStats): EnemySecretKind[] {
  const flags = enemy.flags ?? {};
  const hasWeakPoints = Object.values(flags.weakPoints ?? {}).some(
    (bonus) => typeof bonus === 'number' && bonus > 0,
  );

  return SECRET_ORDER.filter((kind) => {
    if (kind === 'RESISTANCE') {
      return Boolean(
        flags.resilience || (flags.innateArmor ?? 0) > 0 || flags.soulShield,
      );
    }
    if (kind === 'WEAKNESS') {
      return Boolean(flags.bluntWeakness || hasWeakPoints);
    }
    return Boolean(
      enemy.specialBaseDamage !== undefined ||
        enemy.specialsPerCombat > 0 ||
        enemy.phases.length > 0 ||
        enemy.areaAttackUnlocked,
    );
  });
}

/** Primeira informação ainda desconhecida, na ordem resistência → fraqueza → ataque. */
export function nextEnemySecret(
  enemy: EnemyStats,
  known: EnemySecretKind[] = [],
): EnemySecretKind | null {
  return availableEnemySecrets(enemy).find((kind) => !known.includes(kind)) ?? null;
}

export function describeEnemySecret(
  enemy: EnemyStats,
  kind: EnemySecretKind,
): string {
  const flags = enemy.flags ?? {};

  if (kind === 'RESISTANCE') {
    const parts: string[] = [];
    if (flags.resilience) parts.push('Resilience (dano final ÷2, mínimo 1)');
    if ((flags.innateArmor ?? 0) > 0) {
      parts.push(`Armadura inata ${flags.innateArmor} (MoS mínimo para penetrar)`);
    }
    if (flags.soulShield) parts.push('Soul Shield (transfere dano para um capanga adjacente)');
    return parts.length > 0 ? parts.join(' • ') : 'Sem resistência especial registrada.';
  }

  if (kind === 'WEAKNESS') {
    const parts: string[] = [];
    if (flags.bluntWeakness) parts.push('Dano contundente ×2');
    for (const [point, bonus] of Object.entries(flags.weakPoints ?? {})) {
      if (typeof bonus !== 'number' || bonus <= 0) continue;
      const label = WEAK_POINT_LABELS[point as WeakPoint] ?? point;
      parts.push(`${label}: +${bonus}d6 em called shot`);
    }
    return parts.length > 0 ? parts.join(' • ') : 'Nenhuma fraqueza registrada.';
  }

  const parts: string[] = [];
  const specialDamage = enemy.specialBaseDamage ?? enemy.baseDamage + 1;
  parts.push(`Ataque especial ${specialDamage} de dano base`);
  if (enemy.specialsPerCombat > 0) {
    parts.push(`${enemy.specialsPerCombat} uso(s) por combate`);
  }
  for (const phase of enemy.phases) {
    for (const behavior of phase.behaviors) {
      if (behavior.kind === 'UNLOCK_AREA_ATTACK') parts.push('fase desbloqueia ataque de área');
      if (behavior.kind === 'SUMMON_MINIONS') {
        parts.push(`fase invoca ${behavior.count} ${behavior.tier.toLowerCase()}(s)`);
      }
      if (behavior.kind === 'GAIN_DICE_AND_ACTION') {
        parts.push(`fase concede +${behavior.bonusDice}d6 e +${behavior.bonusActions} ação(ões)`);
      }
      if (behavior.kind === 'LOSE_RESILIENCE') parts.push('fase remove Resilience');
    }
  }
  if (enemy.areaAttackUnlocked) parts.push('ataque de área já desbloqueado');
  return parts.join(' • ');
}
