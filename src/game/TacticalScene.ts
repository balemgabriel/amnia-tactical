import * as Phaser from 'phaser';

import { RUNAS_DATABASE, type Runa } from '@/data/runas';
import { TEXTURE_KEYS } from '@/game/assets';
import {
  computeDamageFromMoS,
  getRepeatPenaltyDice,
  rollDicePool,
} from '@/game/dice';
import type {
  ImportedAbilitySummary,
  ImportedCharacterLoadout,
  ImportedSpellSummary,
} from '@/types/characterImport';
import {
  GRID_SIZE,
  gridToIso,
  type IsoOrigin,
  isoToGrid,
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
  CombatLogEntry,
  DesperatePenalty,
  DiceRollResult,
  EnemyStats,
  GameUIState,
  GridPos,
  PendingReaction,
  PlayerStats,
  TurnPhase,
} from '@/types/game';

const MAX_PLAYER_PA = 4;
const COMPLEX_PA_COST = 2;
const ENEMY_CLOCK_MAX = 8;

// Loadout inicial do playtest puxado diretamente do RUNAS_DATABASE
const PLAYTEST_RUNA_IDS = [
  'elemento_fogo_n2',
  'elemento_gelo_n2',
  'reforco_forca_n2',
  'miscelaneas_cura_n2',
] as const;

const DEFAULT_PLAYER_STATS: PlayerStats = {
  name: 'Arcanista',
  pv: 20,
  maxPv: 20,
  pm: 12,
  maxPm: 12,
  pa: MAX_PLAYER_PA,
  maxPa: MAX_PLAYER_PA,
  arcaneHeat: 0,
  arcaneLimit: 7,
  magicLocked: false,
  attribute: 4,
  attackBonus: 2,
  magicBonus: 3,
  defenseDice: 5,
  exhausted: false,
  forcaBuffDice: 0,
};

const INITIAL_OBSTACLES: GridPos[] = [
  { col: 3, row: 3 },
  { col: 3, row: 4 },
  { col: 4, row: 6 },
  { col: 6, row: 2 },
  { col: 6, row: 5 },
  { col: 7, row: 5 },
];

interface PlayerEntity {
  pos: GridPos;
  stats: PlayerStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
}

interface EnemyEntity {
  pos: GridPos;
  stats: EnemyStats;
  sprite: Phaser.GameObjects.Image;
  hpBar: Phaser.GameObjects.Graphics;
  attacksThisTurn: number;
}

interface PendingReactionContext {
  attacker: EnemyEntity;
  attackerRoll: DiceRollResult;
  potentialDamage: number;
}

/** Conjuração montada no HUD: runa isolada ou magia com várias runas. */
interface ActiveCast {
  abilityId: string;
  label: string;
  runaIds: string[];
  basePmCost: number;
  investedPm: number;
  primaryRuna: Runa;
}

export class TacticalScene extends Phaser.Scene {
  private origin: IsoOrigin = { x: 430, y: 120 };
  private blocked = createEmptyGrid();

  private tileSprites: Phaser.GameObjects.Image[] = [];
  private highlightGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;

  private player!: PlayerEntity;
  private enemies: EnemyEntity[] = [];

  private availableRunas: Runa[] = [];
  private selectedRunaId: string = PLAYTEST_RUNA_IDS[0];
  private availableSpells: ImportedSpellSummary[] = [];
  private sheetAbilities: ImportedAbilitySummary[] = [];
  /** `rune:<id>` ou `spell:<id>`; null fecha o card de conjuração. */
  private activeAbilityId: string | null = null;
  /** PM planejados por runa; só são debitados no clique no alvo. */
  private runeInvestments: Record<string, number> = {};
  /** Configurações derivadas da ficha; playtest usa valores conservadores. */
  private movementTilesPerPa = 1;
  private suppressionRecovery = 2 + DEFAULT_PLAYER_STATS.magicBonus;
  /** Loadout já validado/mapeado fora da cena; null = playtest padrão. */
  private importedLoadout: ImportedCharacterLoadout | null = null;

  private phase: TurnPhase = 'PLAYER_TURN';
  private turnNumber = 1;
  private actionMode: ActionMode = 'MOVE';
  private actionCounts: Record<ActionMode, number> = {
    MOVE: 0,
    BASIC_ATTACK: 0,
    RUNA: 0,
    COMPLEX_ATTACK: 0,
  };

  private enemyClock = 0;
  private clockBonusPA = 0;
  private enemyTurnQueue: string[] = [];
  private pendingReactionCtx: PendingReactionContext | null = null;

  private hoveredTile: GridPos | null = null;
  private reachableTiles = new Map<string, number>();

  private logs: CombatLogEntry[] = [];
  private logCounter = 1;
  private isDestroyed = false;

  private onStateChange?: (state: GameUIState) => void;

  constructor(onStateChange?: (state: GameUIState) => void) {
    super('TacticalScene');
    this.onStateChange = onStateChange;
    // TEMP smoke-test hook (removido após validação).
    (window as unknown as { __tacticalScene?: TacticalScene }).__tacticalScene = this;
  }

  private isOvercharged(): boolean {
    return this.player.stats.arcaneHeat > this.player.stats.arcaneLimit;
  }

  create() {
    this.isDestroyed = false;
    this.origin = { x: this.scale.width / 2, y: 120 };

    this.highlightGraphics = this.add.graphics().setDepth(4);
    this.pathGraphics = this.add.graphics().setDepth(5);

    this.setupBoard();
    this.registerInput();

    // TEMP smoke-test hook (removido após validação).
    (window as unknown as { __tacticalScene?: TacticalScene }).__tacticalScene = this;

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
    this.movementTilesPerPa = this.importedLoadout?.movementTilesPerPa ?? 1;
    this.suppressionRecovery =
      this.importedLoadout?.suppressionRecovery ??
      2 + DEFAULT_PLAYER_STATS.magicBonus;
    this.activeAbilityId = null;
    this.runeInvestments = {};

    this.blocked = createEmptyGrid();
    for (const obs of INITIAL_OBSTACLES) {
      this.blocked[obs.row][obs.col] = true;
    }

    for (const tile of this.tileSprites) tile.destroy();
    this.tileSprites = [];

    this.player?.sprite.destroy();
    this.player?.hpBar.destroy();
    for (const e of this.enemies) {
      e.sprite.destroy();
      e.hpBar.destroy();
    }
    this.enemies = [];

    this.renderTileSprites();

    this.phase = 'PLAYER_TURN';
    this.turnNumber = 1;
    this.actionMode = 'MOVE';
    this.resetActionCounts();
    this.enemyClock = 0;
    this.clockBonusPA = 0;
    this.enemyTurnQueue = [];
    this.pendingReactionCtx = null;
    this.hoveredTile = null;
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
    });

    this.enemies = [
      this.createEnemyEntity(
        { col: 4, row: 5 },
        {
          id: 'capanga-1',
          name: 'Capanga Sombrio',
          tier: 'CAPANGA',
          pv: 6,
          maxPv: 6,
          pa: 1,
          maxPa: 1,
          difficulty: 1,
          attackDice: 4,
          burningTurns: 0,
          numbedPA: 0,
          rd: 0,
        },
        TEXTURE_KEYS.CAPANGA,
      ),
      this.createEnemyEntity(
        { col: 8, row: 1 },
        {
          id: 'elite-1',
          name: 'Cavaleiro Elite',
          tier: 'ELITE',
          pv: 16,
          maxPv: 16,
          pa: 4,
          maxPa: 4,
          difficulty: 1,
          attackDice: 6,
          burningTurns: 0,
          numbedPA: 0,
          rd: 1,
        },
        TEXTURE_KEYS.ELITE,
      ),
    ];

    this.addLog(
      this.importedLoadout
        ? `Combate iniciado com ficha importada! Mova ${this.movementTilesPerPa} tile(s) por PA ou conjure uma magia.`
        : 'Playtest iniciado! Mova pelo grid (1 PA/tile) ou conjure uma Runa de Amnia.',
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

  /** Aplica um loadout já validado/mapeado e reinicia a cena com ele. */
  public applyImportedCharacter(loadout: ImportedCharacterLoadout) {
    this.tweens.killAll();
    this.importedLoadout = loadout;
    this.setupBoard();
    this.addLog(
      `Ficha importada: ${loadout.stats.name} • ${loadout.runaIds.length} runa(s) • ` +
        `${loadout.stats.maxPv} PV / ${loadout.stats.maxPm} PM / ` +
        `${loadout.stats.arcaneLimit} Limiar / ${loadout.stats.maxPa} PA.`,
      'player',
    );
    for (const warning of loadout.warnings) {
      this.addLog(`Aviso da importação: ${warning}`, 'error');
    }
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
          const pillar = this.add
            .image(iso.x, iso.y, TEXTURE_KEYS.TILE_PILLAR)
            .setOrigin(0.5, 0.75)
            .setDepth(10 + col + row);
          this.tileSprites.push(pillar);
        }
      }
    }
  }

  private createPlayerEntity(pos: GridPos, stats: PlayerStats): PlayerEntity {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const sprite = this.add
      .image(iso.x, iso.y, TEXTURE_KEYS.HERO)
      .setOrigin(0.5, 0.8125)
      .setDepth(10 + pos.col + pos.row);

    const hpBar = this.add.graphics().setDepth(50);
    this.updateHpBar(hpBar, iso.x, iso.y, stats.pv, stats.maxPv);

    return { pos: { ...pos }, stats, sprite, hpBar };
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
    if (this.phase !== 'PLAYER_TURN') return;
    this.actionMode = mode;
    if (mode !== 'RUNA') {
      this.activeAbilityId = null;
      this.runeInvestments = {};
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
    if (this.phase !== 'PLAYER_TURN') return;

    if (abilityId.startsWith('mode:')) {
      const mode = abilityId.slice(5) as ActionMode;
      if (
        !['MOVE', 'BASIC_ATTACK', 'RUNA', 'COMPLEX_ATTACK'].includes(mode)
      ) {
        return;
      }
      this.activeAbilityId = null;
      this.runeInvestments = {};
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

  /** PM investidos elevam o nível efetivo da runa (+1 nível por PM). */
  public setRuneInvestment(runaId: string, pm: number) {
    if (this.phase !== 'PLAYER_TURN') return;
    const cast = this.getActiveCast();
    if (!cast || !cast.runaIds.includes(runaId)) return;

    const runa = RUNAS_DATABASE.find((entry) => entry.id === runaId);
    if (!runa) return;

    const otherInvested = cast.runaIds
      .filter((id) => id !== runaId)
      .reduce((sum, id) => sum + (this.runeInvestments[id] ?? 0), 0);
    const maxByLevel = Math.max(0, 7 - runa.nivel);
    const maxByPm = Math.max(
      0,
      this.player.stats.pm - cast.basePmCost - otherInvested,
    );
    const value = Math.min(Math.max(0, Math.round(pm)), maxByLevel, maxByPm);

    if (value === 0) {
      delete this.runeInvestments[runaId];
    } else {
      this.runeInvestments[runaId] = value;
    }
    this.emitUIState();
  }

  public clearAbility() {
    if (this.phase !== 'PLAYER_TURN') return;
    this.activeAbilityId = null;
    this.runeInvestments = {};
    if (this.actionMode === 'RUNA') this.actionMode = 'MOVE';
    this.redrawOverlays();
    this.emitUIState();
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
      const runaIds = spell?.runaIds ?? [];
      const primaryRuna = RUNAS_DATABASE.find(
        (runa) => runa.id === runaIds[0],
      );
      if (!spell || !primaryRuna) return null;
      return {
        abilityId,
        label: spell.name,
        runaIds,
        basePmCost: spell.basePmCost,
        investedPm: runaIds.reduce(
          (sum, id) => sum + (this.runeInvestments[id] ?? 0),
          0,
        ),
        primaryRuna,
      };
    }

    if (abilityId.startsWith('rune:')) {
      const runa = this.availableRunas.find(
        (entry) => entry.id === abilityId.slice(5),
      );
      if (!runa) return null;
      return {
        abilityId,
        label: runa.nome,
        runaIds: [runa.id],
        basePmCost: runa.custo_base,
        investedPm: this.runeInvestments[runa.id] ?? 0,
        primaryRuna: runa,
      };
    }

    return null;
  }

  public endPlayerTurn() {
    if (this.phase !== 'PLAYER_TURN') return;
    this.startEnemyTurn();
  }

  /** Supressão: 1 PA, recupera o Limiar e bloqueia magias neste turno. */
  public suppress() {
    if (this.phase !== 'PLAYER_TURN' || this.player.stats.pa < 1) return;

    this.player.stats.pa -= 1;
    this.player.stats.pm = 0;
    const recovered = Math.min(this.player.stats.arcaneHeat, this.suppressionRecovery);
    this.player.stats.arcaneHeat -= recovered;
    this.player.stats.magicLocked = true;
    this.activeAbilityId = null;
    this.runeInvestments = {};
    this.spawnFloatingText(this.player.pos, `-${recovered} Limiar`, 0x38bdf8);
    this.addLog(
      `Supressão (1 PA): -${recovered} Limiar (2 + atributo-chave), PM zerados. Magias bloqueadas até o próximo turno.`,
      'arcane',
    );
    this.redrawOverlays();
    this.emitUIState();
  }

  /** Intervenção: 1 PA para tentar remover passos do Relógio de Catástrofe. */
  public intervene() {
    if (this.phase !== 'PLAYER_TURN' || this.player.stats.pa < 1) return;

    this.player.stats.pa -= 1;
    const roll = rollDicePool({
      baseDice: this.player.stats.attribute + this.player.stats.magicBonus,
      difficulty: 1,
      repeatPenalty: getRepeatPenaltyDice(this.actionCounts.RUNA),
      exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
    });

    if (roll.mos >= 0) {
      const removed = Math.min(this.enemyClock, 1 + (roll.tier === 'CRITICAL' ? 1 : 0));
      this.enemyClock = Math.max(0, this.enemyClock - removed);
      this.addLog(
        `Intervenção (1 PA) removeu ${removed} passo(s) do Relógio de Catástrofe.`,
        'player',
        roll,
      );
      this.spawnFloatingText(this.player.pos, `-${removed} Relógio`, 0x38bdf8);
    } else {
      this.addLog('Intervenção falhou! O Relógio avança 1 passo.', 'error', roll);
      this.advanceEnemyClock(1);
    }

    this.emitUIState();
  }

  public resolveReaction(
    type: 'NONE' | 'STANDARD' | 'DESPERATE',
    desperatePenalty?: DesperatePenalty,
  ) {
    if (this.phase !== 'REACTION_PROMPT' || !this.pendingReactionCtx) return;

    const ctx = this.pendingReactionCtx;
    this.pendingReactionCtx = null;

    let finalDamage = ctx.potentialDamage;

    if (type === 'STANDARD') {
      if (this.player.stats.pa < 1) return;
      this.player.stats.pa -= 1;

      const defRoll = rollDicePool({
        baseDice: this.player.stats.defenseDice,
        difficulty: ctx.attackerRoll.successes,
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      });

      finalDamage = Math.max(0, ctx.potentialDamage - defRoll.successes * 2);
      this.addLog(
        `Reação Padrão (1 PA) → ${defRoll.successes} sucs. Dano final: ${finalDamage} PV.`,
        'reaction',
        defRoll,
      );
    } else if (type === 'DESPERATE') {
      this.applyDesperatePenalty(desperatePenalty ?? 'TAKE_DAMAGE');

      const defRoll = rollDicePool({
        baseDice: this.player.stats.defenseDice,
        difficulty: ctx.attackerRoll.successes,
        exhaustedPenalty: this.player.stats.exhausted ? 1 : 0,
      });

      finalDamage = Math.max(0, ctx.potentialDamage - defRoll.successes * 2);
      this.addLog(
        `Reação Desesperada (0 PA) → ${defRoll.successes} sucs. Dano final: ${finalDamage} PV.`,
        'reaction',
        defRoll,
      );
    } else {
      this.addLog(
        `Sem reação! ${ctx.attacker.stats.name} causou ${finalDamage} PV.`,
        'enemy',
      );
    }

    if (finalDamage > 0) {
      this.damagePlayer(finalDamage, `-${finalDamage} PV`, 0xf43f5e);
    } else {
      this.spawnFloatingText(this.player.pos, 'Bloqueado!', 0x38bdf8);
    }

    if (this.player.stats.pv <= 0) {
      this.phase = 'DEFEAT';
      this.addLog('Derrota! Seus PV chegaram a 0.', 'error');
      this.emitUIState();
      return;
    }

    this.phase = 'ENEMY_TURN';
    this.emitUIState();
    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
  }

  private applyDesperatePenalty(penalty: DesperatePenalty) {
    if (penalty === 'TAKE_DAMAGE') {
      this.damagePlayer(1, '-1 PV (Penalidade)', 0xfb923c);
      return;
    }
    if (penalty === 'EXHAUSTED') {
      this.player.stats.exhausted = true;
      this.spawnFloatingText(this.player.pos, 'Exausto (-1d6)', 0xfb923c);
      return;
    }
    this.advanceEnemyClock(1);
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
      if (this.phase !== 'PLAYER_TURN') {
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
      if (this.phase !== 'PLAYER_TURN') return;
      const tile = isoToGrid(pointer.worldX, pointer.worldY, this.origin);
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

    const target = this.findAliveEnemyAt(tile);
    if (!target) {
      this.addLog('Clique no tile de um inimigo vivo.', 'error');
      return;
    }

    if (this.actionMode === 'BASIC_ATTACK') {
      this.tryPlayerBasicAttack(target);
    } else if (this.actionMode === 'COMPLEX_ATTACK') {
      this.tryPlayerComplexAttack(target);
    }
  }

  private tryPlayerMove(tile: GridPos) {
    // `reachableTiles` já converteu a distância em tiles para custo em PA.
    const cost = this.reachableTiles.get(posKey(tile)) ?? 0;
    if (cost <= 0 || cost > this.player.stats.pa) return;

    const path = findPath(
      this.player.pos,
      tile,
      this.getObstaclesFor(this.player.pos),
    );
    if (!path || path.length === 0) return;

    // O caminho é medido em tiles; cada PA cobre `movementTilesPerPa` tiles.
    this.player.stats.pa -= cost;
    this.actionCounts.MOVE += 1;
    this.phase = 'ANIMATING';
    this.hoveredTile = null;
    this.pathGraphics.clear();
    this.highlightGraphics.clear();
    this.emitUIState();

    this.addLog(`Moveu ${path.length} tile(s) (-${cost} PA).`, 'player');

    this.moveEntityAlongPath(this.player, path, () => {
      if (this.isDestroyed) return;
      this.phase = 'PLAYER_TURN';
      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
    });
  }

  private tryPlayerBasicAttack(target: EnemyEntity) {
    if (this.player.stats.pa < 1) {
      this.addLog('PA insuficiente (Ataque Básico = 1 PA).', 'error');
      return;
    }
    if (manhattanDistance(this.player.pos, target.pos) !== 1) {
      this.addLog('Inimigo fora de alcance (alcance 1).', 'error');
      return;
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.BASIC_ATTACK);
    const physicalPenalty =
      (this.player.stats.exhausted ? 1 : 0) + (this.isOvercharged() ? 2 : 0);

    this.player.stats.pa -= 1;
    this.actionCounts.BASIC_ATTACK += 1;

    const roll = rollDicePool({
      baseDice:
        this.player.stats.attribute +
        this.player.stats.attackBonus +
        this.player.stats.forcaBuffDice,
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty: physicalPenalty,
    });

    this.applyAttackOutcome(target, roll, 'Ataque Básico', 'player', 'BASIC_ATTACK');
  }

  private tryPlayerComplexAttack(target: EnemyEntity) {
    if (this.player.stats.pa < COMPLEX_PA_COST) {
      this.addLog('PA insuficiente (Golpe Sísmico = 2 PA).', 'error');
      return;
    }
    if (manhattanDistance(this.player.pos, target.pos) !== 1) {
      this.addLog('Inimigo fora de alcance (alcance 1).', 'error');
      return;
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.COMPLEX_ATTACK);
    const physicalPenalty =
      (this.player.stats.exhausted ? 1 : 0) + (this.isOvercharged() ? 2 : 0);

    this.player.stats.pa -= COMPLEX_PA_COST;
    this.actionCounts.COMPLEX_ATTACK += 1;

    const roll = rollDicePool({
      baseDice:
        this.player.stats.attribute + 4 + this.player.stats.forcaBuffDice,
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty: physicalPenalty,
    });

    this.applyAttackOutcome(
      target,
      roll,
      'Golpe Sísmico (2 PA)',
      'player',
      'COMPLEX_ATTACK',
    );
  }

  private tryCastSelectedRuna(tile: GridPos) {
    const cast = this.getActiveCast();
    if (!cast) {
      this.addLog('Selecione uma runa ou magia antes de conjurar.', 'error');
      return;
    }
    const { runaIds, basePmCost, investedPm, primaryRuna, label } = cast;
    const totalPm = basePmCost + investedPm;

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
      this.addLog(
        `PM insuficiente (${label} custa ${totalPm} PM, incluindo ${investedPm} investido(s)).`,
        'error',
      );
      return;
    }

    const isSelfRune = (runaId: string) => {
      const runa = RUNAS_DATABASE.find((entry) => entry.id === runaId);
      return runa?.circulo === 'Reforço' || runa?.nome === 'Cura';
    };
    const isSelfCast = runaIds.length > 0 && runaIds.every(isSelfRune);

    if (isSelfCast) {
      if (tile.col !== this.player.pos.col || tile.row !== this.player.pos.row) {
        this.addLog(`Clique no seu próprio tile para aplicar ${label}.`, 'error');
        return;
      }
    } else {
      const enemy = this.findAliveEnemyAt(tile);
      if (!enemy) {
        this.addLog(`Clique em um inimigo vivo até 3 tiles para lançar ${label}.`, 'error');
        return;
      }
      if (manhattanDistance(this.player.pos, enemy.pos) > 3) {
        this.addLog('Inimigo fora do alcance da magia (alcance 3).', 'error');
        return;
      }
    }

    const repeatPenalty = getRepeatPenaltyDice(this.actionCounts.RUNA);
    const exhaustedPenalty = this.player.stats.exhausted ? 1 : 0;
    const effectiveLevel = Math.min(
      7,
      primaryRuna.nivel + (this.runeInvestments[primaryRuna.id] ?? 0),
    );
    // Cada PM investido vira +1 dado e +1 de dano/cura na execução.
    const magicDice =
      this.player.stats.attribute + this.player.stats.magicBonus + investedPm;

    this.player.stats.pa -= 1;
    this.player.stats.pm -= totalPm;
    // Cada PM gasto aumenta o Limiar em +1. Ele NÃO reseta entre turnos.
    this.player.stats.arcaneHeat += totalPm;
    this.actionCounts.RUNA += 1;
    this.activeAbilityId = null;
    this.runeInvestments = {};

    if (this.isOvercharged()) {
      this.runOverloadSave(primaryRuna, effectiveLevel);
      if (this.phase === 'DEFEAT') return;
    }

    const castLabel =
      label === primaryRuna.nome
        ? `Runa ${primaryRuna.nome} N${effectiveLevel} (${primaryRuna.simbolo})`
        : `${label} → ${primaryRuna.nome} N${effectiveLevel}`;

    if (isSelfCast) {
      const roll = rollDicePool({
        baseDice: magicDice,
        difficulty: 1,
        repeatPenalty,
        exhaustedPenalty,
      });

      if (primaryRuna.nome === 'Cura') {
        const healAmount = roll.mos >= 0 ? effectiveLevel + roll.mos : 0;
        if (healAmount > 0) {
          this.player.stats.pv = Math.min(
            this.player.stats.maxPv,
            this.player.stats.pv + healAmount,
          );
          const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
          this.updateHpBar(
            this.player.hpBar,
            iso.x,
            iso.y,
            this.player.stats.pv,
            this.player.stats.maxPv,
          );
          this.spawnFloatingText(this.player.pos, `+${healAmount} PV`, 0x22c55e);
          this.addLog(
            `${castLabel} → curou +${healAmount} PV (MoS +${roll.mos}).`,
            'arcane',
            roll,
          );
        } else {
          this.addLog(`${castLabel} falhou (MoS ${roll.mos}).`, 'arcane', roll);
        }
      } else if (primaryRuna.nome === 'Força') {
        if (roll.mos >= 0) {
          const buffDice = 1 + Math.floor((effectiveLevel - primaryRuna.nivel) / 2);
          this.player.stats.forcaBuffDice += buffDice;
          this.spawnFloatingText(this.player.pos, `+${buffDice}d6 Força!`, 0xfacc15);
          this.addLog(
            `${castLabel} → +${buffDice}d6 em ataques físicos!`,
            'arcane',
            roll,
          );
        } else {
          this.addLog(`${castLabel} falhou (MoS ${roll.mos}).`, 'arcane', roll);
        }
      } else {
        this.addLog(
          `${castLabel} ativada (MoS ${roll.mos}); efeito específico ainda não é simulado no Tactical.`,
          'arcane',
          roll,
        );
      }

      this.recomputeReachable();
      this.redrawOverlays();
      this.emitUIState();
      return;
    }

    const target = this.findAliveEnemyAt(tile)!;
    const roll = rollDicePool({
      baseDice: magicDice,
      difficulty: target.stats.difficulty,
      repeatPenalty,
      exhaustedPenalty,
    });

    if (roll.mos - target.stats.rd >= 0) {
      const hasRune = (nome: string) =>
        runaIds.some(
          (id) => RUNAS_DATABASE.find((entry) => entry.id === id)?.nome === nome,
        );
      if (hasRune('Fogo')) target.stats.burningTurns = 1 + Math.floor(effectiveLevel / 2);
      if (hasRune('Gelo')) target.stats.numbedPA = effectiveLevel >= 4 ? 2 : 1;
    }

    this.applyAttackOutcome(
      target,
      roll,
      castLabel,
      'arcane',
      'MAGIC',
      investedPm,
    );
  }

  private runOverloadSave(runa: Runa, effectiveLevel: number = runa.nivel) {
    const maculaDifficulty = 3 + effectiveLevel;
    const saveRoll = rollDicePool({
      baseDice: 2,
      difficulty: maculaDifficulty,
    });

    if (saveRoll.mos >= 0) {
      this.addLog(
        `SAVE de Mácula (${runa.nome}, DIF ${maculaDifficulty}) OK: ${saveRoll.successes} sucesso(s). Mácula evitada.`,
        'arcane',
        saveRoll,
      );
      return;
    }

    const damage = maculaDifficulty - saveRoll.successes;
    this.damagePlayer(
      damage,
      `-${damage} PV (Mácula ${runa.macula})`,
      0xc084fc,
    );
    this.logs = [
      {
        id: this.logCounter++,
        message: `MÁCULA [${runa.macula}] DIF ${maculaDifficulty}: ${saveRoll.successes} sucesso(s) → ${damage} dano.`,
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

  private applyAttackOutcome(
    target: EnemyEntity,
    roll: DiceRollResult,
    label: string,
    tone: CombatLogEntry['tone'],
    kind: 'BASIC_ATTACK' | 'MAGIC' | 'COMPLEX_ATTACK',
    bonusDamage = 0,
  ) {
    const effectiveMos = roll.mos - target.stats.rd;
    if (target.stats.rd > 0) {
      this.addLog(
        `RD ${target.stats.rd} de ${target.stats.name}: MoS ${roll.mos} → ${effectiveMos}.`,
        'info',
      );
    }
    const baseDamage = computeDamageFromMoS(effectiveMos, kind);
    const damage = baseDamage > 0 ? baseDamage + bonusDamage : 0;

    if (damage > 0) {
      target.stats.pv = Math.max(0, target.stats.pv - damage);
      const iso = gridToIso(target.pos.col, target.pos.row, this.origin);
      this.updateHpBar(target.hpBar, iso.x, iso.y, target.stats.pv, target.stats.maxPv);
      this.spawnFloatingText(
        target.pos,
        `-${damage} PV`,
        roll.tier === 'CRITICAL' ? 0xfacc15 : 0x38bdf8,
      );
      this.addLog(
        `${label} → MoS ${effectiveMos >= 0 ? `+${effectiveMos}` : effectiveMos} (${damage} dano em ${target.stats.name}).`,
        tone,
        roll,
      );

      if (target.stats.pv <= 0) {
        target.sprite.setVisible(false);
        target.hpBar.setVisible(false);
        this.addLog(`${target.stats.name} derrotado!`, 'info');
      }
    } else {
      this.spawnFloatingText(target.pos, 'Falha!', 0x94a3b8);
      this.addLog(`${label} falhou (MoS efetivo ${effectiveMos}).`, tone, roll);
    }

    if (this.getAliveEnemies().length === 0) {
      this.phase = 'VICTORY';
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

  // =========================================================================
  // Turno Inimigo
  // =========================================================================

  private startEnemyTurn() {
    this.phase = 'ENEMY_TURN';
    this.activeAbilityId = null;
    this.runeInvestments = {};
    this.hoveredTile = null;
    this.highlightGraphics.clear();
    this.pathGraphics.clear();

    // O Relógio de Catástrofe avança automaticamente a cada turno inimigo.
    this.advanceEnemyClock(1);
    if ((this.phase as TurnPhase) === 'DEFEAT') return;

    for (const enemy of this.getAliveEnemies()) {
      // Condição Queimando (Runa Fogo)
      if (enemy.stats.burningTurns > 0) {
        enemy.stats.burningTurns -= 1;
        enemy.stats.pv = Math.max(0, enemy.stats.pv - 1);
        const iso = gridToIso(enemy.pos.col, enemy.pos.row, this.origin);
        this.updateHpBar(enemy.hpBar, iso.x, iso.y, enemy.stats.pv, enemy.stats.maxPv);
        this.spawnFloatingText(enemy.pos, '-1 Queimando', 0xf97316);
        if (enemy.stats.pv <= 0) {
          enemy.sprite.setVisible(false);
          enemy.hpBar.setVisible(false);
          this.addLog(`${enemy.stats.name} sucumbiu às chamas!`, 'info');
        }
      }

      if (enemy.stats.pv > 0) {
        enemy.stats.pa = Math.max(
          0,
          enemy.stats.maxPa + this.clockBonusPA - enemy.stats.numbedPA,
        );
        enemy.stats.numbedPA = 0;
        enemy.attacksThisTurn = 0;
      }
    }
    this.clockBonusPA = 0;

    const alive = this.getAliveEnemies();
    if (alive.length === 0) {
      this.phase = 'VICTORY';
      this.emitUIState();
      return;
    }

    this.enemyTurnQueue = alive.map((e) => e.stats.id);
    this.addLog(
      `--- Turno Inimigo | Reserva de PA: ${this.player.stats.pa} PA ---`,
      'enemy',
    );
    this.emitUIState();

    this.time.delayedCall(450, () => {
      if (!this.isDestroyed) this.processNextEnemyStep();
    });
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

      const dist = manhattanDistance(enemy.pos, this.player.pos);
      if (dist > 1) {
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

      enemy.stats.pa -= 1;
      const repeatPenalty = getRepeatPenaltyDice(enemy.attacksThisTurn);
      enemy.attacksThisTurn += 1;

      const roll = rollDicePool({
        baseDice: enemy.stats.attackDice,
        difficulty: 1,
        repeatPenalty,
      });

      const potentialDamage = computeDamageFromMoS(roll.mos, 'ENEMY_ATTACK');
      if (potentialDamage <= 0) {
        this.spawnFloatingText(this.player.pos, 'Errou!', 0x94a3b8);
        this.addLog(`${enemy.stats.name} atacou e errou.`, 'enemy', roll);
        this.emitUIState();
        this.time.delayedCall(450, () => {
          if (!this.isDestroyed) this.processNextEnemyStep();
        });
        return;
      }

      this.pendingReactionCtx = {
        attacker: enemy,
        attackerRoll: roll,
        potentialDamage,
      };
      this.phase = 'REACTION_PROMPT';
      this.addLog(
        `${enemy.stats.name} acertou (${potentialDamage} dano potencial)! Escolha sua Reação.`,
        'reaction',
        roll,
      );
      this.emitUIState();
      return;
    }

    this.startNextPlayerTurn();
  }

  private startNextPlayerTurn() {
    this.turnNumber += 1;
    this.phase = 'PLAYER_TURN';
    this.actionMode = 'MOVE';
    this.resetActionCounts();

    this.player.stats.pa = this.player.stats.maxPa;
    this.player.stats.pm = this.player.stats.maxPm;
    this.player.stats.magicLocked = false;

    this.addLog(
      `--- Turno #${this.turnNumber} | ${this.player.stats.maxPa} PA e PM restaurados (não acumulam). Limiar Arcano permanece em ${this.player.stats.arcaneHeat}. ---`,
      'info',
    );
    this.recomputeReachable();
    this.redrawOverlays();
    this.emitUIState();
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
    },
    path: GridPos[],
    onComplete: () => void,
  ) {
    const stepNext = (index: number) => {
      if (this.isDestroyed) return;
      if (index >= path.length) {
        onComplete();
        return;
      }

      const nextPos = path[index];
      const targetIso = gridToIso(nextPos.col, nextPos.row, this.origin);
      entity.pos = { ...nextPos };
      entity.sprite.setDepth(10 + nextPos.col + nextPos.row);

      this.tweens.add({
        targets: entity.sprite,
        x: targetIso.x,
        y: targetIso.y,
        duration: 165,
        ease: 'Sine.easeInOut',
        onUpdate: () => {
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
    this.player.stats.pv = Math.max(0, this.player.stats.pv - amount);
    const iso = gridToIso(this.player.pos.col, this.player.pos.row, this.origin);
    this.updateHpBar(
      this.player.hpBar,
      iso.x,
      iso.y,
      this.player.stats.pv,
      this.player.stats.maxPv,
    );
    this.spawnFloatingText(this.player.pos, label, color);
  }

  private spawnFloatingText(pos: GridPos, text: string, color: number) {
    const iso = gridToIso(pos.col, pos.row, this.origin);
    const hexColor = `#${color.toString(16).padStart(6, '0')}`;

    const label = this.add
      .text(iso.x, iso.y - 52, text, {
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
      y: iso.y - 82,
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

  private getObstaclesFor(movingUnitPos: GridPos): GridObstacles {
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
    return { blocked: this.blocked, occupiedKeys };
  }

  private recomputeReachable() {
    // O Map interno guarda custo em PA; o pathfinding trabalha em tiles.
    const maxTiles = this.player.stats.pa * this.movementTilesPerPa;
    const tiles = getReachableTiles(
      this.player.pos,
      maxTiles,
      this.getObstaclesFor(this.player.pos),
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
      COMPLEX_ATTACK: 0,
    };
    if (this.turnNumber > 1 && this.player?.stats.exhausted) {
      this.player.stats.exhausted = false;
    }
  }

  private redrawOverlays() {
    this.highlightGraphics.clear();
    if (this.phase === 'PLAYER_TURN') {
      if (this.actionMode === 'MOVE') {
        for (const key of this.reachableTiles.keys()) {
          const [col, row] = key.split(',').map(Number);
          this.drawIsoDiamond(this.highlightGraphics, col, row, 0x0ea5e9, 0.28, 0x38bdf8, 0.9);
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
        const color = this.actionMode === 'COMPLEX_ATTACK' ? 0xf59e0b : 0xef4444;
        for (let row = 0; row < GRID_SIZE; row++) {
          for (let col = 0; col < GRID_SIZE; col++) {
            const d = manhattanDistance(this.player.pos, { col, row });
            if (d === 1 && !this.blocked[row][col]) {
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
    if (this.phase !== 'PLAYER_TURN' || !this.hoveredTile) return;

    this.drawIsoDiamond(
      this.pathGraphics,
      this.hoveredTile.col,
      this.hoveredTile.row,
      0xfef08a,
      0.18,
      0xfacc15,
      1,
    );

    if (this.actionMode !== 'MOVE') return;
    if (!this.reachableTiles.has(posKey(this.hoveredTile))) return;

    const path = findPath(
      this.player.pos,
      this.hoveredTile,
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
          attackerId: this.pendingReactionCtx.attacker.stats.id,
          attackerName: this.pendingReactionCtx.attacker.stats.name,
          attackerRoll: this.pendingReactionCtx.attackerRoll,
          potentialDamage: this.pendingReactionCtx.potentialDamage,
          canStandardReaction: this.player.stats.pa >= 1,
        }
      : null;

    const hoveredCost =
      this.hoveredTile && this.actionMode === 'MOVE'
        ? (this.reachableTiles.get(posKey(this.hoveredTile)) ?? null)
        : null;

    this.onStateChange({
      phase: this.phase,
      turnNumber: this.turnNumber,
      actionMode: this.actionMode,
      actionCounts: { ...this.actionCounts },
      availableRunas: this.availableRunas,
      selectedRunaId: this.selectedRunaId,
      activeAbilityId: this.activeAbilityId,
      runeInvestments: { ...this.runeInvestments },
      availableSpells: this.availableSpells,
      sheetAbilities: this.sheetAbilities,
      movementTilesPerPa: this.movementTilesPerPa,
      suppressionRecovery: this.suppressionRecovery,
      player: { ...this.player.stats },
      enemies: this.enemies.map((e) => ({ ...e.stats })),
      enemyClock: this.enemyClock,
      enemyClockMax: ENEMY_CLOCK_MAX,
      pendingReaction,
      hoveredTile: this.hoveredTile ? { ...this.hoveredTile } : null,
      hoveredCost,
      logs: [...this.logs],
    });
  }
}

function heightOrMin(h: number): number {
  return Math.max(1, h);
}