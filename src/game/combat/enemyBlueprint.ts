import { createEnemyState } from '@/game/combat/enemies';
import { TIER_PROFILES } from '@/types/combat';
import type { EnemyLootEntry } from '@/types/items';
import type {
  CombatEnemyState,
  DamageType,
  EnemyFlags,
  EnemyTier,
} from '@/types/combat';

export type AIBehaviorStance =
  | 'AGRESSIVO'
  | 'TATICO_DISTANCIA'
  | 'DEFENSIVO'
  | 'FRENETICO';

export type TriggerMetric = 'CLOCK_PERCENT_GTE' | 'CLOCK_STEP_GTE' | 'REMAINING_LTE';

export interface ConditionTrigger {
  metric: TriggerMetric;
  /** Percentual (0.5 = 50%), passo (5) ou restante (4), conforme a métrica. */
  value: number;
}

export interface EnemyAttackDef {
  id: string;
  name: string;
  damageType: DamageType;
  baseDamage: number;
  range: number; // 1 = corpo a corpo
  actionCost: number;
  bonusDice?: number;
  isArea?: boolean;
  isSpecialOncePerCombat?: boolean;
  statusEffect?: string;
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
  lootPool?: EnemyLootEntry[];
}

export interface RuntimeCustomEnemy {
  state: CombatEnemyState;
  stance: AIBehaviorStance;
  attacks: EnemyAttackDef[];
  rules: BehaviorRuleDef[];
  executedRuleIds: string[];
  usedSpecialAttackIds: string[];
}

export function isTriggerMet(
  enemy: Pick<CombatEnemyState, 'clockSegments' | 'maxClockSegments'>,
  trigger: ConditionTrigger,
): boolean {
  const ratio = enemy.maxClockSegments > 0 ? enemy.clockSegments / enemy.maxClockSegments : 0;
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

export function instantiateFromBlueprint(bp: EnemyBlueprint): RuntimeCustomEnemy {
  const state = createEnemyState({
    id: bp.id,
    name: bp.name,
    tier: bp.tier,
    maxClockSegments: bp.maxClockSegments,
    dicePool: bp.dicePool,
    baseDamage: bp.baseDamage,
    flags: bp.flags,
    // Desabilita fases genéricas quando há regras customizadas.
    phases: bp.rules.length > 0 ? [] : undefined,
  });

  const minClock = TIER_PROFILES[bp.tier].clock.min;
  if (bp.maxClockSegments >= minClock) {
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

export function getAvailableAttacks(
  enemy: RuntimeCustomEnemy,
  remainingActions: number,
  distanceToTarget: number,
): EnemyAttackDef[] {
  return enemy.attacks.filter((atk) => {
    if (atk.actionCost > remainingActions) return false;
    if (atk.range < distanceToTarget) return false;
    if (atk.isSpecialOncePerCombat && enemy.usedSpecialAttackIds.includes(atk.id)) return false;
    if (atk.unlockCondition && !isTriggerMet(enemy.state, atk.unlockCondition)) return false;
    return true;
  });
}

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
        next.state.bonusDice = (next.state.bonusDice ?? 0) + bonus;
        triggeredLogs.push(`${next.state.name}: ganhou +${bonus}d6 (${rule.name}).`);
        break;
      }
      case 'ADD_ACTIONS': {
        const bonus = rule.numericValue ?? 1;
        next.state.bonusActions = (next.state.bonusActions ?? 0) + bonus;
        triggeredLogs.push(`${next.state.name}: ganhou +${bonus} ação(ões) (${rule.name}).`);
        break;
      }
      case 'SET_RESILIENCE':
        next.state.flags = { ...next.state.flags, resilience: Boolean(rule.booleanValue) };
        triggeredLogs.push(`${next.state.name}: Resiliência ${next.state.flags.resilience ? 'ativada' : 'desativada'}.`);
        break;
      case 'SUMMON_MOOKS':
        triggeredLogs.push(`${next.state.name}: invoca ${rule.numericValue ?? 2} capanga(s) (${rule.name})!`);
        break;
    }
  }

  return { updated: next, triggeredLogs };
}

export function createDefaultBlueprint(): EnemyBlueprint {
  const tier: EnemyTier = 'ELITE';
  const spec = TIER_PROFILES[tier];
  return {
    version: 1,
    id: 'inimigo-custom-1',
    name: 'Guardião das Cinzas',
    tier,
    maxClockSegments: spec.clock.default,
    dicePool: spec.dicePool.default,
    baseDamage: spec.baseDamage,
    baseStance: 'AGRESSIVO',
    flags: {
      resilience: spec.resilience,
      innateArmor: 0,
      bluntWeakness: false,
      soulShield: false,
      weakPoints: { head: 1 },
    },
    attacks: [
      { id: 'atk-basico', name: 'Golpe de Alabarda', damageType: 'CORTE', baseDamage: spec.baseDamage, range: 1, actionCost: 1 },
      { id: 'atk-furia', name: 'Erupção Desesperada', damageType: 'ARCANO', baseDamage: spec.baseDamage + 2, range: 2, actionCost: 1, bonusDice: 2, isArea: true, unlockCondition: { metric: 'REMAINING_LTE', value: 4 } },
    ],
    rules: [
      { id: 'rule-1', name: 'Frenesi abaixo da metade', trigger: { metric: 'CLOCK_PERCENT_GTE', value: 0.5 }, actionType: 'ADD_DICE', numericValue: 1, once: true },
    ],
    lootPool: [],
  };
}
