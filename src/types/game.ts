import type { Runa, TipoMacula } from '@/data/runas';
import type {
  ImportedAbilitySummary,
  ImportedCharacterLoadout,
  ImportedSpellSummary,
} from '@/types/characterImport';

export type TurnPhase =
  | 'PLAYER_TURN'
  | 'ANIMATING'
  | 'ENEMY_TURN'
  | 'REACTION_PROMPT'
  | 'VICTORY'
  | 'DEFEAT';

export type ActionMode =
  | 'MOVE'
  | 'BASIC_ATTACK'
  | 'RUNA'
  | 'COMPLEX_ATTACK';

export type EnemyTier = 'CAPANGA' | 'ELITE';

export type DesperatePenalty =
  | 'TAKE_DAMAGE'
  | 'EXHAUSTED'
  | 'ADVANCE_CLOCK';

export type MoSTier = 'FAIL' | 'PARTIAL' | 'BASIC' | 'CRITICAL';

export interface GridPos {
  col: number;
  row: number;
}

export interface PlayerStats {
  name: string;
  pv: number;
  maxPv: number;
  shield?: number;        // TODO(game): preencher quando o combate tiver escudo temporário
  pm: number;
  maxPm: number;
  pa: number;
  maxPa: number;
  arcaneHeat: number;      // Limiar Arcano atual (aumenta +1 por PM gasto)
  arcaneLimit: number;     // Limiar Máximo (ex: 7)
  magicLocked: boolean;    // Supressão: sem magias até o próximo turno
  attribute: number;
  attackBonus: number;
  magicBonus: number;
  defenseDice: number;
  exhausted: boolean;
  forcaBuffDice: number; // Bônus de Runa de Reforço: Força
}

export interface EnemyStats {
  id: string;
  name: string;
  tier: EnemyTier;
  pv: number;
  maxPv: number;
  pa: number;
  maxPa: number; // Capanga = 1 | Elite = 4
  difficulty: number;
  attackDice: number;
  burningTurns: number; // Condição "Queimando" da Runa de Fogo
  numbedPA: number;     // Condição "Membros Adormecidos" da Runa de Gelo
  rd: number;           // Redução de Dano: MoS Efetiva = MoS Bruta - RD
}

export interface DiceRollResult {
  rolls: number[];
  diceCount: number;
  repeatPenalty: number;
  exhaustedPenalty: number;
  successes: number;
  difficulty: number;
  mos: number;
  tier: MoSTier;
}

export interface PendingReaction {
  attackerId: string;
  attackerName: string;
  attackerRoll: DiceRollResult;
  potentialDamage: number;
  canStandardReaction: boolean;
}

export interface CombatLogEntry {
  id: number;
  message: string;
  roll?: DiceRollResult;
  macula?: TipoMacula;
  tone: 'info' | 'player' | 'enemy' | 'arcane' | 'reaction' | 'error';
}

export interface PartyMemberSummary {
  id: string;
  name: string;
  pv: number;
  maxPv: number;
  shield?: number;
  isActive: boolean;
  conditions: string[];
  portraitUrl?: string; // TODO(assets): retrato definitivo do personagem
}

/** Contrato usado pela UI para falar com o combate. Phaser fica fora deste arquivo. */
export interface GameCommands {
  setActionMode: (mode: ActionMode) => void;
  selectRuna: (runaId: string) => void;
  /** Seleciona `rune:<id>`, `spell:<id>` ou `mode:<ActionMode>`. */
  selectAbility: (abilityId: string) => void;
  /** PM planejados na runa; só são gastos quando a magia é conjurada. */
  setRuneInvestment: (runaId: string, pm: number) => void;
  clearAbility: () => void;
  endTurn: () => void;
  suppress: () => void;
  intervene: () => void;
  resolveReaction: (
    type: 'NONE' | 'STANDARD' | 'DESPERATE',
    desperatePenalty?: DesperatePenalty,
  ) => void;
  resetBattle: () => void;
  applyImportedCharacter: (loadout: ImportedCharacterLoadout) => void;
  // TODO(game): implementar quando existir grupo com múltiplos personagens.
  selectPartyMember?: (id: string) => void;
}

export interface GameUIState {
  phase: TurnPhase;
  turnNumber: number;
  actionMode: ActionMode;
  actionCounts: Record<ActionMode, number>;
  availableRunas: Runa[];
  selectedRunaId: string;
  /** `rune:<id>` / `spell:<id>` enquanto o card de conjuração está aberto. */
  activeAbilityId: string | null;
  runeInvestments: Record<string, number>;
  availableSpells: ImportedSpellSummary[];
  sheetAbilities: ImportedAbilitySummary[];
  movementTilesPerPa: number;
  suppressionRecovery: number;
  player: PlayerStats;
  // TODO(game): o combate ainda não emite party; o HUD usa fallback com 1 membro.
  party?: PartyMemberSummary[];
  enemies: EnemyStats[];
  enemyClock: number;
  enemyClockMax: number;
  pendingReaction: PendingReaction | null;
  hoveredTile: GridPos | null;
  hoveredCost: number | null;
  logs: CombatLogEntry[];
}