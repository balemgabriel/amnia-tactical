import { RUNAS_DATABASE } from '@/data/runas';
import { runeCircleTone, type RuneCircleTone } from '@/data/runeCircleColors';
import { getRepeatPenaltyDice } from '@/game/dice';
import type {
  ActionMode,
  GameCommands,
  GameUIState,
} from '@/types/game';

import { describeRuneEffect, describeRuneRange } from './hudView';

export type HudAbilityStatus =
  | 'READY'
  | 'SELECTED'
  | 'NO_PA'
  | 'NO_PM'
  | 'LOCKED'
  | 'COOLDOWN'
  | 'UNAVAILABLE';

export type HudAbilityTone =
  | 'sky'
  | 'rose'
  | 'amber'
  | 'purple'
  | 'cyan'
  | 'indigo'
  | 'slate'
  | RuneCircleTone;

type HudAbilityAction =
  | { command: 'mode'; mode: ActionMode }
  | { command: 'rune'; runaId: string }
  | { command: 'ability'; abilityId: string }
  | { command: 'classAbility' }
  | { command: 'suppress' | 'endTurn' };

export interface HudAbility {
  id: string;
  label: string;
  /** TODO(assets): substituir glifos por ícones/sprites definitivos. */
  icon: string;
  shortcut: string;
  paCost: number;
  pmCost?: number;
  impetusCost?: number;
  range: string;
  effect: string;
  requirements?: string;
  note?: string;
  status: HudAbilityStatus;
  cooldown?: number;
  tone: HudAbilityTone;
  action: HudAbilityAction;
}

export interface HudAbilityGroups {
  core: HudAbility[];
  runes: HudAbility[];
  spells: HudAbility[];
  utilities: HudAbility[];
}

interface AbilityStatusInput {
  state: GameUIState | null;
  paCost: number;
  pmCost?: number;
  impetusCost?: number;
  selected?: boolean;
  locked?: boolean;
  /** Habilidade central já usada no turno/combate. */
  unavailable?: boolean;
  cooldown?: number;
}

function resolveStatus({
  state,
  paCost,
  pmCost,
  impetusCost,
  selected,
  locked,
  unavailable,
  cooldown = 0,
}: AbilityStatusInput): HudAbilityStatus {
  if (!state || state.phase !== 'PLAYER_TURN') return 'UNAVAILABLE';
  if (unavailable) return 'UNAVAILABLE';
  if (locked) return 'LOCKED';
  if (cooldown > 0) return 'COOLDOWN';
  if (state.player.pa < paCost) return 'NO_PA';
  if (pmCost !== undefined && state.player.pm < pmCost) return 'NO_PM';
  if (impetusCost !== undefined && state.player.impetus < impetusCost) {
    return 'UNAVAILABLE';
  }
  return selected ? 'SELECTED' : 'READY';
}

export function isAbilityEnabled(ability: HudAbility): boolean {
  return ability.status === 'READY' || ability.status === 'SELECTED';
}

export function buildAbilityGroups(state: GameUIState | null): HudAbilityGroups {
  const core: HudAbility[] = [
    {
      id: 'move',
      label: 'Mover',
      icon: '↔',
      shortcut: '1',
      paCost: 1,
      range: `Até ${state?.movementTilesPerPa ?? 1} espaços / 1 PA`,
      effect: `Move até ${state?.movementTilesPerPa ?? 1} espaços por 1 PA (1 + DES). Repita Mover sem penalidade até esgotar os PA.`,
      status: resolveStatus({
        state,
        paCost: 1,
        selected: state?.actionMode === 'MOVE',
      }),
      tone: 'sky',
      action: { command: 'mode', mode: 'MOVE' },
    },
    {
      id: 'attack',
      label: 'Atacar',
      icon: '⚔',
      shortcut: '2',
      paCost: 1,
      range: 'Adjacente (8 dirs)',
      effect: 'Golpe básico corpo a corpo, incluindo diagonais. Sucessos em 6 definem o dano.',
      status: resolveStatus({
        state,
        paCost: 1,
        selected: state?.actionMode === 'BASIC_ATTACK',
      }),
      tone: 'rose',
      action: { command: 'mode', mode: 'BASIC_ATTACK' },
    },
  ];

  // O slot 3 é a habilidade central da classe da ficha. Sem ficha importada
  // (playtest) ou sem escolha de habilidade, ele nem aparece na barra.
  const classAbility = state?.classAbility;
  if (classAbility) {
    const used =
      classAbility.usesPer === 'round'
        ? classAbility.usedThisRound
        : classAbility.usesPer !== null && classAbility.usedThisCombat;
    core.push({
      id: 'class-ability',
      label: classAbility.name,
      icon: '✦',
      shortcut: '3',
      paCost: classAbility.paCost,
      impetusCost: classAbility.impetusCost,
      range: classAbility.range,
      effect: classAbility.effect,
      requirements: `Classe: ${classAbility.className}.`,
      note: used
        ? `Já usada neste ${classAbility.usesPer === 'round' ? 'turno' : 'combate'}.`
        : `Habilidade central de ${classAbility.className}. Efeito aplicado ao ativar.`,
      status: resolveStatus({
        state,
        paCost: classAbility.paCost,
        impetusCost: classAbility.impetusCost,
        unavailable: used,
      }),
      tone: 'amber',
      action: { command: 'classAbility' },
    });
  }

  const repeatPenalty = getRepeatPenaltyDice(state?.actionCounts.RUNA ?? 0);
  const runes: HudAbility[] = (state?.availableRunas ?? []).map((runa, index) => ({
    id: `rune-${runa.id}`,
    label: runa.nome,
    icon: runa.simbolo || '✦',
    shortcut: String(4 + index),
    paCost: 1,
    pmCost: runa.custo_base,
    range: describeRuneRange(runa),
    effect: describeRuneEffect(runa),
    requirements: [
      `Círculo ${runa.circulo}`,
      runa.requisito,
      `Mácula: ${runa.macula}`,
    ]
      .filter(Boolean)
      .join(' • '),
    note: repeatPenalty > 0
      ? `Repetição neste turno: -${repeatPenalty}d6.`
      : undefined,
    status: resolveStatus({
      state,
      paCost: 1,
      pmCost: runa.custo_base,
      selected:
        state?.activeAbilityId === `rune:${runa.id}` ||
        (state?.activeAbilityId === null &&
          state?.actionMode === 'RUNA' &&
          state.selectedRunaId === runa.id),
      locked: state?.player.magicLocked,
    }),
    tone: runeCircleTone(runa.circulo),
    action: { command: 'rune', runaId: runa.id },
  }));

  const runaCount = runes.length;
  const spells: HudAbility[] = (state?.availableSpells ?? []).map((spell, index) => {
    const firstRuna = RUNAS_DATABASE.find((runa) => runa.id === spell.runaIds[0]);
    const shortcutNumber = 4 + runaCount + index;
    return {
      id: `spell-${spell.id}`,
      label: spell.name,
      icon: '✧',
      shortcut: shortcutNumber <= 9 ? String(shortcutNumber) : '·',
      paCost: 1,
      pmCost: spell.basePmCost,
      range: firstRuna ? describeRuneRange(firstRuna) : '3 tiles',
      effect:
        spell.runaIds
          .map((id) => RUNAS_DATABASE.find((runa) => runa.id === id)?.nome)
          .filter(Boolean)
          .join(' + ') || 'Sem runas reconhecidas no catálogo interno.',
      requirements: firstRuna
        ? `Runa principal: ${firstRuna.circulo}.`
        : undefined,
      note: 'O card permite investir PM e elevar o nível efetivo das runas.',
      status: resolveStatus({
        state,
        paCost: 1,
        pmCost: spell.basePmCost,
        selected: state?.activeAbilityId === `spell:${spell.id}`,
        locked: state?.player.magicLocked,
      }),
      tone: firstRuna ? runeCircleTone(firstRuna.circulo) : 'slate',
      action: { command: 'ability', abilityId: `spell:${spell.id}` },
    };
  });

  const utilities: HudAbility[] = [
    {
      id: 'suppress',
      label: 'Supressão',
      icon: '⌁',
      shortcut: 'Q',
      paCost: 1,
      range: 'Próprio',
      effect: `Recupera ${state?.suppressionRecovery ?? 2} de Limiar Arcano (2 + atributo-chave), zera PM e trava magias até o próximo turno.`,
      status: resolveStatus({ state, paCost: 1 }),
      tone: 'cyan',
      action: { command: 'suppress' },
    },
    {
      id: 'end-turn',
      label: 'Encerrar Turno',
      icon: '⏭',
      shortcut: 'Enter',
      paCost: 0,
      range: 'Turno',
      effect: 'Finaliza o turno do jogador e inicia a sequência inimiga.',
      status: resolveStatus({ state, paCost: 0 }),
      tone: 'amber',
      action: { command: 'endTurn' },
    },
  ];

  return { core, runes, spells, utilities };
}

export function buildAbilities(state: GameUIState | null): HudAbility[] {
  const groups = buildAbilityGroups(state);
  return [
    ...groups.core,
    ...groups.runes,
    ...groups.spells,
    ...groups.utilities,
  ];
}

export function activateHudAbility(
  ability: HudAbility,
  commands: GameCommands | null,
): void {
  if (!commands || !isAbilityEnabled(ability)) return;

  switch (ability.action.command) {
    case 'mode':
      commands.setActionMode(ability.action.mode);
      break;
    case 'rune':
      commands.selectAbility(`rune:${ability.action.runaId}`);
      break;
    case 'ability':
      commands.selectAbility(ability.action.abilityId);
      break;
    case 'classAbility':
      commands.useClassAbility();
      break;
    case 'suppress':
      commands.suppress();
      break;
    case 'endTurn':
      commands.endTurn();
      break;
  }
}
