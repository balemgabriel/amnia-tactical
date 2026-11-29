import * as Phaser from 'phaser';

import {
  getRunePmCost,
  getRuneSetPmCost,
  getRunaLevels,
  getRunaSlug,
  getSelectedRuneLevel,
  MAX_UNLOCKED_RUNE_LEVEL,
  resolveRunaEntry,
  RUNAS_DATABASE,
  type EfeitoMagia,
  type Runa,
} from '@/data/runas';
import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';
import { EXAMPLE_ENEMIES } from '@/data/enemies';
import { getShopItem } from '@/data/shop';
import { TEXTURE_KEYS } from '@/game/assets';
import {
  formatClassAbilityCost,
  getClassAbilityRule,
  type ClassAbilityRule,
} from '@/game/classAbilities';
import {
  availableEnemySecrets,
  describeEnemySecret,
  nextEnemySecret,
} from '@/game/combat/analysis';
import {
  getManeuverRule,
  type ManeuverEffect,
  type ManeuverRule,
} from '@/game/combat/maneuvers';
import {
  applyManeuverStatuses,
  clearTurnStatuses,
} from '@/game/combat/statusEffects';
import {
  applyAttackToEnemy,
  cloneEnemyState,
  createEnemyState,
  dealInitiative,
  defenseDisplay,
  getEnemyAttackDice,
  getEnemyActions,
  getEnemyDifficulty,
  getInitiativeBonusDice,
  hasResilience,
  isPlayerEntry,
  weakPointBonusDice,
} from '@/game/combat';
import {
  classifyRollTier,
  computeDamageFromMoS,
  getDiceSuccesses,
  getRepeatPenaltyDice,
  rollDicePool,
} from '@/game/dice';
import {
  DEFAULT_PLAYER_STATS,
  PLAYTEST_RUNA_IDS,
} from '@/game/defaultLoadout';
import {
  PERFECTIONIST_IMPETUS,
  countFailedDice,
  gainImpetus,
  impetusGainReason,
  rerollFailedDice,
  spendImpetus,
} from '@/game/impetus';
import {
  calculateParabolicArc,
  getJumpContestDice,
  planJump,
  PRONE_CONDITION,
  resolveJumpContest,
  type JumpPlan,
} from '@/game/jump';
import {
  appliesDebuff,
  isProjectileSpell,
  isSelfCast,
  spellComplexity,
} from '@/game/magicRules';
import {
  describeRangedPenalty,
  effectivePrecisionDice,
  getEquippedRangedAttack,
  rangedPenaltyDice,
  RANGED_ATTACK_RANGE_TILES,
  type RangedAttackKind,
} from '@/game/rangedRules';
import {
  applyMagicEffects,
  getMagicLevelBonus,
  getMagicRangeTiles,
} from '@/game/magicEffects';
import { applyRestAction } from '@/game/rest';
import {
  HEIGHT_STEP_PX,
  MAX_TILE_HEIGHT,
  PILLAR_SCALE_PER_LEVEL,
  getAthleticsDice,
  heightLabel,
  planVerticalMove,
  resolveVerticalPlan,
  tileSurfaceYOffsetPx,
  type VerticalPlan,
} from '@/game/verticality';
import type {
  ImportedAbilitySummary,
  ImportedCharacterLoadout,
  ImportedSpellSummary,
} from '@/types/characterImport';
import {
  GRID_SIZE,
  chebyshevDistance,
  gridToIso,
  type IsoOrigin,
  isoToGrid,
  isMeleeAdjacent,
  manhattanDistance,
  posKey,
  TILE_HEIGHT,
  TILE_WIDTH,
} from '@/game/isoMath';
import {
  createEmptyGrid,
  findPath,
  getFreeAdjacentTiles,
  getReachableTiles,
  type GridObstacles,
} from '@/game/pathfinding';
import type {
  ActionMode,
  BoardContextTarget,
  ClassAbilityView,
  CombatLogEntry,
  CompanionSummary,
  EnemySecretKind,
  DiceRollDecision,
  DiceRollDisplay,
  DiceRollResult,
  EnemyStats,
  GameUIState,
  GridPos,
  PartyMemberSummary,
  PendingReaction,
  PlayerStats,
  ReactionOption,
  ReactionTrigger,
  ReactionType,
  TurnPhase,
} from '@/types/game';
import type {
  AttackParams,
  CombatEnemyState,
  InitiativeEntry,
  WeakPoint,
} from '@/types/combat';
import type { CompanionDefinition } from '@/types/shop';
import { MAX_COMPANIONS } from '@/types/shop';

const ENEMY_CLOCK_MAX = 8;

/** Obstáculo do tabuleiro com altura (Z) e superfície escalável. */
interface ObstacleTile extends GridPos {
  height: number;
  climbable: boolean;
}

const INITIAL_OBSTACLES: ObstacleTile[] = [
  { col: 3, row: 3, height: 1, climbable: false },
  { col: 3, row: 4, height: 2, climbable: false },
  { col: 4, row: 6, height: 1, climbable: false },
  { col: 6, row: 2, height: 3, climbable: true },
  { col: 6, row: 5, height: 2, climbable: true },
  { col: 7, row: 5, height: 1, climbable: false },
];

interface PlayerEntity {
  pos: GridPos;
  stats: PlayerStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  /** Sombra no chão: permanece na posição 2D enquanto o sprite sobe. */
  shadow: Phaser.GameObjects.Ellipse;
  /** Altura atual (Z); 0 = chão. */
  elevation: number;
}

interface EnemyEntity {
  pos: GridPos;
  stats: EnemyStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  attacksThisTurn: number;
  flankedThisTurn: boolean;
}

/** Aliado comprado na loja; age sozinho na própria carta de iniciativa. */
interface CompanionEntity {
  definition: CompanionDefinition;
  pos: GridPos;
  stats: {
    pv: number;
    maxPv: number;
    pa: number;
    maxPa: number;
    conditions: string[];
  };
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  attacksThisTurn: number;
}

interface PendingReactionContext {
  id: number;
  trigger: ReactionTrigger;
  attacker: EnemyEntity;
  attackerRoll: DiceRollResult | null;
  potentialDamage: number;
  /** Movimento do inimigo que fica suspenso enquanto o jogador reage. */
  pendingMove?: GridPos[];
  options: ReactionOption[];
}

/** Conjuração montada no HUD: runa isolada ou magia com várias runas. */
interface ActiveCast {
  abilityId: string;
  label: string;
  /** IDs originais da ficha; a identidade da runa é o slug, sem o nível. */
  runaIds: string[];
  /** Entradas reais do catálogo no nível escolhido (1-5 por enquanto). */
  runes: Runa[];
  /** Custo já calculado: soma das entradas escolhidas, sem somar PM investido. */
  totalPmCost: number;
  primaryRuna: Runa;
}

/**
 * Teste do jogador que ainda não foi resolvido: o overlay fica parado até
 * `confirmDiceRoll()`. Re-rolagens apenas trocam `roll`; `commit` roda uma vez.
 */
interface PendingPlayerRollContext {
  id: number;
  label: string;
  tone: CombatLogEntry['tone'];
  attackerName: string;
  defenderName: string;
  rollParams: {
    baseDice: number;
    difficulty: number;
    repeatPenalty?: number;
    exhaustedPenalty?: number;
  };
  roll: DiceRollResult;
  defenderRoll: DiceRollResult | null;
  /** Meta de sucessos do alvo, exibida quando não há rolagem de defesa. */
  defenderDifficulty?: number;
  rerollsUsed: number;
  lastRerolledIndices: number[];
  /** Teste de magia: ativa a re-rolagem grátis de CAR (1x/rodada). */
  magicTest?: boolean;
  /** Texto preview do resultado, sem aplicar efeitos. */
  describe: (roll: DiceRollResult) => { result: string; tone?: CombatLogEntry['tone'] };
  /** Aplica os efeitos e logs uma única vez, no comando de confirmação. */
  commit: (roll: DiceRollResult) => void;
}

export class TacticalScene extends Phaser.Scene {
  private origin: IsoOrigin = { x: 430, y: 120 };
  private blocked = createEmptyGrid();
  private obstacles = new Map<string, ObstacleTile>();

  private tileSprites: Phaser.GameObjects.Image[] = [];
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;

  private player!: PlayerEntity;
  private enemies: EnemyEntity[] = [];
  private companions: CompanionEntity[] = [];
  private selectedCompanionId: string | null = null;

  private availableRunas: Runa[] = [];
  private selectedRunaId: string = PLAYTEST_RUNA_IDS[0];
  private availableSpells: ImportedSpellSummary[] = [];
  private sheetAbilities: ImportedAbilitySummary[] = [];
  /** `rune:<id>` ou `spell:<id>`; null fecha o card de conjuração. */
  private activeAbilityId: string | null = null;
  /** PM planejados por runa; só são debitados no clique no alvo. */
  /** Nível escolhido por slug de runa; o PM só é debitado na conjuração. */
  private runeLevels: Record<string, number> = {};
  /** Configurações derivadas da ficha; playtest usa valores conservadores. */
  private movementTilesPerPa = 1;
  private suppressionRecovery = 2 + DEFAULT_PLAYER_STATS.magicBonus;
  /** Dados exibidos no HUD; ficam parados até o jogador confirmar. */
  private diceRoll: DiceRollDisplay | null = null;
  private diceRollSeq = 0;
  /** Teste do jogador aguardando decisão (re-rolar com Ímpeto ou confirmar). */
  private pendingPlayerRoll: PendingPlayerRollContext | null = null;
  /** Atributo-chave CAR: 1 re-rolagem grátis em teste de magia por rodada. */
  private carMagicRerollAvailable = true;
  /** Loadout já validado/mapeado fora da cena; null = playtest padrão. */
  private importedLoadout: ImportedCharacterLoadout | null = null;
  /** Habilidade central escolhida na ficha: uma ação com efeito no combate. */
  private classAbilityId: string | null = null;
  private classAbilityRule: ClassAbilityRule | null = null;
  private classAbilityUsedThisCombat = false;
  private classAbilityUsedThisRound = false;

  private phase: TurnPhase = 'PLAYER_TURN';
  private turnNumber = 1;
  private actionMode: ActionMode = 'MOVE';
  private actionCounts: Record<ActionMode, number> = {
    MOVE: 0,
    BASIC_ATTACK: 0,
    RUNA: 0,
    JUMP: 0,
  };

  private enemyClock = 0;
  private clockBonusPA = 0;
  private enemyTurnQueue: string[] = [];
  /** Iniciativa agrupada: uma carta por bloco de tier e uma por jogador. */
  private initiativeEntries: InitiativeEntry[] = [];
  private activeInitiativeId: string | null = null;
  private initiativeRound = 1;
  /** Called shot ativo; o bônus só vale contra inimigo com esse ponto fraco. */
  private calledShot: WeakPoint | null = null;
  private pendingReactionCtx: PendingReactionContext | null = null;
  /** Reação grátis: uma por turno, renovada quando o jogador volta a agir. */
  private reactionAvailable = true;
  private reactionSeq = 0;

  private hoveredTile: GridPos | null = null;
  private reachableTiles = new Map<string, number>();
  /** Card do botão direito; posição em proporção do canvas para o HUD. */
  private contextTarget: BoardContextTarget | null = null;
  /** Informações secretas já reveladas por "Analisar criatura". */
  private revealedSecrets = new Map<string, EnemySecretKind[]>();

  private logs: CombatLogEntry[] = [];
  private logCounter = 1;
  private isDestroyed = false;

  private onStateChange?: (state: GameUIState) => void;

  constructor(onStateChange?: (state: GameUIState) => void) {
    super('TacticalScene');
    this.onStateChange = onStateChange;
  }

  private isOvercharged(): boolean {
    return this.player.stats.arcaneHeat > this.player.stats.arcaneLimit;
  }

  /** Esconder termina no primeiro ataque do jogador. */
  private breakHidden() {
    if (!this.player.stats.classHidden) return;
    this.player.stats.classHidden = false;
    this.player.stats.classEnemyDifficulty = 0;
    this.addLog('Esconder terminou: você foi revelado ao atacar.', 'player');
  }

  /** Bônus da habilidade central duram até o próximo turno do jogador. */
  private freshClassBuffs(): Partial<PlayerStats> {
    return {
      classAttackDice: 0,
      classMagicDice: 0,
      classDamage: 0,
      classDefenseDice: 0,
      classSaveDc: 0,
      classDamageTaken: 0,
      classMarkedEnemyId: null,
      classMarkedDice: 0,
      classImmuneToDamage: false,
      classHidden: false,
      classEnemyDifficulty: 0,
      heroicJumpAttackDice: 0,
    };
  }

  private clearClassBuffs() {
    Object.assign(this.player.stats, this.freshClassBuffs());
  }

  private get isRollPending(): boolean {
    return this.pendingPlayerRoll !== null;
  }

  create() {
    this.isDestroyed = false;
    this.origin = { x: this.scale.width / 2, y: 120 };
    // O botão direito abre o card do HUD em vez do menu nativo do navegador.
    this.input.mouse?.disableContextMenu();

    this.highlightGraphics = this.add.graphics().setDepth(4);
    this.pathGraphics = this.add.graphics().setDepth(5);

    this.setupBoard();
    if (this.importedLoadout) this.logImportedLoadout(this.importedLoadout);
    this.registerInput();

    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.isDestroyed = true;
    });
  }

  // =========================================================================
  // Setup & Reset
  // =========================================================================

  private setupBoard() {
    const runaIds = this.importedLoadout?.runaIds ?? PLAYTEST_RUNA_IDS;
    this.availableRunas = runaIds
      .map((id) => RUNAS_DATABASE.find((runa) => runa.id === id))
      .filter((runa): runa is Runa => Boolean(runa));
    this.selectedRunaId = this.availableRunas[0]?.id ?? '';
    this.availableSpells = this.importedLoadout?.spells ?? [];
    this.sheetAbilities = this.importedLoadout?.abilities ?? [];
    this.classAbilityId = this.importedLoadout?.metadata.classAbilityId ?? null;
    this.classAbilityRule = getClassAbilityRule(
      this.classAbilityId,
      this.importedLoadout?.metadata.classId,
    );
    this.classAbilityUsedThisCombat = false;
    this.classAbilityUsedThisRound = false;
    // Deslocamento sempre derivado de DES: 1 PA cobre até 1 + DES espaços.
    this.movementTilesPerPa = Math.max(
      1,
      Math.min(8, 1 + (this.importedLoadout?.stats.destreza ?? DEFAULT_PLAYER_STATS.destreza)),
    );
    this.suppressionRecovery =
      this.importedLoadout?.suppressionRecovery ??
      2 + DEFAULT_PLAYER_STATS.magicBonus;
    this.activeAbilityId = null;
    this.runeLevels = {};
    this.diceRoll = null;
    this.pendingPlayerRoll = null;
    this.carMagicRerollAvailable = true;

    this.blocked = createEmptyGrid();
    this.obstacles = new Map(
      INITIAL_OBSTACLES.map((obstacle) => [posKey(obstacle), obstacle]),
    );
    for (const obs of INITIAL_OBSTACLES) {
      this.blocked[obs.row][obs.col] = true;
    }

    for (const tile of this.tileSprites) tile.destroy();
    this.tileSprites = [];

    this.player?.sprite.destroy();
    this.player?.hpBar.destroy();
    this.player?.shadow.destroy();
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBar.destroy();
    }
    this.enemies = [];
    for (const companion of this.companions) {
      companion.sprite.destroy();
      companion.hpBar.destroy();
    }
    this.companions = [];
    this.selectedCompanionId = null;

    this.renderTileSprites();

    this.phase = 'PLAYER_TURN';
    this.turnNumber = 1;
    this.actionMode = 'MOVE';
    this.resetActionCounts();
    this.enemyClock = 0;
    this.clockBonusPA = 0;
    this.enemyTurnQueue = [];
    this.initiativeRound = 1;
    this.turnNumber = 1;
    this.activeInitiativeId = null;
    this.calledShot = null;
    this.pendingReactionCtx = null;
    this.reactionAvailable = true;
    this.reactionSeq = 0;
    this.hoveredTile = null;
    this.contextTarget = null;
    this.revealedSecrets.clear();
    this.logs = [];

    const baseStats = this.importedLoadout?.stats ?? DEFAULT_PLAYER_STATS;
    this.player = this.createPlayerEntity({ col: 1, row: 8 }, {
      ...baseStats,
      pv: baseStats.maxPv,
      pm: baseStats.maxPm,
      pa: baseStats.maxPa,
      arcaneHeat: 0,
      magicLocked: false,
      exhausted: false,
      forcaBuffDice: 0,
      pd: baseStats.pd ?? 6,
      maxPd: baseStats.maxPd ?? 6,
      restBonuses: baseStats.restBonuses ?? {},
      minorActionsLeft: 2,
      conditions: [],
      freeRerolls: 0,
      autoSuccesses: 0,
      ...this.freshClassBuffs(),
    });

    const companionDefs = (this.importedLoadout?.shop?.companions ?? []).slice(
      0,
      MAX_COMPANIONS,
    );
    const companionSpawns = [
      { col: 0, row: 8 },
      { col: 2, row: 8 },
    ];
    this.companions = companionDefs
      .filter((definition) => definition && definition.id)
      .map((definition, index) =>
        this.createCompanionEntity(companionSpawns[index], definition),
      );
    if (this.companions.length > 0) {
      this.selectedCompanionId = this.companions[0].definition.id;
      this.addLog(
        `Companheiros contratados: ${this.companions.map((c) => c.definition.name).join(', ')} (${this.companions.length}/${MAX_COMPANIONS}).`,
        'player',
      );
    }

    const enemySpawns = [
      { definition: EXAMPLE_ENEMIES[0], pos: { col: 4, row: 5 } },
      { definition: EXAMPLE_ENEMIES[1], pos: { col: 6, row: 6 } },
      { definition: EXAMPLE_ENEMIES[2], pos: { col: 8, row: 1 } },
      { definition: EXAMPLE_ENEMIES[3], pos: { col: 1, row: 2 } },
    ];
    this.enemies = enemySpawns.map(({ definition, pos }) => {
      const state = createEnemyState(definition);
      return this.createEnemyEntity(
        pos,
        this.toEnemyStats(state),
        state.spriteKey ?? TEXTURE_KEYS.CAPANGA,
      );
    });

    this.dealInitiativeForRound();

    this.addLog(
      this.importedLoadout
        ? `Combate iniciado! Mover: 1 PA = até ${this.movementTilesPerPa} espaços (1 + DES). Repita Mover sem penalidade.`
        : `Playtest iniciado! Mover: 1 PA = até ${this.movementTilesPerPa} espaços (1 + DES). Repita Mover sem penalidade.`,
      'info',
    );
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  public resetBattle() {
    this.tweens.killAll();
    this.setupBoard();
  }

  /** Loadout escolhido no menu, aplicado quando a cena for criada. */
  public setInitialLoadout(loadout: ImportedCharacterLoadout | null) {
    this.importedLoadout = loadout;
  }

  private logImportedLoadout(loadout: ImportedCharacterLoadout) {
    this.addLog(
      `Ficha importada: ${loadout.stats.name} • ${loadout.runaIds.length} runa(s) • ` +
        `${loadout.stats.maxPv} PV / ${loadout.stats.maxPm} PM / ` +
        `${loadout.stats.arcaneLimit} Limiar / ${loadout.stats.maxPa} PA.`,
      'player',
    );
    for (const warning of loadout.warnings) {
      this.addLog(`Aviso da importação: ${warning}`, 'error');
    }
  }

  /** Aplica um loadout já validado/mapeado e reinicia a cena com ele. */
  public applyImportedCharacter(loadout: ImportedCharacterLoadout) {
    this.tweens.killAll();
    this.importedLoadout = loadout;
    this.setupBoard();
    this.logImportedLoadout(loadout);
    this.emitUIState();
  }

  private renderTileSprites() {
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const iso = gridToIso(col, row, this.origin);
        const floorKey =
          (col + row) % 2 === 0
            ? TEXTURE_KEYS.TILE_FLOOR
            : TEXTURE_KEYS.TILE_FLOOR_ALT;

        const floor = this.add
          .image(iso.x, iso.y, floorKey)
          .setOrigin(0.5, 0.4)
          .setDepth(1);
        this.tileSprites.push(floor);

        if (this.blocked[row][col]) {
          const obstacle = this.obstacles.get(posKey({ col, row }));
          const height = obstacle?.height ?? 1;
          const tint = obstacle?.climbable
            ? 0x86efac
            : height === 1
              ? 0xfbbf24
              : height === 2
                ? 0x38bdf8
                : 0xa78bfa;
          const pillar = this.add
            .image(iso.x, iso.y - (height - 1) * HEIGHT_STEP_PX, TEXTURE_KEYS.TILE_PILLAR)
            .setOrigin(0.5, 0.75)
            .setDepth(10 + col + row)
            .setScale(1, 1 + (height - 1) * PILLAR_SCALE_PER_LEVEL)
            .setTint(tint);
          this.tileSprites.push(pillar);
        }
      }
    }
  }

  private createPlayerEntity(pos: GridPos, stats: PlayerStats): PlayerEntity {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const shadow = this.add
      .ellipse(iso.x, iso.y, 28, 11, 0x020617, 0.42)
      .setDepth(2);
    const sprite = this.add
      .image(iso.x, iso.y, TEXTURE_KEYS.HERO)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + pos.col + pos.row);

    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, stats.pv, stats.maxPv);

    return { pos: { ...pos }, stats, sprite, hpBar, shadow, elevation: 0 };
  }

  /** Altura efetiva do jogador (Z); 0 significa chão. */
  private getPlayerHeight(): number {
    return this.player?.elevation ?? 0;
  }

  /** Equivale a `canReach(target)` do documento: null quando não há ação possível. */
  private canReachObstacle(obstacle: ObstacleTile): boolean {
    return planVerticalMove(this.getPlayerHeight(), obstacle.height, obstacle) !== null;
  }

  /** Aplica segmentos diretos (queimadura, soul shield) ao relógio do inimigo. */
  private applySegmentsToEnemy(enemy: EnemyEntity, segments: number, label: string) {
    if (segments <= 0 || enemy.stats.defeated) return;
    const next = cloneEnemyState(enemy.stats as CombatEnemyState);
    next.clockSegments = Math.min(
      next.maxClockSegments,
      next.clockSegments + segments,
    );
    next.defeated = next.clockSegments >= next.maxClockSegments;
    this.syncEnemyEntity(enemy, next);
    this.addLog(
      `${label}: +${segments} segmento(s) em ${enemy.stats.name} (${next.clockSegments}/${next.maxClockSegments}).`,
      'arcane',
    );
    if (next.defeated) {
      enemy.sprite.setVisible(false);
      enemy.hpBar.setVisible(false);
      this.addLog(`${enemy.stats.name} derrotado!`, 'info');
    }
  }

  /** Hook de adjacência para Soul Shield; a cena fornece o grid ao pipeline. */
  private findAdjacentMookId(target: EnemyEntity): string | undefined {
    return this.getAliveEnemies().find(
      (enemy) =>
        enemy.stats.id !== target.stats.id &&
        enemy.stats.tier === 'MOOK' &&
        isMeleeAdjacent(enemy.pos, target.pos),
    )?.stats.id;
  }

  /** Converte o estado puro de relógio na projeção usada pelo Phaser/HUD. */
  private toEnemyStats(
    state: CombatEnemyState,
    previous?: EnemyStats,
  ): EnemyStats {
    const actions = getEnemyActions(state);
    return {
      ...state,
      pv: Math.max(0, state.maxClockSegments - state.clockSegments),
      maxPv: state.maxClockSegments,
      pa: actions,
      maxPa: actions,
      difficulty: getEnemyDifficulty(state),
      attackDice: getEnemyAttackDice(state),
      // Condições e RD vivem na projeção (o estado puro só guarda o relógio).
      burningTurns: previous?.burningTurns ?? 0,
      numbedPA: previous?.numbedPA ?? 0,
      rd: previous?.rd ?? 0,
      maneuverAttackPenalty: previous?.maneuverAttackPenalty ?? 0,
      exposedDice: previous?.exposedDice ?? 0,
      slowedPA: previous?.slowedPA ?? 0,
      prone: previous?.prone ?? false,
      staggered: previous?.staggered ?? false,
      grappledBy: previous?.grappledBy ?? null,
      restrained: previous?.restrained ?? false,
      charmed: previous?.charmed ?? false,
      disarmed: previous?.disarmed ?? false,
      conditions: previous?.conditions ?? [],
      magicPenaltyDice: previous?.magicPenaltyDice ?? 0,
    };
  }

  /** Reescreve a projeção depois de uma mudança no estado puro. */
  private syncEnemyEntity(enemy: EnemyEntity, state: CombatEnemyState) {
    enemy.stats = this.toEnemyStats(state, enemy.stats);
    const iso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
    this.updateHpBar(
      enemy.hpBar,
      iso.x,
      iso.y,
      enemy.stats.pv,
      enemy.stats.maxPv,
    );
  }

  private createEnemyEntity(
    pos: GridPos,
    stats: EnemyStats,
    textureKey: string,
  ): EnemyEntity {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const sprite = this.add
      .image(iso.x, iso.y, textureKey)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + pos.col + pos.row);

    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, stats.pv, stats.maxPv);

    return {
      pos: { ...pos },
      stats,
      sprite,
      hpBar,
      attacksThisTurn: 0,
      flankedThisTurn: false,
    };
  }

  private createCompanionEntity(
    pos: GridPos,
    definition: CompanionDefinition,
  ): CompanionEntity {
    const safePos = this.blocked[pos.row]?.[pos.col] ? { col: 0, row: 9 } : pos;
    const iso = gridToIso(safePos.col, safePos.row, this.origin);
    const sprite = this.add
      .image(iso.x, iso.y, TEXTURE_KEYS.ALLY)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + safePos.col + safePos.row);
    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, definition.pv, definition.pv);

    return {
      definition,
      pos: { ...safePos },
      stats: {
        pv: definition.pv,
        maxPv: definition.pv,
        pa: 1,
        maxPa: 1,
        conditions: [],
      },
      sprite,
      hpBar,
      attacksThisTurn: 0,
    };
  }

  private updateHpBar(
    bar: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    pv: number,
    maxPv: number,
  ) {
    const ratio = Phaser.Math.Clamp(pv / maxPv, 0, 1);
    const w = 34;
    const h = 4;
    bar.clear();
    bar.fillStyle(0x020617, 0.9);
    bar.fillRect(x - w / 2 - 1, y - 48, w + 2, h + 2);
    bar.fillStyle(ratio > 0.35 ? 0x22c55e : 0xef4444, 1);
    bar.fillRect(x - w / 2, y - 47, w * ratio, heightOrMin(h));
  }

  // =========================================================================
  // Comandos da UI
  // =========================================================================

  public setActionMode(mode: ActionMode) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    this.actionMode = mode;
    if (mode !== 'RUNA') {
      this.activeAbilityId = null;
      this.runeLevels = {};
    }
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Compatibilidade: selecionar runa também abre o card de investimento. */
  public selectRuna(runaId: string) {
    this.selectAbility(`rune:${runaId}`);
  }

  /** Seleciona `rune:<id>`, `spell:<id>` ou `mode:<ActionMode>`. */
  public selectAbility(abilityId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    if (abilityId.startsWith('mode:')) {
      const mode = abilityId.slice(5) as ActionMode;
      if (!['MOVE', 'BASIC_ATTACK', 'RUNA', 'JUMP'].includes(mode)) {
        return;
      }
      this.activeAbilityId = null;
      this.runeLevels = {};
      this.actionMode = mode;
      this.redrawOverlays();
      this.emitUIState();
      return;
    }

    if (abilityId.startsWith('rune:')) {
      const runaId = abilityId.slice(5);
      if (!this.availableRunas.some((runa) => runa.id === runaId)) {
        this.addLog(`Runa "${runaId}" não está disponível nesta ficha.`, 'error');
        this.emitUIState();
        return;
      }
      this.selectedRunaId = runaId;
      this.activeAbilityId = abilityId;
      this.actionMode = 'RUNA';
    } else if (abilityId.startsWith('spell:')) {
      const spell = this.availableSpells.find(
        (entry) => entry.id === abilityId.slice(6),
      );
      if (!spell || spell.runaIds.length === 0) {
        this.addLog('Essa magia não tem runas reconhecidas no Tactical.', 'error');
        this.emitUIState();
        return;
      }
      this.activeAbilityId = abilityId;
      this.selectedRunaId = spell.runaIds[0];
      this.actionMode = 'RUNA';
    } else {
      return;
    }

    this.redrawOverlays();
    this.emitUIState();
  }

  /**
   * Escolhe o nível da runa dentro da escada publicada. Níveis 6-7 continuam
   * travados; o custo final é recalculado pela entrada resolvida, sem somar PM
   * investido duas vezes.
   */
  public setRuneLevel(runaId: string, level: number) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const cast = this.getActiveCast();
    const slug = getRunaSlug(runaId);
    if (!cast || !cast.runaIds.some((id) => getRunaSlug(id) === slug)) return;

    const wanted = Math.round(level);
    const available = getRunaLevels(runaId).filter(
      (value) => value <= MAX_UNLOCKED_RUNE_LEVEL,
    );
    if (!available.includes(wanted)) return;

    const chosenRune = resolveRunaEntry(runaId, wanted);
    if (!chosenRune) return;
    const otherCost = cast.runes
      .filter((rune) => getRunaSlug(rune.id) !== slug)
      .reduce((sum, rune) => sum + getRunePmCost(rune), 0);
    if (otherCost + getRunePmCost(chosenRune) > this.player.stats.pm) return;

    this.runeLevels[slug] = wanted;
    this.emitUIState();
  }

  public clearAbility() {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    this.activeAbilityId = null;
    this.runeLevels = {};
    if (this.actionMode === 'RUNA') this.actionMode = 'MOVE';
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Resolve as entradas do catálogo no nível escolhido para cada runa da magia. */
  private resolveCastRunes(runaIds: string[]): Runa[] {
    return runaIds
      .map((id) => {
        const level = getSelectedRuneLevel(id, this.runeLevels);
        return resolveRunaEntry(id, level);
      })
      .filter((runa): runa is Runa => Boolean(runa));
  }

  private buildActiveCast(
    abilityId: string,
    label: string,
    runaIds: string[],
  ): ActiveCast | null {
    const runes = this.resolveCastRunes(runaIds);
    const primaryRuna = runes[0];
    if (!primaryRuna) return null;
    return {
      abilityId,
      label,
      runaIds,
      runes,
      totalPmCost: getRuneSetPmCost(runaIds, this.runeLevels),
      primaryRuna,
    };
  }

  private getActiveCast(): ActiveCast | null {
    const fallback =
      this.actionMode === 'RUNA' && this.selectedRunaId
        ? `rune:${this.selectedRunaId}`
        : null;
    const abilityId = this.activeAbilityId ?? fallback;
    if (!abilityId) return null;

    if (abilityId.startsWith('spell:')) {
      const spell = this.availableSpells.find(
        (entry) => entry.id === abilityId.slice(6),
      );
      if (!spell || spell.runaIds.length === 0) return null;
      return this.buildActiveCast(abilityId, spell.name, spell.runaIds);
    }

    if (abilityId.startsWith('rune:')) {
      const runaId = abilityId.slice(5);
      const runa = this.availableRunas.find((entry) => entry.id === runaId);
      if (!runa) return null;
      return this.buildActiveCast(abilityId, runa.nome, [runa.id]);
    }

    return null;
  }

  public endPlayerTurn() {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    this.contextTarget = null;
    this.advanceInitiative();
  }

  /** Escolhe o ponto fraco para called shots de ataques físicos. */
  public selectWeakPoint(point: WeakPoint | null) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    this.calledShot = point;
    const labels: Record<WeakPoint, string> = {
      head: 'cabeça',
      wings: 'asas',
      tail: 'cauda',
    };
    this.addLog(
      point
        ? `Called shot: ${labels[point]}. O bônus de dados só vale contra inimigos com esse ponto fraco.`
        : 'Called shot cancelado.',
      'player',
    );
    this.emitUIState();
  }

  private getActiveInitiativeEntry(): InitiativeEntry | null {
    return (
      this.initiativeEntries.find((entry) => entry.id === this.activeInitiativeId) ??
      null
    );
  }

  /** Dados extras da carta ativa (Joker = +1d6). */
  private getInitiativeBonusDice(): number {
    return getInitiativeBonusDice(this.getActiveInitiativeEntry());
  }

  /** Distribui uma carta por bloco e inicia o participante da primeira carta. */
  private dealInitiativeForRound() {
    this.initiativeEntries = dealInitiative(
      [{ id: 'player', name: this.player.stats.name }],
      this.enemies.map((enemy) => enemy.stats),
      undefined,
      this.companions.map((companion) => ({
        id: companion.definition.id,
        name: companion.definition.name,
      })),
    );
    this.activeInitiativeId = this.initiativeEntries[0]?.id ?? null;
    const ordem = this.initiativeEntries
      .map((entry) => `${entry.card.label}:${entry.actor.label}`)
      .join(' → ');
    this.addLog(`Iniciativa (${this.initiativeRound}) — ${ordem}`, 'info');
    this.beginActiveTurn();
  }

  private beginActiveTurn() {
    const active = this.getActiveInitiativeEntry();
    if (!active || isPlayerEntry(active)) {
      this.startPlayerTurn();
      return;
    }
    if (active.actor.kind === 'ALLY') {
      this.startCompanionTurn(active.actor.entityIds[0]);
      return;
    }
    this.startEnemyTurn();
  }

  /** Avança para o próximo bloco da ordem, reiniciando a rodada ao fim. */
  private advanceInitiative() {
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') return;
    if (this.initiativeEntries.length === 0) {
      this.startEnemyTurn();
      return;
    }

    const current = this.initiativeEntries.findIndex(
      (entry) => entry.id === this.activeInitiativeId,
    );
    const nextIndex = (current + 1) % this.initiativeEntries.length;
    this.activeInitiativeId = this.initiativeEntries[nextIndex].id;
    if (nextIndex === 0) {
      this.initiativeRound += 1;
      this.turnNumber = this.initiativeRound;
    }
    this.emitUIState();
    this.beginActiveTurn();
  }

  private startPlayerTurn() {
    this.phase = 'PLAYER_TURN';
    this.actionMode = 'MOVE';
    this.resetActionCounts();
    this.classAbilityUsedThisRound = false;
    this.clearClassBuffs();
    clearTurnStatuses(this.player.stats, this.enemies);

    this.player.stats.pa = this.player.stats.maxPa;
    this.player.stats.pm = this.player.stats.maxPm;
    this.player.stats.magicLocked = false;
    this.reactionAvailable = true;
    this.carMagicRerollAvailable = true;
    this.contextTarget = null;

    this.addLog(
      `--- Turno #${this.initiativeRound} | ${this.player.stats.maxPa} PA e PM restaurados (não acumulam). Limiar Arcano permanece em ${this.player.stats.arcaneHeat}. ---`,
      'info',
    );
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  // =========================================================================
  // Companheiros (aliados NPCs da loja)
  // =========================================================================

  /** Cada aliado tem uma carta própria; cura, ataca ou apoia e passa a vez. */
  private startCompanionTurn(companionId: string | undefined) {
    const companion = this.companions.find((c) => c.definition.id === companionId);
    if (!companion || companion.stats.pv <= 0) {
      this.advanceInitiative();
      return;
    }

    this.phase = 'ANIMATING';
    this.activeAbilityId = null;
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();
    companion.stats.pa = companion.stats.maxPa;
    companion.attacksThisTurn = 0;
    this.selectedCompanionId = companion.definition.id;
    this.emitUIState();

    const finish = () => {
      if (!this.isDestroyed) this.finishCompanionTurn();
    };

    if (companion.definition.role === 'healer') {
      this.time.delayedCall(320, () => {
        if (this.isDestroyed) return;
        this.companionHeal(companion);
        finish();
      });
      return;
    }

    if (companion.definition.damage <= 0) {
      this.addLog(`${companion.definition.name} presta apoio ao grupo.`, 'player');
      this.time.delayedCall(320, finish);
      return;
    }

    const enemies = this.getAliveEnemies();
    if (enemies.length === 0) {
      finish();
      return;
    }

    const target = [...enemies].sort(
      (a, b) =>
        chebyshevDistance(companion.pos, a.pos) - chebyshevDistance(companion.pos, b.pos),
    )[0];
    const distance = chebyshevDistance(companion.pos, target.pos);

    if (distance <= companion.definition.range) {
      this.time.delayedCall(320, () => {
        if (this.isDestroyed) return;
        this.companionAttack(companion, target);
        finish();
      });
      return;
    }

    const obstacles = this.getObstaclesFor(companion.pos);
    const adjacent = getFreeAdjacentTiles(target.pos, obstacles);
    let bestPath: GridPos[] | null = null;
    for (const tile of adjacent) {
      const candidate = findPath(companion.pos, tile, obstacles);
      if (candidate && (!bestPath || candidate.length < bestPath.length)) {
        bestPath = candidate;
      }
    }
    if (!bestPath || bestPath.length === 0) {
      this.addLog(
        `${companion.definition.name} não encontrou caminho até ${target.stats.name}.`,
        'info',
      );
      finish();
      return;
    }

    const steps = bestPath.slice(0, 1);
    companion.stats.pa = Math.max(0, companion.stats.pa - steps.length);
    this.emitUIState();
    this.moveEntityAlongPath(companion, steps, finish);
  }

  private finishCompanionTurn() {
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') return;
    this.advanceInitiative();
  }

  /** Curandeiro: estabiliza o jogador primeiro, depois o aliado mais ferido. */
  private companionHeal(companion: CompanionEntity) {
    const candidates = [
      {
        name: this.player.stats.name,
        pv: this.player.stats.pv,
        maxPv: this.player.stats.maxPv,
        apply: (amount: number) => {
          this.player.stats.pv = Math.min(this.player.stats.maxPv, this.player.stats.pv + amount);
          const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
          this.updateHpBar(
            this.player.hpBar,
            iso.x,
            iso.y,
            this.player.stats.pv,
            this.player.stats.maxPv,
          );
        },
      },
      ...this.companions
        .filter((entry) => entry !== companion && entry.stats.pv > 0)
        .map((entry) => ({
          name: entry.definition.name,
          pv: entry.stats.pv,
          maxPv: entry.stats.maxPv,
          apply: (amount: number) => {
            entry.stats.pv = Math.min(entry.stats.maxPv, entry.stats.pv + amount);
            const iso = gridToIso(entry.pos.col, entry.pos.row, this.origin);
            this.updateHpBar(entry.hpBar, iso.x, iso.y, entry.stats.pv, entry.stats.maxPv);
          },
        })),
    ]
      .filter((entry) => entry.pv < entry.maxPv)
      .sort((a, b) => a.pv / a.maxPv - b.pv / b.maxPv);

    const patient = candidates[0];
    if (!patient) {
      this.addLog(`${companion.definition.name} não encontrou feridos para curar.`, 'player');
      return;
    }
    const healed = Math.min(3, patient.maxPv - patient.pv);
    patient.apply(healed);
    this.spawnFloatingText(companion.pos, `+${healed} PV`, 0x4ade80);
    this.addLog(
      `${companion.definition.name} estabilizou ${patient.name}: +${healed} PV.`,
      'player',
    );
    this.emitUIState();
  }

  /** Ataque simples: dados do aliado contra a dificuldade do alvo. */
  private companionAttack(companion: CompanionEntity, target: EnemyEntity) {
    const state = target.stats as CombatEnemyState;
    const roll = rollDicePool({
      baseDice: Math.max(1, companion.definition.dice + this.getInitiativeBonusDice()),
      difficulty: Math.max(0, target.stats.difficulty),
    });
    const { state: nextState, resolution } = applyAttackToEnemy(
      cloneEnemyState(state),
      {
        mos: roll.mos,
        weaponDamage: companion.definition.damage,
        bonus: 0,
        damageType: 'CORTE',
        tier: state.tier,
        flags: state.flags,
        resilienceActive: hasResilience(state),
        segmentsPerDamage: 1,
      } satisfies AttackParams,
    );
    this.syncEnemyEntity(target, nextState);

    const result = resolution.mookInstantDefeat
      ? `MOOK derrotado • MoS ${roll.mos}`
      : resolution.ricochet
        ? `Ricochete • MoS ${roll.mos}`
        : resolution.validAttack && resolution.segments > 0
          ? `+${resolution.segments} seg • ${resolution.finalDamage} dano`
          : `Falha • MoS ${roll.mos}`;

    if (nextState.defeated || resolution.mookInstantDefeat) {
      target.sprite.setVisible(false);
      target.hpBar.setVisible(false);
    } else if (resolution.segments > 0) {
      this.spawnFloatingText(target.pos, `+${resolution.segments} seg`, 0x4ade80);
    }

    this.showDiceRoll({
      label: `${companion.definition.name} atacou`,
      attackerName: companion.definition.name,
      attackerRoll: roll,
      defenderName: target.stats.name,
      ...defenseDisplay(target.stats.difficulty),
      result,
      tone: 'player',
    });
    this.addLog(`${companion.definition.name} → ${target.stats.name}: ${result}.`, 'player', roll);

    if (this.getAliveEnemies().length === 0) {
      this.phase = 'VICTORY';
      this.highlightGraphics.clear();
      this.pathGraphics.clear();
      this.addLog('Vitória! Todos os inimigos foram derrotados.', 'info');
      this.player.stats.impetus = 0;
    }
    this.emitUIState();
  }

  /** Seleção do painel de grupo; o aliado continua agindo automaticamente. */
  public selectPartyMember(id: string) {
    if (!this.companions.some((companion) => companion.definition.id === id)) return;
    this.selectedCompanionId = id;
    this.addLog(`${id} selecionado no grupo.`, 'info');
    this.emitUIState();
  }

  /** Ações menores: duas grátis por turno; as seguintes custam 1 PA. */
  public useMinorAction(actionId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    if (actionId.startsWith('item:')) {
      this.useShopConsumable(actionId.slice('item:'.length));
      return;
    }
    const labels: Record<string, string> = {
      sacar: 'Sacar item',
      guardar: 'Guardar item',
      porta: 'Abrir/fechar porta',
    };
    const applied = applyManeuverStatuses([{ kind: 'minorAction' }], {
      player: this.player.stats,
      target: null,
    });
    this.addLog(
      `Ação menor — ${labels[actionId] ?? actionId}: ${applied.join(' • ')}.`,
      'player',
    );
    this.emitUIState();
  }

  /**
   * Consumível comprado na loja. A quantidade é debitada pelo HUD (dono da
   * loja); aqui só os efeitos imediatos no estado do combate são aplicados.
   */
  private useShopConsumable(itemId: string) {
    const item = getShopItem(itemId);
    const effect = item?.effect;
    if (!item?.stackable || !effect) {
      this.addLog('Consumível desconhecido.', 'error');
      this.emitUIState();
      return;
    }
    const stats = this.player.stats;
    const applied: string[] = [];
    if (effect.healPv) {
      const healed = Math.min(stats.maxPv - stats.pv, effect.healPv);
      stats.pv += Math.max(0, healed);
      applied.push(`+${Math.max(0, healed)} PV`);
    }
    if (effect.tempPm) {
      stats.pm += effect.tempPm;
      applied.push(`+${effect.tempPm} PM até o próximo turno`);
    }
    if (effect.impetus) {
      const next = Math.min(stats.maxImpetus, stats.impetus + effect.impetus);
      applied.push(`+${next - stats.impetus} Ímpeto`);
      stats.impetus = next;
    }
    if (effect.shield) {
      const next = Math.min(3, (stats.shield ?? 0) + effect.shield);
      stats.shield = next;
      applied.push(`RD ${next}`);
    }
    if (applied.length === 0) {
      applied.push('efeito situacional (ver descrição do item)');
    }
    this.spawnFloatingText(this.player.pos, item.name, 0x4ade80);
    this.addLog(`Item (${item.name}): ${applied.join(' • ')}.`, 'player');
    this.emitUIState();
  }

  /** Descanso: ações fora de combate pagas em PD. */
  public useRestAction(restId: string) {
    if (this.isRollPending) return;
    const result = applyRestAction(this.player.stats, restId);
    if (!result) {
      this.addLog(`Descanso indisponível: PD insuficiente ou regra desconhecida.`, 'error');
      this.emitUIState();
      return;
    }
    this.addLog(
      `Descanso (${result.pdCost} PD) — ${result.description}.`,
      'player',
    );
    this.spawnFloatingText(this.player.pos, 'Descanso', 0x22c55e);
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Supressão: 1 PA, recupera o Limiar e bloqueia magias neste turno. */
  public suppress() {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending || this.player.stats.pa < 1) return;
    this.player.stats.pa -= 1;
    this.applySuppression();
  }

  /** Efeito da Supressão sem cobrar PA (usado também pela manobra do Codex). */
  private applySuppression() {
    this.player.stats.pm = 0;
    const recovered = Math.min(this.player.stats.arcaneHeat, this.suppressionRecovery);
    this.player.stats.arcaneHeat -= recovered;
    this.player.stats.magicLocked = true;
    this.activeAbilityId = null;
    this.runeLevels = {};
    this.spawnFloatingText(this.player.pos, `-${recovered} Limiar`, 0x38bdf8);
    this.addLog(
      `Supressão (1 PA): -${recovered} Limiar (2 + atributo-chave), PM zerados. Magias bloqueadas até o próximo turno.`,
      'arcane',
    );
    this.redrawOverlays();
    this.emitUIState();
  }

  /**
   * Habilidade central da classe: ação com efeito imediato.
   * A ficha escolhe uma entre as opções da classe na wiki; o custo e os
   * efeitos vêm de `classAbilities.ts` (SP da wiki convertido para Ímpeto).
   */
  public useClassAbility() {
    const rule = this.classAbilityRule;
    if (!rule || this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    const alreadyUsed =
      rule.usesPer === 'round'
        ? this.classAbilityUsedThisRound
        : rule.usesPer !== null && this.classAbilityUsedThisCombat;
    if (alreadyUsed) {
      this.addLog(`${rule.name}: já usada neste ${rule.usesPer === 'round' ? 'turno' : 'combate'}.`, 'error');
      this.emitUIState();
      return;
    }
    if (
      this.player.stats.pa < rule.paCost ||
      this.player.stats.impetus < rule.impetusCost ||
      (rule.pmCost !== undefined && this.player.stats.pm < rule.pmCost)
    ) {
      this.addLog(
        `${rule.name}: recursos insuficientes (${formatClassAbilityCost(rule)}).`,
        'error',
      );
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= rule.paCost;
    this.player.stats.impetus = spendImpetus(
      this.player.stats.impetus,
      rule.impetusCost,
    );
    if (rule.pmCost !== undefined) this.player.stats.pm -= rule.pmCost;
    this.classAbilityUsedThisCombat = true;
    this.classAbilityUsedThisRound = true;

    // Fúria Arcana rola o d12 da wiki e aplica o efeito sorteado.
    const effects =
      rule.id === 'furia-arcana'
        ? this.rollArcanaFuryEffects()
        : rule.effects;
    const applied = this.applyClassAbilityEffects(effects);

    this.addLog(
      `Habilidade central — ${rule.name} (${formatClassAbilityCost(rule)}): ` +
        `${applied.length > 0 ? applied.join(' • ') : rule.effect}.`,
      'player',
    );
    this.spawnFloatingText(this.player.pos, rule.name, 0xdcbc72);

    if (this.getAliveEnemies().length === 0) {
      this.phase = 'VICTORY';
      this.player.stats.impetus = 0;
      this.highlightGraphics.clear();
      this.pathGraphics.clear();
      this.addLog('Vitória! Todos os inimigos foram derrotados.', 'info');
    }

    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /**
   * Manobra do Codex com efeito real. O alvo vem do clique direito; quando a
   * manobra é ativada pela base, usa a criatura viva mais próxima.
   */
  public useManeuver(maneuverId: string, targetEnemyId?: string) {
    const rule = getManeuverRule(maneuverId);
    if (!rule || this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    if (this.player.stats.pa < rule.paCost) {
      this.addLog(`PA insuficiente para ${this.maneuverName(maneuverId)}.`, 'error');
      this.emitUIState();
      return;
    }

    const target = this.resolveManeuverTarget(targetEnemyId, Boolean(rule.needsEnemy));
    if (rule.needsEnemy && !target) {
      this.addLog(`${this.maneuverName(maneuverId)} precisa de uma criatura viva.`, 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= rule.paCost;
    this.contextTarget = null;

    if (rule.test) {
      const difficulty =
        rule.test.difficulty === 'enemy'
          ? this.getAttackDifficulty(target)
          : rule.test.difficulty;
      const rollParams = {
        baseDice: this.getManeuverTestDice(rule, target),
        difficulty,
        repeatPenalty: getRepeatPenaltyDice(this.actionCounts.BASIC_ATTACK),
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      };
      const roll = rollDicePool(rollParams);

      this.presentPlayerRoll({
        label: rule.test.label,
        tone: 'player',
        attackerName: this.player.stats.name,
        defenderName: target?.stats.name ?? 'Cena',
        rollParams,
        roll,
        defenderRoll: null,
        defenderDifficulty: difficulty,
        describe: (final) => ({
          result:
            final.mos >= 0
              ? `Sucesso (MoS ${final.mos}) — efeitos aplicados`
              : `Falha (MoS ${final.mos}) — sem efeito`,
          tone: final.mos >= 0 ? 'player' : 'error',
        }),
        commit: (final) => {
          if (final.mos < 0) {
            this.addLog(`${rule.test?.label} falhou (MoS ${final.mos}).`, 'error', final);
            this.finishManeuver();
            return;
          }
          const applied = this.applyManeuverEffects(rule.effects, target, final);
          this.logManeuver(maneuverId, rule.paCost, applied);
          this.finishManeuver();
        },
      });
      return;
    }

    const applied = this.applyManeuverEffects(rule.effects, target);
    this.logManeuver(maneuverId, rule.paCost, applied);
    this.finishManeuver();
  }

  private maneuverName(maneuverId: string): string {
    return (
      ACOES_MANOBRAS_COMBATE.find((entry) => entry.id === maneuverId)?.nome ?? maneuverId
    );
  }

  private logManeuver(maneuverId: string, paCost: number, applied: string[]) {
    this.addLog(
      `Manobra — ${this.maneuverName(maneuverId)} (${paCost} PA): ${
        applied.length > 0 ? applied.join(' • ') : 'sem efeito adicional'
      }.`,
      'player',
    );
    this.spawnFloatingText(this.player.pos, this.maneuverName(maneuverId), 0xdcbc72);
  }

  private finishManeuver() {
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  private getManeuverTestDice(rule: ManeuverRule, target: EnemyEntity | null): number {
    const stats = this.player.stats;
    switch (rule.test?.dice) {
      case 'fixed':
        return rule.test.fixedDice ?? stats.attribute;
      case 'magic':
        return (
          stats.attribute +
          stats.magicBonus +
          (stats.runeBonusDice?.magia ?? 0) +
          (stats.runeBonusDice?.pericia ?? 0) +
          (stats.restBonuses?.physicalBonus ?? 0) +
          (rule.id === 'medicina' ? (this.importedLoadout?.skills['medicina'] ?? 0) : 0)
        );
      default:
        return (
          // Manobras não são tiros: a penalidade de distância se aplica só
          // aos ataques (aqui desligada explicitamente).
          this.getPhysicalAttackDice(target?.stats.id, { rangedPenalty: false }) +
          this.getInitiativeBonusDice() +
          (stats.restBonuses?.physicalBonus ?? 0)
        );
    }
  }

  private resolveManeuverTarget(
    enemyId?: string,
    required = false,
  ): EnemyEntity | null {
    const alive = this.getAliveEnemies();
    const explicit = enemyId ? alive.find((enemy) => enemy.stats.id === enemyId) : undefined;
    if (explicit) return explicit;
    if (!required) return null;
    return (
      alive.sort(
        (a, b) =>
          chebyshevDistance(this.player.pos, a.pos) -
          chebyshevDistance(this.player.pos, b.pos),
      )[0] ?? null
    );
  }

  private applyManeuverEffects(
    effects: ManeuverEffect[],
    target: EnemyEntity | null,
    roll: DiceRollResult | null = null,
  ): string[] {
    const stats = this.player.stats;
    const applied = applyManeuverStatuses(effects, {
      player: stats,
      target: target?.stats ?? null,
      roll,
    });

    for (const effect of effects) {
      switch (effect.kind) {
        case 'setActionMode': {
          this.actionMode = effect.mode;
          applied.push(`modo ${effect.mode} ativado`);
          break;
        }
        case 'suppress': {
          this.applySuppression();
          applied.push('Limiar reduzido e magias bloqueadas');
          break;
        }
        case 'analyze': {
          if (target) {
            this.startEnemyAnalysis(target.stats.id);
            applied.push(`análise de ${target.stats.name}`);
          }
          break;
        }
        case 'defenseDice': {
          stats.classDefenseDice = (stats.classDefenseDice ?? 0) + effect.amount;
          applied.push(`+${effect.amount}d6 de defesa`);
          break;
        }
        case 'immune': {
          stats.classImmuneToDamage = true;
          applied.push('imune ao dano até seu próximo turno');
          break;
        }
        case 'hidden': {
          stats.classHidden = true;
          stats.classEnemyDifficulty = Math.max(
            stats.classEnemyDifficulty ?? 0,
            effect.difficultyBonus,
          );
          applied.push(`oculto (+${effect.difficultyBonus} de dificuldade para ataques inimigos)`);
          break;
        }
        case 'revealSecret':
        case 'investigate': {
          applied.push(this.revealEnemySecret(target));
          break;
        }
        case 'mark': {
          stats.classMarkedEnemyId = target?.stats.id ?? null;
          stats.classMarkedDice = effect.attackDice;
          stats.classDamage = (stats.classDamage ?? 0) + effect.damage;
          applied.push(
            target
              ? `+${effect.attackDice}d6 e +${effect.damage} de dano contra ${target.stats.name}`
              : `+${effect.attackDice}d6 e +${effect.damage} de dano no próximo ataque`,
          );
          break;
        }
        case 'enemyAttackPenalty': {
          if (!target) break;
          target.stats.maneuverAttackPenalty =
            (target.stats.maneuverAttackPenalty ?? 0) + effect.amount;
          applied.push(`-${effect.amount}d6 nos ataques de ${target.stats.name}`);
          break;
        }
        case 'push': {
          if (!target) break;
          const moved = this.pushEnemyAway(target, roll && roll.mos >= 4 ? 2 : 1);
          applied.push(`${target.stats.name} empurrado ${moved} espaço(s)`);
          break;
        }
        case 'throw': {
          if (!target) break;
          const distance = Math.max(1, Math.min(4, 1 + Math.floor((roll?.mos ?? 0) / 2)));
          const moved = this.pushEnemyAway(target, distance);
          this.applySegmentsToEnemy(target, Math.max(1, moved), 'Arremessar (impacto)');
          applied.push(`${target.stats.name} arremessado ${moved} espaço(s) e ferido no impacto`);
          break;
        }
        case 'collide': {
          if (!target) break;
          const forca = this.importedLoadout?.stats?.attribute ?? stats.attribute;
          const damage = forca + 2;
          this.applySegmentsToEnemy(target, damage, 'Colidir (ignora RD)');
          applied.push(`${damage} dano direto em ${target.stats.name} (RD ignorada)`);
          break;
        }
        case 'prepare': {
          stats.preparedManeuverId = 'tactical-ataque-basico';
          stats.preparedTrigger = 'ENEMY_MOVE';
          applied.push('Ataque básico preparado para quando um inimigo entrar no alcance');
          break;
        }
        case 'humanShield': {
          if (!target || target.stats.grappledBy !== 'player') {
            applied.push('sem alvo agarrado para usar como escudo');
            break;
          }
          stats.humanShieldEnemyId = target.stats.id;
          applied.push(`${target.stats.name} receberá o próximo ataque no seu lugar`);
          break;
        }
      }
    }

    return applied;
  }

  /** Revela uma pista do alvo (ou do inimigo mais próximo). */
  private revealEnemySecret(target: EnemyEntity | null): string {
    const chosen =
      target ??
      this.getAliveEnemies().sort(
        (a, b) =>
          chebyshevDistance(this.player.pos, a.pos) -
          chebyshevDistance(this.player.pos, b.pos),
      )[0];
    if (!chosen) return 'sem criatura para investigar';

    const known = this.revealedSecrets.get(chosen.stats.id) ?? [];
    const secret = nextEnemySecret(chosen.stats, known);
    if (!secret) return `${chosen.stats.name} já foi completamente analisado`;
    this.revealedSecrets.set(chosen.stats.id, [...known, secret]);
    return `pista sobre ${chosen.stats.name}: ${describeEnemySecret(chosen.stats, secret)}`;
  }

  /** Move o inimigo para longe do jogador, respeitando obstáculos e ocupação. */
  private pushEnemyAway(enemy: EnemyEntity, tiles: number): number {
    const path: GridPos[] = [];
    let current = enemy.pos;

    for (let step = 0; step < tiles; step += 1) {
      const obstacles = this.getObstaclesFor(current);
      const candidates = getFreeAdjacentTiles(current, obstacles)
        .filter(
          (tile) =>
            chebyshevDistance(this.player.pos, tile) >
            chebyshevDistance(this.player.pos, current),
        )
        .sort(
          (a, b) =>
            chebyshevDistance(this.player.pos, b) -
            chebyshevDistance(this.player.pos, a),
        );
      if (candidates.length === 0) break;
      current = candidates[0];
      path.push(current);
    }

    if (path.length === 0) return 0;
    this.moveEntityAlongPath(enemy, path, () => {
      if (this.isDestroyed) return;
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
    });
    return path.length;
  }

  private rollArcanaFuryEffects(): ClassAbilityRule['effects'] {
    const table: ClassAbilityRule['effects'][] = [
      [{ kind: 'defenseDice', amount: 1 }],
      [{ kind: 'saveDc', amount: 1 }, { kind: 'areaNumb', amount: 1, radius: 2 }],
      [{ kind: 'attackDice', amount: 1 }, { kind: 'damage', amount: 1 }],
      [{ kind: 'areaDamage', amount: 1, radius: 3 }],
      [{ kind: 'saveDc', amount: 1 }],
      [{ kind: 'defenseDice', amount: 2 }],
      [{ kind: 'gainPA', amount: 1 }],
      [{ kind: 'gainPA', amount: 1 }, { kind: 'attackDice', amount: 1 }],
      [],
      [{ kind: 'damageTaken', amount: -1 }],
      [{ kind: 'attackDice', amount: 2 }],
      [{ kind: 'attackDice', amount: 1 }, { kind: 'damage', amount: 1 }],
    ];
    const result = Phaser.Math.Between(1, 12) - 1;
    this.addLog(`Fúria Arcana: d12 = ${result + 1}.`, 'arcane');
    return table[result];
  }

  /** Aplica os efeitos primitivos da habilidade central no estado da cena. */
  private applyClassAbilityEffects(
    effects: ClassAbilityRule['effects'],
  ): string[] {
    const stats = this.player.stats;
    const applied: string[] = [];

    for (const effect of effects) {
      switch (effect.kind) {
        case 'attackDice':
          stats.classAttackDice = (stats.classAttackDice ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount}d6 em ataques`);
          break;
        case 'magicDice':
          stats.classMagicDice = (stats.classMagicDice ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount}d6 em magias`);
          break;
        case 'damage':
          stats.classDamage = (stats.classDamage ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount} de dano`);
          break;
        case 'defenseDice':
          stats.classDefenseDice = (stats.classDefenseDice ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount}d6 de defesa`);
          break;
        case 'saveDc':
          stats.classSaveDc = (stats.classSaveDc ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount} no SAVE DC`);
          break;
        case 'damageTaken':
          stats.classDamageTaken = (stats.classDamageTaken ?? 0) + effect.amount;
          applied.push(`${effect.amount >= 0 ? '+' : ''}${effect.amount} de dano recebido`);
          break;
        case 'gainPA':
          stats.pa += effect.amount;
          applied.push(`+${effect.amount} PA`);
          break;
        case 'gainPM':
          stats.pm += effect.amount;
          applied.push(`+${effect.amount} PM`);
          break;
        case 'healPV':
          stats.pv = Math.min(stats.maxPv, stats.pv + effect.amount);
          applied.push(`+${effect.amount} PV`);
          break;
        case 'gainImpetus': {
          const before = stats.impetus;
          stats.impetus = Math.min(
            stats.maxImpetus,
            stats.impetus + effect.amount,
          );
          applied.push(`+${stats.impetus - before} Ímpeto`);
          break;
        }
        case 'markEnemy': {
          const target = this.getAliveEnemies().sort(
            (a, b) =>
              chebyshevDistance(this.player.pos, a.pos) -
              chebyshevDistance(this.player.pos, b.pos),
          )[0];
          if (target) {
            stats.classMarkedEnemyId = target.stats.id;
            stats.classMarkedDice = effect.amount;
            applied.push(`+${effect.amount}d6 contra ${target.stats.name}`);
          }
          break;
        }
        case 'areaDamage': {
          const radius = effect.radius ?? 1;
          const targets = this.getAliveEnemies().filter(
            (enemy) => chebyshevDistance(this.player.pos, enemy.pos) <= radius,
          );
          for (const enemy of targets) {
            this.applySegmentsToEnemy(enemy, effect.amount, 'Habilidade central');
          }
          applied.push(
            `+${effect.amount} segmento(s) em ${targets.length} inimigo(s) (${radius} espaço(s))`,
          );
          break;
        }
        case 'areaNumb': {
          const radius = effect.radius ?? 1;
          const targets = this.getAliveEnemies().filter(
            (enemy) => chebyshevDistance(this.player.pos, enemy.pos) <= radius,
          );
          for (const enemy of targets) {
            enemy.stats.numbedPA = Math.max(enemy.stats.numbedPA, effect.amount);
          }
          applied.push(
            `-${effect.amount} PA em ${targets.length} inimigo(s) (${radius} espaço(s))`,
          );
          break;
        }
      }
    }

    return applied;
  }

  /**
   * Ímpeto do Perfeccionista: gasta 1 Ímpeto e re-rola até 2 dados falhos.
   * Pode ser repetido enquanto houver Ímpeto; o resultado só é aplicado em
   * `confirmDiceRoll()`.
   */
  public rerollFailedDice() {
    const pending = this.pendingPlayerRoll;
    if (!pending) return;
    const cost = this.rerollCostFor(pending);
    if (this.player.stats.impetus < cost) return;
    if (countFailedDice(pending.roll) === 0) return;

    let source: string;
    if (cost === 0) {
      // Atributo-chave CAR: uma re-rolagem grátis por rodada em testes de magia.
      this.carMagicRerollAvailable = false;
      source = 'Atributo-chave Carisma (1x/rodada)';
    } else {
      this.player.stats.impetus = spendImpetus(this.player.stats.impetus, cost);
      source = 'Ímpeto do Perfeccionista';
    }
    const { roll, rerolledIndices } = rerollFailedDice(pending.roll);
    pending.roll = roll;
    pending.rerollsUsed += 1;
    pending.lastRerolledIndices = rerolledIndices;

    this.addLog(
      `${source}: ${cost === 0 ? 'sem custo' : `-${cost} Ímpeto`}, re-rolou ${rerolledIndices.length} dado(s) falho(s) (${roll.rolls.join(', ')}).`,
      'player',
      roll,
    );
    this.publishPendingRoll(pending);
    this.emitUIState();
  }

  /** Encerra a decisão do overlay e aplica o resultado final do teste. */
  public confirmDiceRoll() {
    const pending = this.pendingPlayerRoll;
    this.pendingPlayerRoll = null;
    this.diceRoll = null;

    if (!pending) {
      // Overlay informativo (ataque inimigo/reação): apenas fecha o card.
      this.emitUIState();
      return;
    }

    const finalRoll = pending.roll;
    pending.commit(finalRoll);

    // Codex: a barra só é recuperada por dano com MoS alto ou abate em 1 golpe
    // (ambos resolvidos em `commitAttackOutcome`). Falha não preenche mais.
    this.emitUIState();
  }

  /** Fecha um overlay informativo antes de uma nova ação do jogador. */
  private clearInformationalRoll() {
    if (!this.pendingPlayerRoll && this.diceRoll) {
      this.diceRoll = null;
    }
  }

  /** Fecha o card do botão direito sem alterar nenhuma ação do combate. */
  public closeContextMenu() {
    if (!this.contextTarget) return;
    this.contextTarget = null;
    this.emitUIState();
  }

  /** Ataque básico imediato a partir do card de contexto. */
  public attackEnemy(enemyId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const target = this.findAliveEnemyById(enemyId);
    this.contextTarget = null;
    if (!target) {
      this.addLog('Alvo indisponível para ataque.', 'error');
      this.emitUIState();
      return;
    }
    this.actionMode = 'BASIC_ATTACK';
    this.tryPlayerBasicAttack(target);
    this.emitUIState();
  }

  /**
   * Analisar criatura: 1 PA e um teste simples (1 sucesso = acerto).
   * Cada acerto revela uma informação ainda desconhecida da criatura.
   */
  public analyzeEnemy(enemyId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending || this.player.stats.pa < 1) return;
    this.player.stats.pa -= 1;
    this.startEnemyAnalysis(enemyId);
  }

  /** Teste de análise sem custo de PA (a manobra já cobrou o custo). */
  private startEnemyAnalysis(enemyId: string) {
    const target = this.enemies.find((enemy) => enemy.stats.id === enemyId);
    this.contextTarget = null;
    if (!target) {
      this.addLog('Alvo indisponível para análise.', 'error');
      this.emitUIState();
      return;
    }

    const skillDice =
      this.importedLoadout?.skills['arcanismo'] ??
      this.importedLoadout?.skills['ocultismo'] ??
      this.importedLoadout?.skills['religiao'] ??
      0;
    const rollParams = {
      baseDice: this.player.stats.attribute + this.player.stats.magicBonus + skillDice,
      difficulty: 1,
      repeatPenalty: getRepeatPenaltyDice(this.actionCounts.RUNA),
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    };
    const roll = rollDicePool(rollParams);
    const known = this.revealedSecrets.get(enemyId) ?? [];
    const available = availableEnemySecrets(target.stats);
    const secret = nextEnemySecret(target.stats, known);

    this.presentPlayerRoll({
      label: 'Analisar criatura',
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: target.stats.name,
      rollParams,
      roll,
      defenderRoll: null,
      describe: (final) => {
        if (final.mos < 0) {
          return { result: `Falha • MoS ${final.mos}`, tone: 'error' };
        }
        if (!secret) return { result: 'Nenhuma nova informação', tone: 'player' };
        return {
          result: `Revelado (${known.length + 1}/${available.length}) • ${describeEnemySecret(target.stats, secret)}`,
          tone: 'player',
        };
      },
      commit: (final) => {
        if (final.mos < 0) {
          this.addLog(
            `Análise de ${target.stats.name} falhou (MoS ${final.mos}). Nenhuma informação revelada.`,
            'error',
            final,
          );
          return;
        }
        if (!secret) {
          this.addLog(
            `Análise de ${target.stats.name} concluída: todas as informações disponíveis já foram reveladas.`,
            'player',
            final,
          );
          return;
        }
        this.revealedSecrets.set(enemyId, [...known, secret]);
        this.addLog(
          `Análise revelou sobre ${target.stats.name}: ${describeEnemySecret(target.stats, secret)}.`,
          'player',
          final,
        );
      },
    });
  }

  /** Uma reação grátis por turno; as opções dependem do gatilho e do personagem. */
  private buildReactionOptions(ctx: PendingReactionContext): ReactionOption[] {
    if (ctx.trigger === 'ENEMY_MOVE') {
      return [
        {
          type: 'OPPORTUNITY_ATTACK',
          label: 'Ataque de oportunidade',
          detail: 'Um ataque normal contra o inimigo que sai do seu alcance corpo a corpo.',
          enabled: true,
        },
      ];
    }

    const shield = this.player.stats.shield ?? 0;
    const options: ReactionOption[] = [
      {
        type: 'PARRY',
        label: 'Aparar',
        detail: '(DES ou FOR) + Briga/Armas Brancas vs. ataque: cancela sucessos 1 a 1 e concede +1 RD.',
        enabled: true,
      },
      {
        type: 'COUNTERATTACK',
        label: 'Contra-Ataque',
        detail: 'Seu ataque vs. ataque inimigo: se vencer, causa dano igual ao seu MoS.',
        enabled: true,
      },
      {
        type: 'PIVOT',
        label: 'Pivô',
        detail: 'Move-se para um tile lateral; o atacante perde 1 dado neste ataque.',
        enabled: true,
      },
      {
        type: 'RAISE_SHIELD',
        label: 'Levantar escudo',
        detail: `Dobra a RD do escudo neste ataque${shield > 0 ? ` (RD ${shield} → ${shield * 2})` : ''}.`,
        enabled: shield > 0,
        ...(shield > 0 ? {} : { reason: 'sem escudo equipado' }),
      },
      {
        type: 'PROTECT',
        label: 'Proteger',
        detail: 'Intercepta um ataque contra aliado adjacente e divide o dano.',
        enabled: false,
        reason: 'sem aliado adjacente',
      },
    ];

    if (ctx.trigger === 'PROJECTILE_SPELL') {
      options.push({
        type: 'DUEL_MAGIC',
        label: 'Duelo de magia',
        detail: 'Sua magia vs. magia inimiga: anula o projétil e acerta o conjurador.',
        enabled: true,
      });
    }

    return options;
  }

  private promptReaction(params: {
    trigger: ReactionTrigger;
    attacker: EnemyEntity;
    attackerRoll: DiceRollResult | null;
    potentialDamage: number;
    pendingMove?: GridPos[];
  }) {
    const ctx: PendingReactionContext = {
      id: ++this.reactionSeq,
      ...params,
      options: [],
    };

    if (ctx.trigger === 'ENEMY_MOVE' && this.player.stats.preparedManeuverId) {
      const preparedId = this.player.stats.preparedManeuverId;
      this.player.stats.preparedManeuverId = null;
      this.player.stats.preparedTrigger = undefined;
      this.reactionAvailable = false;
      const attack = rollDicePool({
        baseDice: this.getPhysicalAttackDice(ctx.attacker.stats.id),
        difficulty: this.getAttackDifficulty(ctx.attacker),
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      });
      this.applyAttackOutcome(
        ctx.attacker,
        attack,
        'Ação preparada',
        'reaction',
        'BASIC_ATTACK',
      );
      this.addLog(
        `Ação preparada (${this.maneuverName(preparedId)}) disparou contra ${ctx.attacker.stats.name}.`,
        'reaction',
        attack,
      );
      if ((this.phase as TurnPhase) === 'VICTORY') return;
      this.resumeEnemyAfterReaction(ctx);
      return;
    }

    if (!this.reactionAvailable) {
      this.addLog(
        `Reação já usada neste turno — ${ctx.attacker.stats.name} age sem oposição.`,
        'enemy',
      );
      if (ctx.trigger !== 'ENEMY_MOVE') {
        this.applyIncomingDamage(ctx, ctx.potentialDamage, null, 'Sem reação', 'enemy');
      }
      this.resumeEnemyAfterReaction(ctx);
      return;
    }

    ctx.options = this.buildReactionOptions(ctx);
    this.pendingReactionCtx = ctx;
    this.phase = 'REACTION_PROMPT';

    const message =
      ctx.trigger === 'ENEMY_MOVE'
        ? `${ctx.attacker.stats.name} se move ao seu alcance. Você tem uma reação!`
        : ctx.trigger === 'PROJECTILE_SPELL'
          ? `${ctx.attacker.stats.name} lança um projétil mágico (${ctx.potentialDamage} dano potencial)! Escolha sua reação.`
          : `${ctx.attacker.stats.name} acertou (${ctx.potentialDamage} dano potencial)! Escolha sua reação.`;
    this.addLog(message, 'reaction', ctx.attackerRoll ?? undefined);
    this.emitUIState();
  }

  public resolveReaction(type: ReactionType) {
    if (this.phase !== 'REACTION_PROMPT' || !this.pendingReactionCtx) return;

    const ctx = this.pendingReactionCtx;
    const option = ctx.options.find((entry) => entry.type === type);
    if (type !== 'NONE' && (!option || !option.enabled)) return;

    this.pendingReactionCtx = null;
    if (type !== 'NONE') this.reactionAvailable = false;

    let finalDamage = ctx.trigger === 'ENEMY_MOVE' ? 0 : ctx.potentialDamage;
    let defenseRoll: DiceRollResult | null = null;
    let label = 'Reação';
    let tone: CombatLogEntry['tone'] = 'reaction';
    let result: string | undefined;
    const enemySuccesses = ctx.attackerRoll?.successes ?? 0;
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;

    switch (type) {
      case 'PARRY': {
        const parry = rollDicePool({
          baseDice: this.getDefenseDice(),
          difficulty: enemySuccesses,
          exhaustedPenalty,
        });
        defenseRoll = parry;
        const remainingSuccesses = Math.max(0, enemySuccesses - parry.successes);
        // Cada sucesso cancelado e o RD extra reduzem a MoS do ataque.
        finalDamage = computeDamageFromMoS(remainingSuccesses - 2, 'ENEMY_ATTACK');
        label = 'Aparar';
        result = `${parry.successes} sucesso(s) cancelado(s) • ${finalDamage} dano recebido`;
        this.addLog(
          `Aparar: ${parry.successes} sucs. cancelados e +1 RD. Dano final: ${finalDamage} PV.`,
          'reaction',
          parry,
        );
        break;
      }
      case 'COUNTERATTACK': {
        const counter = rollDicePool({
          baseDice: this.getPhysicalAttackDice(ctx.attacker.stats.id),
          difficulty: enemySuccesses,
          exhaustedPenalty,
        });
        defenseRoll = counter;
        label = 'Contra-Ataque';
        if (counter.mos > 0) {
          this.applyAttackOutcome(
            ctx.attacker,
            counter,
            'Contra-Ataque',
            'reaction',
            'BASIC_ATTACK',
          );
          if ((this.phase as TurnPhase) === 'VICTORY') return;
          result = `Contra-ataque resolvido no relógio • ${finalDamage} recebido`;
        } else {
          result = `Sem dano no atacante • ${finalDamage} recebido`;
        }
        this.addLog(
          `Contra-Ataque: ${counter.successes} sucs. vs ${enemySuccesses}. ${
            counter.mos > 0
              ? 'Dano aplicado pelo pipeline de relógio.'
              : 'Não superou o ataque.'
          }`,
          'reaction',
          counter,
        );
        break;
      }
      case 'PIVOT': {
        const pivotTile = this.pickPivotTile(ctx.attacker.pos);
        if (pivotTile) {
          this.player.pos = { ...pivotTile };
          const pivotHeight = this.obstacles.get(posKey(pivotTile))?.height ?? 0;
          this.player.elevation = pivotHeight;
          const iso = gridToIso(pivotTile.col, pivotTile.row, this.origin);
          this.player.sprite.setPosition(
            iso.x,
            iso.y - tileSurfaceYOffsetPx(pivotHeight),
          );
          this.player.sprite.setDepth(
            10 + pivotTile.col + pivotTile.row + (pivotHeight > 0 ? 0.5 : 0),
          );
          this.updatePlayerShadow();
          this.spawnFloatingText(pivotTile, 'Pivô!', 0x38bdf8, this.getPlayerHeight());
        }
        const rolls = (ctx.attackerRoll?.rolls ?? []).slice(1);
        const successes =
          getDiceSuccesses(rolls) + (ctx.attackerRoll?.extraSuccesses ?? 0);
        ctx.attackerRoll = {
          rolls,
          diceCount: rolls.length,
          repeatPenalty: ctx.attackerRoll?.repeatPenalty ?? 0,
          exhaustedPenalty: ctx.attackerRoll?.exhaustedPenalty ?? 0,
          successes,
          difficulty: 1,
          mos: successes - 1,
          tier: classifyRollTier(successes - 1, rolls),
        };
        finalDamage = computeDamageFromMoS(successes - 1, 'ENEMY_ATTACK');
        label = 'Pivô';
        result = `-1 dado no ataque • ${finalDamage} dano recebido`;
        this.addLog(
          `Pivô: atacante perde 1 dado. Dano final: ${finalDamage} PV.`,
          'reaction',
        );
        break;
      }
      case 'RAISE_SHIELD': {
        const shield = this.player.stats.shield ?? 0;
        finalDamage = Math.max(0, ctx.potentialDamage - shield * 2);
        label = 'Levantar escudo';
        result = `RD ${shield * 2} • ${finalDamage} dano recebido`;
        this.addLog(
          `Levantar escudo: RD ${shield} dobrada para ${shield * 2}. Dano final: ${finalDamage} PV.`,
          'reaction',
        );
        break;
      }
      case 'PROTECT': {
        const absorbed = Math.ceil(ctx.potentialDamage / 2);
        finalDamage = Math.max(0, ctx.potentialDamage - absorbed);
        label = 'Proteger';
        result = `Aliado absorve ${absorbed} PV • você recebe ${finalDamage} PV`;
        this.addLog(
          `Proteger: aliado adjacente absorveu ${absorbed} PV; você recebe ${finalDamage} PV.`,
          'reaction',
        );
        break;
      }
      case 'DUEL_MAGIC': {
        const duel = rollDicePool({
          baseDice: this.player.stats.attribute + this.player.stats.magicBonus,
          difficulty: enemySuccesses,
          exhaustedPenalty,
        });
        defenseRoll = duel;
        label = 'Duelo de magia';
        if (duel.mos > 0) {
          finalDamage = 0;
          this.applyAttackOutcome(
            ctx.attacker,
            duel,
            'Duelo de magia',
            'reaction',
            'MAGIC',
          );
          if ((this.phase as TurnPhase) === 'VICTORY') return;
          result = 'Projétil anulado • dano mágico no conjurador';
        } else {
          result = `Duelo perdido • ${finalDamage} dano recebido`;
        }
        this.addLog(
          `Duelo de magia: ${duel.successes} sucs. vs ${enemySuccesses}. ${
            duel.mos > 0 ? 'Projétil anulado e conjurador atingido.' : 'Não anulou o projétil.'
          }`,
          'reaction',
          duel,
        );
        break;
      }
      case 'OPPORTUNITY_ATTACK': {
        const attack = rollDicePool({
          baseDice: this.getPhysicalAttackDice(ctx.attacker.stats.id),
          difficulty: 1,
          exhaustedPenalty,
        });
        label = 'Ataque de oportunidade';
        this.applyAttackOutcome(
          ctx.attacker,
          attack,
          'Ataque de oportunidade',
          'reaction',
          'BASIC_ATTACK',
        );
        break;
      }
      case 'NONE':
        label = 'Sem reação';
        tone = 'enemy';
        this.addLog(
          `Sem reação! ${ctx.attacker.stats.name} causou ${finalDamage} PV.`,
          'enemy',
        );
        break;
    }

    if (ctx.trigger !== 'ENEMY_MOVE') {
      if (
        !this.applyIncomingDamage(ctx, finalDamage, defenseRoll, label, tone, result)
      ) {
        return;
      }
    }

    // O próprio helper não retoma o turno se a cena terminou em vitória/derrota.
    this.resumeEnemyAfterReaction(ctx);
  }

  private applyIncomingDamage(
    ctx: PendingReactionContext,
    finalDamage: number,
    defenseRoll: DiceRollResult | null,
    label: string,
    tone: CombatLogEntry['tone'],
    result?: string,
  ): boolean {
    const attackerRoll =
      ctx.attackerRoll ??
      rollDicePool({ baseDice: ctx.attacker.stats.attackDice, difficulty: 0 });
    const shieldId = this.player.stats.humanShieldEnemyId;
    if (shieldId) {
      const shield = this.findAliveEnemyById(shieldId);
      this.player.stats.humanShieldEnemyId = null;
      if (shield) {
        this.applySegmentsToEnemy(shield, finalDamage, 'Escudo humano');
        this.spawnFloatingText(shield.pos, `Escudo: ${finalDamage}`, 0xfacc15);
        result = `${shield.stats.name} recebeu ${finalDamage} dano no seu lugar`;
        finalDamage = 0;
      }
    }
    const resistance = Object.values(this.player.stats.runeResistance ?? {}).reduce(
      (sum, value) => sum + value,
      0,
    );
    if (resistance > 0 && finalDamage > 0) {
      finalDamage = Math.max(0, finalDamage - resistance);
      result = `${result ? `${result} • ` : ''}RD arcana ${resistance}`;
    }
    if (this.player.stats.classImmuneToDamage) {
      finalDamage = 0;
      result = 'Recuar: dano anulado';
    }
    this.showDiceRoll({
      label,
      attackerName: ctx.attacker.stats.name,
      attackerRoll,
      defenderName: this.player.stats.name,
      defenderRoll: defenseRoll,
      defenderDifficulty:
        defenseRoll?.difficulty ?? Math.max(0, ctx.attackerRoll?.successes ?? 0),
      result:
        result ??
        (finalDamage > 0 ? `${finalDamage} dano recebido` : 'Ataque bloqueado'),
      tone,
    });

    if (finalDamage > 0) {
      this.damagePlayer(finalDamage, `-${finalDamage} PV`, 0xf43f5e);
    } else {
      this.spawnFloatingText(this.player.pos, 'Bloqueado!', 0x38bdf8);
    }

    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
      this.emitUIState();
      return false;
    }
    return true;
  }

  private pickPivotTile(enemyPos: GridPos): GridPos | null {
    const obstacles = this.getObstaclesFor(this.player.pos);
    const candidates = getFreeAdjacentTiles(this.player.pos, obstacles).filter(
      (tile) => posKey(tile) !== posKey(enemyPos),
    );
    const colDelta = enemyPos.col - this.player.pos.col;
    const lateral = candidates.filter((tile) =>
      colDelta !== 0 ? tile.col === this.player.pos.col : tile.row === this.player.pos.row,
    );
    return lateral[0] ?? candidates[0] ?? null;
  }

  /** Escolhe um tile lateral livre junto ao jogador para o reposicionamento inimigo. */
  private pickFlankTile(enemyPos: GridPos): GridPos | null {
    const obstacles = this.getObstaclesFor(enemyPos);
    const candidates = getFreeAdjacentTiles(this.player.pos, obstacles).filter(
      (tile) => posKey(tile) !== posKey(enemyPos),
    );
    return candidates[0] ?? null;
  }

  private resumeEnemyAfterReaction(ctx: PendingReactionContext) {
    if (
      this.isDestroyed ||
      this.phase === 'VICTORY' ||
      this.phase === 'DEFEAT' ||
      this.player.stats.pv <= 0
    ) {
      return;
    }

    this.phase = 'ENEMY_TURN';
    this.emitUIState();

    if (ctx.pendingMove && ctx.pendingMove.length > 0) {
      this.moveEntityAlongPath(ctx.attacker, ctx.pendingMove, () => {
        if (!this.isDestroyed) this.processNextEnemyStep();
      });
      return;
    }

    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
  }

  private advanceEnemyClock(steps: number) {
    this.enemyClock = Math.min(ENEMY_CLOCK_MAX, this.enemyClock + steps);
    this.addLog(
      `Relógio de Catástrofe: ${this.enemyClock}/${ENEMY_CLOCK_MAX}.`,
      'enemy',
    );

    if (this.enemyClock >= ENEMY_CLOCK_MAX) {
      this.enemyClock = 0;
      this.clockBonusPA += 1;
      this.damagePlayer(2, '-2 PV (Catástrofe!)', 0xe11d48);
      this.addLog(
        'CATÁSTROFE! O Chefe desfere um Pulso Sombrio: -2 PV e a Elite ganha +1 PA na próxima rodada.',
        'error',
      );
      if (this.player.stats.pv <= 0) {
        this.phase = 'DEFEAT';
        this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
        this.emitUIState();
      }
    }
  }

  // =========================================================================
  // Input & Ações
  // =========================================================================

  private registerInput() {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'PLAYER_TURN' || this.isRollPending) {
        if (this.hoveredTile) {
          this.hoveredTile = null;
          this.pathGraphics.clear();
          this.emitUIState();
        }
        return;
      }

      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin);
      if (
        tile?.col !== this.hoveredTile?.col ||
        tile?.row !== this.hoveredTile?.row
      ) {
        this.hoveredTile = tile;
        this.drawHoverAndPath();
        this.emitUIState();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
      this.clearInformationalRoll();
      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin);

      if (pointer.rightButtonDown() || pointer.button === 2) {
        if (!tile) {
          this.closeContextMenu();
          return;
        }
        const enemy = this.findAliveEnemyAt(tile);
        const obstacle = this.obstacles.get(posKey(tile));
        this.contextTarget = {
          tile: { ...tile },
          enemyId: enemy?.stats.id ?? null,
          xRatio: Phaser.Math.Clamp(pointer.worldX / this.scale.width, 0, 1),
          yRatio: Phaser.Math.Clamp(pointer.worldY / this.scale.height, 0, 1),
          elevation: obstacle?.height ?? 0,
          climbable: obstacle?.climbable ?? false,
        };
        this.emitUIState();
        return;
      }

      // Clique esquerdo fecha o card antes de executar qualquer ação no tile.
      if (this.contextTarget) {
        this.contextTarget = null;
        this.emitUIState();
      }
      if (!tile) return;
      this.handleTileClick(tile);
    });
  }

  private handleTileClick(tile: GridPos) {
    if (this.actionMode === 'MOVE') {
      this.tryPlayerMove(tile);
      return;
    }

    if (this.actionMode === 'RUNA') {
      this.tryCastSelectedRuna(tile);
      return;
    }

    if (this.actionMode === 'JUMP') {
      this.tryPlayerJump(tile);
      return;
    }

    const target = this.findAliveEnemyAt(tile);
    if (!target) {
      this.addLog('Clique no tile de um inimigo vivo.', 'error');
      return;
    }

    if (this.actionMode === 'BASIC_ATTACK') {
      this.tryPlayerBasicAttack(target);
    }
  }

  private tryPlayerMove(tile: GridPos) {
    // `reachableTiles` já converteu a distância em tiles para custo em PA.
    const cost = this.reachableTiles.get(posKey(tile)) ?? 0;
    if (cost <= 0 || cost > this.player.stats.pa) return;

    const path = findPath(
      this.player.pos,
      tile,
      this.getObstaclesFor(this.player.pos, this.getPlayerHeight()),
    );
    if (!path || path.length === 0) return;

    // O caminho é medido em espaços; cada PA cobre até `movementTilesPerPa` espaços.
    // Mover não sofre penalidade por repetição: o custo é apenas 1 PA por ação.
    this.player.stats.pa -= cost;
    this.actionCounts.MOVE += 1;
    this.phase = 'ANIMATING';
    this.hoveredTile = null;
    this.pathGraphics.clear();
    this.highlightGraphics.clear();
    this.emitUIState();

    this.addLog(
      `Moveu ${path.length} espaço(s) (-${cost} PA). Cada PA cobre até ${this.movementTilesPerPa} espaços; Mover ${this.actionCounts.MOVE}ª vez sem penalidade.`,
      'player',
    );

    this.moveEntityAlongPath(
      this.player,
      path,
      () => {
        if (this.isDestroyed) return;
        this.phase = 'PLAYER_TURN';
        this.recomputeReachable();
        this.redrawOverlays();
        this.emitUIState();
      },
      (step) => this.obstacles.get(posKey(step))?.height ?? 0,
    );
  }

  // =========================================================================
  // Verticalidade (Add later/verticalidade.md)
  // =========================================================================

  /**
   * Ação de verticalidade chamada pelo menu de contexto. O movimento 2D normal
   * permanece intacto: só um tile elevado adjacente aciona este fluxo.
   */
  public verticalMove(tile: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    if (chebyshevDistance(this.player.pos, tile) !== 1) {
      this.addLog('Escolha um tile elevado adjacente ao personagem.', 'error');
      this.emitUIState();
      return;
    }
    if (
      this.findAliveEnemyAt(tile) ||
      this.companions.some(
        (companion) =>
          companion.stats.pv > 0 &&
          companion.pos.col === tile.col &&
          companion.pos.row === tile.row,
      )
    ) {
      this.addLog('O tile está ocupado.', 'error');
      this.emitUIState();
      return;
    }

    const obstacle = this.obstacles.get(posKey(tile));
    if (!obstacle) {
      this.addLog('Não há elevação neste tile.', 'error');
      this.emitUIState();
      return;
    }

    const plan = planVerticalMove(this.getPlayerHeight(), obstacle.height, obstacle);
    if (!plan) {
      this.addLog(
        `Não há ação de verticalidade de ${heightLabel(this.getPlayerHeight())} para ${heightLabel(obstacle.height)}.`,
        'error',
      );
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < plan.paCost) {
      this.addLog(`${plan.label} custa ${plan.paCost} PA; você tem ${this.player.stats.pa}.`, 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= plan.paCost;
    this.contextTarget = null;
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();
    this.addLog(
      `${plan.label} para ${heightLabel(obstacle.height)} (Δh ${plan.deltaH}) — -${plan.paCost} PA.`,
      'player',
    );

    if (plan.kind === 'STEP_UP') {
      this.commitVerticalMove(tile, obstacle, plan, null);
      return;
    }

    const rollParams = {
      baseDice: getAthleticsDice(
        this.player.stats,
        this.importedLoadout?.skills ?? {},
      ),
      difficulty: plan.difficulty,
      repeatPenalty: getRepeatPenaltyDice(this.actionCounts.MOVE),
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    };
    const roll = rollDicePool(rollParams);

    this.presentPlayerRoll({
      label: `${plan.label} · FOR + Atletismo`,
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: heightLabel(obstacle.height),
      rollParams,
      roll,
      defenderRoll: null,
      describe: (final) => {
        const resolution = resolveVerticalPlan(plan, final);
        if (!resolution.success) {
          return { result: `Falha • MoS ${final.mos} • ${resolution.damage} de dano`, tone: 'error' };
        }
        if (resolution.heroic) {
          return { result: `Pulo heroico! MoS ${final.mos} • +1d6 no próximo ataque`, tone: 'player' };
        }
        return {
          result:
            resolution.extraHeight > 0
              ? `Sucesso • MoS ${final.mos} • +${resolution.extraHeight} unidade(s)`
              : `Sucesso • MoS ${final.mos}`,
          tone: 'player',
        };
      },
      commit: (final) => this.commitVerticalMove(tile, obstacle, plan, final),
    });
  }

  /** Aplica o resultado confirmado (ou o Subir automático). */
  private commitVerticalMove(
    tile: GridPos,
    obstacle: ObstacleTile,
    plan: VerticalPlan,
    roll: DiceRollResult | null,
  ) {
    const resolution = roll
      ? resolveVerticalPlan(plan, roll)
      : { success: true, heroic: false, damage: 0, extraHeight: 0, heroBonusDice: 0 };

    if (!resolution.success) {
      this.damagePlayer(resolution.damage, `Falha ao ${plan.label.toLowerCase()}`, 0xf87171);
      this.addLog(
        `${plan.label} falhou (MoS ${roll?.mos ?? 0}): ${resolution.damage} de dano; você ficou no chão.`,
        'error',
        roll ?? undefined,
      );
      this.phase = 'PLAYER_TURN';
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
      return;
    }

    if (resolution.heroic) {
      this.player.stats.heroicJumpAttackDice =
        (this.player.stats.heroicJumpAttackDice ?? 0) + resolution.heroBonusDice;
      this.addLog('Pulo heroico: +1d6 no próximo ataque físico.', 'player');
    }
    if (plan.kind === 'CLIMB' && resolution.extraHeight > 0) {
      this.addLog(
        `Escalada eficiente: +${resolution.extraHeight} unidade(s) de altura sem PA extra.`,
        'player',
      );
    }

    const finalHeight = Math.min(
      obstacle.height + resolution.extraHeight,
      MAX_TILE_HEIGHT + 2,
    );
    this.phase = 'ANIMATING';
    this.emitUIState();
    this.moveEntityAlongPath(
      this.player,
      [tile],
      () => {
        if (this.isDestroyed) return;
        this.player.elevation = finalHeight;
        this.updatePlayerShadow();
        this.phase = 'PLAYER_TURN';
        this.recomputeReachable();
        this.redrawOverlays();
        this.emitUIState();
      },
      () => finalHeight,
    );
  }

  // =========================================================================
  // Pulo parabólico (Add later/jump.ts)
  // =========================================================================

  /** Comando do card de contexto: executa o pulo até o tile apontado. */
  public jumpTo(tile: GridPos) {
    this.tryPlayerJump(tile);
  }

  /** Mesma validação para o clique, o card de contexto e a linha de destino. */
  private buildJumpPlan(tile: GridPos): JumpPlan {
    const obstacle = this.obstacles.get(posKey(tile));
    return planJump({
      from: this.player.pos,
      to: tile,
      movementTilesPerPa: this.movementTilesPerPa,
      elevationFrom: this.getPlayerHeight(),
      elevationTo: obstacle?.height ?? 0,
      contestEnemy: Boolean(this.findAliveEnemyAt(tile)),
      occupiedByAlly: this.companions.some(
        (companion) =>
          companion.stats.pv > 0 &&
          companion.pos.col === tile.col &&
          companion.pos.row === tile.row,
      ),
    });
  }

  private tryPlayerJump(tile: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    const target = this.findAliveEnemyAt(tile);
    const plan = this.buildJumpPlan(tile);

    if (!plan.valid) {
      this.addLog(plan.reason ?? 'Pulo inválido.', 'error');
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < plan.paCost) {
      this.addLog(`Pulo custa ${plan.paCost} PA; você tem ${this.player.stats.pa}.`, 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= plan.paCost;
    this.actionCounts.JUMP += 1;
    this.contextTarget = null;
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();
    this.addLog(
      `Pulo de ${plan.distance} espaço(s) até ${tile.col},${tile.row} (-${plan.paCost} PA)${
        target ? ` • disputa com ${target.stats.name}` : ''
      }.`,
      'player',
    );

    if (!target) {
      this.commitJump(plan, null, null, null);
      return;
    }

    const playerParams = {
      baseDice: getJumpContestDice(this.player.stats),
      difficulty: 0,
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    };
    const enemyParams = {
      baseDice: Math.max(1, target.stats.attackDice),
      difficulty: 0,
    };
    const playerRoll = rollDicePool(playerParams);
    const enemyRoll = rollDicePool(enemyParams);

    this.presentPlayerRoll({
      label: `Pulo sobre ${target.stats.name} · FOR + DES`,
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: target.stats.name,
      rollParams: playerParams,
      roll: playerRoll,
      defenderRoll: enemyRoll,
      defenderDifficulty: 0,
      describe: (final) => {
        const contest = resolveJumpContest(final, enemyRoll);
        if (contest.outcome === 'player') {
          return { result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • inimigo cai`, tone: 'player' };
        }
        if (contest.outcome === 'enemy') {
          return { result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • você cai`, tone: 'error' };
        }
        return { result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • empate`, tone: 'player' };
      },
      commit: (final) => this.commitJump(plan, target, final, enemyRoll),
    });
  }

  private commitJump(
    plan: JumpPlan,
    target: EnemyEntity | null,
    playerRoll: ReturnType<typeof rollDicePool> | null,
    enemyRoll: ReturnType<typeof rollDicePool> | null,
  ) {
    const contest =
      playerRoll && enemyRoll ? resolveJumpContest(playerRoll, enemyRoll) : null;
    const knockedBack = contest?.outcome === 'enemy';
    const landingTile = knockedBack ? plan.from : plan.to;
    const landingHeight = this.obstacles.get(posKey(landingTile))?.height ?? 0;

    if (contest?.enemyProne && target) {
      target.stats.prone = true;
      this.addLog(`${target.stats.name} perdeu a disputa e caiu no chão.`, 'player');
      const pushTo = getFreeAdjacentTiles(landingTile, this.getObstaclesFor(target.pos)).find(
        (tile) =>
          !this.findAliveEnemyAt(tile) &&
          !this.companions.some(
            (companion) =>
              companion.stats.pv > 0 &&
              companion.pos.col === tile.col &&
              companion.pos.row === tile.row,
          ) &&
          (tile.col !== this.player.pos.col || tile.row !== this.player.pos.row),
      );
      if (pushTo) {
        target.pos = { ...pushTo };
        const iso = gridToIso(pushTo.col, pushTo.row, this.origin);
        target.sprite.setPosition(iso.x, iso.y);
        target.sprite.setDepth(10 + pushTo.col + pushTo.row);
        this.updateHpBar(target.hpBar, iso.x, iso.y, target.stats.pv, target.stats.maxPv);
      }
    }
    if (contest?.playerProne) this.knockPlayerProne();
    if (contest?.outcome === 'tie') {
      this.addLog('Disputa de pulo empatou; ninguém caiu.', 'reaction');
    }

    this.phase = 'ANIMATING';
    this.emitUIState();

    const startIso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
    const endIso = gridToIso(landingTile.col, landingTile.row, this.origin);
    const startPoint = {
      x: startIso.x,
      y: startIso.y - tileSurfaceYOffsetPx(this.getPlayerHeight()),
    };
    const endPoint = {
      x: endIso.x,
      y: endIso.y - tileSurfaceYOffsetPx(landingHeight),
    };
    const arc = calculateParabolicArc(startPoint, endPoint, plan.capacity, plan.distance);
    const progress = { t: 0 };

    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 280 + plan.distance * 90,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        if (this.isDestroyed) return;
        const step = progress.t * (arc.length - 1);
        const index = Math.min(arc.length - 2, Math.floor(step));
        const fraction = step - index;
        const current = arc[index];
        const next = arc[index + 1];
        const x = current.x + (next.x - current.x) * fraction;
        const y = current.y + (next.y - current.y) * fraction;
        this.player.sprite.setPosition(x, y);
        this.player.sprite.setDepth(
          10 +
            plan.from.col +
            (plan.from.row + (landingTile.row - plan.from.row) * progress.t) +
            (this.getPlayerHeight() > 0 ? 0.5 : 0),
        );
        this.player.shadow.setPosition(
          x,
          startIso.y + (endIso.y - startIso.y) * progress.t,
        );
      },
      onComplete: () => {
        if (this.isDestroyed) return;
        this.player.pos = { ...landingTile };
        this.player.elevation = landingHeight;
        this.player.sprite.setPosition(endPoint.x, endPoint.y);
        this.player.sprite.setDepth(
          10 + landingTile.col + landingTile.row + (landingHeight > 0 ? 0.5 : 0),
        );
        this.updatePlayerShadow();
        this.spawnFloatingText(
          landingTile,
          knockedBack ? 'Caído!' : 'Pulo!',
          knockedBack ? 0xf87171 : 0x38bdf8,
          landingHeight,
        );
        this.finishJump(landingTile);
      },
    });
  }

  /** Não deixa o julgamento de "quem caiu" virar só texto no log. */
  private knockPlayerProne() {
    this.player.stats.prone = true;
    const conditions = this.player.stats.conditions ?? [];
    if (!conditions.includes(PRONE_CONDITION)) {
      this.player.stats.conditions = [...conditions, PRONE_CONDITION];
    }
    this.addLog('Você perdeu a disputa e caiu no chão (Caído).', 'error');
  }

  /**
   * Ataque de oportunidade: qualquer inimigo ao alcance do pouso reage uma vez.
   * Não consome a reação grátis do jogador — é uma reação automática inimiga.
   */
  private triggerJumpOpportunityAttacks(landingTile: GridPos, onComplete: () => void) {
    const attackers = this.getAliveEnemies().filter(
      (enemy) => chebyshevDistance(enemy.pos, landingTile) <= 1,
    );

    const next = (index: number) => {
      if (this.isDestroyed) return;
      if (index >= attackers.length || this.phase === 'DEFEAT') {
        onComplete();
        return;
      }

      const enemy = attackers[index];
      const roll = rollDicePool({
        baseDice: Math.max(
          1,
          enemy.stats.attackDice - (enemy.stats.maneuverAttackPenalty ?? 0),
        ),
        difficulty: Math.max(
          0,
          1 + (this.player.stats.classEnemyDifficulty ?? 0) - (this.player.stats.prone ? 1 : 0),
        ),
      });
      const potentialDamage = computeDamageFromMoS(roll.mos, 'ENEMY_ATTACK');
      const ctx: PendingReactionContext = {
        id: ++this.reactionSeq,
        trigger: 'ATTACK',
        attacker: enemy,
        attackerRoll: roll,
        potentialDamage,
        options: [],
      };

      if (potentialDamage > 0) {
        this.applyIncomingDamage(
          ctx,
          potentialDamage,
          null,
          'Ataque de oportunidade',
          'enemy',
          `${potentialDamage} dano recebido`,
        );
        if (this.player.stats.pv <= 0) return;
      } else {
        this.showDiceRoll({
          label: 'Ataque de oportunidade',
          attackerName: enemy.stats.name,
          attackerRoll: roll,
          defenderName: this.player.stats.name,
          ...defenseDisplay(roll.difficulty),
          result: 'Oportunidade errada',
          tone: 'enemy',
        });
      }
      this.addLog(
        `${enemy.stats.name} tentou ataque de oportunidade enquanto você pulava${
          potentialDamage > 0 ? ` (${potentialDamage} dano)` : ' e errou'
        }.`,
        'enemy',
        roll,
      );

      this.time.delayedCall(450, () => next(index + 1));
    };

    next(0);
  }

  private finishJump(landingTile: GridPos) {
    this.recomputeReachable();
    this.triggerJumpOpportunityAttacks(landingTile, () => {
      if (this.isDestroyed || this.phase === 'DEFEAT' || this.phase === 'VICTORY') return;
      this.phase = 'PLAYER_TURN';
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
    });
  }

  /** Sombra projetada no chão, menor e mais fraca quanto maior a altura. */
  private updatePlayerShadow() {
    const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
    const elevation = this.getPlayerHeight();
    this.player.shadow.setPosition(iso.x, iso.y);
    this.player.shadow.setScale(
      Math.max(0.45, 1 - elevation * 0.12),
      Math.max(0.45, 1 - elevation * 0.12),
    );
    this.player.shadow.setAlpha(Math.max(0.12, 0.42 - elevation * 0.08));
  }

  /** Arma de distância/arremesso equipada na loja ou vinda da ficha externa. */
  private getRangedAttackKind(): RangedAttackKind | null {
    return getEquippedRangedAttack({
      equippedIds: this.importedLoadout?.shop?.equipped ?? [],
      equipment: this.importedLoadout?.metadata.equipment ?? [],
    });
  }

  /** Precisão Efetiva e alcance do ataque à distância equipado. */
  private getRangedInfo() {
    const sheetPrecision = this.importedLoadout?.skills?.['precisao'] ?? 0;
    const shopPrecision = this.player.stats.shopSkillDice?.['precisao'] ?? 0;
    // `combatSkillDice` já nasce da ficha quando a perícia é Precisão; usar
    // `max` evita somar duas vezes o mesmo nível e ainda admite bônus da loja.
    const combatPrecision =
      this.player.stats.combatSkillId === 'precisao'
        ? this.player.stats.combatSkillDice
        : 0;
    const precisionDice = Math.max(sheetPrecision, combatPrecision) + shopPrecision;
    const destreza = this.player.stats.destreza;
    const kind = this.getRangedAttackKind();
    return {
      kind,
      precisionDice,
      destreza,
      effectivePrecision: effectivePrecisionDice({ precisionDice, destreza }),
      rangeTiles: kind ? RANGED_ATTACK_RANGE_TILES[kind] : 1,
    };
  }

  /** -1d6 a cada 2 espaços além da Precisão Efetiva, só para tiros/arremessos. */
  private getRangedPenalty(target: EnemyEntity | null): number {
    if (!target) return 0;
    const info = this.getRangedInfo();
    if (!info.kind) return 0;
    return rangedPenaltyDice(
      manhattanDistance(this.player.pos, target.pos),
      info.effectivePrecision,
    );
  }

  /** Pool físico do Codex: atributo + perícia + especialização aplicável. */
  private getPhysicalAttackDice(
    targetId?: string,
    options: { rangedPenalty?: boolean } = {},
  ) {
    const stats = this.player.stats;
    const target = targetId ? this.findAliveEnemyById(targetId) : null;
    const rangedPenalty =
      options.rangedPenalty === false ? 0 : this.getRangedPenalty(target ?? null);
    const markedDice =
      targetId && stats.classMarkedEnemyId === targetId
        ? (stats.classMarkedDice ?? 0)
        : 0;
    // Mirar vale para a arma equipada, não apenas quando o alvo já está longe.
    const isRanged = Boolean(this.getRangedAttackKind());
    return (
      stats.combatAttributeDice +
      stats.combatSkillDice +
      stats.combatSpecializationDice +
      stats.attackBonus +
      stats.forcaBuffDice +
      (stats.classAttackDice ?? 0) +
      markedDice +
      (target?.stats.exposedDice ?? 0) +
      (target?.stats.restrained ? 1 : 0) +
      (stats.chargeAttackDice ?? 0) +
      (stats.runeBonusDice?.fisico ?? 0) +
      (isRanged ? (stats.aimDice ?? 0) : 0) +
      (stats.heroicJumpAttackDice ?? 0) +
      (stats.restBonuses?.physicalBonus ?? 0) +
      (stats.restBonuses?.weaponRollBonus ?? 0) -
      rangedPenalty
    );
  }

  private getAttackDifficulty(target: EnemyEntity | null): number {
    return Math.max(0, (target?.stats.difficulty ?? 1) - (target?.stats.prone ? 1 : 0));
  }

  /** Dano extra de manobras/magias que dura até o próximo ataque. */
  private getAttackBonusDamage(kind: 'BASIC_ATTACK' | 'MAGIC'): number {
    const stats = this.player.stats;
    const melee = kind !== 'MAGIC';
    const heavy = melee ? (stats.heavyAttackDamage ?? 0) : 0;
    const conjured = melee ? (stats.conjuredWeaponDamage ?? 0) : 0;
    const rune = melee ? (stats.runeAttackDamage ?? 0) : 0;
    const weapon = melee ? (stats.restBonuses?.weaponDamageBonus ?? 0) : 0;
    return (
      heavy +
      conjured +
      rune +
      weapon +
      (stats.classDamage ?? 0) -
      (stats.nextAttackDamagePenalty ?? 0)
    );
  }

  /** Efeitos de um único ataque são consumidos após a resolução. */
  private consumeAttackModifiers(kind: 'BASIC_ATTACK' | 'MAGIC') {
    const stats = this.player.stats;
    stats.heavyAttackDamage = 0;
    stats.nextAttackDamagePenalty = 0;
    stats.chargeAttackDice = 0;
    stats.chargeDefensePenalty = 0;
    if (kind === 'MAGIC') stats.aimDice = 0;
    if (kind !== 'MAGIC') {
      stats.sweepActive = false;
      stats.heroicJumpAttackDice = 0;
    }
  }

  private getDefenseDice() {
    const stats = this.player.stats;
    return (
      stats.defenseDice +
      (stats.classDefenseDice ?? 0) +
      (stats.runeBonusDice?.defesa ?? 0) -
      (stats.chargeDefensePenalty ?? 0) -
      (stats.prone ? 1 : 0)
    );
  }

  private getSaveDc() {
    return this.player.stats.saveDc + (this.player.stats.classSaveDc ?? 0);
  }


  private tryPlayerBasicAttack(target: EnemyEntity) {
    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (Ataque Básico = 1 PA).', 'error');
      return;
    }
    const ranged = this.getRangedInfo();
    const reach = ranged.kind
      ? ranged.rangeTiles
      : 1 + (this.player.stats.reachBonus ?? 0);
    if (chebyshevDistance(this.player.pos, target.pos) > reach) {
      this.addLog(`Inimigo fora de alcance (${reach} espaço(s)).`, 'error');
      return;
    }
    const shotDistance = manhattanDistance(this.player.pos, target.pos);
    if (ranged.kind && rangedPenaltyDice(shotDistance, ranged.effectivePrecision) > 0) {
      this.addLog(
        `Tiro: ${describeRangedPenalty(ranged.effectivePrecision, shotDistance)}.`,
        'player',
      );
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.BASIC_ATTACK);
    const physicalPenalty =
      (this.player.stats.exhausted ? 1 : 0) + (this.isOvercharged() ? 2 : 0);
    const difficulty = this.getAttackDifficulty(target);
    const bonusDamage = this.getAttackBonusDamage('BASIC_ATTACK');
    const sweep = Boolean(this.player.stats.sweepActive);

    this.player.stats.pa -= 1;
    this.actionCounts.BASIC_ATTACK += 1;
    this.breakHidden();

    const weakPointDice = weakPointBonusDice(target.stats.flags, this.calledShot ?? undefined);
    if (weakPointDice > 0) {
      this.addLog(
        `Called shot em ${target.stats.name}: +${weakPointDice}d6 por ponto fraco.`,
        'player',
      );
    }

    const rollParams = {
      baseDice:
        this.getPhysicalAttackDice(target.stats.id) +
        this.getInitiativeBonusDice() +
        weakPointDice,
      difficulty,
      repeatPenalty,
      exhaustedPenalty: physicalPenalty,
    };
    const roll = rollDicePool(rollParams);

    this.presentPlayerRoll({
      label: 'Ataque Básico',
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: target.stats.name,
      rollParams,
      roll,
      ...defenseDisplay(difficulty),
      describe: (final) =>
        this.describeAttackOutcome(
          target,
          final,
          'Ataque Básico',
          'player',
          'BASIC_ATTACK',
          bonusDamage,
        ),
      commit: (final) => {
        this.commitAttackOutcome(
          target,
          final,
          'Ataque Básico',
          'player',
          'BASIC_ATTACK',
          bonusDamage,
        );
        if (sweep) this.applySweep(target, final, 'BASIC_ATTACK', bonusDamage, reach);
        this.consumeAttackModifiers('BASIC_ATTACK');
      },
    });
  }

  /** Varrer: o mesmo ataque atinge cada inimigo no alcance, com -1 dano por extra. */
  private applySweep(
    origin: EnemyEntity,
    roll: DiceRollResult,
    kind: 'BASIC_ATTACK',
    bonusDamage: number,
    reach: number,
  ) {
    const extras = this.getAliveEnemies().filter(
      (enemy) =>
        enemy.stats.id !== origin.stats.id &&
        chebyshevDistance(this.player.pos, enemy.pos) <= reach,
    );
    extras.forEach((enemy, index) => {
      if (this.phase === 'VICTORY') return;
      this.commitAttackOutcome(
        enemy,
        roll,
        `Varrer (${kind})`,
        'player',
        kind,
        bonusDamage - index - 1,
      );
    });
  }

  private tryCastSelectedRuna(tile: GridPos) {
    const cast = this.getActiveCast();
    if (!cast) {
      this.addLog('Selecione uma runa ou magia antes de conjurar.', 'error');
      return;
    }
    const { runes: castRunes, totalPmCost: totalPm, primaryRuna, label } = cast;

    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (Conjurar = 1 PA).', 'error');
      return;
    }
    if (this.player.stats.magicLocked) {
      this.addLog(
        'Magias bloqueadas pela Supressão até o próximo turno.',
        'error',
      );
      return;
    }
    if (this.player.stats.pm < totalPm) {
      this.addLog(`PM insuficiente (${label} custa ${totalPm} PM).`, 'error');
      return;
    }

    const selfCast = isSelfCast(castRunes);
    const rangeTiles = getMagicRangeTiles(castRunes);

    if (selfCast) {
      if (tile.col !== this.player.pos.col || tile.row !== this.player.pos.row) {
        this.addLog(`Clique no seu próprio tile para aplicar ${label}.`, 'error');
        return;
      }
    } else {
      const enemy = this.findAliveEnemyAt(tile);
      if (!enemy) {
        this.addLog(
          `Clique em um inimigo vivo até ${rangeTiles} tiles para lançar ${label}.`,
          'error',
        );
        return;
      }
      if (manhattanDistance(this.player.pos, enemy.pos) > rangeTiles) {
        this.addLog(
          `Inimigo fora do alcance da magia (alcance ${rangeTiles}).`,
          'error',
        );
        return;
      }
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.RUNA);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;
    // O nível é o da entrada escolhida; efeitos de MODIFICADOR_RUNA podem
    // elevá-lo, mas 6-7 seguem travados nesta etapa.
    const effectiveLevel = Math.min(
      MAX_UNLOCKED_RUNE_LEVEL,
      primaryRuna.nivel + getMagicLevelBonus(castRunes),
    );
    // Cx da magia: a Inteligência-chave reduz a dificuldade de SAVE/Mácula.
    const complexity = spellComplexity(castRunes, this.player.stats.keyAttribute);
    // Os dados e o dano já vêm dos efeitos do nível escolhido; não somar PM de novo.
    const ranged = this.getRangedInfo();
    const projectile = !selfCast && isProjectileSpell(castRunes);
    const shotDistance = selfCast ? 0 : manhattanDistance(this.player.pos, tile);
    const magicPenalty = projectile
      ? rangedPenaltyDice(shotDistance, ranged.effectivePrecision)
      : 0;
    const magicDice = Math.max(
      0,
      this.player.stats.attribute +
        this.player.stats.magicBonus +
        (this.player.stats.runeBonusDice?.magia ?? 0) +
        (this.player.stats.classMagicDice ?? 0) +
        this.getInitiativeBonusDice() -
        magicPenalty,
    );

    this.player.stats.pa -= 1;
    this.player.stats.pm -= totalPm;
    this.breakHidden();
    // Cada PM gasto aumenta o Limiar em +1. Ele NÃO reseta entre turnos.
    this.player.stats.arcaneHeat += totalPm;
    this.actionCounts.RUNA += 1;
    this.activeAbilityId = null;
    this.runeLevels = {};
    if (magicPenalty > 0) {
      this.addLog(
        `Projétil: ${describeRangedPenalty(ranged.effectivePrecision, shotDistance)}.`,
        'arcane',
      );
    }

    if (this.isOvercharged()) {
      this.runOverloadSave(primaryRuna, complexity);
      if (this.phase === 'DEFEAT') return;
    }

    const castLabel =
      label === primaryRuna.nome
        ? `Runa ${primaryRuna.nome} N${effectiveLevel} (${primaryRuna.simbolo})`
        : `${label} → ${primaryRuna.nome} N${effectiveLevel}`;

    // Codex: magias que se autoaplicam (Reforço/Cura) não exigem teste.
    // Todos os efeitos passam pelo dispatcher por tipo, nunca pelo nome da runa.
    if (selfCast) {
      const pvAntes = this.player.stats.pv;
      const effects: EfeitoMagia[] = castRunes.flatMap((runa) => runa.efeitos);
      const outcome = applyMagicEffects(effects, {
        player: this.player.stats,
        target: null,
        effectiveLevel,
        investedPm: 0,
      });

      const deltaPv = this.player.stats.pv - pvAntes;
      if (deltaPv !== 0) {
        const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
        this.updateHpBar(
          this.player.hpBar,
          iso.x,
          iso.y,
          this.player.stats.pv,
          this.player.stats.maxPv,
        );
        this.spawnFloatingText(
          this.player.pos,
          `${deltaPv > 0 ? '+' : ''}${deltaPv} PV`,
          deltaPv > 0 ? 0x22c55e : 0xf43f5e,
        );
      }
      if (
        (this.player.stats.runeAttackDamage ?? 0) > 0 ||
        (this.player.stats.runeBonusDice?.fisico ?? 0) > 0
      ) {
        this.spawnFloatingText(this.player.pos, 'Reforço ativo', 0xfacc15);
      }
      this.addLog(
        `${castLabel} → ${outcome.descriptions.join(' • ') || 'sem efeito numérico'} (sem teste).`,
        'arcane',
      );

      if (this.player.stats.pv <= 0) {
        this.phase = 'DEFEAT';
        this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
        this.emitUIState();
        return;
      }

      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
      return;
    }

    const target = this.findAliveEnemyAt(tile)!;
    const difficulty = this.getAttackDifficulty(target);
    const magicBonusDamage = this.getAttackBonusDamage('MAGIC');
    const rollParams = {
      baseDice: magicDice,
      difficulty,
      repeatPenalty,
      exhaustedPenalty,
    };
    const roll = rollDicePool(rollParams);

    this.presentPlayerRoll({
      label: castLabel,
      tone: 'arcane',
      attackerName: this.player.stats.name,
      defenderName: target.stats.name,
      rollParams,
      roll,
      ...defenseDisplay(difficulty),
      magicTest: true,
      describe: (final) =>
        this.describeAttackOutcome(
          target,
          final,
          castLabel,
          'arcane',
          'MAGIC',
          magicBonusDamage,
        ),
      commit: (final) => {
        const landed = final.mos - target.stats.rd >= 0;
        let resisted = false;

        // Codex: efeitos impostos ao alvo podem ser resistidos com um teste
        // contra o SAVE DC do conjurador (1 + VON, +1 se VON é a chave).
        if (landed && appliesDebuff(castRunes)) {
          const saveParams = {
            baseDice: Math.min(6, Math.max(2, target.stats.attackDice)),
            difficulty: this.getSaveDc(),
          };
          const saveRoll = rollDicePool(saveParams);
          resisted = saveRoll.mos >= 0;
          const saveDc = this.getSaveDc();

          this.addLog(
            `SAVE de ${target.stats.name} (DIF ${saveDc}): ` +
              `${resisted ? 'resistiu ao efeito' : 'falhou — efeito aplicado'} ` +
              `(${saveRoll.successes} sucesso(s)).`,
            resisted ? 'enemy' : 'arcane',
            saveRoll,
          );
          this.showDiceRoll({
            label: `SAVE de ${target.stats.name} — ${castLabel}`,
            tone: resisted ? 'enemy' : 'arcane',
            attackerName: target.stats.name,
            attackerRoll: saveRoll,
            defenderName: this.player.stats.name,
            defenderRoll: null,
            result: resisted
              ? `Resistiu ao efeito (${saveRoll.successes} ≥ ${saveDc})`
              : `Efeito aplicado (${saveRoll.successes} < ${saveDc})`,
          });
        }

        const effects: EfeitoMagia[] = castRunes.flatMap((runa) => runa.efeitos);
        const outcome = applyMagicEffects(effects, {
          player: this.player.stats,
          target: target.stats,
          effectiveLevel,
          investedPm: 0,
          roll: final,
          affectTarget: landed && !resisted,
        });
        if (outcome.descriptions.length > 0) {
          this.addLog(`${castLabel}: ${outcome.descriptions.join(' • ')}.`, 'arcane');
        }
        if (
          landed &&
          !resisted &&
          outcome.enemySegments > 0 &&
          (this.phase as TurnPhase) !== 'VICTORY'
        ) {
          this.applySegmentsToEnemy(
            target,
            outcome.enemySegments,
            `${castLabel} (transbordo)`,
          );
        }
        this.commitAttackOutcome(
          target,
          final,
          castLabel,
          'arcane',
          'MAGIC',
          magicBonusDamage + outcome.spellDamage,
        );
        this.consumeAttackModifiers('MAGIC');
      },
    });
  }

  /** SAVE contra Mácula: dificuldade = Cx da magia (INT-chave reduz Cx). */
  private runOverloadSave(runa: Runa, complexity: number) {
    const maculaDifficulty = complexity;
    const saveRoll = rollDicePool({
      baseDice: 2,
      difficulty: maculaDifficulty,
    });

    if (saveRoll.mos >= 0) {
      this.addLog(
        `SAVE de Mácula (${runa.nome}, Cx ${maculaDifficulty}) OK: ${saveRoll.successes} sucesso(s). Mácula evitada.`,
        'arcane',
        saveRoll,
      );
      return;
    }

    // A Mácula é consequência da sobrecarga do Limiar, não da MoS do ataque.
    // Ela nunca devolve dano proporcional à margem de falha da conjuração.
    let effectLabel: string;
    switch (runa.macula) {
      case 'DESCARGA_ELEMENTAL':
        // Falha de conjuração nunca reflete dano para o conjurador.
        effectLabel = 'sem perda de PV';
        break;
      case 'SOBRECARGA_CORPORAL':
        this.player.stats.exhausted = true;
        this.spawnFloatingText(this.player.pos, 'Mácula: Exausto!', 0xc084fc);
        effectLabel = 'Exausto (+1 menos dado)';
        break;
      default:
        this.advanceEnemyClock(1);
        effectLabel = 'Relógio de Catástrofe +1';
        break;
    }
    this.logs = [
      {
        id: this.logCounter++,
        message: `MÁCULA [${runa.macula}] Cx ${maculaDifficulty}: SAVE falhou (${saveRoll.successes} sucesso(s)) → ${effectLabel}. Não é dano de ataque nem reflexo de MoS.`,
        roll: saveRoll,
        macula: runa.macula,
        tone: 'error' as const,
      },
      ...this.logs,
    ].slice(0, 14);

    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
      this.emitUIState();
    }
  }

  private buildAttackParams(
    target: EnemyEntity,
    roll: DiceRollResult,
    kind: 'BASIC_ATTACK' | 'MAGIC',
    bonusDamage: number,
  ): AttackParams {
    const state = target.stats as CombatEnemyState;
    const weaponDamage = kind === 'MAGIC' ? 3 : 2;
    const damageType =
      kind === 'MAGIC'
        ? 'ARCANO'
        : this.player.stats.combatSkillId === 'briga'
          ? 'CONTUNDENTE'
          : 'CORTE';

    return {
      mos: roll.mos,
      weaponDamage,
      bonus: bonusDamage,
      damageType,
      tier: state.tier,
      flags: state.flags,
      resilienceActive: hasResilience(state),
      soulShieldTargetId:
        state.flags.soulShield && !state.defeated
          ? this.findAdjacentMookId(target)
          : undefined,
      segmentsPerDamage: 1,
    };
  }

  /** Preview puro: calcula o resultado sem tocar no estado da cena. */
  private describeAttackOutcome(
    target: EnemyEntity,
    roll: DiceRollResult,
    label: string,
    tone: CombatLogEntry['tone'],
    kind: 'BASIC_ATTACK' | 'MAGIC',
    bonusDamage: number,
  ): { result: string; tone: CombatLogEntry['tone'] } {
    const state = target.stats as CombatEnemyState;
    const preview = applyAttackToEnemy(
      cloneEnemyState(state),
      this.buildAttackParams(target, roll, kind, bonusDamage),
    ).resolution;
    return {
      result: preview.mookInstantDefeat
        ? `MOOK derrotado • MoS ${roll.mos}`
        : preview.ricochet
          ? `Ricochete • MoS ${roll.mos}`
          : preview.segments > 0
            ? `+${preview.segments} seg • ${preview.finalDamage} dano`
            : `Falha • MoS ${roll.mos} • sem dano`,
      tone,
    };
  }

  private attackRollDisplay(
    target: EnemyEntity,
    roll: DiceRollResult,
    label: string,
    tone: CombatLogEntry['tone'],
    kind: 'BASIC_ATTACK' | 'MAGIC',
    bonusDamage: number,
  ) {
    const { result } = this.describeAttackOutcome(
      target,
      roll,
      label,
      tone,
      kind,
      bonusDamage,
    );
    return {
      label,
      attackerName: this.player.stats.name,
      attackerRoll: roll,
      defenderName: target.stats.name,
      ...defenseDisplay(target.stats.difficulty),
      result,
      tone,
    };
  }

  /** Aplica o ataque ao relógio uma única vez (chamado na confirmação). */
  private commitAttackOutcome(
    target: EnemyEntity,
    roll: DiceRollResult,
    label: string,
    tone: CombatLogEntry['tone'],
    kind: 'BASIC_ATTACK' | 'MAGIC',
    bonusDamage: number,
  ) {
    const state = target.stats as CombatEnemyState;
    const { state: nextState, resolution } = applyAttackToEnemy(
      state,
      this.buildAttackParams(target, roll, kind, bonusDamage),
    );

    this.syncEnemyEntity(target, nextState);

    if (resolution.mookInstantDefeat) {
      target.sprite.setVisible(false);
      target.hpBar.setVisible(false);
      this.addLog(
        `${label}: MoS ${roll.mos} acertou o MOOK ${target.stats.name} — derrota imediata.`,
        tone,
        roll,
      );
    } else if (resolution.ricochet) {
      this.addLog(
        `${label}: armadura inata ricocheteou (MoS ${roll.mos} < ${state.flags.innateArmor}). Sem dano.`,
        tone,
        roll,
      );
      this.spawnFloatingText(target.pos, 'Ricochete!', 0x94a3b8);
    } else if (resolution.validAttack && resolution.segments > 0) {
      this.spawnFloatingText(
        target.pos,
        `+${resolution.segments} seg`,
        roll.tier === 'CRITICAL' ? 0xfacc15 : 0x38bdf8,
      );
      this.addLog(
        `${label} → ${resolution.finalDamage} dano, ${resolution.segments} segmento(s) no relógio de ${target.stats.name} (${nextState.clockSegments}/${nextState.maxClockSegments}).`,
        tone,
        roll,
      );
      if (resolution.soulShieldTransfer) {
        const shieldMook = this.enemies.find(
          (enemy) => enemy.stats.id === resolution.soulShieldTransfer?.targetId,
        );
        if (shieldMook) {
          this.applySegmentsToEnemy(
            shieldMook,
            resolution.soulShieldTransfer.segments,
            'Soul Shield',
          );
        }
      }
    } else {
      this.spawnFloatingText(target.pos, 'Falha!', 0x94a3b8);
      this.addLog(
        `${label} falhou (MoS ${roll.mos}). Nenhum dano — uma defesa superior apenas nega o ataque.`,
        tone,
        roll,
      );
    }

    for (const phaseId of resolution.triggeredPhaseIds) {
      this.addLog(
        `${target.stats.name} ativou fase de relógio "${phaseId}"!`,
        'enemy',
      );
    }
    if (nextState.defeated && !resolution.mookInstantDefeat) {
      target.sprite.setVisible(false);
      target.hpBar.setVisible(false);
      this.addLog(`${target.stats.name} derrotado!`, 'info');
    }

    // Ímpeto do Perfeccionista (Codex): +1 com dano e MoS >= +2, ou ao
    // derrubar um inimigo em um único golpe (MOOK ou relógio cheio do zero).
    const gainReason = impetusGainReason({
      mos: roll.mos,
      finalDamage: resolution.finalDamage,
      mookInstantDefeat: resolution.mookInstantDefeat,
      defeated: nextState.defeated,
      clockBefore: state.clockSegments,
    });
    if (gainReason && this.getAliveEnemies().length > 0) {
      const next = gainImpetus(
        this.player.stats.impetus,
        this.player.stats.maxImpetus,
      );
      if (next > this.player.stats.impetus) {
        this.player.stats.impetus = next;
        this.addLog(
          `Ímpeto do Perfeccionista: +1 (${gainReason}) — ${next}/${this.player.stats.maxImpetus}.`,
          'player',
        );
      }
    }

    if (this.getAliveEnemies().length === 0) {
      this.phase = 'VICTORY';
      this.highlightGraphics.clear();
      this.pathGraphics.clear();
      this.addLog('Vitória! Todos os inimigos foram derrotados.', 'info');
      // Wiki OP2: a barra de Ímpeto esvazia no fim da cena.
      this.player.stats.impetus = 0;
      this.emitUIState();
      return;
    }

    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Reações: ataque resolvido na hora, sem re-rolagem de Ímpeto. */
  private applyAttackOutcome(
    target: EnemyEntity,
    roll: DiceRollResult,
    label: string,
    tone: CombatLogEntry['tone'],
    kind: 'BASIC_ATTACK' | 'MAGIC',
    bonusDamage = 0,
  ) {
    this.commitAttackOutcome(target, roll, label, tone, kind, bonusDamage);
    if (this.phase === 'VICTORY' || this.phase === 'DEFEAT') return;
    this.showDiceRoll(
      this.attackRollDisplay(target, roll, label, tone, kind, bonusDamage),
    );
  }

  // =========================================================================
  // Turno Inimigo
  // =========================================================================

  private startEnemyTurn() {
    this.phase = 'ENEMY_TURN';
    this.activeAbilityId = null;
    this.runeLevels = {};
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();

    // O Relógio de Catástrofe avança automaticamente a cada turno inimigo.
    this.advanceEnemyClock(1);
    if ((this.phase as TurnPhase) === 'DEFEAT') return;

    const active = this.getActiveInitiativeEntry();
    const groupIds = new Set(active?.actor.entityIds ?? []);

    for (const enemy of this.getAliveEnemies()) {
      // Condição Queimando (Runa Fogo): dano vira segmento de relógio.
      if (enemy.stats.burningTurns > 0) {
        enemy.stats.burningTurns -= 1;
        this.applySegmentsToEnemy(enemy, 1, 'Queimando');
        this.spawnFloatingText(enemy.pos, '+1 seg (Fogo)', 0xf97316);
      }

      if (!enemy.stats.defeated && enemy.stats.pv > 0) {
        const state = cloneEnemyState(enemy.stats as CombatEnemyState);
        const pa =
          getEnemyActions(state) +
          this.clockBonusPA -
          enemy.stats.numbedPA -
          (enemy.stats.slowedPA ?? 0);
        this.syncEnemyEntity(enemy, state);
        enemy.stats.pa = Math.max(0, pa);
        enemy.stats.numbedPA = 0;
        enemy.attacksThisTurn = 0;
        enemy.flankedThisTurn = false;
      }
    }
    this.clockBonusPA = 0;

    const alive = this.getAliveEnemies();
    if (alive.length === 0) {
      this.phase = 'VICTORY';
      this.emitUIState();
      return;
    }

    this.enemyTurnQueue = alive
      .filter((enemy) => groupIds.size === 0 || groupIds.has(enemy.stats.id))
      .map((enemy) => enemy.stats.id);
    this.addLog(
      `--- Iniciativa: ${active?.actor.label ?? 'Inimigos'} | Reserva de PA: ${this.player.stats.pa} PA${
        active?.flexible ? ' | Joker: +1d6 neste bloco' : ''
      } ---`,
      'enemy',
    );
    this.emitUIState();

    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
  }

  /** Gate de IA para alvos elevados (documento de verticalidade). */
  private enemyCanReachHeight(enemy: EnemyEntity): boolean {
    const deltaH = this.getPlayerHeight();
    if (deltaH <= 1) return true;
    return (
      enemy.stats.tier === 'ELITE' ||
      enemy.stats.tier === 'LENDARIO' ||
      Boolean(enemy.stats.flags?.canClimb)
    );
  }

  private processNextEnemyStep() {
    if (this.isDestroyed) return;
    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.emitUIState();
      return;
    }

    while (this.enemyTurnQueue.length > 0) {
      const id = this.enemyTurnQueue[0];
      const enemy = this.enemies.find((e) => e.stats.id === id);

      if (!enemy || enemy.stats.pv <= 0 || enemy.stats.pa <= 0) {
        this.enemyTurnQueue.shift();
        continue;
      }

      if (enemy.stats.grappledBy || enemy.stats.restrained) {
        enemy.stats.pa = 0;
        this.addLog(
          `${enemy.stats.name} está agarrado/restringido e não pode se mover.`,
          'player',
        );
        this.enemyTurnQueue.shift();
        continue;
      }

      // Verticalidade: inimigos comuns só vencem Δh <= 1; ELITE+ ou flags.canClimb
      // escalam. Com o jogador no chão (Δh 0) nada muda no combate existente.
      const playerHeight = this.getPlayerHeight();
      if (playerHeight > 1 && !this.enemyCanReachHeight(enemy)) {
        enemy.stats.pa = 0;
        this.addLog(
          `${enemy.stats.name} não alcança ${heightLabel(playerHeight)} sem equipamento de escalada.`,
          'enemy',
        );
        this.enemyTurnQueue.shift();
        continue;
      }

      const inMelee = isMeleeAdjacent(enemy.pos, this.player.pos);
      if (!inMelee) {
        const obstacles = this.getObstaclesFor(enemy.pos);
        const adjacent = getFreeAdjacentTiles(this.player.pos, obstacles);

        let bestPath: GridPos[] | null = null;
        for (const tile of adjacent) {
          const candidate = findPath(enemy.pos, tile, obstacles);
          if (candidate && (!bestPath || candidate.length < bestPath.length)) {
            bestPath = candidate;
          }
        }

        if (!bestPath || bestPath.length === 0) {
          enemy.stats.pa = 0;
          this.enemyTurnQueue.shift();
          continue;
        }

        const steps = bestPath.slice(0, enemy.stats.pa);
        enemy.stats.pa -= steps.length;
        this.emitUIState();

        this.moveEntityAlongPath(enemy, steps, () => {
          if (!this.isDestroyed) this.processNextEnemyStep();
        });
        return;
      }

      // Inimigo já engajado pode reposicionar-se: isso dispara oportunidade.
      if (
        inMelee &&
        enemy.attacksThisTurn === 1 &&
        enemy.stats.pa > 0 &&
        !enemy.flankedThisTurn
      ) {
        const flankTile = this.pickFlankTile(enemy.pos);
        if (flankTile) {
          enemy.flankedThisTurn = true;
          enemy.stats.pa -= 1;
          this.addLog(`${enemy.stats.name} reposiciona-se ao seu alcance.`, 'enemy');
          this.emitUIState();
          this.promptReaction({
            trigger: 'ENEMY_MOVE',
            attacker: enemy,
            attackerRoll: null,
            potentialDamage: 0,
            pendingMove: [flankTile],
          });
          return;
        }
      }

      const isProjectileSpell =
        enemy.stats.tier === 'ELITE' && enemy.attacksThisTurn === 1;

      enemy.stats.pa -= 1;
      const repeatPenalty = getRepeatPenaltyDice(enemy.attacksThisTurn);
      enemy.attacksThisTurn += 1;

      if (isProjectileSpell) {
        this.addLog(`${enemy.stats.name} lança Raio Sombrio (projétil mágico)!`, 'enemy');
      }

      const roll = rollDicePool({
        baseDice: Math.max(
          1,
          enemy.stats.attackDice +
            this.getInitiativeBonusDice() -
            (enemy.stats.maneuverAttackPenalty ?? 0) -
            (isProjectileSpell ? (enemy.stats.magicPenaltyDice ?? 0) : 0),
        ),
        difficulty: Math.max(
          0,
          1 +
            (this.player.stats.classEnemyDifficulty ?? 0) -
            (this.player.stats.prone ? 1 : 0) +
            (isProjectileSpell
              ? (this.player.stats.restBonuses?.mentalDefenseBonus ?? 0)
              : 0),
        ),
        repeatPenalty,
      });

      const potentialDamage = computeDamageFromMoS(roll.mos, 'ENEMY_ATTACK');
      if (potentialDamage <= 0) {
        this.spawnFloatingText(this.player.pos, 'Errou!', 0x94a3b8);
        this.addLog(`${enemy.stats.name} atacou e errou.`, 'enemy', roll);
        this.showDiceRoll({
          label: `${enemy.stats.name} atacou`,
          attackerName: enemy.stats.name,
          attackerRoll: roll,
          defenderName: this.player.stats.name,
          ...defenseDisplay(roll.difficulty),
          result: 'Ataque errado',
          tone: 'enemy',
        });
        this.emitUIState();
        this.time.delayedCall(450, () => {
          if (!this.isDestroyed) this.processNextEnemyStep();
        });
        return;
      }

      this.promptReaction({
        trigger: isProjectileSpell ? 'PROJECTILE_SPELL' : 'ATTACK',
        attacker: enemy,
        attackerRoll: roll,
        potentialDamage,
      });
      return;
    }

    this.advanceInitiative();
  }

  // =========================================================================
  // Movimento & Overlays
  // =========================================================================

  private moveEntityAlongPath(
    entity: {
      pos: GridPos;
      sprite: Phaser.GameObjects.Image;
      hpBar: Phaser.GameObjects.Graphics;
      stats: { pv: number; maxPv: number };
      elevation?: number;
      shadow?: Phaser.GameObjects.Ellipse;
    },
    path: GridPos[],
    onComplete: () => void,
    /** Altura de cada passo; omitido para inimigos/aliados (sempre no chão). */
    elevationFor?: (pos: GridPos) => number,
  ) {
    const stepNext = (index: number) => {
      if (this.isDestroyed) return;
      if (index >= path.length) {
        onComplete();
        return;
      }

      const nextPos = path[index];
      const targetIso = gridToIso(nextPos.col, nextPos.row, this.origin);
      const elevation = elevationFor?.(nextPos) ?? 0;
      // Meio nível de depth mantém o sprite acima do pilar do mesmo tile,
      // sem passar à frente de obstáculos mais próximos (col + row maior).
      const surfaceDepth = elevation > 0 ? 0.5 : 0;
      entity.pos = { ...nextPos };
      if (elevationFor) {
        entity.elevation = elevation;
        if (entity === this.player) this.updatePlayerShadow();
      }
      entity.sprite.setDepth(10 + nextPos.col + nextPos.row + surfaceDepth);

      this.tweens.add({
        targets: entity.sprite,
        x: targetIso.x,
        y: targetIso.y - tileSurfaceYOffsetPx(elevation),
        duration: elevationFor ? 150 : 165,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
          if (elevationFor && entity.shadow) {
            entity.shadow.setPosition(targetIso.x, targetIso.y);
          }
          this.updateHpBar(
            entity.hpBar,
            entity.sprite.x,
            entity.sprite.y,
            entity.stats.pv,
            entity.stats.maxPv,
          );
        },
        onComplete: () => stepNext(index + 1),
      });
    };

    stepNext(0);
  }

  private damagePlayer(amount: number, label: string, color: number) {
    // Fúria Primal aumenta o dano recebido; o valor vem do efeito da habilidade.
    // Recuar (manobra defensiva) anula o dano até o próximo turno.
    const total = this.player.stats.classImmuneToDamage
      ? 0
      : Math.max(0, amount + (this.player.stats.classDamageTaken ?? 0));
    this.player.stats.pv = Math.max(0, this.player.stats.pv - total);
    this.updateHpBar(
      this.player.hpBar,
      this.player.sprite.x,
      this.player.sprite.y,
      this.player.stats.pv,
      this.player.stats.maxPv,
    );
    this.spawnFloatingText(
      this.player.pos,
      this.player.stats.classImmuneToDamage
        ? 'Imune!'
        : total === amount
          ? label
          : `-${total} PV`,
      color,
      this.getPlayerHeight(),
    );
  }

  private spawnFloatingText(pos: GridPos, text: string, color: number, elevation = 0) {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const originY = iso.y - tileSurfaceYOffsetPx(elevation);
    const hexColor = `#${color.toString(16).padStart(6, '0')}`;

    const label = this.add
      .text(iso.x, originY - 52, text, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: hexColor,
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(100);

    this.tweens.add({
      targets: label,
      y: originY - 82,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private getAliveEnemies(): EnemyEntity[] {
    return this.enemies.filter((e) => e.stats.pv > 0);
  }

  private findAliveEnemyAt(tile: GridPos): EnemyEntity | undefined {
    return this.getAliveEnemies().find(
      (e) => e.pos.col === tile.col && e.pos.row === tile.row,
    );
  }

  private findAliveEnemyById(enemyId: string): EnemyEntity | undefined {
    return this.getAliveEnemies().find((enemy) => enemy.stats.id === enemyId);
  }

  private getObstaclesFor(movingUnitPos: GridPos, elevation = 0): GridObstacles {
    // Um personagem elevado pode atravessar obstáculos da mesma altura ou menor.
    // Inimigos e companheiros chamam sem altura (0): para eles nada muda.
    const blocked =
      elevation > 0
        ? this.blocked.map((row, rowIndex) =>
            row.map((value, colIndex) => {
              if (!value) return false;
              const obstacle = this.obstacles.get(posKey({ col: colIndex, row: rowIndex }));
              return obstacle ? obstacle.height > elevation : true;
            }),
          )
        : this.blocked;
    const occupiedKeys = new Set<string>();
    if (
      this.player.pos.col !== movingUnitPos.col ||
      this.player.pos.row !== movingUnitPos.row
    ) {
      occupiedKeys.add(posKey(this.player.pos));
    }
    for (const enemy of this.getAliveEnemies()) {
      if (
        enemy.pos.col !== movingUnitPos.col ||
        enemy.pos.row !== movingUnitPos.row
      ) {
        occupiedKeys.add(posKey(enemy.pos));
      }
    }
    for (const companion of this.companions) {
      if (companion.stats.pv <= 0) continue;
      if (
        companion.pos.col !== movingUnitPos.col ||
        companion.pos.row !== movingUnitPos.row
      ) {
        occupiedKeys.add(posKey(companion.pos));
      }
    }
    return { blocked, occupiedKeys };
  }

  private recomputeReachable() {
    // Cada clique em Mover gasta 1 PA e cobre até `movementTilesPerPa` espaços.
    // O highlight mostra apenas o alcance deste próximo PA, não o total acumulado.
    const maxTiles =
      this.player.stats.pa > 0 ? this.movementTilesPerPa : 0;
    const tiles = getReachableTiles(
      this.player.pos,
      maxTiles,
      this.getObstaclesFor(this.player.pos, this.getPlayerHeight()),
    );
    this.reachableTiles = new Map(
      [...tiles.entries()].map(([key, dist]) => [
        key,
        Math.ceil(dist / this.movementTilesPerPa),
      ]),
    );
  }

  private resetActionCounts() {
    this.actionCounts = {
      MOVE: 0,
      BASIC_ATTACK: 0,
      RUNA: 0,
      JUMP: 0,
    };
    if (this.turnNumber > 1 && this.player?.stats.exhausted) {
      this.player.stats.exhausted = false;
    }
  }

  private redrawOverlays() {
    this.highlightGraphics.clear();
    if (this.phase === 'PLAYER_TURN') {
      // Ameaça inimiga: alcance imediato (corpo a corpo ou projétil), em vermelho fraco.
      for (const enemy of this.getAliveEnemies()) {
        const isRanged =
          enemy.stats.tier === 'ELITE' && enemy.attacksThisTurn === 1;
        const range = isRanged ? 3 : 1;
        for (let row = 0; row < GRID_SIZE; row++) {
          for (let col = 0; col < GRID_SIZE; col++) {
            const d = chebyshevDistance(enemy.pos, { col, row });
            if (d === 0 || d > range) continue;
            if (
              this.blocked[row][col] ||
              this.findAliveEnemyAt({ col, row }) ||
              (this.player.pos.col === col && this.player.pos.row === row)
            ) {
              continue;
            }
            this.drawIsoDiamond(
              this.highlightGraphics,
              col,
              row,
              0xef4444,
              0.1,
              0xf87171,
              0.3,
            );
          }
        }
      }

      if (this.actionMode === 'MOVE') {
        for (const key of this.reachableTiles.keys()) {
          const [col, row] = key.split(',').map(Number);
          this.drawIsoDiamond(this.highlightGraphics, col, row, 0x22c55e, 0.3, 0x4ade80, 0.95);
        }
      } else if (this.actionMode === 'RUNA') {
        const runa = this.availableRunas.find((r) => r.id === this.selectedRunaId);
        const isSelf = runa?.circulo === 'Reforço' || runa?.nome === 'Cura';
        if (isSelf) {
          this.drawIsoDiamond(
            this.highlightGraphics,
            this.player.pos.col,
            this.player.pos.row,
            0x22c55e,
            0.35,
            0x4ade80,
            1,
          );
        } else {
          for (let row = 0; row < GRID_SIZE; row++) {
            for (let col = 0; col < GRID_SIZE; col++) {
              const d = manhattanDistance(this.player.pos, { col, row });
              if (d > 0 && d <= 3 && !this.blocked[row][col]) {
                this.drawIsoDiamond(this.highlightGraphics, col, row, 0xa855f7, 0.28, 0xc084fc, 0.9);
              }
            }
          }
        }
      } else {
        const color = 0xef4444;
        for (let row = 0; row < GRID_SIZE; row++) {
          for (let col = 0; col < GRID_SIZE; col++) {
            if (isMeleeAdjacent(this.player.pos, { col, row }) && !this.blocked[row][col]) {
              this.drawIsoDiamond(this.highlightGraphics, col, row, color, 0.3, color, 0.95);
            }
          }
        }
      }
    }
    this.drawHoverAndPath();
  }

  private drawHoverAndPath() {
    this.pathGraphics.clear();
    if (this.phase !== 'PLAYER_TURN') return;

    const tile =
      this.hoveredTile ??
      (this.actionMode === 'JUMP' ? this.contextTarget?.tile ?? null : null);
    if (!tile) return;

    this.drawIsoDiamond(
      this.pathGraphics,
      tile.col,
      tile.row,
      0xfef08a,
      0.18,
      0xfacc15,
      1,
    );

    if (this.actionMode === 'JUMP') {
      this.drawJumpArc(tile);
      return;
    }
    if (this.actionMode !== 'MOVE') return;
    if (!this.reachableTiles.has(posKey(tile))) return;

    const path = findPath(
      this.player.pos,
      tile,
      this.getObstaclesFor(this.player.pos),
    );
    if (!path || path.length === 0) return;

    const points = [this.player.pos, ...path].map((p) =>
      gridToIso(p.col, p.row, this.origin),
    );

    this.pathGraphics.lineStyle(3, 0xfacc15, 0.95);
    this.pathGraphics.beginPath();
    this.pathGraphics.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      this.pathGraphics.lineTo(points[i].x, points[i].y);
    }
    this.pathGraphics.strokePath();
  }

  /** Linha parabólica mostrando exatamente onde o pulo vai terminar. */
  private drawJumpArc(tile: GridPos) {
    const plan = this.buildJumpPlan(tile);
    if (!plan.valid) return;

    const startIso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
    const endIso = gridToIso(tile.col, tile.row, this.origin);
    const start = {
      x: startIso.x,
      y: startIso.y - tileSurfaceYOffsetPx(this.getPlayerHeight()),
    };
    const end = {
      x: endIso.x,
      y: endIso.y - tileSurfaceYOffsetPx(this.obstacles.get(posKey(tile))?.height ?? 0),
    };
    const arc = calculateParabolicArc(start, end, plan.capacity, plan.distance);
    const color = plan.contestEnemy ? 0xf87171 : 0x22d3ee;

    this.pathGraphics.lineStyle(3, color, 0.95);
    this.pathGraphics.beginPath();
    this.pathGraphics.moveTo(arc[0].x, arc[0].y);
    for (let i = 1; i < arc.length; i += 1) {
      this.pathGraphics.lineTo(arc[i].x, arc[i].y);
    }
    this.pathGraphics.strokePath();

    // Marcador no destino: deixa claro o tile de pouso mesmo com o arco longo.
    this.pathGraphics.fillStyle(color, 0.22);
    this.pathGraphics.fillCircle(end.x, end.y, 12);
    this.pathGraphics.lineStyle(2, color, 1);
    this.pathGraphics.strokeCircle(end.x, end.y, 12);
  }

  private drawIsoDiamond(
    gfx: Phaser.GameObjects.Graphics,
    col: number,
    row: number,
    fillColor: number,
    fillAlpha: number,
    lineColor: number,
    lineAlpha: number,
  ) {
    const { x, y } = gridToIso(col, row, this.origin);
    const halfW = TILE_WIDTH / 2;
    const halfH = TILE_HEIGHT / 2;

    gfx.fillStyle(fillColor, fillAlpha);
    gfx.lineStyle(1.5, lineColor, lineAlpha);
    gfx.beginPath();
    gfx.moveTo(x, y - halfH);
    gfx.lineTo(x + halfW, y);
    gfx.lineTo(x, y + halfH);
    gfx.lineTo(x - halfW, y);
    gfx.closePath();
    gfx.fillPath();
    gfx.strokePath();
  }

  /** Publica o confronto de dados. O HUD decide quando fechar o card. */
  private showDiceRoll(
    display: Omit<DiceRollDisplay, 'id' | 'decision'> & {
      decision?: DiceRollDecision | null;
    },
  ) {
    const id = ++this.diceRollSeq;
    this.diceRoll = {
      id,
      decision: null,
      // Ataques contra alvos com ND usam a dificuldade do próprio ataque como
      // meta do defensor; reações podem sobrescrever com a meta correta.
      defenderDifficulty: display.attackerRoll.difficulty,
      ...display,
    };
    this.emitUIState();
  }

  /** Cria um teste do jogador que fica pendente até a confirmação. */
  private presentPlayerRoll(
    params: Omit<PendingPlayerRollContext, 'id' | 'rerollsUsed' | 'lastRerolledIndices'>,
  ) {
    const auto = this.player.stats.autoSuccesses ?? 0;
    let roll = params.roll;
    if (auto > 0) {
      const extraSuccesses = (roll.extraSuccesses ?? 0) + auto;
      const successes = getDiceSuccesses(roll.rolls) + extraSuccesses;
      roll = {
        ...roll,
        extraSuccesses,
        successes,
        mos: successes - roll.difficulty,
        tier: classifyRollTier(successes - roll.difficulty, roll.rolls),
      };
      this.player.stats.autoSuccesses = 0;
      this.addLog(`Reforço: ${auto} sucesso(s) automático(s) aplicado(s).`, 'arcane');
    }

    const pending: PendingPlayerRollContext = {
      ...params,
      roll,
      id: ++this.diceRollSeq,
      rerollsUsed: 0,
      lastRerolledIndices: [],
    };
    this.pendingPlayerRoll = pending;
    this.publishPendingRoll(pending);
    this.emitUIState();
  }

  /** CAR concede a primeira re-rolagem de um teste de magia sem custo. */
  private rerollCostFor(pending: PendingPlayerRollContext): number {
    if (
      pending.magicTest &&
      this.player.stats.keyAttribute === 'carisma' &&
      this.carMagicRerollAvailable
    ) {
      return 0;
    }
    const free = this.player.stats.freeRerolls ?? 0;
    if (free > 0) {
      this.player.stats.freeRerolls = free - 1;
      return 0;
    }
    return PERFECTIONIST_IMPETUS.rerollCost;
  }

  private publishPendingRoll(pending: PendingPlayerRollContext) {
    const { result, tone } = pending.describe(pending.roll);
    const decision: DiceRollDecision = {
      kind: 'PLAYER_TEST',
      rerollCost: this.rerollCostFor(pending),
      failedDice: countFailedDice(pending.roll),
      rerollsUsed: pending.rerollsUsed,
      lastRerolledIndices: [...pending.lastRerolledIndices],
    };
    this.diceRoll = {
      id: pending.id,
      label: pending.label,
      attackerName: pending.attackerName,
      attackerRoll: pending.roll,
      defenderName: pending.defenderName,
      defenderRoll: pending.defenderRoll,
      defenderDifficulty: pending.defenderDifficulty,
      result,
      tone: tone ?? pending.tone,
      decision,
    };
  }

  private addLog(
    message: string,
    tone: CombatLogEntry['tone'],
    roll?: DiceRollResult,
  ) {
    this.logs = [
      { id: this.logCounter++, message, tone, roll },
      ...this.logs,
    ].slice(0, 14);
  }

  private emitUIState() {
    if (!this.onStateChange) return;

    const pendingReaction: PendingReaction | null = this.pendingReactionCtx
      ? {
          id: this.pendingReactionCtx.id,
          trigger: this.pendingReactionCtx.trigger,
          attackerId: this.pendingReactionCtx.attacker.stats.id,
          attackerName: this.pendingReactionCtx.attacker.stats.name,
          attackerRoll: this.pendingReactionCtx.attackerRoll,
          potentialDamage: this.pendingReactionCtx.potentialDamage,
          options: this.pendingReactionCtx.options,
        }
      : null;

    const hoveredCost =
      this.hoveredTile && this.actionMode === 'MOVE'
        ? (this.reachableTiles.get(posKey(this.hoveredTile)) ?? null)
        : this.hoveredTile && this.actionMode === 'JUMP' && this.buildJumpPlan(this.hoveredTile).valid
          ? 1
          : null;

    const rule = this.classAbilityRule;
    const classAbility: ClassAbilityView | null = rule
      ? {
          id: rule.id,
          name: rule.name,
          classId: rule.classId,
          className: rule.className,
          paCost: rule.paCost,
          impetusCost: rule.impetusCost,
          pmCost: rule.pmCost,
          range: rule.range,
          effect: rule.effect,
          usesPer: rule.usesPer,
          usedThisCombat: this.classAbilityUsedThisCombat,
          usedThisRound: this.classAbilityUsedThisRound,
        }
      : null;

    const active = this.getActiveInitiativeEntry();
    const activeAllyId =
      active?.actor.kind === 'ALLY' ? (active.actor.entityIds[0] ?? null) : null;
    const companions: CompanionSummary[] = this.companions
      .filter((companion) => companion.stats.pv > 0)
      .map((companion) => ({
        id: companion.definition.id,
        name: companion.definition.name,
        pv: companion.stats.pv,
        maxPv: companion.stats.maxPv,
        role: companion.definition.role,
        range: companion.definition.range,
        isActive: companion.definition.id === activeAllyId,
        conditions: [...companion.stats.conditions],
      }));
    const party: PartyMemberSummary[] = [
      {
        id: 'player',
        name: this.player.stats.name,
        pv: this.player.stats.pv,
        maxPv: this.player.stats.maxPv,
        shield: this.player.stats.shield,
        isActive: active?.actor.kind === 'PLAYER',
        conditions: [...(this.player.stats.conditions ?? [])],
      },
      ...companions.map((companion) => ({
        id: companion.id,
        name: companion.name,
        pv: companion.pv,
        maxPv: companion.maxPv,
        isActive: companion.isActive,
        conditions: companion.conditions,
      })),
    ];

    this.onStateChange({
      phase: this.phase,
      turnNumber: this.turnNumber,
      actionMode: this.actionMode,
      actionCounts: { ...this.actionCounts },
      availableRunas: this.availableRunas,
      selectedRunaId: this.selectedRunaId,
      activeAbilityId: this.activeAbilityId,
      runeLevels: { ...this.runeLevels },
      availableSpells: this.availableSpells,
      sheetAbilities: this.sheetAbilities,
      classAbility,
      movementTilesPerPa: this.movementTilesPerPa,
      suppressionRecovery: this.suppressionRecovery,
      ranged: this.getRangedInfo(),
      player: { ...this.player.stats },
      playerPos: { ...this.player.pos },
      playerElevation: this.getPlayerHeight(),
      calledShot: this.calledShot,
      party,
      companions,
      enemies: this.enemies.map((e) => ({ ...e.stats })),
      initiative: this.initiativeEntries.map((entry) => ({
        ...entry,
        actor: { ...entry.actor, entityIds: [...entry.actor.entityIds] },
        card: { ...entry.card },
      })),
      activeInitiativeId: this.activeInitiativeId,
      enemyClock: this.enemyClock,
      enemyClockMax: ENEMY_CLOCK_MAX,
      pendingReaction,
      reactionAvailable: this.reactionAvailable,
      diceRoll: this.diceRoll,
      hoveredTile: this.hoveredTile ? { ...this.hoveredTile } : null,
      hoveredCost,
      contextTarget: this.contextTarget ? { ...this.contextTarget } : null,
      revealedSecrets: Object.fromEntries(
        [...this.revealedSecrets.entries()].map(([id, secrets]) => [
          id,
          [...secrets],
        ]),
      ),
      logs: [...this.logs],
    });
  }
}

function heightOrMin(h: number): number {
  return Math.max(1, h);
}