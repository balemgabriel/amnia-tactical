import { PRONE_CONDITION } from '@/game/jump';
import type { DiceRollResult, EnemyStats, PlayerStats } from '@/types/game';

import type { ManeuverEffect } from './maneuvers';

export interface ManeuverStatusContext {
  player: PlayerStats;
  target: EnemyStats | null;
  roll?: DiceRollResult | null;
}

/**
 * Aplica os efeitos de estado que não dependem de Phaser/grid.
 * Retorna uma frase curta para o log, ou `null` quando o efeito é resolvido
 * pela cena (movimento forçado, dano direto, revelação de segredo etc.).
 */
export function applyManeuverStatus(
  effect: ManeuverEffect,
  { player, target, roll }: ManeuverStatusContext,
): string | null {
  switch (effect.kind) {
    case 'ifMos': {
      if (!roll || roll.mos < effect.minMos) return null;
      const nested = applyManeuverStatuses(effect.effects, { player, target, roll });
      return nested.length > 0 ? nested.join(' • ') : null;
    }

    case 'expose': {
      if (!target) return null;
      target.exposedDice = (target.exposedDice ?? 0) + effect.amount;
      return `+${effect.amount}d6 contra ${target.name}`;
    }
    case 'slowPA': {
      if (!target) return null;
      target.slowedPA = (target.slowedPA ?? 0) + effect.amount;
      return `${target.name} fica lento (+${effect.amount} PA para mover)`;
    }
    case 'prone': {
      if (!target) return null;
      if (!target.prone) {
        target.prone = true;
        target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
      }
      return `${target.name} cai e fica prostrado`;
    }
    case 'intimidate': {
      if (!target) return null;
      target.intimidated = true;
      return `${target.name} fica intimidado (-1d6 em testes na sua linha de visão)`;
    }
    case 'provoke': {
      if (!target) return null;
      target.provokedByPlayer = true;
      target.provokeTurns = Math.max(target.provokeTurns ?? 0, effect.turns);
      return `${target.name} foca você por ${effect.turns} turno(s) (-1d6 contra outros)`;
    }
    case 'opportunityDefense': {
      player.opportunityDefenseDice =
        (player.opportunityDefenseDice ?? 0) + effect.amount;
      return `-${effect.amount}d6 em ataques de oportunidade contra você`;
    }
    case 'opportunityImmunity': {
      player.opportunityImmune = true;
      return 'imune a ataques de oportunidade até seu próximo turno';
    }
    case 'dodge': {
      player.dodgeNextAttackPenalty =
        (player.dodgeNextAttackPenalty ?? 0) + effect.amount;
      return `-${effect.amount}d6 no próximo ataque contra você`;
    }
    case 'dodgeAll': {
      player.dodgeAllAttacksPenalty =
        (player.dodgeAllAttacksPenalty ?? 0) + effect.amount;
      return `-${effect.amount}d6 em todos os ataques contra você até seu próximo turno`;
    }
    case 'stagger': {
      if (!target) return null;
      if (!target.staggered) {
        target.staggered = true;
        target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
      }
      return `${target.name} fica desequilibrado (-1d6 em ataques)`;
    }
    case 'heavyDamage':
      player.heavyAttackDamage = (player.heavyAttackDamage ?? 0) + effect.amount;
      return `+${effect.amount} de dano no próximo ataque corpo a corpo (total +${player.heavyAttackDamage})`;
    case 'reach':
      player.reachBonus = (player.reachBonus ?? 0) + effect.tiles;
      player.nextAttackDamagePenalty =
        (player.nextAttackDamagePenalty ?? 0) + effect.damagePenalty;
      return `+${effect.tiles} de alcance, -${effect.damagePenalty} de dano`;
    case 'aim':
      player.aimDice = Math.min(2, (player.aimDice ?? 0) + effect.amount);
      return `+${player.aimDice}d6 no próximo ataque à distância (máx. 2)`;
    case 'charge':
      player.chargeAttackDice = (player.chargeAttackDice ?? 0) + 1;
      player.chargeDefensePenalty = (player.chargeDefensePenalty ?? 0) + 1;
      return '+1d6 no ataque e -1d6 na defesa (Investida)';
    case 'sweep':
      player.sweepActive = true;
      return 'Varrer: atinge todos os alvos alcanceados';
    case 'grapple': {
      if (!target) return null;
      target.grappledBy = 'player';
      return `${target.name} fica agarrado (deslocamento zero)`;
    }
    case 'escape': {
      if (!target || target.grappledBy !== 'player') {
        return 'sem agarrão para romper';
      }
      target.grappledBy = null;
      target.restrained = false;
      return `${target.name} solto (agarrão rompido)`;
    }
    case 'restrain': {
      if (!target) return null;
      target.restrained = true;
      target.grappledBy = target.grappledBy ?? 'player';
      // -1d6 de ataque e +1d6 contra o alvo são derivados de `restrained` no
      // cálculo de ataque; não duplicar em `maneuverAttackPenalty/exposedDice`.
      return `${target.name} restringido (-1d6 para ele, exposto +1d6 contra ele)`;
    }
    case 'charm': {
      if (!target) return null;
      target.charmed = true;
      target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
      return `${target.name} encantado (MoS 4+)`;
    }
    case 'disarm': {
      if (!target) return null;
      target.disarmed = true;
      target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
      return `${target.name} foi desarmado`;
    }
    case 'minorAction': {
      const left = player.minorActionsLeft ?? 0;
      if (left > 0) {
        player.minorActionsLeft = left - 1;
        return `ação menor gratuita (restam ${left - 1})`;
      }
      if (player.pa >= 1) {
        player.pa -= 1;
        return 'ação menor extra (-1 PA)';
      }
      return 'sem ações menores e sem PA';
    }
    case 'medicine': {
      const healed = Math.min(4, Math.max(0, player.maxPv - player.pv));
      player.pv += healed;
      player.conditions = (player.conditions ?? []).filter(
        (condition) =>
          condition !== 'Sangramento' && condition !== 'Ferimento grave',
      );
      player.exhausted = false;
      return `Medicina: +${healed} PV e ferimentos estabilizados`;
    }
    case 'jump': {
      const meters = Math.max(0, (roll?.successes ?? 0) - 4);
      player.jumpMeters = meters;
      return `Salto: ${meters} metro(s) acima de 4 sucessos`;
    }
    case 'prepare':
      // O gatilho é escolhido no comando da cena; aqui só marcamos a intenção.
      return null;
    case 'trample': {
      if (!target) return null;
      target.grappledBy = 'player';
      target.prone = true;
      target.maneuverAttackPenalty = (target.maneuverAttackPenalty ?? 0) + 1;
      return `${target.name} é agarrado e derrubado no mesmo teste`;
    }
    case 'push':
    case 'throw':
    case 'collide':
    case 'investigate':
    case 'humanShield':
    case 'setActionMode':
    case 'suppress':
    case 'analyze':
    case 'defenseDice':
    case 'hidden':
    case 'revealSecret':
    case 'mark':
    case 'enemyAttackPenalty':
      return null;
  }
}

export function applyManeuverStatuses(
  effects: ManeuverEffect[],
  context: ManeuverStatusContext,
): string[] {
  return effects
    .map((effect) => applyManeuverStatus(effect, context))
    .filter((description): description is string => description !== null);
}

/** Usos no turno atual das manobras que têm limite por turno. */
export function getManeuverUsesThisTurn(
  player: PlayerStats,
  maneuverId: string,
): number {
  switch (maneuverId) {
    case 'estender':
      return player.estenderUsesThisTurn ?? 0;
    case 'mirar':
      return player.mirarUsesThisTurn ?? 0;
    default:
      return 0;
  }
}

/** Incrementa o contador de uso da manobra quando ela é executada. */
export function recordManeuverUse(player: PlayerStats, maneuverId: string): void {
  switch (maneuverId) {
    case 'estender':
      player.estenderUsesThisTurn = (player.estenderUsesThisTurn ?? 0) + 1;
      break;
    case 'mirar':
      player.mirarUsesThisTurn = (player.mirarUsesThisTurn ?? 0) + 1;
      break;
  }
}

/** Efeitos que duram até o próximo turno do jogador são limpos aqui. */
export function clearTurnStatuses(
  player: PlayerStats,
  enemies: Array<{ stats: EnemyStats }>,
) {
  player.minorActionsLeft = 2;
  player.heavyAttackDamage = 0;
  player.reachBonus = 0;
  player.nextAttackDamagePenalty = 0;
  player.aimDice = 0;
  player.estenderUsesThisTurn = 0;
  player.mirarUsesThisTurn = 0;
  player.chargeAttackDice = 0;
  player.chargeDefensePenalty = 0;
  player.sweepActive = false;
  player.humanShieldEnemyId = null;
  player.preparedManeuverId = null;
  player.preparedTrigger = undefined;
  player.jumpMeters = 0;
  player.opportunityDefenseDice = 0;
  player.opportunityImmune = false;
  player.dodgeNextAttackPenalty = 0;
  player.dodgeAllAttacksPenalty = 0;
  player.prone = false;
  player.conditions = (player.conditions ?? []).filter(
    (condition) => condition !== PRONE_CONDITION,
  );

  for (const entry of enemies) {
    const enemy = entry.stats;
    enemy.maneuverAttackPenalty = 0;
    enemy.exposedDice = 0;
    enemy.slowedPA = 0;
    enemy.prone = false;
    enemy.staggered = false;
    // O agarrão do jogador persiste até Escapar; congelamentos e outras
    // fontes de `grappledBy` continuam expirando no início do turno.
    if (enemy.grappledBy !== 'player') {
      enemy.grappledBy = null;
      enemy.restrained = false;
    }
    enemy.charmed = false;
    enemy.disarmed = false;
    enemy.intimidated = false;
    if ((enemy.provokeTurns ?? 0) > 0) {
      enemy.provokeTurns = Math.max(0, (enemy.provokeTurns ?? 0) - 1);
      if (enemy.provokeTurns === 0) enemy.provokedByPlayer = false;
    }
  }
}
