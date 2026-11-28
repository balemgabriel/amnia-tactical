import type { Runa, TipoMacula } from '@/data/runas';
import type {
  ImportedAbilitySummary,
  ImportedCharacterLoadout,
  ImportedSpellSummary,
} from '@/types/characterImport';
import type {
  CombatEnemyState,
  EnemyTier as CombatEnemyTier,
  InitiativeEntry,
  WeakPoint,
} from '@/types/combat';

export type EnemyTier = CombatEnemyTier;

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

/** Reações do Codex. Uma reação grátis por turno, fora da vez do jogador. */
export type ReactionType =
  | 'NONE'
  | 'PARRY'
  | 'COUNTERATTACK'
  | 'PIVOT'
  | 'RAISE_SHIELD'
  | 'PROTECT'
  | 'DUEL_MAGIC'
  | 'OPPORTUNITY_ATTACK';

export type ReactionTrigger = 'ATTACK' | 'PROJECTILE_SPELL' | 'ENEMY_MOVE';

export interface ReactionOption {
  type: ReactionType;
  label: string;
  detail: string;
  enabled: boolean;
  /** Motivo curto quando a situação não permite esta reação. */
  reason?: string;
}

export type MoSTier = 'FAIL' | 'PARTIAL' | 'BASIC' | 'CRITICAL';

export interface GridPos {
  col: number;
  row: number;
}

/** Informações que "Analisar criatura" pode revelar sobre um inimigo. */
export type EnemySecretKind = 'RESISTANCE' | 'WEAKNESS' | 'SPECIAL_ATTACK';

/** Alvo do clique direito no tabuleiro, em coordenadas relativas ao canvas. */
export interface BoardContextTarget {
  tile: GridPos;
  enemyId: string | null;
  xRatio: number;
  yRatio: number;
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
  /** Pontos de Sujeito usados para ignorar resilience (1 SP por ataque). */
  sp: number;
  attribute: number;
  /** DES pura da ficha; define o deslocamento em grid: 1 + DES espaços por PA. */
  destreza: number;
  attackBonus: number;
  magicBonus: number;
  /** Pool físico = atributo da perícia + nível da perícia + especializações. */
  combatSkillId: string;
  combatSkillNome: string;
  combatAttributeDice: number;
  combatSkillDice: number;
  combatSpecializationDice: number;
  defenseDice: number;
  exhausted: boolean;
  forcaBuffDice: number; // Bônus de Runa de Reforço: Força
}

/**
 * Estado do inimigo visto pela cena/HUD. `pv`/`maxPv` são apenas uma projeção
 * do relógio (PV restante = relógio máximo - segmentos); a fonte da verdade é
 * `clockSegments` de `CombatEnemyState`.
 */
export interface EnemyStats extends CombatEnemyState {
  pv: number;
  maxPv: number;
  pa: number;
  maxPa: number;
  difficulty: number;
  attackDice: number;
  burningTurns: number; // Condição "Queimando" da Runa de Fogo
  numbedPA: number;     // Condição "Membros Adormecidos" da Runa de Gelo
  rd: number;           // RD visual legado; o pipeline usa innateArmor/resilience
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
  id: number;
  trigger: ReactionTrigger;
  attackerId: string;
  attackerName: string;
  attackerRoll: DiceRollResult | null;
  potentialDamage: number;
  /** Opções já filtradas pela situação; desabilitadas trazem o motivo. */
  options: ReactionOption[];
}

/**
 * Exibição transitória dos dados de um confronto. Não altera a resolução:
 * a defesa do alvo é mostrada como dados apenas para comparação visual.
 */
export interface DiceRollDisplay {
  id: number;
  label: string;
  attackerName: string;
  attackerRoll: DiceRollResult;
  defenderName: string;
  defenderRoll: DiceRollResult | null;
  result: string;
  tone: CombatLogEntry['tone'];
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
  /** Alterna o gasto de 1 SP para ignorar resilience no próximo ataque. */
  togglePierceResilience: () => void;
  /** Called shot contra pontos fracos (apenas ataques de jogadores). */
  selectWeakPoint: (point: WeakPoint | null) => void;
  resolveReaction: (type: ReactionType) => void;
  /** Menu de contexto: ataque básico imediato contra a criatura apontada. */
  attackEnemy: (enemyId: string) => void;
  /** Analisar criatura: 1 PA, um acerto revela uma informação secreta. */
  analyzeEnemy: (enemyId: string) => void;
  closeContextMenu: () => void;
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
  /** 1 SP será gasto no próximo ataque para ignorar resilience. */
  pierceResilience: boolean;
  /** Ponto fraco escolhido para called shots; null = ataque normal. */
  calledShot: WeakPoint | null;
  // TODO(game): o combate ainda não emite party; o HUD usa fallback com 1 membro.
  party?: PartyMemberSummary[];
  enemies: EnemyStats[];
  /** Ordem agrupada de iniciativa e grupo ativo. */
  initiative: InitiativeEntry[];
  activeInitiativeId: string | null;
  enemyClock: number;
  enemyClockMax: number;
  pendingReaction: PendingReaction | null;
  /** Uma reação grátis disponível; renovada no início do turno do jogador. */
  reactionAvailable: boolean;
  /** Animação curta dos dados do atacante contra o defensor. */
  diceRoll: DiceRollDisplay | null;
  hoveredTile: GridPos | null;
  hoveredCost: number | null;
  /** Card aberto pelo botão direito; null quando não há alvo selecionado. */
  contextTarget: BoardContextTarget | null;
  /** Segredos já revelados por análise, indexados por id de inimigo. */
  revealedSecrets: Record<string, EnemySecretKind[]>;
  logs: CombatLogEntry[];
}