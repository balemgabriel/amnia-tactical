import {
  ACOES_MANOBRAS_COMBATE,
  type AcaoCategoria,
  type AcaoManobra,
} from '@/data/actionsManobras';
import type { GameCommands, GameUIState } from '@/types/game';

export interface ManobraQuickGroup {
  id: string;
  label: string;
  icon: string;
  categorias: AcaoCategoria[];
}

/** Grupos compactos exibidos em "Ações rápidas". Descanso fica de fora. */
export const MANOBRA_QUICK_GROUPS: ManobraQuickGroup[] = [
  { id: 'basicas', label: 'Básicas', icon: '⚔', categorias: ['Já no Tactical'] },
  { id: 'acoes', label: 'Ações', icon: '◈', categorias: ['Ações'] },
  { id: 'reacoes', label: 'Reações', icon: '⌁', categorias: ['Reações'] },
  {
    id: 'defensivas',
    label: 'Defensivas',
    icon: '⛨',
    categorias: ['Defensivas e utilitárias'],
  },
  {
    id: 'pericias',
    label: 'Perícias',
    icon: '⌕',
    categorias: ['Interação e perícias'],
  },
  { id: 'ofensivas', label: 'Ofensivas', icon: '⚡', categorias: ['Ofensivas'] },
  {
    id: 'modificadores',
    label: 'Modificadores',
    icon: '✚',
    categorias: ['Modificadores de ataque'],
  },
  { id: 'save', label: 'Save', icon: '✖', categorias: ['Manobras de save'] },
  { id: 'agarrao', label: 'Agarrão', icon: '⛓', categorias: ['Agarrão'] },
];

export function getManobrasDoGrupo(groupId: string): AcaoManobra[] {
  const group = MANOBRA_QUICK_GROUPS.find((candidate) => candidate.id === groupId);
  if (!group) return [];
  const categorias = new Set(group.categorias);
  return ACOES_MANOBRAS_COMBATE.filter((entry) => categorias.has(entry.categoria));
}

export function podeUsarManobra(
  entry: AcaoManobra,
  state: GameUIState | null,
): boolean {
  return Boolean(entry.comando) && state?.phase === 'PLAYER_TURN';
}

export function applyAcaoManobra(
  entry: AcaoManobra,
  commands: GameCommands | null,
  state: GameUIState | null,
): void {
  if (!commands || !podeUsarManobra(entry, state) || !entry.comando) return;

  const comando = entry.comando;
  if (comando === 'MOVE' || comando === 'BASIC_ATTACK' || comando === 'COMPLEX_ATTACK') {
    commands.setActionMode(comando);
  } else if (comando === 'SUPPRESS') {
    commands.suppress();
  }
}
