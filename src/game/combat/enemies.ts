import {
  TIER_PROFILES,
  type CombatEnemyState,
  type EnemyDefinition,
  type EnemyTier,
} from '@/types/combat';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Resolve o valor de um tier, usando limites e default quando não informado. */
export function resolveTierValue(
  tier: EnemyTier,
  field: 'clock' | 'dicePool',
  value?: number,
): number {
  const range = TIER_PROFILES[tier][field];
  if (value === undefined || Number.isNaN(value)) return range.default;
  return clamp(Math.round(value), range.min, range.max);
}

/** Resilience é removida quando o gatilho de 50% correspondente já disparou. */
export function hasResilience(state: CombatEnemyState): boolean {
  if (!state.flags.resilience) return false;
  return !state.phases.some(
    (phase) =>
      state.activatedPhases.includes(phase.id) &&
      phase.behaviors.some((behavior) => behavior.kind === 'LOSE_RESILIENCE'),
  );
}

/** Cria um estado puro e inicializado a partir de uma definição de inimigo. */
export function createEnemyState(definition: EnemyDefinition): CombatEnemyState {
  const profile = TIER_PROFILES[definition.tier];
  const maxClockSegments = resolveTierValue(
    definition.tier,
    'clock',
    definition.maxClockSegments,
  );
  const dicePool = resolveTierValue(
    definition.tier,
    'dicePool',
    definition.dicePool,
  );

  return {
    id: definition.id,
    name: definition.name,
    tier: definition.tier,
    clockSegments: 0,
    maxClockSegments,
    dicePool,
    baseDamage: definition.baseDamage ?? profile.baseDamage,
    ...(definition.specialBaseDamage !== undefined
      ? { specialBaseDamage: definition.specialBaseDamage }
      : profile.specialBaseDamage !== undefined
        ? { specialBaseDamage: profile.specialBaseDamage }
        : {}),
    actions: definition.actions ?? profile.actions,
    specialsPerCombat: definition.specialsPerCombat ?? profile.specialsPerCombat,
    specialsUsed: 0,
    reactionsPerPlayer:
      definition.reactionsPerPlayer ?? profile.reactionsPerPlayer,
    flags: {
      ...(profile.resilience ? { resilience: true } : {}),
      ...definition.flags,
    },
    phases: definition.phases ?? profile.phases,
    activatedPhases: [],
    bonusDice: 0,
    bonusActions: 0,
    areaAttackUnlocked: false,
    summonedMinions: 0,
    defeated: false,
    ...(definition.spriteKey ? { spriteKey: definition.spriteKey } : {}),
  };
}

/** Cópia rasa segura para estados puros; arrays/objetos são recriados. */
export function cloneEnemyState(state: CombatEnemyState): CombatEnemyState {
  return {
    ...state,
    flags: { ...state.flags },
    phases: state.phases.map((phase) => ({
      ...phase,
      behaviors: phase.behaviors.map((behavior) => ({ ...behavior })),
    })),
    activatedPhases: [...state.activatedPhases],
  };
}

/** Hexágio de amenidade: 0 = intacto, 1 = relógio cheio. */
export function getClockRatio(state: CombatEnemyState): number {
  if (state.maxClockSegments <= 0) return 1;
  return Math.min(1, Math.max(0, state.clockSegments / state.maxClockSegments));
}

/** Sucessos necessários para acertar o inimigo (dificuldade de defesa). */
export function getEnemyDifficulty(state: CombatEnemyState): number {
  return state.tier === 'LENDARIO' ? 2 : 1;
}

/** Dados de ataque do inimigo, incluindo bônus de fase e Joker. */
export function getEnemyAttackDice(
  state: CombatEnemyState,
  bonusDice = 0,
): number {
  return Math.max(1, state.dicePool + state.bonusDice + bonusDice);
}

/** Ações totais do inimigo no turno, incluindo bônus de fase. */
export function getEnemyActions(state: CombatEnemyState): number {
  return Math.max(1, state.actions + state.bonusActions);
}

/** Dano de ataque especial (Lendário usa +5 em vez de +4). */
export function getEnemySpecialDamage(state: CombatEnemyState): number {
  return state.specialBaseDamage ?? state.baseDamage + 1;
}
