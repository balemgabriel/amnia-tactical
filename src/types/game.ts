import type { Runa, TipoMacula } from '@/data/runas';
import type { RangedAttackKind } from '@/game/rangedRules';
import type { SpellDraftView, SpellForm } from '@/game/spellCreation';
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

export type ActionMode = 'MOVE' | 'BASIC_ATTACK' | 'RUNA' | 'JUMP';

/** Reações do Codex. Uma reação grátis por turno, fora da vez do jogador. */
export type ReactionType =
  | 'NONE'
  | 'PARRY'
  | 'COUNTERATTACK'
  | 'PIVOT'
  | 'RAISE_SHIELD'
  | 'PROTECT'
  | 'DUEL_MAGIC'
  | 'HUMAN_SHIELD'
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

/** Sucesso não tem subdivisão; crítico vem apenas da dupla de 6. */
export type MoSTier = 'FAIL' | 'BASIC' | 'CRITICAL';

export interface GridPos {
  col: number;
  row: number;
}

/** Material de uma estrutura destrutível; define PV e RD subtrativa. */
export type WallMaterial = 'madeira' | 'tijolos' | 'pedra' | 'ferro';

/** Estrutura do mapa: parede/porta/janela e estruturas interativas. */
export type MapFeatureKind =
  | 'wall'
  | 'door'
  | 'window'
  | 'counter'
  | 'chest'
  | 'barrel'
  | 'crate'
  | 'staircase';

/** Item guardado em um contêiner de cenário (baú, barril ou inventário). */
export interface StructureItemStack {
  itemId: string;
  quantity: number;
}

/** Obstáculo destrutível do mapa, com portas/janelas e contêineres. */
export interface MapFeature extends GridPos {
  id: string;
  kind: MapFeatureKind;
  material: WallMaterial;
  hp: number;
  maxHp: number;
  rd: number;
  /** Portas/janelas começam fechadas e são abertas com ação menor. */
  open: boolean;
  destroyed: boolean;
  /** Altura efetiva em unidades do grid (janela = 2, balcão/baú = 1). */
  height?: number;
  /** > 0 ativa a mecânica de resiliência (dano final ÷2, mínimo 1). */
  resilience?: number;
  /** Slots de contêiner (baú/barril); 0 nas demais estruturas. */
  capacity?: number;
  /** Itens guardados no contêiner; soltos no chão ao destruir. */
  items?: StructureItemStack[];
}

/** Estado de percepção de uma sentinela na área de testes de furtividade. */
export type StealthAlert = 'UNSEEN' | 'SUSPICIOUS' | 'ALERT';

/** Sentinela da área de stealth: cone, alcance e estado de alerta. */
export interface StealthSentinelView {
  enemyId: string;
  name: string;
  tier: EnemyTier;
  facing: GridPos;
  perception: number;
  coneDegrees: number;
  rangeTiles: number;
  alert: StealthAlert;
}

/** Snapshot da área isolada de testes de furtividade. */
export interface StealthAreaView {
  stealthDice: number;
  noise: number;
  noiseRadius: number;
  sentinels: StealthSentinelView[];
}

/** Informações que "Analisar criatura" pode revelar sobre um inimigo. */
export type EnemySecretKind = 'RESISTANCE' | 'WEAKNESS' | 'SPECIAL_ATTACK';

/** Alvo do clique direito no tabuleiro, em coordenadas relativas ao canvas. */
export interface BoardContextTarget {
  tile: GridPos;
  enemyId: string | null;
  xRatio: number;
  yRatio: number;
  /** Altura do tile clicado (0 = chão); usada pelas ações de verticalidade. */
  elevation?: number;
  /** Superfície do tile permite Escalar quando Δh >= 2. */
  climbable?: boolean;
  /** Estrutura do mapa sob o cursor (parede, porta ou janela). */
  featureId?: string | null;
  featureKind?: MapFeatureKind | null;
  featureMaterial?: WallMaterial | null;
  featureOpen?: boolean;
  featureHp?: number;
  featureMaxHp?: number;
  featureRd?: number;
  /** Contêiner: slots ocupados/total e itens guardados. */
  featureCapacity?: number;
  featureItems?: StructureItemStack[];
  /** Caixote atualmente agarrado pelo jogador. */
  carriedStructureId?: string | null;
}

/** Atributo-chave de conjuração segundo o Codex (INT, CAR ou VON). */
export type MagicKeyAttribute = 'carisma' | 'inteligencia' | 'vontade';

export interface PlayerStats {
  name: string;
  /** INT/CAR/VON: altera SAVE DC, complexidade e re-rolagem de magias. */
  keyAttribute: MagicKeyAttribute | null;
  /** Dificuldade para resistir aos efeitos do personagem (1 + VON [+1 se VON chave]). */
  saveDc: number;
  pv: number;
  maxPv: number;
  shield?: number;        // TODO(game): preencher quando o combate tiver escudo temporário
  pm: number;
  maxPm: number;
  pa: number;
  maxPa: number;
  arcaneHeat: number;      // Limiar Arcano atual (aumenta +1 por PM gasto)
  arcaneLimit: number;     // Limiar Máximo (ex: 7)
  /**
   * Condição/switch de Sobrecarga: verdadeiro enquanto o Limiar estiver acima
   * do Limiar Máximo. Talentos e efeitos consultam esta flag, não a conta.
   */
  overloaded: boolean;
  magicLocked: boolean;    // Supressão: sem magias até o próximo turno
  /** Valor do atributo-chave de conjuração (INT/CAR/VON); 0 quando ausente. */
  keyAttributeValue: number;
  /** Nível de Arcanismo da ficha; entra no SAVE de Mácula em Sobrecarga. */
  arcanismo: number;
  /** Pontos de Ímpeto: recurso próprio, exibido como barra vermelha. */
  impetus: number;
  maxImpetus: number;
  attribute: number;
  /** Atributos sociais/mentais usados por testes de manobra (perícia + atributo). */
  forca?: number;
  carisma?: number;
  inteligencia?: number;
  vontade?: number;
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
  /** Bônus temporários da habilidade central; zerados no início do turno. */
  classAttackDice?: number;
  classMagicDice?: number;
  classDamage?: number;
  classDefenseDice?: number;
  classSaveDc?: number;
  classDamageTaken?: number;
  /** Alvo marcado por Atirador de Elite / Jogo da Caça / Olho do General. */
  classMarkedEnemyId?: string | null;
  classMarkedDice?: number;
  /** Dano extra apenas contra o alvo marcado (Finta). */
  classMarkedDamage?: number;
  /** Manobras defensivas: efeitos temporários até o próximo turno do jogador. */
  classHidden?: boolean;
  classEnemyDifficulty?: number;
  /** Recuar: -d6 em ataques de oportunidade; máximo torna imune a eles. */
  opportunityDefenseDice?: number;
  opportunityImmune?: boolean;
  /** Desvio: -d6 no próximo ataque / em todos os ataques até o próximo turno. */
  dodgeNextAttackPenalty?: number;
  dodgeAllAttacksPenalty?: number;

  // Efeitos das manobras e magias do Codex. Todos são temporários (turno/cena)
  // e reconstruídos pelo motor; a ficha externa não os fornece.
  /** Ações menores gratuitas restantes (2 por turno). */
  minorActionsLeft?: number;
  /** Ataque pesado: +dano base no próximo ataque corpo a corpo. */
  heavyAttackDamage?: number;
  /** Estender: +alcance em tiles; o dano correspondente é descontado no ataque. */
  reachBonus?: number;
  /** Redução de dano acumulada de modificadores (Estender/Varrer). */
  nextAttackDamagePenalty?: number;
  /** Mirar: +1d6 por uso no próximo ataque à distância (máx. 2). */
  aimDice?: number;
  /** Usos de Estender no turno atual (limite de 1). */
  estenderUsesThisTurn?: number;
  /** Usos de Mirar no turno atual (limite de 2). */
  mirarUsesThisTurn?: number;
  /** Investida: +d6 no ataque e -d6 na defesa até o próximo turno. */
  chargeAttackDice?: number;
  chargeDefensePenalty?: number;
  /** Varrer: próximo ataque atinge todos os alvos ao alcance. */
  sweepActive?: boolean;
  /** Ação preparada: executada como reação quando o gatilho acontecer. */
  preparedManeuverId?: string | null;
  preparedTrigger?: ReactionTrigger;
  /** Escudo humano: inimigo agarrado que recebe o ataque no seu lugar. */
  humanShieldEnemyId?: string | null;
  /** Saltar: metros conquistados no teste; usado por modelagem vertical. */
  jumpMeters?: number;
  /** Pulo sobre inimigo perdido: personagem terminou caído no chão. */
  prone?: boolean;
  /** Pontos de Descanso (fora de combate); recarregados ao reiniciar a cena. */
  pd?: number;
  maxPd?: number;
  /** Bônus persistentes de Descanso, válidos até o próximo descanso. */
  restBonuses?: RestBonuses;
  /** Resistências concedidas por runas (categoria → valor). */
  runeResistance?: Record<string, number>;
  /** Condições textuais aplicadas ao conjurador (Mácula incluída). */
  conditions?: string[];
  /** Re-rolagens gratuitas concedidas por Reforço. */
  freeRerolls?: number;
  /** Sucessos automáticos concedidos por Reforço no próximo teste. */
  autoSuccesses?: number;
  /** Arma/objeto temporário criado por magia. */
  conjuredWeaponDamage?: number;
  conjuredWeaponDice?: number;
  /** Bônus persistente de dados por runa (FOR, DEFESA, MAGIA...). */
  runeBonusDice?: Record<string, number>;
  /** Dano persistente concedido por runas em ataques físicos. */
  runeAttackDamage?: number;
  /** Dados extras de perícia concedidos por equipamentos da loja. */
  shopSkillDice?: Record<string, number>;
  /** Dados extras em Saves de Vontade concedidos por itens da loja. */
  shopWillSaveDice?: number;
  /** Pulo heroico (MoS 3+): +1d6 no próximo ataque físico. */
  heroicJumpAttackDice?: number;
}

/** Bônus de Descanso (PD); persistem entre cenas até um novo Descanso. */
export interface RestBonuses {
  skillBonus?: number;
  physicalBonus?: number;
  mentalDefenseBonus?: number;
  occultAdvantage?: boolean;
  weaponDamageBonus?: number;
  weaponRollBonus?: number;
  knowledgeDice?: number;
  stressReduced?: boolean;
  impetusHalfRecovered?: boolean;
  cleanedConditions?: string[];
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
  maneuverAttackPenalty?: number; // -d6 em ataques por Intimidar/Provocar
  /** Expor/Restringir: dados extras de ataque contra este inimigo. */
  exposedDice?: number;
  /** Atingir tendões: PA extra para mover. */
  slowedPA?: number;
  /** Derrubar/Empurrar/Atropelar: alvo no chão. */
  prone?: boolean;
  /** MoS 2 em Empurrar: desequilibrado (-1d6 em ataques). */
  staggered?: boolean;
  /** Agarrar/Atropelar: deslocamento zero enquanto durar o agarrão. */
  grappledBy?: string | null;
  /** Restringir: -1d6 em ataques e +1d6 contra ele. */
  restrained?: boolean;
  /** Acalmar animal: MoS 4+ encanta; MoS 2+ apenas prejudica. */
  charmed?: boolean;
  /** Desarmar: o item cai e o ataque desarmado perde dados. */
  disarmed?: boolean;
  /** Intimidar: -1d6 em testes enquanto o jogador estiver na linha de visão. */
  intimidated?: boolean;
  /** Provocar: foca o jogador e sofre -1d6 contra outros por N turnos. */
  provokedByPlayer?: boolean;
  provokeTurns?: number;
  /** Condições textuais aplicadas por runas (Queimando, Medo etc.). */
  conditions?: string[];
  /** -d6 em testes de magia impostos por runas de Projeção. */
  magicPenaltyDice?: number;
}

export interface DiceRollResult {
  rolls: number[];
  diceCount: number;
  repeatPenalty: number;
  exhaustedPenalty: number;
  successes: number;
  /** Sucessos de efeitos (não vêm dos dados); sobrevivem a re-rolagens. */
  extraSuccesses?: number;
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

/** Decisão pendente no overlay de dados depois de um teste do jogador. */
export interface DiceRollDecision {
  kind: 'PLAYER_TEST' | 'INFO';
  /** Custo de 1 re-rolagem (Ímpeto do Perfeccionista). */
  rerollCost: number;
  failedDice: number;
  rerollsUsed: number;
  lastRerolledIndices: number[];
}

/**
 * Exibição dos dados de um confronto. A defesa é uma dificuldade (número de
 * sucessos necessários), não uma rolagem independente: por isso ela é mostrada
 * como meta, nunca como dados falsos. A resolução continua no pipeline de ataque.
 */
export interface DiceRollDisplay {
  id: number;
  label: string;
  attackerName: string;
  attackerRoll: DiceRollResult;
  defenderName: string;
  defenderRoll: DiceRollResult | null;
  /** Meta de sucessos do defensor quando não há rolagem (ex.: ND do Tirano). */
  defenderDifficulty?: number;
  result: string;
  tone: CombatLogEntry['tone'];
  /** Presente quando o overlay espera uma escolha do jogador. */
  decision?: DiceRollDecision | null;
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

/** NPC ajudante contratado na loja (máximo 2). */
export interface CompanionSummary {
  id: string;
  name: string;
  pv: number;
  maxPv: number;
  role: 'attacker' | 'healer' | 'support';
  range: number;
  isActive: boolean;
  conditions: string[];
}

/** Contrato usado pela UI para falar com o combate. Phaser fica fora deste arquivo. */
export interface GameCommands {
  setActionMode: (mode: ActionMode) => void;
  /** Sobe/pula/escala até um tile elevado adjacente (menu de contexto). */
  verticalMove: (tile: GridPos) => void;
  /** Pulo com arco parabólico até um tile (1 PA; reação oportunista ao pousar). */
  jumpTo: (tile: GridPos) => void;
  selectRuna: (runaId: string) => void;
  /** Seleciona `rune:<id>`, `spell:<id>` ou `mode:<ActionMode>`. */
  selectAbility: (abilityId: string) => void;
  /** Nível escolhido para a runa (1-5); o PM é gasto só na conjuração. */
  setRuneLevel: (runaId: string, level: number) => void;
  /** Forma de ataque do card aberto; o tamanho é revalidado ao trocar. */
  setSpellForm: (form: SpellForm) => void;
  /** Tamanho/alcance em espaços, limitado ao atributo-chave. */
  setSpellSize: (size: number) => void;
  /** Salva a runa/nível/forma/tamanho atuais como uma magia reutilizável. */
  createSpell: () => void;
  clearAbility: () => void;
  endTurn: () => void;
  suppress: () => void;
  /** Called shot contra pontos fracos (apenas ataques de jogadores). */
  selectWeakPoint: (point: WeakPoint | null) => void;
  resolveReaction: (type: ReactionType) => void;
  /** Menu de contexto: ataque básico imediato contra a criatura apontada. */
  attackEnemy: (enemyId: string) => void;
  /** Analisar criatura: 1 PA, um acerto revela uma informação secreta. */
  analyzeEnemy: (enemyId: string) => void;
  /** Ímpeto do Perfeccionista: gasta 1 Ímpeto e re-rola até 2 dados falhos. */
  rerollFailedDice: () => void;
  /** Confirma o resultado final e aplica os efeitos do teste pendente. */
  confirmDiceRoll: () => void;
  /** Habilidade central da classe escolhida na ficha (ação com efeito). */
  useClassAbility: () => void;
  /** Executa uma manobra do Codex; o alvo pode vir do clique direito. */
  useManeuver: (maneuverId: string, targetEnemyId?: string) => void;
  /** Ação menor gratuita (sacar/guardar/abrir porta); extras custam 1 PA. */
  useMinorAction: (actionId: string, tile?: GridPos) => void;
  /** Escala uma janela aberta e atravessa para o outro lado (1 PA, sem teste). */
  climbWindow: (tile: GridPos) => void;
  /** Ataque básico contra uma parede/porta/janela destrutível (1 PA). */
  attackMapFeature: (featureId: string) => void;
  /** Agarra um caixote adjacente sem causar dano (mesmo fluxo do agarrão). */
  grabStructure: (featureId: string) => void;
  /** Move o caixote agarrado para um tile livre. */
  repositionStructure: (tile: GridPos) => void;
  /** Arremessa o caixote agarrado; ele e o alvo sofrem dano de impacto. */
  throwStructure: (tile: GridPos) => void;
  /** Esvazia um baú/barril, deixando os itens no chão do tile. */
  emptyStructure: (featureId: string) => void;
  /** Área de stealth: escolhe o nível de ruído (0-3) e propaga a percepção. */
  setStealthNoise: (level: number) => void;
  /** Área de stealth: rola Furtividade + DES contra cada sentinela em alcance. */
  testStealth: () => void;
  /** Área de stealth: gira o cone de uma sentinela em 45°. */
  rotateStealthSentinel: (enemyId: string) => void;
  /** Ação de Descanso (fora de combate), paga em PD. */
  useRestAction: (restId: string) => void;
  closeContextMenu: () => void;
  resetBattle: () => void;
  applyImportedCharacter: (loadout: ImportedCharacterLoadout) => void;
  // TODO(game): implementar quando existir grupo com múltiplos personagens.
  selectPartyMember?: (id: string) => void;
}

/** Habilidade central da classe, já convertida para uma ação do HUD. */
export interface ClassAbilityView {
  id: string;
  name: string;
  classId: string;
  className: string;
  paCost: number;
  impetusCost: number;
  pmCost?: number;
  range: string;
  effect: string;
  usesPer: 'combat' | 'round' | 'scene' | null;
  usedThisCombat: boolean;
  usedThisRound: boolean;
}

/** Informações do ataque à distância equipado, exibidas no HUD. */
export interface RangedAttackView {
  kind: RangedAttackKind | null;
  /** Nível da perícia Precisão da ficha (com bônus de equipamento). */
  precisionDice: number;
  destreza: number;
  /** Precisão Efetiva = Precisão + DES; alcance sem penalidade. */
  effectivePrecision: number;
  rangeTiles: number;
}

export interface GameUIState {
  /** Área de Treino: dummies inertes que revivem; usado apenas pelo HUD. */
  training?: boolean;
  /** Área isolada de testes de furtividade (dummies também inertes). */
  stealth?: boolean;
  /** Painel de sentineles/cones/ruído quando `stealth` é verdadeiro. */
  stealthArea?: StealthAreaView;
  /** Dimensões efetivas do tabuleiro (úteis para validações do editor). */
  gridCols?: number;
  gridRows?: number;
  phase: TurnPhase;
  turnNumber: number;
  actionMode: ActionMode;
  actionCounts: Record<ActionMode, number>;
  availableRunas: Runa[];
  selectedRunaId: string;
  /** `rune:<id>` / `spell:<id>` enquanto o card de conjuração está aberto. */
  activeAbilityId: string | null;
  /** Nível escolhido por slug de runa (índice 1-5); 6-7 seguem travados. */
  runeLevels: Record<string, number>;
  /** Forma/tamanho em edição no card de conjuração. */
  spellDraft: SpellDraftView;
  availableSpells: ImportedSpellSummary[];
  /** Magias criadas na sessão; preservadas e revalidadas ao importar ficha. */
  createdSpells: ImportedSpellSummary[];
  sheetAbilities: ImportedAbilitySummary[];
  /** null quando a ficha não escolheu uma habilidade central. */
  classAbility: ClassAbilityView | null;
  movementTilesPerPa: number;
  suppressionRecovery: number;
  /** Ataque à distância equipado e sua Precisão Efetiva (quando houver). */
  ranged?: RangedAttackView;
  player: PlayerStats;
  /** Posição e altura atuais do jogador (verticalidade tile-a-tile). */
  playerPos?: GridPos;
  playerElevation?: number;
  /** Ponto fraco escolhido para called shots; null = ataque normal. */
  calledShot: WeakPoint | null;
  /** Jogador + companheiros vivos, para o painel de grupo do HUD. */
  party?: PartyMemberSummary[];
  /** Aliados NPCs contratados (0-2), com PV e papel atualizados. */
  companions?: CompanionSummary[];
  enemies: EnemyStats[];
  /** Paredes/portas/janelas/estruturas destrutíveis (treino e mapas customizados). */
  mapFeatures: MapFeature[];
  /** Caixote atualmente agarrado pelo jogador, se houver. */
  carriedStructureId?: string | null;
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