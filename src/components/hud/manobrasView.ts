import {
  ACOES_MANOBRAS,
  type AcaoCategoria,
  type AcaoManobra,
} from '@/data/actionsManobras';
import {
  getManeuverPaCost,
  getManeuverRule,
  type ManeuverRule,
} from '@/game/combat/maneuvers';
import { getManeuverUsesThisTurn } from '@/game/combat/statusEffects';
import type { GameCommands, GameUIState } from '@/types/game';

export interface ManobraQuickGroup {
  id: string;
  label: string;
  icon: string;
  categorias: AcaoCategoria[];
}

/** Categorias compactas exibidas na base e no menu de botão direito. Descanso fica de fora. */
export const MANOBRA_QUICK_GROUPS: ManobraQuickGroup[] = [
  { id: 'basicas', label: 'Manobras Básicas', icon: '⚔', categorias: ['Já no Tactical'] },
  { id: 'acoes', label: 'Ações', icon: '◈', categorias: ['Ações'] },
  { id: 'reacoes', label: 'Reações', icon: '⌁', categorias: ['Reações'] },
  {
    id: 'defensivas',
    label: 'Manobras Defensivas',
    icon: '⛨',
    categorias: ['Defensivas e utilitárias'],
  },
  {
    id: 'pericias',
    label: 'Perícias',
    icon: '⌕',
    categorias: ['Interação e perícias'],
  },
  { id: 'ofensivas', label: 'Manobras Ofensivas', icon: '⚡', categorias: ['Ofensivas'] },
  {
    id: 'modificadores',
    label: 'Modificadores de ataque',
    icon: '✚',
    categorias: ['Modificadores de ataque'],
  },
  {
    id: 'save',
    label: 'Manobras de Save',
    icon: '✖',
    categorias: ['Manobras de save'],
  },
  { id: 'agarrao', label: 'Agarrão', icon: '⛓', categorias: ['Agarrão'] },
  { id: 'descanso', label: 'Descanso (PD)', icon: '☾', categorias: ['Descanso'] },
];

export function getManobrasDoGrupo(groupId: string): AcaoManobra[] {
  const group = MANOBRA_QUICK_GROUPS.find((candidate) => candidate.id === groupId);
  if (!group) return [];
  const categorias = new Set(group.categorias);
  return ACOES_MANOBRAS.filter((entry) => categorias.has(entry.categoria));
}

export function getGrupoManobras(id: string): ManobraQuickGroup | null {
  return MANOBRA_QUICK_GROUPS.find((group) => group.id === id) ?? null;
}

/** Custo em PA (combate) ou PD (Descanso); null quando não é executável. */
export function custoManobra(entry: AcaoManobra): number | null {
  if (entry.categoria === 'Descanso') {
    const pd = /^(\d+)\s+PD\b/.exec(entry.custo);
    return pd ? Number(pd[1]) : null;
  }
  const ruleCost = getManeuverPaCost(entry.id);
  if (ruleCost !== null) return ruleCost;
  const match = /^(\d+)\s+PA\b/.exec(entry.custo);
  return match ? Number(match[1]) : null;
}

/** Só manobras com efeito no motor (ou comando direto) recebem botão "Usar". */
export function podeUsarManobra(
  entry: AcaoManobra,
  state: GameUIState | null,
): boolean {
  if (!state) return false;
  if (entry.categoria === 'Descanso') {
    if (!['PLAYER_TURN', 'VICTORY', 'DEFEAT'].includes(state.phase)) return false;
    const cost = custoManobra(entry);
    return cost !== null && (state.player.pd ?? 0) >= cost;
  }
  if (state.phase !== 'PLAYER_TURN') return false;
  const rule = getManeuverRule(entry.id);
  if (!entry.comando && !rule) return false;
  if (rule && !podeUsarRegraManobra(rule, state)) return false;
  const cost = custoManobra(entry);
  return cost === null || (state.player.pa ?? 0) >= cost;
}

/** Regra da versão "máxima" (botão +) ou null quando a manobra não tem uma. */
export function maxVersionRule(entry: AcaoManobra): ManeuverRule | null {
  const rule = getManeuverRule(entry.id);
  if (!rule?.maxVersionId) return null;
  return getManeuverRule(rule.maxVersionId);
}

/** Existe um inimigo vivo sob a condição Agarrado por você? */
export function temAlvoAgarrado(state: GameUIState | null): boolean {
  return Boolean(
    state?.enemies.some(
      (enemy) => !enemy.defeated && enemy.grappledBy === 'player',
    ),
  );
}

/** True quando a manobra existe, mas falta um alvo agarrado para usá-la. */
export function faltaAlvoAgarrado(
  entry: AcaoManobra,
  state: GameUIState | null,
): boolean {
  return Boolean(getManeuverRule(entry.id)?.requiresGrappled) && !temAlvoAgarrado(state);
}

/** PA e limites de uma regra específica, usada também pela versão máxima. */
export function podeUsarRegraManobra(
  rule: ManeuverRule,
  state: GameUIState | null,
): boolean {
  if (!state || state.phase !== 'PLAYER_TURN') return false;
  if (rule.requiresGrappled && !temAlvoAgarrado(state)) return false;
  if (
    rule.maxUsesPerTurn &&
    getManeuverUsesThisTurn(state.player, rule.id) >= rule.maxUsesPerTurn
  ) {
    return false;
  }
  return (state.player.pa ?? 0) >= rule.paCost;
}

export function applyMaxAcaoManobra(
  entry: AcaoManobra,
  commands: GameCommands | null,
  state: GameUIState | null,
  targetEnemyId?: string,
): void {
  const rule = maxVersionRule(entry);
  if (!commands || !rule || !podeUsarRegraManobra(rule, state)) return;
  commands.useManeuver(rule.id, targetEnemyId);
}

export function applyAcaoManobra(
  entry: AcaoManobra,
  commands: GameCommands | null,
  state: GameUIState | null,
  targetEnemyId?: string,
): void {
  if (!commands || !podeUsarManobra(entry, state)) return;

  if (entry.comando) {
    switch (entry.comando) {
      case 'MOVE':
      case 'BASIC_ATTACK':
        commands.setActionMode(entry.comando);
        break;
      case 'SUPPRESS':
        commands.suppress();
        break;
    }
    return;
  }

  if (entry.categoria === 'Descanso') {
    commands.useRestAction(entry.id);
    return;
  }

  commands.useManeuver(entry.id, targetEnemyId);
}
