import { createEnemy, TIER_SPECS } from '@/game/combat/enemies';
import type {
  DamageType,
  EnemyFlags,
  EnemyState,
  EnemyTier,
} from '@/game/combat/types';

export type AIBehaviorStance =
  | 'AGRESSIVO'        // Avança e ataca corpo a corpo
  | 'TATICO_DISTANCIA' // Mantém distância e prioriza ataques à distância
  | 'DEFENSIVO'        // Protege área / evita se expor
  | 'FRENETICO';       // Ignora perigo e usa ataques mais pesados

export type TriggerMetric =
  | 'CLOCK_PERCENT_GTE'   // ex: clockSegments / max >= 0.5 (50%)
  | 'CLOCK_STEP_GTE'      // ex: clockSegments >= 5
  | 'REMAINING_LTE';      // ex: (maxClockSegments - clockSegments) <= 4 (menos que 5 restante)

export interface ConditionTrigger {
  metric: TriggerMetric;
  value: number; // Percentual (0.5 = 50%), passo (5) ou restante (4)
}

export interface EnemyAttackDef {
  id: string;
  name: string;
  damageType: DamageType;
  baseDamage: number;
  range: number; // 1 = corpo a corpo, 2+ = distância
  actionCost: number;
  bonusDice?: number;
  isArea?: boolean;
  isSpecialOncePerCombat?: boolean;
  statusEffect?: string;
  /** Se definido, o ataque SÓ pode ser usado quando a condição for verdadeira */
  unlockCondition?: ConditionTrigger;
}

export type RuleActionType =
  | 'CHANGE_STANCE'
  | 'ADD_DICE'
  | 'ADD_ACTIONS'
  | 'SET_RESILIENCE'
  | 'SUMMON_MOOKS';

export interface BehaviorRuleDef {
  id: string;
  name: string;
  trigger: ConditionTrigger;
  actionType: RuleActionType;
  numericValue?: number;
  booleanValue?: boolean;
  nextStance?: AIBehaviorStance;
  once: boolean;
}

export interface EnemyBlueprint {
  version: 1;
  id: string;
  name: string;
  tier: EnemyTier;
  maxClockSegments: number;
  dicePool: number;
  baseDamage: number;
  baseStance: AIBehaviorStance;
  flags: EnemyFlags;
  attacks: EnemyAttackDef[];
  rules: BehaviorRuleDef[];
}

export interface RuntimeCustomEnemy {
  state: EnemyState;
  stance: AIBehaviorStance;
  attacks: EnemyAttackDef[];
  rules: BehaviorRuleDef[];
  executedRuleIds: string[];
  usedSpecialAttackIds: string[];
}

/** Avalia se uma condição de Relógio/PV restante está ativa */
export function isTriggerMet(
  enemy: Pick<EnemyState, 'clockSegments' | 'maxClockSegments'>,
  trigger: ConditionTrigger,
): boolean {
  const ratio =
    enemy.maxClockSegments > 0
      ? enemy.clockSegments / enemy.maxClockSegments
      : 0;
  const remaining = Math.max(0, enemy.maxClockSegments - enemy.clockSegments);

  switch (trigger.metric) {
    case 'CLOCK_PERCENT_GTE':
      return ratio >= trigger.value;
    case 'CLOCK_STEP_GTE':
      return enemy.clockSegments >= trigger.value;
    case 'REMAINING_LTE':
      return remaining <= trigger.value;
  }
}

/** Instancia um inimigo pronto para combate a partir do JSON do Editor */
export function instantiateFromBlueprint(
  bp: EnemyBlueprint,
): RuntimeCustomEnemy {
  const state = createEnemy({
    id: bp.id,
    name: bp.name,
    tier: bp.tier,
    maxClockSegments: bp.maxClockSegments,
    dicePool: bp.dicePool,
    baseDamage: bp.baseDamage,
    flags: bp.flags,
    // Desabilita fases genéricas se o usuário definiu regras customizadas
    phaseTriggers: bp.rules.length > 0 ? [] : undefined,
  });

  // Se o criador definiu um relógio customizado (ex: 10), respeita caso o usuário queira override
  if (bp.maxClockSegments >= TIER_SPECS[bp.tier].minClock) {
    state.maxClockSegments = bp.maxClockSegments;
  }

  return {
    state,
    stance: bp.baseStance,
    attacks: [...bp.attacks],
    rules: [...bp.rules],
    executedRuleIds: [],
    usedSpecialAttackIds: [],
  };
}

/** Retorna apenas os ataques desbloqueados e utilizáveis no momento */
export function getAvailableAttacks(
  enemy: RuntimeCustomEnemy,
  remainingActions: number,
  distanceToTarget: number,
): EnemyAttackDef[] {
  return enemy.attacks.filter((atk) => {
    if (atk.actionCost > remainingActions) return false;
    if (atk.range < distanceToTarget) return false;
    if (
      atk.isSpecialOncePerCombat &&
      enemy.usedSpecialAttackIds.includes(atk.id)
    ) {
      return false;
    }
    if (atk.unlockCondition && !isTriggerMet(enemy.state, atk.unlockCondition)) {
      return false;
    }
    return true;
  });
}

/** Aplica regras de comportamento programadas (sem repetir regras `once`) */
export function evaluateCustomBehaviorRules(
  enemy: RuntimeCustomEnemy,
): { updated: RuntimeCustomEnemy; triggeredLogs: string[] } {
  const next: RuntimeCustomEnemy = {
    ...enemy,
    state: { ...enemy.state },
    executedRuleIds: [...enemy.executedRuleIds],
  };
  const triggeredLogs: string[] = [];

  for (const rule of next.rules) {
    if (rule.once && next.executedRuleIds.includes(rule.id)) continue;
    if (!isTriggerMet(next.state, rule.trigger)) continue;

    if (rule.once) next.executedRuleIds.push(rule.id);

    switch (rule.actionType) {
      case 'CHANGE_STANCE':
        if (rule.nextStance) {
          next.stance = rule.nextStance;
          triggeredLogs.push(`${next.state.name}: postura alterada para ${rule.nextStance}.`);
        }
        break;
      case 'ADD_DICE': {
        const bonus = rule.numericValue ?? 1;
        next.state.bonusDiceActive += bonus;
        triggeredLogs.push(`${next.state.name}: ganhou +${bonus}d6 (${rule.name}).`);
        break;
      }
      case 'ADD_ACTIONS': {
        const bonus = rule.numericValue ?? 1;
        next.state.actionsPerTurn += bonus;
        triggeredLogs.push(`${next.state.name}: ganhou +${bonus} ação(ões) (${rule.name}).`);
        break;
      }
      case 'SET_RESILIENCE':
        next.state.resilienceActive = Boolean(rule.booleanValue);
        triggeredLogs.push(
          `${next.state.name}: Resiliência ${next.state.resilienceActive ? 'ativada' : 'desativada'}.`,
        );
        break;
      case 'SUMMON_MOOKS':
        triggeredLogs.push(
          `${next.state.name}: invoca ${rule.numericValue ?? 2} Capanga(s) (${rule.name})!`,
        );
        break;
    }
  }

  return { updated: next, triggeredLogs };
}