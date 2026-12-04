import { cloneEnemyState } from './enemies';
import type {
  AttackApplication,
  AttackParams,
  AttackResolution,
  CombatEnemyState,
  EnemyFlags,
  WeakPoint,
} from '@/types/combat';

/** Bônus de dados do called shot (1d6 a 2d6), restrito a jogadores. */
export function weakPointBonusDice(
  flags: EnemyFlags,
  calledShot?: WeakPoint,
): number {
  if (!calledShot) return 0;
  const bonus = flags.weakPoints?.[calledShot] ?? 0;
  return Math.min(2, Math.max(0, Math.round(bonus)));
}

/**
 * A defesa do alvo é uma dificuldade (sucessos necessários), não uma rolagem
 * independente. Nunca fabricar dados "6" para representá-la: isso fazia o
 * Tirano Lendário parecer sempre tirar dois 6 em apenas quatro dados.
 */
export function defenseDisplay(difficulty: number) {
  return {
    defenderRoll: null,
    defenderDifficulty: Math.max(0, Math.round(difficulty)),
  } as const;
}

/**
 * Pipeline determinístico de ataque contra um inimigo de relógio.
 * Não altera estados: recebe MoS/flags e devolve todos os passos executados.
 */
export function resolveAttack(params: AttackParams): AttackResolution {
  const steps: string[] = [];
  const mos = Math.round(params.mos);
  steps.push(`1/9 MoS ${mos}`);

  const negated = mos < 0;
  steps.push(
    negated
      ? '2/9 MoS negativo: erro, nenhum dano.'
      : '2/9 MoS válido: continua para a regra de MOOK.',
  );

  if (negated) {
    return {
      validAttack: false,
      mookInstantDefeat: false,
      ricochet: false,
      rawDamage: 0,
      finalDamage: 0,
      segments: 0,
      soulShieldTransfer: null,
      clockAfter: 0,
      triggeredPhaseIds: [],
      defeated: false,
      steps,
    };
  }

  // Regra especial do MOOK: qualquer acerto (MoS >= 1) enche o relógio.
  if (params.tier === 'MOOK' && mos >= 1) {
    steps.push('3/9 MOOK acertado: derrota imediata (relógio cheio).');
    return {
      validAttack: true,
      mookInstantDefeat: true,
      ricochet: false,
      rawDamage: 0,
      finalDamage: 0,
      segments: 0,
      soulShieldTransfer: null,
      clockAfter: 0,
      triggeredPhaseIds: [],
      defeated: true,
      steps,
    };
  }

  const armor = Math.max(0, params.flags.innateArmor ?? 0);
  if (armor > 0 && mos < armor) {
    steps.push(`3/9 Armadura inata ${armor}: ricochete, 0 dano.`);
    return {
      validAttack: true,
      mookInstantDefeat: false,
      ricochet: true,
      rawDamage: 0,
      finalDamage: 0,
      segments: 0,
      soulShieldTransfer: null,
      clockAfter: 0,
      triggeredPhaseIds: [],
      defeated: false,
      steps,
    };
  }
  steps.push(
    armor > 0
      ? `3/9 Armadura inata ${armor} penetrada (MoS ${mos}).`
      : '3/9 Sem armadura inata: dano prossegue.',
  );

  const blunt = params.damageType === 'CONTUNDENTE' && params.flags.bluntWeakness === true;
  // Sem dano base isolado de arma: bonusDamage do item é somado ao MoS.
  // `weaponDamage` é mantido como alias legado para compatibilidade.
  const itemBonusDamage = Math.round(params.bonusDamage ?? params.weaponDamage ?? 0);
  const otherBonus = Math.round(params.bonus ?? 0);
  const rawDamage = Math.max(
    0,
    (mos + itemBonusDamage + otherBonus) * (blunt ? 2 : 1),
  );
  steps.push(
    `4/9 Dano bruto = ${mos} (MoS) + ${itemBonusDamage} (bônus item) + ${otherBonus}${
      blunt ? ' (contundente x2)' : ''
    } = ${rawDamage}.`,
  );

  let finalDamage = rawDamage;
  if (params.resilienceActive && rawDamage > 0) {
    finalDamage = Math.max(1, Math.floor(rawDamage / 2));
    steps.push(`5/9 Resilience: ${rawDamage} → ${finalDamage}.`);
  } else {
    steps.push('5/9 Sem resilience ativa: dano integral.');
  }

  const factor = Math.max(1, params.segmentsPerDamage ?? 1);
  let segments = params.damageToSegments
    ? Math.max(0, Math.round(params.damageToSegments(finalDamage)))
    : Math.floor(finalDamage / factor);
  steps.push(`6/9 Conversão: ${finalDamage} dano → ${segments} segmento(s).`);

  let soulShieldTransfer: AttackResolution['soulShieldTransfer'] = null;
  if (params.flags.soulShield && params.soulShieldTargetId && segments > 0) {
    soulShieldTransfer = { targetId: params.soulShieldTargetId, segments };
    segments = 0;
    steps.push(
      `6/9 Soul Shield: ${soulShieldTransfer.segments} segmento(s) transferidos para ${params.soulShieldTargetId}.`,
    );
  }

  return {
    validAttack: true,
    mookInstantDefeat: false,
    ricochet: false,
    rawDamage,
    finalDamage,
    segments,
    soulShieldTransfer,
    clockAfter: 0,
    triggeredPhaseIds: [],
    defeated: false,
    steps,
  };
}

/** Aplica o resultado ao estado e executa os gatilhos de fase uma única vez. */
export function applyAttackToEnemy(
  state: CombatEnemyState,
  params: AttackParams,
): AttackApplication {
  const resolution = resolveAttack(params);
  if (!resolution.validAttack && !resolution.mookInstantDefeat) {
    return { state, resolution };
  }

  const next = cloneEnemyState(state);
  const segments = resolution.mookInstantDefeat
    ? state.maxClockSegments
    : resolution.segments;

  next.clockSegments = Math.min(
    state.maxClockSegments,
    state.clockSegments + segments,
  );
  resolution.clockAfter = next.clockSegments;
  resolution.steps.push(
    `7/9 Relógio: ${state.clockSegments} → ${next.clockSegments}/${state.maxClockSegments}.`,
  );

  const ratio =
    state.maxClockSegments > 0
      ? next.clockSegments / state.maxClockSegments
      : 1;

  for (const phase of next.phases) {
    if (next.activatedPhases.includes(phase.id)) continue;
    if (ratio + Number.EPSILON < phase.threshold) continue;

    next.activatedPhases.push(phase.id);
    resolution.triggeredPhaseIds.push(phase.id);
    for (const behavior of phase.behaviors) {
      switch (behavior.kind) {
        case 'LOSE_RESILIENCE':
          next.flags.resilience = false;
          break;
        case 'GAIN_DICE_AND_ACTION':
          next.bonusDice += behavior.bonusDice;
          next.bonusActions += behavior.bonusActions;
          break;
        case 'UNLOCK_AREA_ATTACK':
          next.areaAttackUnlocked = true;
          break;
        case 'SUMMON_MINIONS':
          next.summonedMinions += behavior.count;
          break;
      }
    }
    resolution.steps.push(
      `8/9 Fase ${Math.round(phase.threshold * 100)}% ativada (${phase.id}).`,
    );
  }
  if (resolution.triggeredPhaseIds.length === 0) {
    resolution.steps.push('8/9 Nenhuma nova fase de relógio.');
  }

  next.defeated = next.clockSegments >= next.maxClockSegments;
  resolution.defeated = next.defeated;
  resolution.steps.push(
    next.defeated
      ? '9/9 Relógio cheio: inimigo derrotado.'
      : '9/9 Inimigo permanece em combate.',
  );

  return { state: next, resolution };
}
