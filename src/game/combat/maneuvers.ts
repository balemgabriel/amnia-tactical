import type { ActionMode, DiceRollResult } from '@/types/game';

/**
 * Efeitos executáveis das manobras publicadas no Codex.
 *
 * As descrições completas ficam em `data/actionsManobras.ts`; aqui estão apenas
 * as regras que o motor resolve. `test` representa o teste oposto/simples que
 * antecede a aplicação dos efeitos (MoS mínimo inclusivo).
 */
export type ManeuverEffect =
  | { kind: 'setActionMode'; mode: ActionMode }
  | { kind: 'suppress' }
  | { kind: 'analyze' }
  | { kind: 'defenseDice'; amount: number }
  | { kind: 'opportunityDefense'; amount: number }
  | { kind: 'opportunityImmunity' }
  | { kind: 'dodge'; amount: number }
  | { kind: 'dodgeAll'; amount: number }
  | { kind: 'intimidate' }
  | { kind: 'provoke'; turns: number }
  | { kind: 'hidden'; difficultyBonus: number }
  | { kind: 'revealSecret' }
  | { kind: 'mark'; attackDice: number; damage: number }
  | { kind: 'enemyAttackPenalty'; amount: number }
  | { kind: 'expose'; amount: number }
  | { kind: 'slowPA'; amount: number }
  | { kind: 'prone' }
  | { kind: 'stagger' }
  | { kind: 'heavyDamage'; amount: number }
  | { kind: 'reach'; tiles: number; damagePenalty: number }
  | { kind: 'aim'; amount: number }
  | { kind: 'charge' }
  | { kind: 'sweep' }
  | { kind: 'grapple' }
  | { kind: 'escape' }
  | { kind: 'restrain' }
  | { kind: 'charm' }
  | { kind: 'disarm' }
  | { kind: 'push' }
  | { kind: 'throw' }
  | { kind: 'collide' }
  | { kind: 'trample' }
  | { kind: 'medicine' }
  | { kind: 'investigate' }
  | { kind: 'jump' }
  | { kind: 'prepare' }
  | { kind: 'minorAction' }
  | { kind: 'humanShield' }
  | { kind: 'ifMos'; minMos: number; effects: ManeuverEffect[] };

export interface ManeuverTest {
  label: string;
  /** Pool usado no teste; `fixed` usa `fixedDice` e `skill` usa perícia + atributo. */
  dice: 'physical' | 'magic' | 'fixed' | 'skill';
  fixedDice?: number;
  /** Perícia usada quando `dice` é `skill` (ex.: `subterfugio`). */
  skillId?: string;
  /** Atributo somado à perícia em testes `skill`. */
  attribute?: 'forca' | 'destreza' | 'carisma' | 'inteligencia' | 'vontade';
  /** `enemy` usa a dificuldade do alvo; número usa DC fixa do Codex. */
  difficulty: 'enemy' | number;
}

export interface ManeuverRule {
  id: string;
  /** PA cobrado ao ativar a manobra. Ações de modo custam PA ao ser executadas. */
  paCost: number;
  /** Exige uma criatura apontada (botão direito) ou a criatura mais próxima. */
  needsEnemy?: boolean;
  /** Só pode ser usada quando o alvo já está sob a condição Agarrado. */
  requiresGrappled?: boolean;
  /** Versão ampliada, oferecida pelo botão "+" do HUD (custo +1 PA). */
  maxVersionId?: string;
  /** Quando presente, os efeitos só são aplicados se o teste passar. */
  test?: ManeuverTest;
  /**
   * Manobra de save: o alvo rola contra o SAVE DC do jogador (1 + VON) e só
   * recebe os efeitos quando falha. Não exige teste de ataque.
   */
  save?: boolean;
  /** Limite de usos por turno do jogador (ausente = sem limite). */
  maxUsesPerTurn?: number;
  effects: ManeuverEffect[];
}

const RULES: ManeuverRule[] = [
  {
    id: 'tactical-mover',
    paCost: 0,
    effects: [{ kind: 'setActionMode', mode: 'MOVE' }],
  },
  {
    id: 'tactical-ataque-basico',
    paCost: 0,
    effects: [{ kind: 'setActionMode', mode: 'BASIC_ATTACK' }],
  },
  {
    id: 'tactical-supressao',
    paCost: 1,
    effects: [{ kind: 'suppress' }],
  },
  {
    id: 'supressao-codex',
    paCost: 1,
    effects: [{ kind: 'suppress' }],
  },
  {
    id: 'analisar-criatura',
    paCost: 1,
    effects: [{ kind: 'analyze' }],
  },
  {
    id: 'recuar',
    paCost: 1,
    maxVersionId: 'recuar-maximo',
    effects: [{ kind: 'opportunityDefense', amount: 1 }],
  },
  {
    id: 'recuar-maximo',
    paCost: 2,
    effects: [{ kind: 'opportunityImmunity' }],
  },
  {
    id: 'desvio',
    paCost: 1,
    maxVersionId: 'desvio-maximo',
    effects: [{ kind: 'dodge', amount: 1 }],
  },
  {
    id: 'desvio-maximo',
    paCost: 2,
    effects: [{ kind: 'dodgeAll', amount: 1 }],
  },
  {
    id: 'esconder',
    paCost: 1,
    effects: [{ kind: 'hidden', difficultyBonus: 2 }],
  },
  {
    id: 'procurar',
    paCost: 1,
    effects: [{ kind: 'revealSecret' }],
  },
  {
    id: 'finta',
    paCost: 1,
    needsEnemy: true,
    test: {
      label: 'Finta · Subterfúgio + CAR',
      dice: 'skill',
      skillId: 'subterfugio',
      attribute: 'carisma',
      difficulty: 'enemy',
    },
    effects: [{ kind: 'mark', attackDice: 1, damage: 1 }],
  },
  {
    id: 'intimidar',
    paCost: 1,
    needsEnemy: true,
    test: {
      label: 'Intimidar · Intimidação + FOR',
      dice: 'skill',
      skillId: 'intimidacao',
      attribute: 'forca',
      difficulty: 'enemy',
    },
    effects: [{ kind: 'intimidate' }],
  },
  {
    id: 'provocar',
    paCost: 1,
    needsEnemy: true,
    maxVersionId: 'provocar-maximo',
    test: {
      label: 'Provocar · Intimidação + CAR',
      dice: 'skill',
      skillId: 'intimidacao',
      attribute: 'carisma',
      difficulty: 'enemy',
    },
    effects: [{ kind: 'provoke', turns: 1 }],
  },
  {
    id: 'provocar-maximo',
    paCost: 2,
    needsEnemy: true,
    test: {
      label: 'Provocar (máxima) · Intimidação + CAR',
      dice: 'skill',
      skillId: 'intimidacao',
      attribute: 'carisma',
      difficulty: 'enemy',
    },
    effects: [{ kind: 'provoke', turns: 2 }],
  },

  // Ações e interação/perícias.
  {
    id: 'acoes-menores',
    paCost: 0,
    effects: [{ kind: 'minorAction' }],
  },
  {
    id: 'acalmar-animal',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Acalmar animal', dice: 'magic', difficulty: 'enemy' },
    effects: [
      { kind: 'ifMos', minMos: 2, effects: [{ kind: 'stagger' }] },
      { kind: 'ifMos', minMos: 4, effects: [{ kind: 'charm' }] },
    ],
  },
  {
    id: 'investigar',
    paCost: 1,
    test: { label: 'Investigar', dice: 'magic', difficulty: 3 },
    effects: [{ kind: 'investigate' }],
  },
  {
    id: 'medicina',
    paCost: 1,
    test: { label: 'Medicina', dice: 'magic', difficulty: 2 },
    effects: [{ kind: 'medicine' }],
  },
  {
    id: 'saltar',
    paCost: 1,
    test: { label: 'Saltar', dice: 'physical', difficulty: 4 },
    effects: [{ kind: 'jump' }],
  },
  {
    id: 'preparar-acao',
    paCost: 1,
    effects: [{ kind: 'prepare' }],
  },

  // Ofensivas.
  {
    id: 'desarmar',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Desarmar', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'disarm' }],
  },
  {
    id: 'agarrar',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Agarrar', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'grapple' }],
  },
  {
    id: 'escapar',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Escapar', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'escape' }],
  },
  {
    id: 'empurrar',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Empurrar', dice: 'physical', difficulty: 'enemy' },
    effects: [
      { kind: 'push' },
      { kind: 'ifMos', minMos: 2, effects: [{ kind: 'stagger' }] },
      { kind: 'ifMos', minMos: 4, effects: [{ kind: 'prone' }] },
    ],
  },
  {
    id: 'investida',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Investida', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'charge' }],
  },
  {
    id: 'atropelar',
    paCost: 1,
    needsEnemy: true,
    test: { label: 'Atropelar', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'trample' }],
  },

  // Modificadores de ataque.
  {
    id: 'ataque-pesado',
    paCost: 1,
    effects: [{ kind: 'heavyDamage', amount: 1 }],
  },
  {
    id: 'estender',
    paCost: 1,
    maxUsesPerTurn: 1,
    effects: [{ kind: 'reach', tiles: 1, damagePenalty: 1 }],
  },
  {
    id: 'varrer',
    paCost: 1,
    effects: [{ kind: 'sweep' }],
  },
  {
    id: 'mirar',
    paCost: 1,
    maxUsesPerTurn: 2,
    effects: [{ kind: 'aim', amount: 1 }],
  },

  // Manobras de save: o alvo resiste contra o SAVE DC do jogador (1 + VON).
  {
    id: 'expor',
    paCost: 1,
    needsEnemy: true,
    save: true,
    effects: [{ kind: 'expose', amount: 1 }],
  },
  {
    id: 'atingir-tendoes',
    paCost: 1,
    needsEnemy: true,
    save: true,
    effects: [{ kind: 'slowPA', amount: 1 }],
  },
  {
    id: 'impedir',
    paCost: 1,
    needsEnemy: true,
    save: true,
    effects: [{ kind: 'enemyAttackPenalty', amount: 1 }],
  },
  {
    id: 'derrubar',
    paCost: 1,
    needsEnemy: true,
    save: true,
    effects: [{ kind: 'prone' }],
  },

  // Agarrão.
  {
    id: 'escudo-humano',
    paCost: 2,
    needsEnemy: true,
    requiresGrappled: true,
    effects: [{ kind: 'humanShield' }],
  },
  {
    id: 'restringir',
    paCost: 2,
    needsEnemy: true,
    requiresGrappled: true,
    effects: [{ kind: 'restrain' }],
  },
  {
    id: 'colidir',
    paCost: 1,
    needsEnemy: true,
    requiresGrappled: true,
    test: { label: 'Colidir', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'collide' }],
  },
  {
    id: 'arremessar',
    paCost: 1,
    needsEnemy: true,
    requiresGrappled: true,
    test: { label: 'Arremessar', dice: 'physical', difficulty: 'enemy' },
    effects: [{ kind: 'throw' }],
  },
];

export function getManeuverRule(id: string): ManeuverRule | null {
  return RULES.find((rule) => rule.id === id) ?? null;
}

/**
 * Resultado do SAVE decide se a manobra de save aplica seus efeitos.
 * MoS negativo = falha; MoS 0 ou mais = resistiu. Manobras sem `save` seguem
 * o fluxo normal (aplicam após o teste de ataque, quando houver).
 */
export function maneuverSaveApplies(
  rule: ManeuverRule,
  saveRoll: Pick<DiceRollResult, 'mos'> | null,
): boolean {
  if (!rule.save) return true;
  return saveRoll !== null && saveRoll.mos < 0;
}

/** IDs com efeito real; usado pela UI para saber quais manobras podem ser clicadas. */
export function getManeuverRuleIds(): string[] {
  return RULES.map((rule) => rule.id);
}

/** Custo em PA exibido/desabilitado no HUD, extraído da regra executável. */
export function getManeuverPaCost(id: string): number | null {
  return getManeuverRule(id)?.paCost ?? null;
}
