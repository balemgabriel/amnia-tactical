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
import { runeCircleColorNumber } from '@/data/runeCircleColors';
import { getShopItem } from '@/data/shop';
import { STRUCTURE_ORIGIN_Y, TEXTURE_KEYS } from '@/game/assets';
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
  maneuverSaveApplies,
  type ManeuverEffect,
  type ManeuverRule,
} from '@/game/combat/maneuvers';
import {
  applyManeuverStatuses,
  clearTurnStatuses,
  getManeuverUsesThisTurn,
  recordManeuverUse,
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
  getGrappleEnemyDice,
  getThrowDistance,
  planThrow,
  resolveGrappleContest,
} from '@/game/grapple';
import {
  buildCustomMapBoard,
  getEnemyDefinitionForTier,
  type TerrainType,
} from '@/game/customMap';
import { getEnemyBoardIcons } from '@/game/statusIcons';
import {
  appliesDebuff,
  isOverloaded,
  isProjectileSpell,
  isSelfCast,
  overloadFailureDamage,
  overloadMagicBonusDamage,
  overloadSaveDc,
  overloadSaveDice,
  syncOverloadCondition,
} from '@/game/magicRules';
import {
  createSpellId,
  describeSpellReach,
  formatCreatedSpellName,
  getFormPmCost,
  getSpellPmCost,
  getSpellShapeTiles,
  getSpellSizeCap,
  isSpellForm,
  normalizeSpellSize,
  revalidateCreatedSpell,
  type SpellDraftView,
  type SpellForm,
} from '@/game/spellCreation';
import {
  blocksMovement,
  blocksSight,
  createMapFeature,
  damageMapFeature,
  describeMapFeature,
  hasLineOfSight,
  toggleMapFeature,
  windowCrossing,
} from '@/game/mapFeatures';
import {
  getStructureHeight,
  grappleStructure as canGrappleStructure,
  isStructureKind,
  repositionStructure as canRepositionStructure,
  structureStats,
  throwStructure as planStructureThrow,
} from '@/game/structures';
import {
  facingLabel,
  getStealthDice,
  hearsNoise,
  isInVisionCone,
  noiseDifficulty,
  noiseRadius,
  rotateFacing,
  STEALTH_PERCEPTION,
  STEALTH_VISION,
  stealthDetectionOutcome,
} from '@/game/stealthRules';
import {
  describeRangedPenalty,
  effectivePrecisionDice,
  getEquippedRangedAttack,
  rangedPenaltyDice,
  RANGED_ATTACK_RANGE_TILES,
  type RangedAttackKind,
} from '@/game/rangedRules';
import { applyMagicEffects, getMagicLevelBonus } from '@/game/magicEffects';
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
  coneTilesToward,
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
  MapFeature,
  MapFeatureKind,
  PartyMemberSummary,
  PendingReaction,
  StealthAlert,
  StealthAreaView,
  StealthSentinelView,
  PlayerStats,
  ReactionOption,
  ReactionTrigger,
  ReactionType,
  StructureItemStack,
  TurnPhase,
  WallMaterial,
} from '@/types/game';
import type {
  AttackParams,
  CombatEnemyState,
  EnemyDefinition,
  InitiativeEntry,
  WeakPoint,
} from '@/types/combat';
import type { CompanionDefinition } from '@/types/shop';
import { MAX_COMPANIONS } from '@/types/shop';
import type { AmniaMapData } from '@/types/map';

const ENEMY_CLOCK_MAX = 8;

/** Raio interno/sprite do halo de x-ray; o externo cresce um espaço do grid. */
const XRAY_INNER_RADIUS = 16;
const XRAY_OUTER_RADIUS = 52 + TILE_HEIGHT;
const XRAY_TEXTURE_RADIUS = 62;
/** Opacidade mínima no centro do halo (à frente/atrás na projeção). */
const XRAY_MIN_ALPHA = { front: 0.18, back: 0.4 };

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

/** Área de Treino: escada de alturas escaláveis + um muro para testar pulo. */
const TRAINING_OBSTACLES: ObstacleTile[] = [
  // Deslocados duas linhas para baixo/esquerda na projeção para não cobrirem
  // as paredes/portas/janelas no topo do tabuleiro.
  { col: 2, row: 4, height: 1, climbable: true },
  { col: 3, row: 4, height: 2, climbable: true },
  { col: 4, row: 4, height: 3, climbable: true },
  { col: 2, row: 5, height: 2, climbable: true },
  { col: 5, row: 6, height: 3, climbable: true },
  { col: 7, row: 8, height: 1, climbable: true },
  { col: 6, row: 9, height: 2, climbable: true },
  { col: 8, row: 5, height: 3, climbable: false },
];

/** Um dummy de cada tier, longe da escada e do jogador. */
const TRAINING_DUMMY_SPAWNS: GridPos[] = [
  { col: 4, row: 5 },
  { col: 6, row: 6 },
  { col: 8, row: 1 },
  { col: 8, row: 8 },
];

/** Paredes de teste: madeira com porta, tijolos com janela e pedra com porta. */
const TRAINING_MAP_FEATURES: Array<
  GridPos & { id: string; kind: MapFeatureKind; material: WallMaterial }
> = [
  { id: 'feature-madeira-1', col: 3, row: 1, kind: 'wall', material: 'madeira' },
  { id: 'feature-madeira-door', col: 4, row: 1, kind: 'door', material: 'madeira' },
  { id: 'feature-tijolos-1', col: 5, row: 1, kind: 'wall', material: 'tijolos' },
  { id: 'feature-tijolos-window', col: 6, row: 1, kind: 'window', material: 'tijolos' },
  { id: 'feature-pedra-1', col: 7, row: 1, kind: 'wall', material: 'pedra' },
  { id: 'feature-pedra-2', col: 7, row: 2, kind: 'door', material: 'pedra' },
  { id: 'feature-pedra-3', col: 7, row: 3, kind: 'wall', material: 'pedra' },
];

/** Área isolada de stealth: poucos pilares e uma linha de paredes para testar cones. */
const STEALTH_OBSTACLES: ObstacleTile[] = [
  { col: 2, row: 2, height: 1, climbable: true },
  { col: 3, row: 2, height: 2, climbable: true },
  { col: 6, row: 5, height: 2, climbable: true },
  { col: 8, row: 3, height: 3, climbable: false },
];

const STEALTH_MAP_FEATURES: Array<
  GridPos & { id: string; kind: MapFeatureKind; material: WallMaterial }
> = [
  { id: 'stealth-madeira', col: 4, row: 1, kind: 'wall', material: 'madeira' },
  { id: 'stealth-madeira-door', col: 5, row: 1, kind: 'door', material: 'madeira' },
  { id: 'stealth-tijolos-window', col: 6, row: 1, kind: 'window', material: 'tijolos' },
  { id: 'stealth-pedra', col: 7, row: 1, kind: 'wall', material: 'pedra' },
  { id: 'stealth-pedra-door', col: 7, row: 2, kind: 'door', material: 'pedra' },
];

/** Sentinelas inertes, um por tier, each facing uma direção diferente. */
const STEALTH_SENTINEL_SPAWNS: Array<GridPos & { facing: GridPos }> = [
  { col: 4, row: 4, facing: { col: 0, row: -1 } },
  { col: 7, row: 6, facing: { col: -1, row: 0 } },
  { col: 2, row: 7, facing: { col: 1, row: 0 } },
  { col: 8, row: 1, facing: { col: 0, row: 1 } },
];

interface EnemySpawn {
  definition: EnemyDefinition;
  pos: GridPos;
  facing?: GridPos;
}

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
  /** Ícones de condição (mão fechada, corrente, caído) sob o sprite. */
  statusText: Phaser.GameObjects.Text;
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

/** Magias criadas no HUD sobrevivem à recriação da cena ao trocar de ficha. */
const CREATED_SPELLS_KEY = 'amnia:created-spells';

/** Conjuração montada no HUD: runa isolada ou magia com várias runas. */
interface ActiveCast {
  abilityId: string;
  label: string;
  /** IDs originais da ficha; a identidade da runa é o slug, sem o nível. */
  runaIds: string[];
  /** Entradas reais do catálogo no nível escolhido (1-5 por enquanto). */
  runes: Runa[];
  /** Custo já calculado: runas no nível escolhido + taxa fixa da forma. */
  totalPmCost: number;
  form: SpellForm;
  size: number | null;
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
  /** Estruturas destrutíveis (só na Área de Treino); fora de `obstacles`. */
  private mapFeatures: MapFeature[] = [];
  /** Chaves das superfícies adicionadas por estruturas (balcão, baú, caixote, escadaria). */
  private structureSurfaceKeys = new Set<string>();
  /** Caixote agarrado pelo jogador; null quando as mãos estão livres. */
  private carriedStructureId: string | null = null;
  /** Itens dropados no chão por estruturas destruídas ou contêineres esvaziados. */
  private groundItems = new Map<string, StructureItemStack[]>();
  /** Mapa carregado pelo editor; null usa o layout de playtest. */
  private customMap: AmniaMapData | null = null;
  /** Dimensões efetivas do tabuleiro (10x10 no playtest, 4x4–20x20 no editor). */
  private gridCols = GRID_SIZE;
  private gridRows = GRID_SIZE;
  /** Terreno visual do editor: difícil/perigoso tinge o piso. */
  private terrain = new Map<string, TerrainType>();

  private tileSprites: Phaser.GameObjects.Image[] = [];
  /** Pilares do tabuleiro, separados do piso para aplicar o x-ray. */
  private obstacleSprites: Phaser.GameObjects.Image[] = [];
  /** Halo suave que segue o jogador e revela o que está atrás de obstáculos. */
  private xraySprite!: Phaser.GameObjects.Image;
  private featureSprites = new Map<
    string,
    { body: Phaser.GameObjects.Image; hpBar: Phaser.GameObjects.Graphics }
  >();
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private stealthGraphics!: Phaser.GameObjects.Graphics;
  /** Prévia roxa da forma da magia (toque, linha, cone, área...). */
  private spellPreviewGraphics!: Phaser.GameObjects.Graphics;

  private player!: PlayerEntity;
  private enemies: EnemyEntity[] = [];
  private companions: CompanionEntity[] = [];
  private selectedCompanionId: string | null = null;

  private availableRunas: Runa[] = [];
  private selectedRunaId: string = PLAYTEST_RUNA_IDS[0];
  private availableSpells: ImportedSpellSummary[] = [];
  /** Magias criadas no HUD; preservadas entre resets e importações de ficha. */
  private createdSpells: ImportedSpellSummary[] = [];
  private sheetAbilities: ImportedAbilitySummary[] = [];
  /** `rune:<id>` ou `spell:<id>`; null fecha o card de conjuração. */
  private activeAbilityId: string | null = null;
  /** Nível escolhido por slug de runa; o PM só é debitado na conjuração. */
  private runeLevels: Record<string, number> = {};
  /** Forma/tamanho em edição no card; Toque nunca guarda tamanho. */
  private activeSpellForm: SpellForm = 'toque';
  private activeSpellSize: number | null = null;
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
  /**
   * Arraste livre da câmera com o botão do meio. Nulo quando a câmera está fixa.
   * As posições são em coordenadas de tela; o scroll é em coordenadas de mundo.
   */
  private cameraDrag: {
    startX: number;
    startY: number;
    scrollX: number;
    scrollY: number;
  } | null = null;
  private reachableTiles = new Map<string, number>();
  /** Arremessar pendente: o jogador escolhe o tile de destino no tabuleiro. */
  private pendingThrow: { enemyId: string; maxDistance: number } | null = null;
  /** Card do botão direito; posição em proporção do canvas para o HUD. */
  private contextTarget: BoardContextTarget | null = null;
  /** Informações secretas já reveladas por "Analisar criatura". */
  private revealedSecrets = new Map<string, EnemySecretKind[]>();

  private logs: CombatLogEntry[] = [];
  private logCounter = 1;
  private isDestroyed = false;
  /** Área de Treino: obstáculos de escalada e dummies inertes que revivem. */
  private trainingMode = false;
  /** Área isolada de stealth: também usa dummies inertes e reset sem perder a ficha. */
  private stealthMode = false;
  private stealthNoise = 0;
  private sentinelFacings = new Map<string, GridPos>();
  private sentinelAlerts = new Map<string, StealthAlert>();

  private onStateChange?: (state: GameUIState) => void;

  constructor(onStateChange?: (state: GameUIState) => void) {
    super('TacticalScene');
    this.onStateChange = onStateChange;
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
      classMarkedDamage: 0,
      classHidden: false,
      classEnemyDifficulty: 0,
      opportunityDefenseDice: 0,
      opportunityImmune: false,
      dodgeNextAttackPenalty: 0,
      dodgeAllAttacksPenalty: 0,
      heroicJumpAttackDice: 0,
    };
  }

  private clearClassBuffs() {
    Object.assign(this.player.stats, this.freshClassBuffs());
  }

  /** Cap de espaços da forma: o atributo-chave da ficha (mínimo 1). */
  private getSpellSizeCap(): number {
    return getSpellSizeCap(
      this.importedLoadout?.stats.keyAttributeValue ??
        DEFAULT_PLAYER_STATS.keyAttributeValue,
    );
  }

  private resetSpellDraft(form: SpellForm = 'toque', size: number | null = null) {
    this.activeSpellForm = form;
    this.activeSpellSize = normalizeSpellSize(form, size, this.getSpellSizeCap());
  }

  private getSpellDraft(): SpellDraftView {
    return {
      form: this.activeSpellForm,
      size: normalizeSpellSize(
        this.activeSpellForm,
        this.activeSpellSize,
        this.getSpellSizeCap(),
      ),
      sizeCap: this.getSpellSizeCap(),
    };
  }

  /** Buffs/cura não usam forma de ataque: aplicam no próprio tile. */
  private isSelfCastSelection(): boolean {
    const cast = this.getActiveCast();
    if (cast) return isSelfCast(cast.runes);
    const runa = this.availableRunas.find((r) => r.id === this.selectedRunaId);
    return Boolean(
      runa && (runa.circulo === 'Reforço' || runa.nome === 'Cura'),
    );
  }

  /** Tiles da forma atual, já sem obstáculos e com linha de visão. */
  private getActiveSpellShapeTiles(target: GridPos | null): GridPos[] {
    const draft = this.getSpellDraft();
    return getSpellShapeTiles({
      form: draft.form,
      origin: this.player.pos,
      target,
      size: draft.size,
      gridCols: this.gridCols,
      gridRows: this.gridRows,
    }).filter(
      (tile) =>
        !this.blocked[tile.row]?.[tile.col] &&
        !this.tileHasBlockingFeature(tile) &&
        this.sceneHasLineOfSight(this.player.pos, tile),
    );
  }

  /** Prévia roxa da forma escolhida, seguindo o tile sob o mouse. */
  private drawSpellPreview() {
    this.spellPreviewGraphics.clear();
    if (this.actionMode !== 'RUNA' || this.isSelfCastSelection()) return;

    const tiles = this.getActiveSpellShapeTiles(this.hoveredTile);
    for (const tile of tiles) {
      this.drawIsoDiamond(
        this.spellPreviewGraphics,
        tile.col,
        tile.row,
        0xa855f7,
        0.28,
        0xc084fc,
        0.9,
      );
    }

    if (
      this.hoveredTile &&
      tiles.some(
        (tile) =>
          tile.col === this.hoveredTile?.col &&
          tile.row === this.hoveredTile?.row,
      )
    ) {
      this.drawIsoDiamond(
        this.spellPreviewGraphics,
        this.hoveredTile.col,
        this.hoveredTile.row,
        0xc084fc,
        0.32,
        0xf0abfc,
        1,
      );
    }
  }

  /** Esfera simples de conjuração, colorida pelo círculo da runa principal. */
  private playSpellAnimation(target: GridPos | null, runa: Runa | undefined) {
    if (this.isDestroyed || !this.player?.sprite) return;
    const color = runeCircleColorNumber(runa?.circulo ?? 'Miscelâneas');
    const startX = this.player.sprite.x;
    const startY = this.player.sprite.y - 28;
    let endX = startX;
    let endY = startY;

    if (target) {
      const enemy = this.findAliveEnemyAt(target);
      if (enemy) {
        endX = enemy.sprite.x;
        endY = enemy.sprite.y - 28;
      } else {
        const iso = gridToIso(target.col, target.row, this.origin);
        const elevation = this.obstacles.get(posKey(target))?.height ?? 0;
        endX = iso.x;
        endY = iso.y - tileSurfaceYOffsetPx(elevation) - 28;
      }
    }

    const glow = this.add
      .circle(startX, startY, 14, color, 0.3)
      .setDepth(79)
      .setBlendMode(Phaser.BlendModes.ADD);
    const core = this.add.circle(startX, startY, 7, color, 0.95).setDepth(80);
    const distance = Phaser.Math.Distance.Between(startX, startY, endX, endY);

    if (distance < 2) {
      this.tweens.add({
        targets: [glow, core],
        scale: 2.2,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => {
          glow.destroy();
          core.destroy();
        },
      });
      return;
    }

    this.tweens.add({
      targets: [glow, core],
      x: endX,
      y: endY,
      duration: Phaser.Math.Clamp(distance * 3.2, 180, 420),
      ease: 'Sine.easeIn',
      onComplete: () => {
        const flash = this.add.circle(endX, endY, 10, color, 0.75).setDepth(80);
        this.tweens.add({
          targets: flash,
          scale: 2.4,
          alpha: 0,
          duration: 240,
          ease: 'Quad.easeOut',
          onComplete: () => flash.destroy(),
        });
        glow.destroy();
        core.destroy();
      },
    });
  }

  private loadCreatedSpells(): ImportedSpellSummary[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(CREATED_SPELLS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((entry): entry is ImportedSpellSummary =>
          Boolean(
            entry &&
              typeof entry === 'object' &&
              typeof entry.id === 'string' &&
              typeof entry.name === 'string' &&
              Array.isArray(entry.runaIds) &&
              typeof entry.basePmCost === 'number',
          ),
        )
        .map((spell) => ({
          ...spell,
          runaIds: [...spell.runaIds],
          runes: Array.isArray(spell.runes)
            ? spell.runes.map((rune) => ({ ...rune }))
            : [],
          conditions: Array.isArray(spell.conditions) ? [...spell.conditions] : [],
        }));
    } catch {
      return [];
    }
  }

  private persistCreatedSpells() {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        CREATED_SPELLS_KEY,
        JSON.stringify(this.createdSpells),
      );
    } catch {
      // Preferência não crítica: as magias seguem disponíveis nesta sessão.
    }
  }

  /** Revalida o tamanho das magias da ficha e das criadas na sessão. */
  private refreshAvailableSpells() {
    const cap = this.getSpellSizeCap();
    const importedSpells = (this.importedLoadout?.spells ?? []).map((spell) =>
      revalidateCreatedSpell(spell, cap),
    );
    this.createdSpells = this.createdSpells.map((spell) => {
      const revalidated = revalidateCreatedSpell(spell, cap);
      return {
        ...revalidated,
        name: formatCreatedSpellName(
          spell.name,
          revalidated.form,
          revalidated.size,
        ),
      };
    });
    this.availableSpells = [...importedSpells, ...this.createdSpells];
    this.persistCreatedSpells();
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
    this.spellPreviewGraphics = this.add.graphics().setDepth(4.5);
    this.pathGraphics = this.add.graphics().setDepth(5);
    this.stealthGraphics = this.add.graphics().setDepth(3);

    this.xraySprite = this.add
      .image(0, 0, TEXTURE_KEYS.XRAY_REVEAL)
      .setOrigin(0.5)
      .setDepth(60)
      .setScale(0.82)
      .setAlpha(0.9)
      .setVisible(false);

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
    if (this.createdSpells.length === 0) {
      this.createdSpells = this.loadCreatedSpells();
    }
    this.refreshAvailableSpells();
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
    this.resetSpellDraft();
    this.diceRoll = null;
    this.pendingPlayerRoll = null;
    this.carMagicRerollAvailable = true;

    const customBoard = this.customMap ? buildCustomMapBoard(this.customMap) : null;
    this.gridCols = customBoard?.cols ?? GRID_SIZE;
    this.gridRows = customBoard?.rows ?? GRID_SIZE;

    const obstacleLayout = customBoard
      ? customBoard.obstacles
      : this.stealthMode
        ? STEALTH_OBSTACLES
        : this.trainingMode
          ? TRAINING_OBSTACLES
          : INITIAL_OBSTACLES;
    this.blocked = createEmptyGrid(this.gridCols, this.gridRows);
    this.obstacles = new Map(
      obstacleLayout.map((obstacle) => [
        posKey(obstacle),
        {
          col: obstacle.col,
          row: obstacle.row,
          height: obstacle.height,
          climbable: obstacle.climbable,
        },
      ]),
    );
    for (const obs of obstacleLayout) {
      this.blocked[obs.row][obs.col] = true;
    }
    // Paredes não entram em `obstacles`: não podem ser escaladas como pilares.
    this.mapFeatures = customBoard
      ? customBoard.features
      : this.stealthMode
        ? STEALTH_MAP_FEATURES.map((feature) => createMapFeature(feature))
        : this.trainingMode
          ? TRAINING_MAP_FEATURES.map((feature) => createMapFeature(feature))
          : [];
    this.terrain = customBoard?.terrain ?? new Map();
    this.carriedStructureId = null;
    this.groundItems.clear();
    this.syncStructureSurfaces();

    for (const tile of this.tileSprites) tile.destroy();
    this.tileSprites = [];
    this.obstacleSprites = [];

    this.player?.sprite.destroy();
    this.player?.hpBar.destroy();
    this.player?.shadow.destroy();
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBar.destroy();
      e.statusText.destroy();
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
    this.pendingThrow = null;
    this.reactionAvailable = true;
    this.reactionSeq = 0;
    this.hoveredTile = null;
    this.contextTarget = null;
    this.revealedSecrets.clear();
    this.logs = [];

    const baseStats = this.importedLoadout?.stats ?? DEFAULT_PLAYER_STATS;
    const enemySpawnKeys = new Set(
      (customBoard?.enemySpawns ?? []).map((spawn) => posKey(spawn.pos)),
    );
    const playerSpawn = this.findFreeSpawn(
      [
        customBoard?.playerSpawn ?? { col: 1, row: 8 },
        { col: 1, row: this.gridRows - 2 },
        { col: 0, row: this.gridRows - 1 },
      ],
      enemySpawnKeys,
    );
    this.player = this.createPlayerEntity(playerSpawn, {
      ...baseStats,
      pv: baseStats.maxPv,
      pm: baseStats.maxPm,
      pa: baseStats.maxPa,
      arcaneHeat: 0,
      overloaded: false,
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

    // Mapas grandes (até 20x20) podem começar com o jogador fora da câmera.
    if (customBoard) {
      const playerIso = gridToIso(playerSpawn.col, playerSpawn.row, this.origin);
      this.cameras.main.centerOn(playerIso.x, playerIso.y - 30);
    }

    const companionDefs = (this.importedLoadout?.shop?.companions ?? []).slice(
      0,
      MAX_COMPANIONS,
    );
    const companionReserved = new Set<string>([
      posKey(playerSpawn),
      ...enemySpawnKeys,
    ]);
    const companionSpawns: GridPos[] = [];
    for (let index = 0; index < MAX_COMPANIONS; index += 1) {
      const spawn = this.findFreeSpawn(
        [{ col: index * 2, row: this.gridRows - 2 }],
        companionReserved,
      );
      companionReserved.add(posKey(spawn));
      companionSpawns.push(spawn);
    }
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

    const partyOccupied = new Set<string>([
      posKey(playerSpawn),
      ...this.companions.map((companion) => posKey(companion.pos)),
    ]);
    const enemySpawns: EnemySpawn[] = customBoard
      ? customBoard.enemySpawns
          .filter((spawn) => !partyOccupied.has(posKey(spawn.pos)))
          .map((spawn, index) => {
            const base = getEnemyDefinitionForTier(spawn.tier);
            return {
              definition: {
                ...base,
                id: `${base.id}-custom-${index + 1}`,
                name: `${base.name} ${index + 1}`,
              } satisfies EnemyDefinition,
              pos: spawn.pos,
            };
          })
      : this.stealthMode
        ? EXAMPLE_ENEMIES.map((definition, index) => ({
            definition: {
              ...definition,
              id: `${definition.id}-sentinel`,
              name: `Sentinela ${definition.name}`,
            } satisfies EnemyDefinition,
            pos: STEALTH_SENTINEL_SPAWNS[index],
            facing: STEALTH_SENTINEL_SPAWNS[index].facing,
          }))
        : this.trainingMode
          ? EXAMPLE_ENEMIES.map((definition, index) => ({
              definition: {
                ...definition,
                id: `${definition.id}-dummy`,
                name: `Dummy ${definition.name}`,
              } satisfies EnemyDefinition,
              pos: TRAINING_DUMMY_SPAWNS[index],
            }))
          : [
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
    this.sentinelFacings = new Map(
      enemySpawns.flatMap((spawn) =>
        spawn.facing ? [[spawn.definition.id, spawn.facing] as const] : [],
      ),
    );
    this.sentinelAlerts = new Map(
      enemySpawns.map((spawn) => [spawn.definition.id, 'UNSEEN' as StealthAlert]),
    );
    this.stealthNoise = 0;

    this.dealInitiativeForRound();

    this.addLog(
      customBoard
        ? `Mapa personalizado "${this.customMap?.name ?? 'Sem nome'}" pronto: ${customBoard.cols}x${customBoard.rows}, ${customBoard.obstacles.length} obstáculo(s), ${customBoard.features.length} estrutura(s) e ${this.enemies.length} inimigo(s). Mover: 1 PA = até ${this.movementTilesPerPa} espaços.`
        : this.stealthMode
          ? `Área de Testes de Furtividade pronta: 4 sentinelas inertes com cones e 5 paredes/portas/janelas. Use o painel de stealth para testar ruído (0-3), cones e Furtividade + DES. O combate normal não é afetado.`
          : this.trainingMode
            ? `Área de Treino pronta: obstáculos escaláveis, paredes/portas/janelas e 4 dummies. Eles não atacam e revivem ao chegar a 0 PV. Clique direito na estrutura para abrir/fechar (ação menor), escalar janela ou atacar. Mover: 1 PA = até ${this.movementTilesPerPa} espaços.`
            : this.importedLoadout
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
    this.resetCameraPan();
    this.setupBoard();
  }

  /** Loadout escolhido no menu, aplicado quando a cena for criada. */
  public setInitialLoadout(loadout: ImportedCharacterLoadout | null) {
    this.importedLoadout = loadout;
  }

  /** Chamado antes do create(); o setupBoard lê este modo ao montar o mapa. */
  public setTrainingMode(enabled: boolean) {
    this.trainingMode = enabled;
  }

  /** Área isolada de stealth; herda o comportamento inerte do treino. */
  public setStealthMode(enabled: boolean) {
    this.stealthMode = enabled;
    if (enabled) this.trainingMode = true;
  }

  /** Mapa vindo do Editor de Mapas; chamado antes do create(). */
  public setCustomMap(map: AmniaMapData | null) {
    this.customMap = map;
  }

  /** Primeiro tile livre entre as posições preferidas, depois varre o grid. */
  private findFreeSpawn(
    preferred: GridPos[],
    excluded: ReadonlySet<string> = new Set(),
  ): GridPos {
    const isFree = (pos: GridPos) =>
      pos.col >= 0 &&
      pos.col < this.gridCols &&
      pos.row >= 0 &&
      pos.row < this.gridRows &&
      !this.blocked[pos.row]?.[pos.col] &&
      !this.tileHasBlockingFeature(pos) &&
      !excluded.has(posKey(pos));

    for (const pos of preferred) {
      if (isFree(pos)) return pos;
    }
    for (let row = this.gridRows - 1; row >= 0; row -= 1) {
      for (let col = 0; col < this.gridCols; col += 1) {
        const pos = { col, row };
        if (isFree(pos)) return pos;
      }
    }
    return { col: 0, row: 0 };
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
    this.resetCameraPan();
    this.importedLoadout = loadout;
    this.setupBoard();
    this.logImportedLoadout(loadout);
    this.emitUIState();
  }

  private renderTileSprites() {
    for (let row = 0; row < this.gridRows; row++) {
      for (let col = 0; col < this.gridCols; col++) {
        const iso = gridToIso(col, row, this.origin);
        const floorKey =
          (col + row) % 2 === 0
            ? TEXTURE_KEYS.TILE_FLOOR
            : TEXTURE_KEYS.TILE_FLOOR_ALT;
        const terrain = this.terrain.get(posKey({ col, row }));
        const floorTint =
          terrain === 'DIFFICULT'
            ? 0xd6a15f
            : terrain === 'HAZARD'
              ? 0xe0703d
              : 0xffffff;

        const floor = this.add
          .image(iso.x, iso.y, floorKey)
          .setOrigin(0.5, 0.4)
          .setTint(floorTint)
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
          this.obstacleSprites.push(pillar);
        }
      }
    }
    this.renderMapFeatures();
  }

  private mapFeatureTexture(feature: MapFeature): string {
    if (feature.kind === 'wall') return TEXTURE_KEYS.WALL;
    if (feature.kind === 'door') {
      return feature.open ? TEXTURE_KEYS.DOOR_OPEN : TEXTURE_KEYS.DOOR_CLOSED;
    }
    if (feature.kind === 'window') {
      return feature.open ? TEXTURE_KEYS.WINDOW_OPEN : TEXTURE_KEYS.WINDOW_CLOSED;
    }
    if (feature.kind === 'counter') return TEXTURE_KEYS.COUNTER;
    if (feature.kind === 'chest') {
      return feature.material === 'ferro' ? TEXTURE_KEYS.CHEST_IRON : TEXTURE_KEYS.CHEST_WOOD;
    }
    if (feature.kind === 'barrel') return TEXTURE_KEYS.BARREL;
    if (feature.kind === 'crate') return TEXTURE_KEYS.CRATE;
    return TEXTURE_KEYS.STAIRCASE;
  }

  private mapFeatureTint(material: WallMaterial): number {
    if (material === 'madeira') return 0xd97706;
    if (material === 'tijolos') return 0xf87171;
    if (material === 'ferro') return 0xcbd5e1;
    return 0xa5b4fc;
  }

  private updateFeatureHpBar(
    bar: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    feature: MapFeature,
  ) {
    const ratio = Phaser.Math.Clamp(feature.hp / feature.maxHp, 0, 1);
    const width = 30;
    bar.clear();
    // Estruturas intactas não poluem o tabuleiro; a barra só aparece após dano.
    bar.setVisible(feature.hp < feature.maxHp);
    bar.fillStyle(0x020617, 0.9);
    bar.fillRect(x - width / 2 - 1, y - 58, width + 2, 6);
    bar.fillStyle(ratio > 0.35 ? 0x22c55e : 0xef4444, 1);
    bar.fillRect(x - width / 2, y - 57, width * ratio, 4);
  }

  /**
   * Superfícies de estruturas entram no mapa de obstáculos com altura, mas não
   * na grade `blocked`: balcão/baú/caixote continuam bloqueando o caminho via
   * `blocksMovement`, enquanto a escadaria pode ser caminhada e eleva sozinha.
   */
  private syncStructureSurfaces() {
    for (const key of this.structureSurfaceKeys) {
      this.obstacles.delete(key);
    }
    this.structureSurfaceKeys.clear();

    for (const feature of this.mapFeatures) {
      if (feature.destroyed || !isStructureKind(feature.kind)) continue;
      const spec = structureStats(feature.kind, feature.material);
      if (!spec.standable) continue;
      const key = posKey(feature);
      // Um pilar desenhado no editor no mesmo tile tem prioridade.
      if (this.obstacles.has(key)) continue;
      this.obstacles.set(key, {
        col: feature.col,
        row: feature.row,
        height: getStructureHeight(feature),
        climbable: spec.climbable,
      });
      this.structureSurfaceKeys.add(key);
    }
  }

  /** Redesenha paredes/portas/janelas/estruturas após abrir, fechar ou destruir. */
  private renderMapFeatures() {
    for (const sprite of this.featureSprites.values()) {
      sprite.body.destroy();
      sprite.hpBar.destroy();
    }
    this.featureSprites.clear();

    for (const feature of this.mapFeatures) {
      if (feature.destroyed) continue;
      const iso = gridToIso(feature.col, feature.row, this.origin);
      const body = this.add
        .image(iso.x, iso.y, this.mapFeatureTexture(feature))
        .setOrigin(0.5, STRUCTURE_ORIGIN_Y)
        .setDepth(10 + feature.col + feature.row + 0.25)
        .setTint(this.mapFeatureTint(feature.material));
      const hpBar = this.add.graphics().setDepth(50);
      this.updateFeatureHpBar(hpBar, iso.x, iso.y, feature);
      this.featureSprites.set(feature.id, { body, hpBar });
    }
  }

  private findMapFeatureAt(
    tile: GridPos,
    options: { onlyActive?: boolean } = {},
  ): MapFeature | undefined {
    return this.mapFeatures.find(
      (feature) =>
        feature.col === tile.col &&
        feature.row === tile.row &&
        (!options.onlyActive || !feature.destroyed),
    );
  }

  private findMapFeatureById(featureId: string): MapFeature | undefined {
    return this.mapFeatures.find((feature) => feature.id === featureId);
  }

  private tileHasBlockingFeature(tile: GridPos): boolean {
    return this.mapFeatures.some(
      (feature) =>
        feature.col === tile.col &&
        feature.row === tile.row &&
        blocksMovement(feature),
    );
  }

  private sceneHasLineOfSight(from: GridPos, to: GridPos): boolean {
    return hasLineOfSight(from, to, this.mapFeatures);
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
    if (!this.trainingMode && enemy.stats.defeated) {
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
      intimidated: previous?.intimidated ?? false,
      provokedByPlayer: previous?.provokedByPlayer ?? false,
      provokeTurns: previous?.provokeTurns ?? 0,
      conditions: previous?.conditions ?? [],
      magicPenaltyDice: previous?.magicPenaltyDice ?? 0,
    };
  }

  /** Reescreve a projeção depois de uma mudança no estado puro. */
  private syncEnemyEntity(enemy: EnemyEntity, state: CombatEnemyState) {
    // Na área de treino, "morrer" só zera o relógio: o dummy volta pronto.
    const revived =
      this.trainingMode &&
      (state.defeated || state.clockSegments >= state.maxClockSegments);
    const finalState = revived
      ? { ...state, clockSegments: 0, defeated: false }
      : state;
    enemy.stats = this.toEnemyStats(finalState, enemy.stats);
    const iso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
    this.updateHpBar(
      enemy.hpBar,
      iso.x,
      iso.y,
      enemy.stats.pv,
      enemy.stats.maxPv,
    );
    if (revived) {
      enemy.sprite.setVisible(true);
      enemy.hpBar.setVisible(true);
      this.spawnFloatingText(enemy.pos, 'Dummy revirou!', 0x38bdf8);
      this.addLog(`${enemy.stats.name} revirou para continuar o treino.`, 'info');
    }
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

    const statusText = this.add
      .text(iso.x, iso.y + 6, '', {
        fontFamily: 'sans-serif',
        fontSize: '18px',
        color: '#f8fafc',
      })
      .setOrigin(0.5)
      .setDepth(56)
      .setVisible(false);

    return {
      pos: { ...pos },
      stats,
      sprite,
      hpBar,
      statusText,
      attacksThisTurn: 0,
      flankedThisTurn: false,
    };
  }

  private createCompanionEntity(
    pos: GridPos,
    definition: CompanionDefinition,
  ): CompanionEntity {
    const safePos = this.findFreeSpawn([pos]);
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
    this.pendingThrow = null;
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
    this.pendingThrow = null;

    if (abilityId.startsWith('mode:')) {
      const mode = abilityId.slice(5) as ActionMode;
      if (!['MOVE', 'BASIC_ATTACK', 'RUNA', 'JUMP'].includes(mode)) {
        return;
      }
      this.activeAbilityId = null;
      this.runeLevels = {};
      this.resetSpellDraft();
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
      this.resetSpellDraft();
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
      this.resetSpellDraft(spell.form ?? 'toque', spell.size ?? null);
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
    if (
      otherCost +
        getRunePmCost(chosenRune) +
        getFormPmCost(this.activeSpellForm) >
      this.player.stats.pm
    ) {
      return;
    }

    this.runeLevels[slug] = wanted;
    this.emitUIState();
  }

  /** Escolhe a forma do card. Sair de Toque retoma o tamanho padrão 1. */
  public setSpellForm(form: SpellForm) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    if (!isSpellForm(form)) return;
    const previousForm = this.activeSpellForm;
    this.activeSpellForm = form;
    if (form === 'toque') {
      this.activeSpellSize = null;
    } else if (previousForm === 'toque') {
      this.activeSpellSize = normalizeSpellSize(form, 1, this.getSpellSizeCap());
    } else {
      this.activeSpellSize = normalizeSpellSize(
        form,
        this.activeSpellSize,
        this.getSpellSizeCap(),
      );
    }
    this.emitUIState();
  }

  public setSpellSize(size: number) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    if (this.activeSpellForm === 'toque') return;
    this.activeSpellSize = normalizeSpellSize(
      this.activeSpellForm,
      size,
      this.getSpellSizeCap(),
    );
    this.emitUIState();
  }

  /** Salva a conjuração atual como uma magia reutilizável na sessão. */
  public createSpell() {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const cast = this.getActiveCast();
    if (!cast || cast.runaIds.length === 0) return;

    const form = this.activeSpellForm;
    const size = normalizeSpellSize(form, this.activeSpellSize, this.getSpellSizeCap());
    const levels = cast.runaIds.map((id) => getSelectedRuneLevel(id, this.runeLevels));
    const id = createSpellId(
      `${cast.runaIds[0]}-${form}-${size ?? 0}`,
      this.createdSpells.length + 1,
    );
    const spell: ImportedSpellSummary = {
      id,
      name: formatCreatedSpellName(cast.primaryRuna.nome, form, size),
      runes: cast.runaIds.map((runaId, index) => ({
        externalRuneId: runaId,
        level: levels[index],
        internalRunaId: runaId,
      })),
      runaIds: [...cast.runaIds],
      basePmCost: getRuneSetPmCost(cast.runaIds, this.runeLevels),
      form,
      size,
      conditions: [],
    };
    this.createdSpells.push(spell);
    this.refreshAvailableSpells();

    this.activeAbilityId = `spell:${id}`;
    this.selectedRunaId = cast.runaIds[0];
    this.actionMode = 'RUNA';
    this.addLog(
      `Magia criada: ${spell.name} • ${getSpellPmCost(spell.basePmCost, form)} PM.`,
      'player',
    );
    this.emitUIState();
  }

  public clearAbility() {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    this.activeAbilityId = null;
    this.runeLevels = {};
    this.resetSpellDraft();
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
    const form = this.activeSpellForm;
    const size = normalizeSpellSize(form, this.activeSpellSize, this.getSpellSizeCap());
    return {
      abilityId,
      label,
      runaIds,
      runes,
      totalPmCost: getSpellPmCost(
        getRuneSetPmCost(runaIds, this.runeLevels),
        form,
      ),
      form,
      size,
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
    if (this.trainingMode) {
      // Dummies não atacam e aliados não agem: a vez volta direto ao jogador.
      this.advanceInitiative();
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

    if (!this.trainingMode && (target.stats.defeated || resolution.mookInstantDefeat)) {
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

    if (!this.trainingMode && this.getAliveEnemies().length === 0) {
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
  public useMinorAction(actionId: string, tile?: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    if (actionId.startsWith('item:')) {
      this.useShopConsumable(actionId.slice('item:'.length));
      return;
    }
    if (tile && (actionId === 'door' || actionId === 'window')) {
      this.toggleMapFeatureAt(tile, actionId);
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

  /** Abre/fecha porta ou janela apontada, pagando uma ação menor (2 grátis). */
  private toggleMapFeatureAt(tile: GridPos, expectedKind: 'door' | 'window') {
    const feature = this.findMapFeatureAt(tile, { onlyActive: true });
    if (!feature || feature.kind !== expectedKind) {
      this.addLog(
        `Não há ${expectedKind === 'door' ? 'porta' : 'janela'} neste tile.`,
        'error',
      );
      this.emitUIState();
      return;
    }
    if ((this.player.stats.minorActionsLeft ?? 0) <= 0 && this.player.stats.pa < 1) {
      this.addLog('Sem ações menores e sem PA para abrir/fechar.', 'error');
      this.emitUIState();
      return;
    }

    const applied = applyManeuverStatuses([{ kind: 'minorAction' }], {
      player: this.player.stats,
      target: null,
    });
    const next = toggleMapFeature(feature);
    this.mapFeatures = this.mapFeatures.map((entry) =>
      entry.id === next.id ? next : entry,
    );
    if (
      this.contextTarget &&
      posKey(this.contextTarget.tile) === posKey(tile)
    ) {
      this.contextTarget = {
        ...this.contextTarget,
        featureOpen: next.open,
        featureHp: next.hp,
        featureMaxHp: next.maxHp,
        featureRd: next.rd,
      };
    }
    this.addLog(
      `Ação menor — ${describeMapFeature(next)} ${next.open ? 'aberta' : 'fechada'}: ${applied.join(' • ')}.`,
      'player',
    );
    this.renderMapFeatures();
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Janela aberta: 1 PA, sem teste; atravessa para o tile do outro lado. */
  public climbWindow(tile: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const feature = this.findMapFeatureAt(tile, { onlyActive: true });
    if (!feature || feature.kind !== 'window' || !feature.open) {
      this.addLog('A janela precisa estar aberta para ser escalada.', 'error');
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (escalar janela = 1 PA).', 'error');
      this.emitUIState();
      return;
    }
    const destination = windowCrossing(feature, this.player.pos);
    if (!destination) {
      this.addLog('Fique em um tile adjacente à janela para escalá-la.', 'error');
      this.emitUIState();
      return;
    }
    const obstacles = this.getObstaclesFor(this.player.pos, this.getPlayerHeight());
    if (
      obstacles.blocked[destination.row][destination.col] ||
      obstacles.occupiedKeys.has(posKey(destination))
    ) {
      this.addLog('O outro lado da janela está ocupado ou bloqueado.', 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= 1;
    this.actionCounts.MOVE += 1;
    this.phase = 'ANIMATING';
    this.contextTarget = null;
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();
    this.addLog(
      `Escalou a ${describeMapFeature(feature)} aberta e passou para o outro lado (-1 PA, sem teste).`,
      'player',
    );
    this.emitUIState();
    this.moveEntityAlongPath(
      this.player,
      [{ ...tile }, destination],
      () => {
        if (this.isDestroyed) return;
        this.phase = 'PLAYER_TURN';
        this.recomputeReachable();
        this.redrawOverlays();
        this.emitUIState();
      },
    );
  }

  /** Ataque básico contra a estrutura: dano = 2 + MoS + bônus - RD. */
  public attackMapFeature(featureId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const feature = this.findMapFeatureById(featureId);
    if (!feature || feature.destroyed) {
      this.addLog('Esta estrutura já não existe.', 'error');
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (atacar estrutura = 1 PA).', 'error');
      this.emitUIState();
      return;
    }
    const ranged = this.getRangedInfo();
    const reach = ranged.kind
      ? ranged.rangeTiles
      : 1 + (this.player.stats.reachBonus ?? 0);
    if (chebyshevDistance(this.player.pos, feature) > reach) {
      this.addLog(`Estrutura fora de alcance (${reach} espaço(s)).`, 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= 1;
    this.actionCounts.BASIC_ATTACK += 1;
    this.breakHidden();
    const bonusDamage = this.getAttackBonusDamage('BASIC_ATTACK');
    const rollParams = {
      baseDice:
        this.getPhysicalAttackDice(undefined, { rangedPenalty: false }) +
        this.getInitiativeBonusDice(),
      difficulty: 0,
      repeatPenalty: getRepeatPenaltyDice(this.actionCounts.BASIC_ATTACK),
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    };
    const roll = rollDicePool(rollParams);

    this.presentPlayerRoll({
      label: `Atacar ${describeMapFeature(feature)}`,
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: describeMapFeature(feature),
      defenderRoll: null,
      rollParams,
      roll,
      describe: (final) => {
        if (final.mos < 0) return { result: 'Errou a estrutura', tone: 'error' };
        const rawDamage = 2 + final.mos + bonusDamage;
        const applied = Math.max(0, Math.floor(rawDamage) - feature.rd);
        return {
          result:
            applied > 0
              ? `${applied} dano após RD ${feature.rd} (${rawDamage} bruto)`
              : `0 dano — RD ${feature.rd} absorveu o golpe (${rawDamage} bruto)`,
          tone: 'player',
        };
      },
      commit: (final) => {
        const rawDamage = final.mos < 0 ? 0 : 2 + final.mos + bonusDamage;
        const current = this.findMapFeatureById(featureId);
        if (!current || current.destroyed) return;
        const outcome = damageMapFeature(current, rawDamage);
        this.mapFeatures = this.mapFeatures.map((entry) =>
          entry.id === outcome.feature.id ? outcome.feature : entry,
        );
        if (outcome.destroyed) {
          this.onStructureDestroyed(outcome.feature, outcome.droppedItems);
        }
        this.syncStructureSurfaces();
        const absorbed = outcome.damageApplied === 0 && rawDamage > 0;
        this.addLog(
          absorbed
            ? `${describeMapFeature(current)}: RD ${current.rd} absorveu o golpe (${rawDamage} bruto) • ${outcome.feature.hp}/${outcome.feature.maxHp} PV.`
            : `${describeMapFeature(current)}: ${outcome.damageApplied} dano (RD ${current.rd}) • ${outcome.feature.hp}/${outcome.feature.maxHp} PV${
                outcome.destroyed ? ' • destruída!' : ''
              }.`,
          'player',
          roll,
        );
        this.spawnFloatingText(
          current,
          absorbed
            ? `RD ${current.rd}`
            : outcome.damageApplied > 0
              ? `-${outcome.damageApplied}`
              : 'RD',
          outcome.destroyed ? 0xfacc15 : 0xf87171,
        );
        this.renderMapFeatures();
        this.recomputeReachable();
        this.redrawOverlays();
        this.consumeAttackModifiers('BASIC_ATTACK');
        this.emitUIState();
      },
    });
  }

  // =========================================================================
  // Estruturas interativas (balcão, baú, barril, caixote e escadaria)
  // =========================================================================

  private playerStructureActor() {
    return {
      col: this.player.pos.col,
      row: this.player.pos.row,
      elevation: this.getPlayerHeight(),
      forca: this.player.stats.forca ?? this.player.stats.attribute,
      carryingStructureId: this.carriedStructureId,
    };
  }

  /** Agarra um caixote adjacente sem dano, usando o mesmo fluxo do agarrão. */
  public grabStructure(featureId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const crate = this.findMapFeatureById(featureId);
    if (!crate || crate.destroyed || crate.kind !== 'crate') {
      this.addLog('Não há caixote para agarrar neste tile.', 'error');
      this.emitUIState();
      return;
    }
    if (this.carriedStructureId === crate.id) {
      this.addLog('Você já está carregando este caixote.', 'info');
      this.emitUIState();
      return;
    }
    if (this.carriedStructureId) {
      this.addLog('Suas mãos já estão ocupadas com outro caixote.', 'error');
      this.emitUIState();
      return;
    }
    if (!canGrappleStructure(this.playerStructureActor(), crate)) {
      this.addLog('Fique adjacente ao caixote e com as mãos livres para agarrá-lo.', 'error');
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < 1) {
      this.addLog('Agarrar custa 1 PA; você não tem PA suficiente.', 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= 1;
    this.carriedStructureId = crate.id;
    this.addLog(
      `Agarrou ${describeMapFeature(crate)} sem sofrer dano (-1 PA). Reposicione ou arremesse.`,
      'player',
    );
    if (this.contextTarget) {
      this.contextTarget = { ...this.contextTarget, carriedStructureId: crate.id };
    }
    this.emitUIState();
  }

  /** Move o caixote agarrado para um tile livre, sem dano. */
  public repositionStructure(tile: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const crate = this.carriedStructureId
      ? this.findMapFeatureById(this.carriedStructureId)
      : undefined;
    if (!crate || crate.destroyed) {
      this.addLog('Agarrar um caixote antes de reposicioná-lo.', 'error');
      this.emitUIState();
      return;
    }
    const enemyThere = this.findAliveEnemyAt(tile);
    const companionThere = this.companions.some(
      (companion) =>
        companion.stats.pv > 0 &&
        companion.pos.col === tile.col &&
        companion.pos.row === tile.row,
    );
    const featureThere = this.findMapFeatureAt(tile, { onlyActive: true });
    const blocked =
      (this.blocked[tile.row]?.[tile.col] ?? true) ||
      Boolean(featureThere && featureThere.id !== crate.id);
    const occupied =
      posKey(tile) === posKey(this.player.pos) ||
      Boolean(enemyThere) ||
      companionThere;

    if (
      !canRepositionStructure(this.playerStructureActor(), crate, {
        col: tile.col,
        row: tile.row,
        blocked,
        occupied,
      })
    ) {
      this.addLog('Escolha um tile livre e diferente do caixote para reposicionar.', 'error');
      this.emitUIState();
      return;
    }

    this.mapFeatures = this.mapFeatures.map((entry) =>
      entry.id === crate.id ? { ...entry, col: tile.col, row: tile.row } : entry,
    );
    this.syncStructureSurfaces();
    this.renderMapFeatures();
    this.recomputeReachable();
    this.redrawOverlays();
    this.addLog(
      `${describeMapFeature(crate)} reposicionado para ${tile.col},${tile.row} sem sofrer dano.`,
      'player',
    );
    this.emitUIState();
  }

  /** Arremessa o caixote agarrado; ele e o alvo sofrem dano de impacto. */
  public throwStructure(tile: GridPos) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const crate = this.carriedStructureId
      ? this.findMapFeatureById(this.carriedStructureId)
      : undefined;
    if (!crate || crate.destroyed) {
      this.addLog('Agarrar um caixote antes de arremessá-lo.', 'error');
      this.emitUIState();
      return;
    }
    if (this.player.stats.pa < 1) {
      this.addLog('Arremessar custa 1 PA; você não tem PA suficiente.', 'error');
      this.emitUIState();
      return;
    }

    const targetEnemy = this.findAliveEnemyAt(tile);
    const companionThere = this.companions.some(
      (companion) =>
        companion.stats.pv > 0 &&
        companion.pos.col === tile.col &&
        companion.pos.row === tile.row,
    );
    const plan = planStructureThrow(this.playerStructureActor(), crate, {
      col: tile.col,
      row: tile.row,
      blocked:
        (this.blocked[tile.row]?.[tile.col] ?? true) ||
        this.tileHasBlockingFeature(tile),
      occupied: Boolean(targetEnemy),
      occupiedByPlayer: posKey(tile) === posKey(this.player.pos),
      occupiedByAlly: companionThere,
      hasLineOfSight: this.sceneHasLineOfSight(this.player.pos, tile),
      hasEnemy: Boolean(targetEnemy),
    });
    if (!plan.ok) {
      this.addLog(plan.reason ?? 'Destino inválido para o arremesso.', 'error');
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= 1;
    this.actionCounts.BASIC_ATTACK += 1;
    this.carriedStructureId = null;

    const outcome = damageMapFeature(crate, plan.crateDamage);
    this.mapFeatures = this.mapFeatures.map((entry) =>
      entry.id === outcome.feature.id ? outcome.feature : entry,
    );
    if (outcome.destroyed) {
      this.onStructureDestroyed(outcome.feature, outcome.droppedItems);
    }

    const landing =
      targetEnemy || companionThere
        ? getFreeAdjacentTiles(tile, this.getObstaclesFor(this.player.pos)).find(
            (candidate) =>
              !this.findAliveEnemyAt(candidate) &&
              !this.companions.some(
                (companion) =>
                  companion.stats.pv > 0 &&
                  companion.pos.col === candidate.col &&
                  companion.pos.row === candidate.row,
              ),
          ) ?? tile
        : tile;

    if (!outcome.destroyed) {
      this.mapFeatures = this.mapFeatures.map((entry) =>
        entry.id === outcome.feature.id
          ? { ...entry, col: landing.col, row: landing.row }
          : entry,
      );
    }
    if (targetEnemy && plan.targetDamage > 0) {
      this.applySegmentsToEnemy(targetEnemy, plan.targetDamage, 'Arremessar caixote');
    }
    const currentCrate = this.findMapFeatureById(crate.id) ?? outcome.feature;
    this.spawnFloatingText(
      crate,
      plan.targetDamage > 0 ? `-${plan.targetDamage}` : plan.crateDamage > 0 ? `-${plan.crateDamage}` : 'Impacto',
      outcome.destroyed ? 0xfacc15 : 0xf87171,
    );
    this.addLog(
      `${describeMapFeature(crate)} foi arremessado ${plan.distance} espaço(s): ${
        outcome.destroyed ? 'quebrou no impacto' : `sofreu ${outcome.damageApplied} de dano`
      }${targetEnemy ? ` e atingiu ${targetEnemy.stats.name} (${plan.targetDamage})` : ''}.`,
      'player',
    );
    this.syncStructureSurfaces();
    this.renderMapFeatures();
    this.recomputeReachable();
    this.redrawOverlays();
    if (outcome.destroyed) {
      this.addLog(`${describeMapFeature(currentCrate)} foi destruído.`, 'info');
    }
    this.emitUIState();
  }

  /** Esvazia baú/barril: os itens ficam no chão do tile. */
  public emptyStructure(featureId: string) {
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const feature = this.findMapFeatureById(featureId);
    if (!feature || feature.destroyed || !feature.capacity) {
      this.addLog('Este tile não guarda itens.', 'error');
      this.emitUIState();
      return;
    }
    const items = feature.items ?? [];
    if (items.length === 0) {
      this.addLog(`${describeMapFeature(feature)} já está vazio.`, 'info');
      this.emitUIState();
      return;
    }

    this.dropStructureItems(feature, items);
    this.mapFeatures = this.mapFeatures.map((entry) =>
      entry.id === feature.id ? { ...entry, items: [] } : entry,
    );
    if (this.contextTarget?.featureId === feature.id) {
      this.contextTarget = { ...this.contextTarget, featureItems: [] };
    }
    this.addLog(
      `${describeMapFeature(feature)} esvaziado: ${items.length} tipo(s) de item no chão.`,
      'player',
    );
    this.renderMapFeatures();
    this.emitUIState();
  }

  /** Dropa itens de contêiner no tile da estrutura, empilhando por `itemId`. */
  private dropStructureItems(pos: GridPos, items: readonly StructureItemStack[]) {
    const key = posKey(pos);
    const merged = (this.groundItems.get(key) ?? []).map((item) => ({ ...item }));
    for (const item of items) {
      const existing = merged.find((entry) => entry.itemId === item.itemId);
      if (existing) existing.quantity += item.quantity;
      else merged.push({ ...item });
    }
    this.groundItems.set(key, merged);
  }

  /** Remove a superfície elevada, cai o caixote carregado e dropa contêineres. */
  private onStructureDestroyed(
    feature: MapFeature,
    droppedItems: readonly StructureItemStack[],
  ) {
    if (this.carriedStructureId === feature.id) this.carriedStructureId = null;
    if (droppedItems.length > 0) {
      this.dropStructureItems(feature, droppedItems);
      this.addLog(
        `${describeMapFeature(feature)} foi destruído e dropou ${droppedItems.length} tipo(s) de item.`,
        'info',
      );
    }
  }

  // =========================================================================
  // Área de Testes de Furtividade (isolada do combate)
  // =========================================================================

  private getStealthPool(): number {
    return getStealthDice({
      destreza: this.player.stats.destreza,
      furtividade: this.importedLoadout?.skills.furtividade ?? 0,
      equipmentFurtividade:
        this.importedLoadout?.shop?.bonuses.skillDice.furtividade ?? 0,
    });
  }

  private getSentinelView(enemy: EnemyEntity): StealthSentinelView | null {
    const facing = this.sentinelFacings.get(enemy.stats.id);
    if (!facing) return null;
    const vision = STEALTH_VISION[enemy.stats.tier];
    return {
      enemyId: enemy.stats.id,
      name: enemy.stats.name,
      tier: enemy.stats.tier,
      facing: { ...facing },
      perception: STEALTH_PERCEPTION[enemy.stats.tier],
      coneDegrees: vision.coneDegrees,
      rangeTiles: vision.rangeTiles,
      alert: this.sentinelAlerts.get(enemy.stats.id) ?? 'UNSEEN',
    };
  }

  private getStealthAreaView(): StealthAreaView {
    return {
      stealthDice: this.getStealthPool(),
      noise: this.stealthNoise,
      noiseRadius: noiseRadius(this.stealthNoise),
      sentinels: this.getAliveEnemies()
        .map((enemy) => this.getSentinelView(enemy))
        .filter((view): view is StealthSentinelView => Boolean(view)),
    };
  }

  /** Nível 0-3: ruído 0 não propaga; cada nível cobre 3 tiles de raio. */
  public setStealthNoise(level: number) {
    if (!this.stealthMode) return;
    this.stealthNoise = Phaser.Math.Clamp(Math.floor(level), 0, 3);
    this.addLog(`Ruído ajustado para ${this.stealthNoise} (raio ${noiseRadius(this.stealthNoise)} tiles).`, 'info');
    if (this.stealthNoise > 0) {
      for (const enemy of this.getAliveEnemies()) {
        if (!hearsNoise(this.player.pos, enemy.pos, this.stealthNoise)) continue;
        const view = this.getSentinelView(enemy);
        if (!view) continue;
        const difficulty = noiseDifficulty(this.stealthNoise);
        const roll = rollDicePool({ baseDice: view.perception, difficulty });
        if (roll.mos >= 0) {
          this.sentinelAlerts.set(enemy.stats.id, 'SUSPICIOUS');
          this.addLog(
            `${view.name} ouviu o ruído (DC ${difficulty}): ${roll.successes} sucesso(s) → SUSPICIOUS.`,
            'enemy',
            roll,
          );
        } else {
          this.addLog(
            `${view.name} não ouviu o ruído (DC ${difficulty}): ${roll.successes} sucesso(s).`,
            'player',
            roll,
          );
        }
      }
    }
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Teste livre: rola Furtividade + DES contra cada sentinela que vê o jogador. */
  public testStealth() {
    if (!this.stealthMode || this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
    const dice = this.getStealthPool();
    this.addLog(`Teste de furtividade: ${dice}d6 (DES + Furtividade + equipamento).`, 'player');
    for (const enemy of this.getAliveEnemies()) {
      const view = this.getSentinelView(enemy);
      if (!view) continue;
      const insideCone = isInVisionCone(
        enemy.pos,
        view.facing,
        this.player.pos,
        view.coneDegrees,
        view.rangeTiles,
      );
      if (!insideCone || !this.sceneHasLineOfSight(enemy.pos, this.player.pos)) {
        this.addLog(`${view.name}: fora do cone ou sem linha de visão — não detectou você.`, 'player');
        continue;
      }
      const roll = rollDicePool({ baseDice: dice, difficulty: view.perception });
      const outcome = stealthDetectionOutcome(roll.successes, view.perception);
      this.sentinelAlerts.set(enemy.stats.id, outcome.detected ? 'ALERT' : 'UNSEEN');
      this.addLog(
        `${view.name} (PER ${view.perception}, DC ${view.perception}): ${roll.successes} sucesso(s) → ${
          outcome.detected
            ? 'DETECTADO'
            : outcome.invisible
              ? 'invisível (MoS 3+)'
              : 'não detectado'
        }.`,
        outcome.detected ? 'enemy' : 'player',
        roll,
      );
    }
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Gira o cone de uma sentinela em 45° para testar ângulos diferentes. */
  public rotateStealthSentinel(enemyId: string) {
    if (!this.stealthMode) return;
    const enemy = this.findAliveEnemyById(enemyId);
    const facing = this.sentinelFacings.get(enemyId);
    if (!enemy || !facing) return;
    const next = rotateFacing(facing);
    this.sentinelFacings.set(enemyId, next);
    this.addLog(
      `${enemy.stats.name} agora olha para ${facingLabel(next)} (${next.col},${next.row}).`,
      'info',
    );
    this.redrawOverlays();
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
    syncOverloadCondition(this.player.stats);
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
    this.pendingThrow = null;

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

    if (!this.trainingMode && this.getAliveEnemies().length === 0) {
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

    // Outra manobra cancela a escolha de destino de um Arremessar pendente.
    this.pendingThrow = null;

    if (rule.maxUsesPerTurn) {
      const used = getManeuverUsesThisTurn(this.player.stats, maneuverId);
      if (used >= rule.maxUsesPerTurn) {
        this.addLog(
          `${this.maneuverName(maneuverId)} já foi usada ${rule.maxUsesPerTurn}x neste turno.`,
          'error',
        );
        this.emitUIState();
        return;
      }
    }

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

    if (rule.requiresGrappled && (!target || target.stats.grappledBy !== 'player')) {
      this.addLog(
        `${this.maneuverName(maneuverId)} precisa de um alvo já agarrado (use Agarrar primeiro).`,
        'error',
      );
      this.emitUIState();
      return;
    }

    this.player.stats.pa -= rule.paCost;
    recordManeuverUse(this.player.stats, maneuverId);
    this.contextTarget = null;

    if (rule.save) {
      if (!target) {
        this.addLog(`${this.maneuverName(maneuverId)} precisa de uma criatura viva.`, 'error');
        this.finishManeuver();
        return;
      }
      this.resolveManeuverSave(maneuverId, rule, target);
      return;
    }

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
    const maxMatch = /^(.*)-maximo$/.exec(maneuverId);
    const baseId = maxMatch ? maxMatch[1] : maneuverId;
    const baseName =
      ACOES_MANOBRAS_COMBATE.find((entry) => entry.id === baseId)?.nome ?? maneuverId;
    return maxMatch ? `${baseName} (máxima)` : baseName;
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

  /**
   * Manobra de save: o alvo rola contra o SAVE DC do jogador (1 + VON).
   * Os efeitos só entram quando ele falha; passar no save não aplica nada.
   */
  private resolveManeuverSave(
    maneuverId: string,
    rule: ManeuverRule,
    target: EnemyEntity,
  ) {
    const saveDc = this.getSaveDc();
    const saveParams = {
      baseDice: this.getEnemySaveDice(target),
      difficulty: saveDc,
    };
    const saveRoll = rollDicePool(saveParams);
    const failedSave = maneuverSaveApplies(rule, saveRoll);
    const resisted = !failedSave;
    const name = this.maneuverName(maneuverId);
    const applied = failedSave
      ? this.applyManeuverEffects(rule.effects, target)
      : [];

    this.addLog(
      `Manobra — ${name} (${rule.paCost} PA): ${target.stats.name} ` +
        `${resisted ? 'resistiu' : 'falhou'} no SAVE (DIF ${saveDc}, ` +
        `${saveRoll.successes} sucesso(s))` +
        `${
          applied.length > 0
            ? ` — ${applied.join(' • ')}`
            : resisted
              ? ' — sem efeito'
              : ''
        }.`,
      resisted ? 'enemy' : 'player',
      saveRoll,
    );
    this.showDiceRoll({
      label: `SAVE de ${target.stats.name} — ${name}`,
      tone: resisted ? 'enemy' : 'player',
      attackerName: target.stats.name,
      attackerRoll: saveRoll,
      defenderName: this.player.stats.name,
      defenderRoll: null,
      result: resisted
        ? `Resistiu (${saveRoll.successes} ≥ ${saveDc})`
        : `Falhou (${saveRoll.successes} < ${saveDc}) — ${name} aplicada`,
    });

    if (!resisted) {
      this.spawnFloatingText(target.pos, name, 0xdcbc72);
    }
    this.finishManeuver();
  }

  /** Pool padrão de SAVE inimigo, o mesmo usado para resistir a magias. */
  private getEnemySaveDice(target: EnemyEntity): number {
    return Math.min(6, Math.max(2, target.stats.attackDice));
  }

  private finishManeuver() {
    // Manobras como Colidir, Restringir e Arremessar podem derrubar o último
    // inimigo; a vitória precisa ser resolvida junto com o efeito.
    if (
      !this.trainingMode &&
      this.phase !== 'VICTORY' &&
      this.phase !== 'DEFEAT' &&
      this.getAliveEnemies().length === 0
    ) {
      this.phase = 'VICTORY';
      this.player.stats.impetus = 0;
      this.pendingThrow = null;
      this.highlightGraphics.clear();
      this.pathGraphics.clear();
      this.addLog('Vitória! Todos os inimigos foram derrotados.', 'info');
      this.emitUIState();
      return;
    }
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Valor do atributo do jogador usado em testes de perícia. */
  private getPlayerAttribute(
    attribute: 'forca' | 'destreza' | 'carisma' | 'inteligencia' | 'vontade',
  ): number {
    const stats = this.player.stats;
    switch (attribute) {
      case 'forca':
        return stats.forca ?? stats.attribute;
      case 'destreza':
        return stats.destreza;
      case 'carisma':
        return stats.carisma ?? 0;
      case 'inteligencia':
        return stats.inteligencia ?? 0;
      case 'vontade':
        return stats.vontade ?? 0;
    }
  }

  private getManeuverTestDice(rule: ManeuverRule, target: EnemyEntity | null): number {
    const stats = this.player.stats;
    switch (rule.test?.dice) {
      case 'fixed':
        return rule.test.fixedDice ?? stats.attribute;
      case 'skill': {
        const skillId = rule.test.skillId ?? '';
        const attribute = rule.test.attribute ?? 'carisma';
        const skillDice = Math.max(
          this.importedLoadout?.skills?.[skillId] ?? 0,
          stats.combatSkillId === skillId ? stats.combatSkillDice : 0,
        );
        return (
          this.getPlayerAttribute(attribute) +
          skillDice +
          (stats.shopSkillDice?.[skillId] ?? 0) +
          (stats.restBonuses?.skillBonus ?? 0)
        );
      }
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
          stats.classMarkedDamage = (stats.classMarkedDamage ?? 0) + effect.damage;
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
          // O destino é escolhido no tabuleiro; a distância máxima é 1 + FOR.
          const maxDistance = getThrowDistance(this.getPlayerAttribute('forca'));
          this.pendingThrow = {
            enemyId: target.stats.id,
            maxDistance,
          };
          applied.push(
            `escolha onde arremessar ${target.stats.name} (até ${maxDistance} espaço(s))`,
          );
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
          applied.push(
            `${target.stats.name} preparado como escudo (use a reação Escudo humano quando outro inimigo atacar)`,
          );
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
    this.pendingThrow = null;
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

    const shieldId = this.player.stats.humanShieldEnemyId;
    const shieldEnemy = shieldId
      ? this.findAliveEnemyById(shieldId)
      : undefined;
    const shieldIsAttacker = Boolean(
      shieldEnemy && shieldEnemy.stats.id === ctx.attacker.stats.id,
    );
    options.push({
      type: 'HUMAN_SHIELD',
      label: 'Escudo humano',
      detail: shieldEnemy
        ? `Usa ${shieldEnemy.stats.name} como escudo: ele recebe todo o dano deste ataque.`
        : 'Prepara um alvo agarrado para receber o ataque no seu lugar.',
      enabled: Boolean(shieldEnemy) && !shieldIsAttacker,
      ...(shieldEnemy && !shieldIsAttacker
        ? {}
        : {
            reason: shieldEnemy
              ? 'o atacante é o próprio escudo'
              : 'sem escudo humano preparado',
          }),
    });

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
      case 'HUMAN_SHIELD': {
        const shieldId = this.player.stats.humanShieldEnemyId;
        const shield = shieldId ? this.findAliveEnemyById(shieldId) : undefined;
        label = 'Escudo humano';
        this.player.stats.humanShieldEnemyId = null;
        if (shield) {
          this.applySegmentsToEnemy(shield, ctx.potentialDamage, 'Escudo humano');
          this.spawnFloatingText(
            shield.pos,
            `Escudo: ${ctx.potentialDamage}`,
            0xfacc15,
          );
          finalDamage = 0;
          result = `${shield.stats.name} recebeu ${ctx.potentialDamage} dano no seu lugar`;
          this.addLog(
            `${shield.stats.name} absorveu o ataque de ${ctx.attacker.stats.name} como escudo humano (${ctx.potentialDamage} dano).`,
            'reaction',
          );
        } else {
          finalDamage = 0;
          result = 'Escudo humano indisponível; ataque bloqueado';
        }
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
    const resistance = Object.values(this.player.stats.runeResistance ?? {}).reduce(
      (sum, value) => sum + value,
      0,
    );
    if (resistance > 0 && finalDamage > 0) {
      finalDamage = Math.max(0, finalDamage - resistance);
      result = `${result ? `${result} • ` : ''}RD arcana ${resistance}`;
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
      if (this.cameraDrag) {
        this.updateCameraDrag(pointer);
        return;
      }

      if (this.phase !== 'PLAYER_TURN' || this.isRollPending) {
        if (this.hoveredTile) {
          this.hoveredTile = null;
          this.drawHoverAndPath();
          this.emitUIState();
        }
        return;
      }

      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin, {
        cols: this.gridCols,
        rows: this.gridRows,
      });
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
      // Botão do meio (scroll): arrasta a câmera e não dispara ação no tile.
      if (pointer.button === 1 || pointer.middleButtonDown()) {
        this.beginCameraDrag(pointer);
        return;
      }
      if (this.cameraDrag) return;

      if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;
      this.clearInformationalRoll();
      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin, {
        cols: this.gridCols,
        rows: this.gridRows,
      });

      if (pointer.rightButtonDown() || pointer.button === 2) {
        if (this.pendingThrow) {
          this.pendingThrow = null;
          this.addLog('Arremesso cancelado.', 'info');
          this.finishManeuver();
          return;
        }
        if (!tile) {
          this.closeContextMenu();
          return;
        }
        const enemy = this.findAliveEnemyAt(tile);
        const obstacle = this.obstacles.get(posKey(tile));
        const feature = this.findMapFeatureAt(tile);
        this.contextTarget = {
          tile: { ...tile },
          enemyId: enemy?.stats.id ?? null,
          xRatio: Phaser.Math.Clamp(pointer.worldX / this.scale.width, 0, 1),
          yRatio: Phaser.Math.Clamp(pointer.worldY / this.scale.height, 0, 1),
          elevation: obstacle?.height ?? 0,
          climbable: obstacle?.climbable ?? false,
          featureId: feature?.id ?? null,
          featureKind: feature?.kind ?? null,
          featureMaterial: feature?.material ?? null,
          featureOpen: feature?.open ?? false,
          featureHp: feature?.hp,
          featureMaxHp: feature?.maxHp,
          featureRd: feature?.rd,
          featureCapacity: feature?.capacity,
          featureItems: feature?.items?.map((item) => ({ ...item })),
          carriedStructureId: this.carriedStructureId,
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

    // Soltar o botão do meio congela a câmera onde ela ficou (não volta ao centro).
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.endCameraDrag(pointer);
    });
    this.input.on('pointerupoutside', (pointer: Phaser.Input.Pointer) => {
      this.endCameraDrag(pointer);
    });
    this.input.on('gameout', () => this.endCameraDrag());
  }

  /** Inicia o arraste livre; funciona em qualquer fase do combate. */
  private beginCameraDrag(pointer: Phaser.Input.Pointer) {
    if (this.cameraDrag) return;
    const camera = this.cameras.main;
    this.cameraDrag = {
      startX: pointer.x,
      startY: pointer.y,
      scrollX: camera.scrollX,
      scrollY: camera.scrollY,
    };
    this.hoveredTile = null;
    this.pathGraphics.clear();
    this.input.setDefaultCursor('grabbing');
    this.emitUIState();
  }

  /** Move a câmera na direção oposta ao arraste, preservando a posição inicial. */
  private updateCameraDrag(pointer: Phaser.Input.Pointer) {
    if (!this.cameraDrag) return;
    const camera = this.cameras.main;
    const dx = (pointer.x - this.cameraDrag.startX) / camera.zoom;
    const dy = (pointer.y - this.cameraDrag.startY) / camera.zoom;
    camera.setScroll(
      Phaser.Math.Clamp(this.cameraDrag.scrollX - dx, -400, 400),
      Phaser.Math.Clamp(this.cameraDrag.scrollY - dy, -300, 300),
    );
  }

  /** Encerra o arraste ao soltar o botão do meio (ou ao sair da janela). */
  private endCameraDrag(pointer?: Phaser.Input.Pointer) {
    if (!this.cameraDrag) return;
    if (pointer?.middleButtonDown()) return;
    this.cameraDrag = null;
    this.input.setDefaultCursor('default');
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Volta a câmera à posição fixa ao reiniciar o combate. */
  private resetCameraPan() {
    this.cameraDrag = null;
    this.input?.setDefaultCursor('default');
    this.cameras.main.setScroll(0, 0);
  }

  private handleTileClick(tile: GridPos) {
    if (this.pendingThrow) {
      this.tryResolveThrow(tile);
      return;
    }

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
    if (this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    // `reachableTiles` já converteu a distância em tiles para custo em PA.
    const cost = this.reachableTiles.get(posKey(tile)) ?? 0;
    if (cost <= 0 || cost > this.player.stats.pa) return;

    const path = findPath(
      this.player.pos,
      tile,
      this.getObstaclesFor(this.player.pos, this.getPlayerHeight()),
    );
    if (!path || path.length === 0) return;

    const grappled = this.getGrappledEnemy();
    if (!grappled) {
      this.commitPlayerMove(path, cost, null);
      return;
    }

    // Mover carregando um agarrão exige FOR+Atletismo vs FOR+Atletismo do alvo.
    const playerParams = {
      baseDice: getAthleticsDice(
        this.player.stats,
        this.importedLoadout?.skills ?? {},
      ),
      difficulty: 0,
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    };
    const enemyParams = {
      baseDice: getGrappleEnemyDice(grappled.stats.attackDice),
      difficulty: 0,
    };
    const playerRoll = rollDicePool(playerParams);
    const enemyRoll = rollDicePool(enemyParams);

    this.presentPlayerRoll({
      label: `Arrastar ${grappled.stats.name} · FOR + Atletismo`,
      tone: 'player',
      attackerName: this.player.stats.name,
      defenderName: grappled.stats.name,
      rollParams: playerParams,
      roll: playerRoll,
      defenderRoll: enemyRoll,
      defenderDifficulty: 0,
      describe: (final) => {
        const contest = resolveGrappleContest(final, enemyRoll);
        return {
          result: contest.dragged
            ? `${contest.playerSuccesses} vs ${contest.enemySuccesses} • ${grappled.stats.name} é arrastado`
            : `${contest.playerSuccesses} vs ${contest.enemySuccesses} • ${grappled.stats.name} resiste e escapa`,
          tone: contest.dragged ? 'player' : 'error',
        };
      },
      commit: (final) => {
        const contest = resolveGrappleContest(final, enemyRoll);
        if (!contest.dragged) {
          grappled.stats.grappledBy = null;
          grappled.stats.restrained = false;
          this.addLog(
            `${grappled.stats.name} venceu a disputa e rompeu o agarrão ao resistir ao arrasto.`,
            'error',
            final,
          );
          this.updateEnemyStatusIcon(grappled);
        }
        this.commitPlayerMove(path, cost, contest.dragged ? grappled : null);
      },
    });
  }

  /** Executa o movimento já validado e, ao final, arrasta o alvo agarrado. */
  private commitPlayerMove(
    path: GridPos[],
    cost: number,
    dragged: EnemyEntity | null,
  ) {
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
        // O arrasto do alvo tem animação própria; não libere o tabuleiro antes.
        if (dragged && this.dragEnemyAlongside(dragged)) return;
        this.recomputeReachable();
        this.redrawOverlays();
        this.emitUIState();
      },
      (step) => this.obstacles.get(posKey(step))?.height ?? 0,
    );
  }

  /** Primeiro inimigo vivo que o jogador mantém agarrado. */
  private getGrappledEnemy(): EnemyEntity | undefined {
    return this.getAliveEnemies()
      .filter((enemy) => enemy.stats.grappledBy === 'player')
      .sort(
        (a, b) =>
          chebyshevDistance(this.player.pos, a.pos) -
          chebyshevDistance(this.player.pos, b.pos),
      )[0];
  }

  /**
   * Move o alvo agarrado para um tile livre adjacente, nunca o mesmo do
   * jogador. Retorna `true` quando uma animação de arrasto começou.
   */
  private dragEnemyAlongside(enemy: EnemyEntity): boolean {
    const obstacles = this.getObstaclesFor(enemy.pos);
    const destination = getFreeAdjacentTiles(this.player.pos, obstacles)
      .filter((tile) => posKey(tile) !== posKey(this.player.pos))
      .sort(
        (a, b) =>
          chebyshevDistance(enemy.pos, a) - chebyshevDistance(enemy.pos, b),
      )[0];

    if (!destination) {
      this.addLog(
        `Sem espaço livre ao seu lado: ${enemy.stats.name} ficou para trás (agarrão mantido).`,
        'error',
      );
      return false;
    }

    this.phase = 'ANIMATING';
    this.emitUIState();
    this.moveEntityAlongPath(enemy, [destination], () => {
      if (this.isDestroyed) return;
      this.phase = 'PLAYER_TURN';
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
    });
    return true;
  }

  /**
   * Segundo passo do Arremessar: o jogador escolhe o tile. Sem inimigo no
   * destino, o alvo cai e sofre impacto; com inimigo, resolve uma colisão no
   * mesmo formato da disputa de pulo.
   */
  private tryResolveThrow(tile: GridPos) {
    const pending = this.pendingThrow;
    if (!pending || this.phase !== 'PLAYER_TURN' || this.isRollPending) return;

    const thrower = this.findAliveEnemyById(pending.enemyId);
    if (!thrower) {
      this.pendingThrow = null;
      this.finishManeuver();
      return;
    }

    // Clicar no próprio alvo cancela a escolha; o agarrão permanece.
    if (posKey(tile) === posKey(thrower.pos)) {
      this.pendingThrow = null;
      this.addLog('Arremesso cancelado.', 'info');
      this.finishManeuver();
      return;
    }

    const occupant = this.findAliveEnemyAt(tile);
    const companionThere = this.companions.some(
      (companion) =>
        companion.stats.pv > 0 &&
        companion.pos.col === tile.col &&
        companion.pos.row === tile.row,
    );
    const plan = planThrow({
      from: this.player.pos,
      to: tile,
      maxDistance: pending.maxDistance,
      blocked:
        (this.blocked[tile.row]?.[tile.col] ?? true) ||
        this.tileHasBlockingFeature(tile),
      occupiedByPlayer: posKey(tile) === posKey(this.player.pos),
      occupiedByAlly: companionThere,
      hasLineOfSight: this.sceneHasLineOfSight(this.player.pos, tile),
      hasEnemy: Boolean(occupant) && occupant?.stats.id !== thrower.stats.id,
    });

    if (!plan.valid) {
      this.addLog(plan.reason ?? 'Destino inválido para o arremesso.', 'error');
      this.emitUIState();
      return;
    }

    this.pendingThrow = null;

    if (occupant && occupant.stats.id !== thrower.stats.id) {
      const thrownParams = {
        baseDice: getGrappleEnemyDice(thrower.stats.attackDice),
        difficulty: 0,
      };
      const targetParams = {
        baseDice: getGrappleEnemyDice(occupant.stats.attackDice),
        difficulty: 0,
      };
      const thrownRoll = rollDicePool(thrownParams);
      const targetRoll = rollDicePool(targetParams);

      this.presentPlayerRoll({
        label: `Arremessar ${thrower.stats.name} em ${occupant.stats.name}`,
        tone: 'player',
        attackerName: thrower.stats.name,
        defenderName: occupant.stats.name,
        rollParams: thrownParams,
        roll: thrownRoll,
        defenderRoll: targetRoll,
        defenderDifficulty: 0,
        describe: (final) => {
          const contest = resolveJumpContest(final, targetRoll);
          if (contest.outcome === 'player') {
            return {
              result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • ${occupant.stats.name} cai`,
              tone: 'player',
            };
          }
          if (contest.outcome === 'enemy') {
            return {
              result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • ${thrower.stats.name} cai`,
              tone: 'error',
            };
          }
          return {
            result: `${contest.playerSuccesses} vs ${contest.enemySuccesses} • colisão empatada`,
            tone: 'player',
          };
        },
        commit: (final) =>
          this.commitThrownCollision(
            thrower,
            occupant,
            tile,
            resolveJumpContest(final, targetRoll),
            plan.distance,
          ),
      });
      return;
    }

    this.throwEnemyTo(thrower, tile, plan.distance);
  }

  /** Arremesso para um tile livre: limpa o agarrão e aplica dano de impacto. */
  private throwEnemyTo(enemy: EnemyEntity, tile: GridPos, distance: number) {
    enemy.stats.grappledBy = null;
    enemy.stats.restrained = false;
    this.updateEnemyStatusIcon(enemy);
    this.phase = 'ANIMATING';
    this.emitUIState();

    const damage = Math.max(1, distance);
    this.animateEnemyThrow(enemy, tile, () => {
      if (this.isDestroyed) return;
      this.applySegmentsToEnemy(enemy, damage, 'Arremessar (impacto)');
      this.addLog(
        `${enemy.stats.name} foi arremessado ${distance} espaço(s) e sofreu ${damage} de impacto${
          enemy.stats.defeated ? ' — derrotado' : ''
        }.`,
        'player',
      );
      this.phase = 'PLAYER_TURN';
      this.finishManeuver();
    });
  }

  /** Colisão do alvo arremessado contra outro inimigo (mesma disputa do pulo). */
  private commitThrownCollision(
    thrower: EnemyEntity,
    occupant: EnemyEntity,
    tile: GridPos,
    contest: ReturnType<typeof resolveJumpContest>,
    distance: number,
  ) {
    thrower.stats.grappledBy = null;
    thrower.stats.restrained = false;
    const obstacles = this.getObstaclesFor(thrower.pos);
    const landing =
      getFreeAdjacentTiles(tile, obstacles)
        .filter(
          (candidate) =>
            posKey(candidate) !== posKey(this.player.pos) &&
            posKey(candidate) !== posKey(occupant.pos) &&
            !this.findAliveEnemyAt(candidate) &&
            !this.companions.some(
              (companion) =>
                companion.stats.pv > 0 &&
                companion.pos.col === candidate.col &&
                companion.pos.row === candidate.row,
            ),
        )
        .sort(
          (a, b) =>
            chebyshevDistance(thrower.pos, a) - chebyshevDistance(thrower.pos, b),
        )[0] ?? { ...thrower.pos };

    this.phase = 'ANIMATING';
    this.emitUIState();

    const impact = Math.max(1, distance);
    this.animateEnemyThrow(thrower, landing, () => {
      if (this.isDestroyed) return;
      this.applySegmentsToEnemy(thrower, impact, 'Arremessar (colisão)');
      if (contest.outcome === 'player') {
        occupant.stats.prone = true;
        this.applySegmentsToEnemy(occupant, 2, 'Arremessar (colisão)');
        this.addLog(
          `${thrower.stats.name} caiu sobre ${occupant.stats.name}: ${occupant.stats.name} ficou caído.`,
          'player',
        );
      } else if (contest.outcome === 'enemy') {
        thrower.stats.prone = true;
        this.addLog(
          `${occupant.stats.name} resistiu à colisão; ${thrower.stats.name} ficou caído.`,
          'enemy',
        );
      } else {
        this.addLog(
          `Colisão empatada entre ${thrower.stats.name} e ${occupant.stats.name}; ninguém caiu.`,
          'reaction',
        );
      }
      this.phase = 'PLAYER_TURN';
      this.finishManeuver();
    });
  }

  /** Arco visual do inimigo arremessado, sem passar por cima do jogador. */
  private animateEnemyThrow(
    enemy: EnemyEntity,
    tile: GridPos,
    onComplete: () => void,
  ) {
    const startIso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
    const endIso = gridToIso(tile.col, tile.row, this.origin);
    const distance = chebyshevDistance(enemy.pos, tile);
    const arc = calculateParabolicArc(
      { x: startIso.x, y: startIso.y },
      { x: endIso.x, y: endIso.y },
      distance,
      0,
      { steps: 14 },
    );
    const progress = { t: 0 };

    this.tweens.add({
      targets: progress,
      t: 1,
      duration: 220 + distance * 70,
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
        enemy.sprite.setPosition(x, y);
        this.updateHpBar(enemy.hpBar, x, y, enemy.stats.pv, enemy.stats.maxPv);
      },
      onComplete: () => {
        if (this.isDestroyed) return;
        enemy.pos = { ...tile };
        enemy.sprite
          .setPosition(endIso.x, endIso.y)
          .setDepth(10 + tile.col + tile.row);
        this.updateHpBar(
          enemy.hpBar,
          endIso.x,
          endIso.y,
          enemy.stats.pv,
          enemy.stats.maxPv,
        );
        onComplete();
      },
    });
  }

  /** Prévia verde/laranja dos destinos válidos enquanto o Arremessar está pendente. */
  private drawThrowOverlay() {
    const pending = this.pendingThrow;
    if (!pending) return;
    const thrower = this.findAliveEnemyById(pending.enemyId);
    if (!thrower) return;

    for (let row = 0; row < this.gridRows; row += 1) {
      for (let col = 0; col < this.gridCols; col += 1) {
        const tile = { col, row };
        if (posKey(tile) === posKey(thrower.pos)) continue;
        const occupant = this.findAliveEnemyAt(tile);
        const plan = planThrow({
          from: this.player.pos,
          to: tile,
          maxDistance: pending.maxDistance,
          blocked: this.blocked[row][col] || this.tileHasBlockingFeature(tile),
          occupiedByPlayer: posKey(tile) === posKey(this.player.pos),
          occupiedByAlly: this.companions.some(
            (companion) =>
              companion.stats.pv > 0 &&
              companion.pos.col === col &&
              companion.pos.row === row,
          ),
          hasLineOfSight: this.sceneHasLineOfSight(this.player.pos, tile),
          hasEnemy: Boolean(occupant) && occupant?.stats.id !== thrower.stats.id,
        });
        if (!plan.valid) continue;
        const color = plan.collision ? 0xf97316 : 0x22c55e;
        this.drawIsoDiamond(
          this.highlightGraphics,
          col,
          row,
          color,
          0.28,
          color,
          0.9,
        );
      }
    }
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
    this.pendingThrow = null;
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
    this.pendingThrow = null;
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
   * Ataque de oportunidade: inimigos ao alcance do pouso reagem uma vez, mas
   * só quando estão na mesma altura do tile onde você aterrissou. Pular para
   * cima de algo mais alto não deixa o inimigo no chão te alcançar.
   * Não consome a reação grátis do jogador — é uma reação automática inimiga.
   */
  private triggerJumpOpportunityAttacks(landingTile: GridPos, onComplete: () => void) {
    const landingHeight = this.obstacles.get(posKey(landingTile))?.height ?? 0;
    const attackers = this.getAliveEnemies().filter((enemy) => {
      const enemyHeight = this.obstacles.get(posKey(enemy.pos))?.height ?? 0;
      return (
        enemyHeight === landingHeight &&
        chebyshevDistance(enemy.pos, landingTile) <= 1 &&
        this.sceneHasLineOfSight(enemy.pos, landingTile)
      );
    });

    const next = (index: number) => {
      if (this.isDestroyed) return;
      if (index >= attackers.length || this.phase === 'DEFEAT') {
        onComplete();
        return;
      }
      if (this.player.stats.opportunityImmune) {
        this.addLog(
          'Recuo máximo: você está imune a ataques de oportunidade até o próximo turno.',
          'player',
        );
        onComplete();
        return;
      }

      const enemy = attackers[index];
      const roll = rollDicePool({
        baseDice: Math.max(
          1,
          enemy.stats.attackDice -
            this.getEnemyAttackPenalty(enemy) -
            this.consumeOpportunityPenalty(),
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

  /**
   * X-ray: reduz a opacidade de pilares e estruturas próximas ao jogador para
   * revelar o que está atrás deles. A transição é suave (smoothstep) e o halo
   * radial acompanha o personagem com borda desfocada.
   */
  update() {
    if (this.isDestroyed || !this.player?.sprite) return;

    const px = this.player.sprite.x;
    const py = this.player.sprite.y;
    this.xraySprite
      .setPosition(px, py - 16)
      .setScale(XRAY_OUTER_RADIUS / XRAY_TEXTURE_RADIUS)
      .setVisible(true);

    const innerRadius = XRAY_INNER_RADIUS;
    const outerRadius = XRAY_OUTER_RADIUS;
    const fadeSprite = (sprite: Phaser.GameObjects.Image) => {
      const distance = Phaser.Math.Distance.Between(px, py, sprite.x, sprite.y);
      const t = Phaser.Math.Clamp(
        (distance - innerRadius) / (outerRadius - innerRadius),
        0,
        1,
      );
      const smooth = t * t * (3 - 2 * t);
      // Quem está à frente na projeção isométrica (maior col + row) é o que
      // realmente esconde o jogador, então recebe a maior transparência.
      const inFront = sprite.x + sprite.y >= px + py - 4;
      const minAlpha = inFront ? XRAY_MIN_ALPHA.front : XRAY_MIN_ALPHA.back;
      sprite.setAlpha(minAlpha + (1 - minAlpha) * smooth);
    };

    for (const sprite of this.obstacleSprites) fadeSprite(sprite);
    for (const { body } of this.featureSprites.values()) fadeSprite(body);

    // Ícone de condição acompanha o sprite (inclusive durante tweens de
    // movimento, empurrão, arremesso e agarrão).
    for (const enemy of this.enemies) this.updateEnemyStatusIcon(enemy);
  }

  /** Desenha/atualiza a mão fechada, correntes e "caído" sob o inimigo. */
  private updateEnemyStatusIcon(enemy: EnemyEntity) {
    const icons = enemy.stats.defeated ? '' : getEnemyBoardIcons(enemy.stats);
    if (!icons) {
      if (enemy.statusText.visible) enemy.statusText.setVisible(false);
      return;
    }
    enemy.statusText
      .setText(icons)
      .setPosition(enemy.sprite.x, enemy.sprite.y + 6)
      .setVisible(true);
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
  private getAttackBonusDamage(
    kind: 'BASIC_ATTACK' | 'MAGIC',
    targetId?: string,
  ): number {
    const stats = this.player.stats;
    const melee = kind !== 'MAGIC';
    const heavy = melee ? (stats.heavyAttackDamage ?? 0) : 0;
    const conjured = melee ? (stats.conjuredWeaponDamage ?? 0) : 0;
    const rune = melee ? (stats.runeAttackDamage ?? 0) : 0;
    const weapon = melee ? (stats.restBonuses?.weaponDamageBonus ?? 0) : 0;
    const marked =
      melee && targetId && stats.classMarkedEnemyId === targetId
        ? (stats.classMarkedDamage ?? 0)
        : 0;
    const penalty = melee ? (stats.nextAttackDamagePenalty ?? 0) : 0;
    return (
      heavy +
      conjured +
      rune +
      weapon +
      marked +
      (stats.classDamage ?? 0) -
      penalty
    );
  }

  /**
   * Efeitos de um único ataque corpo a corpo são consumidos após a resolução.
   * Magias não gastam Ataque pesado/Estender/Mirar: esses modificadores valem
   * para o próximo ataque de arma, não para conjurações.
   */
  private consumeAttackModifiers(
    kind: 'BASIC_ATTACK' | 'MAGIC',
    options: { ranged?: boolean } = {},
  ) {
    const stats = this.player.stats;
    stats.chargeAttackDice = 0;
    stats.chargeDefensePenalty = 0;
    if (kind === 'MAGIC') return;

    stats.heavyAttackDamage = 0;
    stats.nextAttackDamagePenalty = 0;
    stats.reachBonus = 0;
    stats.sweepActive = false;
    stats.heroicJumpAttackDice = 0;
    if (options.ranged) stats.aimDice = 0;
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

  /** Condições do alvo + Intimidar (só vale enquanto ele vê o jogador). */
  private getEnemyAttackPenalty(enemy: EnemyEntity): number {
    let penalty = enemy.stats.maneuverAttackPenalty ?? 0;
    if (enemy.stats.restrained) {
      penalty += 1;
    }
    if (
      enemy.stats.intimidated &&
      this.sceneHasLineOfSight(enemy.pos, this.player.pos)
    ) {
      penalty += 1;
    }
    return penalty;
  }

  /** Consome o -d6 de Desvio no próximo ataque e soma o desvio máximo. */
  private consumeDodgePenalty(): number {
    const stats = this.player.stats;
    let penalty = stats.dodgeAllAttacksPenalty ?? 0;
    if ((stats.dodgeNextAttackPenalty ?? 0) > 0) {
      penalty += stats.dodgeNextAttackPenalty ?? 0;
      stats.dodgeNextAttackPenalty = 0;
    }
    return penalty;
  }

  /** Penalidade de dados em ataques de oportunidade (Recuar + Desvio). */
  private consumeOpportunityPenalty(): number {
    return (this.player.stats.opportunityDefenseDice ?? 0) + this.consumeDodgePenalty();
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
    if (!this.sceneHasLineOfSight(this.player.pos, target.pos)) {
      this.addLog('Linha de visão bloqueada pela parede.', 'error');
      this.emitUIState();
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
    // Sobrecarga não cansa o personagem: só aumenta o dano mágico e expõe à Mácula.
    const physicalPenalty = this.player.stats.exhausted ? 1 : 0;
    const difficulty = this.getAttackDifficulty(target);
    const bonusDamage = this.getAttackBonusDamage('BASIC_ATTACK', target.stats.id);
    const heavyBonus = this.player.stats.heavyAttackDamage ?? 0;
    const sweep = Boolean(this.player.stats.sweepActive) && !ranged.kind;
    if (!ranged.kind && heavyBonus > 0) {
      this.addLog(`Ataque pesado: +${heavyBonus} de dano neste ataque.`, 'player');
    }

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
        if (sweep) this.applySweep(target, final, 'BASIC_ATTACK', bonusDamage);
        this.consumeAttackModifiers('BASIC_ATTACK', { ranged: Boolean(ranged.kind) });
      },
    });
  }

  /**
   * Varrer: o mesmo ataque atinge o alvo e as duas casas laterais do cone de
   * alcance 1, com -1 de dano por alvo extra.
   */
  private applySweep(
    origin: EnemyEntity,
    roll: DiceRollResult,
    kind: 'BASIC_ATTACK',
    bonusDamage: number,
  ) {
    const cone = new Set(
      coneTilesToward(this.player.pos, origin.pos, 1).map((tile) => posKey(tile)),
    );
    const extras = this.getAliveEnemies().filter(
      (enemy) =>
        enemy.stats.id !== origin.stats.id &&
        cone.has(posKey(enemy.pos)) &&
        this.sceneHasLineOfSight(this.player.pos, enemy.pos),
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
    const draft = this.getSpellDraft();
    const reach = describeSpellReach(draft.form, draft.size);
    let spellTarget: EnemyEntity | null = null;

    if (selfCast) {
      if (tile.col !== this.player.pos.col || tile.row !== this.player.pos.row) {
        this.addLog(`Clique no seu próprio tile para aplicar ${label}.`, 'error');
        return;
      }
    } else {
      const enemy = this.findAliveEnemyAt(tile);
      if (!enemy) {
        this.addLog(
          `Clique em um inimigo vivo no alcance da magia (${reach}) para lançar ${label}.`,
          'error',
        );
        return;
      }
      const shape = this.getActiveSpellShapeTiles(tile);
      const inside = shape.some(
        (pos) => pos.col === enemy.pos.col && pos.row === enemy.pos.row,
      );
      if (!inside) {
        this.addLog(`Alvo fora do alcance (${reach}).`, 'error');
        this.emitUIState();
        return;
      }
      spellTarget = enemy;
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.RUNA);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;
    // O nível é o da entrada escolhida; efeitos de MODIFICADOR_RUNA podem
    // elevá-lo, mas 6-7 seguem travados nesta etapa.
    const effectiveLevel = Math.min(
      MAX_UNLOCKED_RUNE_LEVEL,
      primaryRuna.nivel + getMagicLevelBonus(castRunes),
    );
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

    // A condição é capturada antes do gasto: entrar em Sobrecarga não dispara
    // Mácula nesta magia, apenas nos lançamentos seguintes.
    const wasOverloaded = isOverloaded(this.player.stats);
    this.player.stats.pa -= 1;
    this.player.stats.pm -= totalPm;
    this.breakHidden();
    // Esfera cosmética: área pulsa no conjurador; demais formas voam ao alvo.
    const animationTarget =
      selfCast || draft.form === 'area' ? null : (spellTarget?.pos ?? tile);
    this.playSpellAnimation(animationTarget, primaryRuna);
    // Cada PM gasto aumenta o Limiar em +1. Ele NÃO reseta entre turnos.
    this.player.stats.arcaneHeat += totalPm;
    const enteredOverload = syncOverloadCondition(this.player.stats);
    // A condição já vale para a magia que a ativa; o SAVE fica para as seguintes.
    const overloadDamageBonus = overloadMagicBonusDamage(this.player.stats);
    this.actionCounts.RUNA += 1;
    this.activeAbilityId = null;
    this.runeLevels = {};
    if (magicPenalty > 0) {
      this.addLog(
        `Projétil: ${describeRangedPenalty(ranged.effectivePrecision, shotDistance)}.`,
        'arcane',
      );
    }
    if (enteredOverload) {
      this.addLog(
        `Sobrecarga ativada (Limiar ${this.player.stats.arcaneHeat}/${this.player.stats.arcaneLimit}): +2 de dano mágico. SAVE de Mácula dispensado nesta conjuração.`,
        'arcane',
      );
    }

    if (wasOverloaded && isOverloaded(this.player.stats)) {
      this.runOverloadSave(primaryRuna);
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
      syncOverloadCondition(this.player.stats);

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
    const magicBonusDamage =
      this.getAttackBonusDamage('MAGIC') + overloadDamageBonus;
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
            baseDice: this.getEnemySaveDice(target),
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
        syncOverloadCondition(this.player.stats);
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

  /**
   * SAVE de Mácula em Sobrecarga: DIF = excesso do Limiar após o gasto de PM,
   * pool = Arcanismo + atributo-chave. Falha causa dano igual à margem.
   */
  private runOverloadSave(runa: Runa) {
    const stats = this.player.stats;
    const maculaDifficulty = overloadSaveDc(stats);
    const saveDice = overloadSaveDice(stats);
    const saveRoll = rollDicePool({
      baseDice: saveDice,
      difficulty: maculaDifficulty,
    });

    if (saveRoll.mos >= 0) {
      this.addLog(
        `SAVE de Mácula (${runa.nome}) OK: DIF ${maculaDifficulty} (Limiar ${stats.arcaneHeat}/${stats.arcaneLimit}), ` +
          `${saveDice}d6 (Arcanismo ${stats.arcanismo} + atributo-chave ${stats.keyAttributeValue}) → ` +
          `${saveRoll.successes} sucesso(s). Mácula evitada.`,
        'arcane',
        saveRoll,
      );
      return;
    }

    const damage = overloadFailureDamage(maculaDifficulty, saveRoll.successes);
    const condition = `Mácula: ${runa.macula}`;
    if (!stats.conditions?.includes(condition)) {
      stats.conditions = [...(stats.conditions ?? []), condition];
    }
    this.damagePlayer(damage, `Mácula -${damage} PV`, 0xc084fc);
    this.logs = [
      {
        id: this.logCounter++,
        message: `MÁCULA [${runa.macula}] DIF ${maculaDifficulty} (Limiar ${stats.arcaneHeat}/${stats.arcaneLimit}): ` +
          `SAVE falhou (${saveRoll.successes} sucesso(s) em ${saveDice}d6) → margem ${damage} de dano.`,
        roll: saveRoll,
        macula: runa.macula,
        tone: 'error' as const,
      },
      ...this.logs,
    ].slice(0, 14);

    if (stats.pv <= 0) {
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

    if (resolution.mookInstantDefeat && !this.trainingMode) {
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
    if (!this.trainingMode && target.stats.defeated && !resolution.mookInstantDefeat) {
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

    if (!this.trainingMode && this.getAliveEnemies().length === 0) {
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
    this.pendingThrow = null;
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
      if (!this.trainingMode) this.phase = 'VICTORY';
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
      const canSeePlayer = this.sceneHasLineOfSight(enemy.pos, this.player.pos);
      if (!inMelee || !canSeePlayer) {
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
          // Simetria: inimigo não abre portas, mas pode atacar a parede que o impede.
          const wall = this.mapFeatures
            .filter(
              (feature) =>
                !feature.destroyed &&
                chebyshevDistance(enemy.pos, feature) <= 1 &&
                (blocksMovement(feature) || blocksSight(feature)),
            )
            .sort(
              (a, b) =>
                manhattanDistance(a, this.player.pos) -
                manhattanDistance(b, this.player.pos),
            )[0];
          if (wall) {
            this.enemyAttackMapFeature(enemy, wall);
            return;
          }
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
            this.getEnemyAttackPenalty(enemy) -
            this.consumeDodgePenalty() -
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

  /** Inimigo ataca uma estrutura que bloqueia seu caminho/visão (não abre nada). */
  private enemyAttackMapFeature(enemy: EnemyEntity, feature: MapFeature) {
    enemy.stats.pa = 0;
    const roll = rollDicePool({
      baseDice: Math.max(
        1,
        enemy.stats.attackDice - this.getEnemyAttackPenalty(enemy),
      ),
      difficulty: 0,
    });
    const outcome = damageMapFeature(feature, Math.max(0, roll.mos));
    this.mapFeatures = this.mapFeatures.map((entry) =>
      entry.id === outcome.feature.id ? outcome.feature : entry,
    );
    if (outcome.destroyed) {
      this.onStructureDestroyed(outcome.feature, outcome.droppedItems);
    }
    this.syncStructureSurfaces();
    const rawDamage = Math.max(0, roll.mos);
    const absorbed = outcome.damageApplied === 0 && rawDamage > 0;
    this.addLog(
      absorbed
        ? `${enemy.stats.name} atacou ${describeMapFeature(feature)}: RD ${feature.rd} absorveu o golpe (${rawDamage} bruto) • ${outcome.feature.hp}/${outcome.feature.maxHp} PV.`
        : `${enemy.stats.name} atacou ${describeMapFeature(feature)}: ${outcome.damageApplied} dano (RD ${feature.rd}) • ${outcome.feature.hp}/${outcome.feature.maxHp} PV${
            outcome.destroyed ? ' • destruída!' : ''
          }.`,
      'enemy',
      roll,
    );
    this.spawnFloatingText(
      feature,
      absorbed
        ? `RD ${feature.rd}`
        : outcome.damageApplied > 0
          ? `-${outcome.damageApplied}`
          : 'RD',
      outcome.destroyed ? 0xfacc15 : 0xf87171,
    );
    this.enemyTurnQueue.shift();
    this.renderMapFeatures();
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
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
    const total = Math.max(0, amount + (this.player.stats.classDamageTaken ?? 0));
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
      total === amount ? label : `-${total} PV`,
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
    const blocked = this.blocked.map((row, rowIndex) =>
      row.map((value, colIndex) => {
        if (!value || elevation <= 0) return value;
        const obstacle = this.obstacles.get(posKey({ col: colIndex, row: rowIndex }));
        return obstacle ? obstacle.height > elevation : true;
      }),
    );
    // Paredes/portas/janelas bloqueiam o caminho, mas não viram obstáculo
    // escalável: ficam fora de `obstacles` e são sempre impassáveis (exceto
    // porta aberta). A janela aberta exige `climbWindow`, nunca clique de Mover.
    for (const feature of this.mapFeatures) {
      if (blocksMovement(feature)) blocked[feature.row][feature.col] = true;
    }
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

  /** Cones de visão e alerta das sentinelas, apenas na área isolada. */
  private drawStealthOverlay() {
    this.stealthGraphics.clear();
    if (this.phase !== 'PLAYER_TURN') return;
    for (const enemy of this.getAliveEnemies()) {
      const view = this.getSentinelView(enemy);
      if (!view) continue;
      const color =
        view.alert === 'ALERT'
          ? 0xef4444
          : view.alert === 'SUSPICIOUS'
            ? 0xfacc15
            : 0x22d3ee;
      for (let row = 0; row < this.gridRows; row += 1) {
        for (let col = 0; col < this.gridCols; col += 1) {
          const tile = { col, row };
          if (col === enemy.pos.col && row === enemy.pos.row) continue;
          if (
            !isInVisionCone(
              enemy.pos,
              view.facing,
              tile,
              view.coneDegrees,
              view.rangeTiles,
            )
          ) {
            continue;
          }
          if (!this.sceneHasLineOfSight(enemy.pos, tile)) continue;
          this.drawIsoDiamond(this.stealthGraphics, col, row, color, 0.09, color, 0.38);
        }
      }
      const originIso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
      const forwardIso = gridToIso(
        enemy.pos.col + view.facing.col,
        enemy.pos.row + view.facing.row,
        this.origin,
      );
      this.stealthGraphics.lineStyle(2, color, 0.9);
      this.stealthGraphics.beginPath();
      this.stealthGraphics.moveTo(originIso.x, originIso.y - 12);
      this.stealthGraphics.lineTo(forwardIso.x, forwardIso.y - 12);
      this.stealthGraphics.strokePath();
    }
  }

  private redrawOverlays() {
    this.highlightGraphics.clear();
    this.stealthGraphics.clear();
    if (this.stealthMode) this.drawStealthOverlay();
    if (this.phase === 'PLAYER_TURN') {
      if (this.pendingThrow) {
        this.drawThrowOverlay();
        this.drawHoverAndPath();
        return;
      }
      // Ameaça inimiga: alcance imediato (corpo a corpo ou projétil), em vermelho fraco.
      for (const enemy of this.getAliveEnemies()) {
        const isRanged =
          enemy.stats.tier === 'ELITE' && enemy.attacksThisTurn === 1;
        const range = isRanged ? 3 : 1;
        for (let row = 0; row < this.gridRows; row++) {
          for (let col = 0; col < this.gridCols; col++) {
            const d = chebyshevDistance(enemy.pos, { col, row });
            if (d === 0 || d > range) continue;
            if (
              this.blocked[row][col] ||
              this.tileHasBlockingFeature({ col, row }) ||
              !this.sceneHasLineOfSight(enemy.pos, { col, row }) ||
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
        // A prévia roxa da forma é desenhada em `drawSpellPreview`, que segue
        // o mouse; aqui só marcamos buffs/cura no próprio conjurador.
        if (this.isSelfCastSelection()) {
          this.drawIsoDiamond(
            this.highlightGraphics,
            this.player.pos.col,
            this.player.pos.row,
            0x22c55e,
            0.35,
            0x4ade80,
            1,
          );
        }
      } else {
        const color = 0xef4444;
        for (let row = 0; row < this.gridRows; row++) {
          for (let col = 0; col < this.gridCols; col++) {
            if (
              isMeleeAdjacent(this.player.pos, { col, row }) &&
              !this.blocked[row][col] &&
              !this.tileHasBlockingFeature({ col, row })
            ) {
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
    this.spellPreviewGraphics.clear();
    if (this.phase !== 'PLAYER_TURN') return;

    this.drawSpellPreview();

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
      this.getObstaclesFor(this.player.pos, this.getPlayerHeight()),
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

    // Última linha de defesa: todo snapshot expõe a condição sincronizada.
    syncOverloadCondition(this.player.stats);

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
      training: this.trainingMode,
      stealth: this.stealthMode,
      stealthArea: this.stealthMode ? this.getStealthAreaView() : undefined,
      gridCols: this.gridCols,
      gridRows: this.gridRows,
      phase: this.phase,
      turnNumber: this.turnNumber,
      actionMode: this.actionMode,
      actionCounts: { ...this.actionCounts },
      availableRunas: this.availableRunas,
      selectedRunaId: this.selectedRunaId,
      activeAbilityId: this.activeAbilityId,
      runeLevels: { ...this.runeLevels },
      spellDraft: this.getSpellDraft(),
      availableSpells: this.availableSpells,
      createdSpells: this.createdSpells.map((spell) => ({
        ...spell,
        runaIds: [...spell.runaIds],
        runes: spell.runes.map((rune) => ({ ...rune })),
        conditions: [...(spell.conditions ?? [])],
      })),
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
      mapFeatures: this.mapFeatures.map((feature) => ({
        ...feature,
        items: feature.items?.map((item) => ({ ...item })),
      })),
      carriedStructureId: this.carriedStructureId,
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