import type { ActionMode } from '@/types/game';

/**
 * Efeitos das manobras que o Tactical já sabe resolver.
 *
 * As descrições completas continuam em `data/actionsManobras.ts`; aqui ficam
 * apenas as regras executáveis. Manobras sem entry neste mapa são referência
 * do Codex e não ganham botão "Usar" na UI.
 */
export type ManeuverEffect =
  | { kind: 'setActionMode'; mode: ActionMode }
  | { kind: 'suppress' }
  | { kind: 'analyze' }
  | { kind: 'defenseDice'; amount: number }
  | { kind: 'immune' }
  | { kind: 'hidden'; difficultyBonus: number }
  | { kind: 'revealSecret' }
  | { kind: 'mark'; attackDice: number; damage: number }
  | { kind: 'enemyAttackPenalty'; amount: number };

export interface ManeuverRule {
  id: string;
  /** PA cobrado ao ativar a manobra. Ações de modo custam PA ao ser executadas. */
  paCost: number;
  /** Exige uma criatura apontada (botão direito) ou a criatura mais próxima. */
  needsEnemy?: boolean;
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
    id: 'tactical-ataque-complexo',
    paCost: 0,
    effects: [{ kind: 'setActionMode', mode: 'COMPLEX_ATTACK' }],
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
    effects: [{ kind: 'immune' }],
  },
  {
    id: 'desvio',
    paCost: 1,
    effects: [{ kind: 'defenseDice', amount: 1 }],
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
    effects: [{ kind: 'mark', attackDice: 1, damage: 1 }],
  },
  {
    id: 'intimidar',
    paCost: 1,
    needsEnemy: true,
    effects: [{ kind: 'enemyAttackPenalty', amount: 1 }],
  },
  {
    id: 'provocar',
    paCost: 1,
    needsEnemy: true,
    effects: [
      { kind: 'enemyAttackPenalty', amount: 1 },
      { kind: 'defenseDice', amount: 1 },
    ],
  },
];

export function getManeuverRule(id: string): ManeuverRule | null {
  return RULES.find((rule) => rule.id === id) ?? null;
}

/** IDs com efeito real; usado pela UI para saber quais manobras podem ser clicadas. */
export function getManeuverRuleIds(): string[] {
  return RULES.map((rule) => rule.id);
}

/** Custo em PA exibido/desabilitado no HUD, extraído da regra executável. */
export function getManeuverPaCost(id: string): number | null {
  return getManeuverRule(id)?.paCost ?? null;
}
