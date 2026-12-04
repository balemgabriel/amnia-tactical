/**
 * Tipos puros do sistema de combate do Amnia.
 *
 * Nenhuma destas estruturas depende de Phaser, React ou DOM. Elas são a
 * fronteira entre as regras e a apresentação: cenas e HUD apenas consomem
 * estados/resultados produzidos aqui.
 */

export type EnemyTier = 'MOOK' | 'ROOK' | 'ELITE' | 'LENDARIO';

export type WeakPoint = 'head' | 'wings' | 'tail';

export type DamageType =
  | 'CORTE'
  | 'PERFURANTE'
  | 'CONTUNDENTE'
  | 'FOGO'
  | 'GELO'
  | 'ARCANO';

export interface EnemyFlags {
  /** Reduz o dano final pela metade (mínimo 1 quando há dano a aplicar). */
  resilience?: boolean;
  /** MoS mínimo para penetrar; abaixo disso o ataque ricocheteia. */
  innateArmor?: number;
  /** Dados extras em called shots; exclusivo de ataques de jogadores. */
  weakPoints?: Partial<Record<WeakPoint, number>>;
  /** Transferência de dano para um mook adjacente (hook extensível). */
  soulShield?: boolean;
  /** Dano contundente dobra. */
  bluntWeakness?: boolean;
  /** Verticalidade: pode escalar superfícies com Δh >= 2 (ELITE+ também pode). */
  canClimb?: boolean;
}

export type EnemyPhaseBehavior =
  | { kind: 'LOSE_RESILIENCE' }
  | { kind: 'GAIN_DICE_AND_ACTION'; bonusDice: number; bonusActions: number }
  | { kind: 'UNLOCK_AREA_ATTACK' }
  | { kind: 'SUMMON_MINIONS'; count: number; tier: 'MOOK' | 'ROOK' };

export interface EnemyPhaseTrigger {
  /** Identificador estável; evita disparar o mesmo gatilho duas vezes. */
  id: string;
  /** Proporção do relógio, de 0 a 1 (0.5 = 50%, 0.75 = 75%). */
  threshold: number;
  behaviors: EnemyPhaseBehavior[];
}

export interface TierProfile {
  clock: { min: number; max: number; default: number };
  /** Base fixa por tier: 3 / 5 / 7 / 9. Bônus de fase fica em `bonusDice`. */
  dicePool: { min: number; max: number; default: number };
  baseDamage: number;
  specialBaseDamage?: number;
  actions: number;
  specialsPerCombat: number;
  /** Reações gratuitas por jogador no turno (LENDÁRIO = 1). */
  reactionsPerPlayer: number;
  resilience: boolean;
  phases: EnemyPhaseTrigger[];
}

export const TIER_PROFILES: Record<EnemyTier, TierProfile> = {
  MOOK: {
    clock: { min: 1, max: 1, default: 1 },
    dicePool: { min: 3, max: 3, default: 3 },
    baseDamage: 1,
    actions: 1,
    specialsPerCombat: 0,
    reactionsPerPlayer: 0,
    resilience: false,
    phases: [],
  },
  ROOK: {
    clock: { min: 4, max: 6, default: 5 },
    dicePool: { min: 5, max: 5, default: 5 },
    baseDamage: 2,
    actions: 1,
    specialsPerCombat: 1,
    reactionsPerPlayer: 0,
    resilience: false,
    phases: [],
  },
  ELITE: {
    clock: { min: 8, max: 8, default: 8 },
    dicePool: { min: 7, max: 7, default: 7 },
    baseDamage: 3,
    actions: 2,
    specialsPerCombat: 0,
    reactionsPerPlayer: 0,
    resilience: true,
    phases: [
      {
        id: 'elite-50',
        threshold: 0.5,
        behaviors: [{ kind: 'LOSE_RESILIENCE' }],
      },
    ],
  },
  LENDARIO: {
    clock: { min: 12, max: 16, default: 14 },
    dicePool: { min: 9, max: 9, default: 9 },
    baseDamage: 4,
    specialBaseDamage: 5,
    actions: 2,
    specialsPerCombat: 0,
    reactionsPerPlayer: 1,
    resilience: true,
    phases: [
      {
        id: 'lendario-50',
        threshold: 0.5,
        behaviors: [
          { kind: 'GAIN_DICE_AND_ACTION', bonusDice: 1, bonusActions: 1 },
        ],
      },
      {
        id: 'lendario-75',
        threshold: 0.75,
        behaviors: [
          { kind: 'GAIN_DICE_AND_ACTION', bonusDice: 2, bonusActions: 0 },
          { kind: 'UNLOCK_AREA_ATTACK' },
          { kind: 'SUMMON_MINIONS', count: 2, tier: 'MOOK' },
        ],
      },
    ],
  },
};

export interface EnemyDefinition {
  id: string;
  name: string;
  tier: EnemyTier;
  /** Valores fora do intervalo do tier são clampados pela fábrica. */
  maxClockSegments?: number;
  dicePool?: number;
  baseDamage?: number;
  specialBaseDamage?: number;
  actions?: number;
  specialsPerCombat?: number;
  reactionsPerPlayer?: number;
  flags?: EnemyFlags;
  /** Substitui os gatilhos padrão do tier quando informado. */
  phases?: EnemyPhaseTrigger[];
  /** Chave de textura/sprite usada pela cena Phaser. */
  spriteKey?: string;
}

export interface CombatEnemyState {
  id: string;
  name: string;
  tier: EnemyTier;
  clockSegments: number;
  maxClockSegments: number;
  dicePool: number;
  baseDamage: number;
  specialBaseDamage?: number;
  actions: number;
  specialsPerCombat: number;
  specialsUsed: number;
  reactionsPerPlayer: number;
  flags: EnemyFlags;
  phases: EnemyPhaseTrigger[];
  activatedPhases: string[];
  /** Acumulado por gatilhos de fase. */
  bonusDice: number;
  bonusActions: number;
  areaAttackUnlocked: boolean;
  summonedMinions: number;
  defeated: boolean;
  spriteKey?: string;
}

export interface AttackResolution {
  /** Etapa 1: MoS negativo é erro, sem dano. */
  validAttack: boolean;
  /** Regra especial do MOOK: qualquer MoS >= 1 zera o relógio. */
  mookInstantDefeat: boolean;
  /** Etapa 3: armadura inata ricocheteou o golpe. */
  ricochet: boolean;
  /** Etapa 4. */
  rawDamage: number;
  /** Etapa 5. */
  finalDamage: number;
  /** Etapa 6. */
  segments: number;
  /** Hook de soul shield: dano transferido para um mook adjacente. */
  soulShieldTransfer: { targetId: string; segments: number } | null;
  /** Etapas 7 a 9 são preenchidas por `applyAttackToEnemy`. */
  clockAfter: number;
  triggeredPhaseIds: string[];
  defeated: boolean;
  steps: string[];
}

export interface AttackParams {
  mos: number;
  /** Alias legado; preferir `bonusDamage` (bônus do item somado ao MoS). */
  weaponDamage: number;
  /** Bônus de dano do item/arma somado ao MoS (sem dano base isolado). */
  bonusDamage?: number;
  /** Outros bônus aditivos (buffs, terreno, etc.). */
  bonus?: number;
  damageType: DamageType;
  tier: EnemyTier;
  flags: EnemyFlags;
  /** Resilience efetiva do estado atual do inimigo. */
  resilienceActive: boolean;
  /** Id do mook adjacente calculado pela cena/grid para soul shield. */
  soulShieldTargetId?: string;
  /** Fator padrão: 1 segmento por ponto de dano. */
  segmentsPerDamage?: number;
  /** Conversão customizada de dano para segmentos. */
  damageToSegments?: (damage: number) => number;
}

export interface AttackApplication {
  state: CombatEnemyState;
  resolution: AttackResolution;
}

export type InitiativeActorKind = 'PLAYER' | 'ALLY' | EnemyTier;

export interface InitiativeActor {
  id: string;
  kind: InitiativeActorKind;
  label: string;
  /** Todas as entidades que agem neste bloco (MOOK/ROOK agrupados). */
  entityIds: string[];
  icon?: string;
  spriteKey?: string;
}

export interface InitiativeCard {
  id: string;
  label: string;
  /** Ás = 14, Rei = 13, ..., 2 = 2. Joker usa rank 15. */
  rank: number;
  suit: 'ESPADAS' | 'COPAS' | 'OUROS' | 'PAUS' | 'JOKER';
  joker: boolean;
}

export interface InitiativeEntry {
  id: string;
  actor: InitiativeActor;
  card: InitiativeCard;
  /** Joker pode agir a qualquer momento. */
  flexible: boolean;
  /** +1d6 no turno quando a carta é Joker. */
  bonusDice: number;
}

export interface InitiativeTurn {
  entries: InitiativeEntry[];
  activeId: string;
  round: number;
}
