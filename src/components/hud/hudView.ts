import type { Runa } from '@/data/runas';
import { isOverloaded } from '@/game/magicRules';
import type { PartyMemberSummary, PlayerStats } from '@/types/game';

export interface HudCondition {
  id: string;
  label: string;
  tone: 'danger' | 'warning' | 'info' | 'success';
  hint: string;
}

/** Condições derivadas dos stats já existentes — nenhuma regra nova é criada aqui. */
export function getPlayerConditions(player: PlayerStats): HudCondition[] {
  const conditions: HudCondition[] = [];

  if (isOverloaded(player)) {
    conditions.push({
      id: 'overcharge',
      label: 'Sobrecarga',
      tone: 'danger',
      hint: `Limiar ${player.arcaneHeat}/${player.arcaneLimit}: magias causam +2 de dano e cada magia seguinte exige SAVE de Mácula (DIF = excesso do Limiar). Não causa exaustão.`,
    });
  }
  if (player.magicLocked) {
    conditions.push({
      id: 'suppressed',
      label: 'Suprimido',
      tone: 'info',
      hint: 'Supressão ativa: sem magias até o próximo turno.',
    });
  }
  if (player.exhausted) {
    conditions.push({
      id: 'exhausted',
      label: 'Exausto',
      tone: 'warning',
      hint: 'Exausto: -1d6 em testes físicos.',
    });
  }
  if (player.forcaBuffDice > 0) {
    conditions.push({
      id: 'strength',
      label: `Força +${player.forcaBuffDice}d6`,
      tone: 'success',
      hint: 'Runa de Reforço ativa: bônus de dados em testes de Força.',
    });
  }
  if (player.opportunityImmune) {
    conditions.push({
      id: 'maneuver-recuo-maximo',
      label: 'Recuo máximo',
      tone: 'success',
      hint: 'Imune a ataques de oportunidade até o próximo turno.',
    });
  } else if ((player.opportunityDefenseDice ?? 0) > 0) {
    conditions.push({
      id: 'maneuver-recuar',
      label: `Recuar -${player.opportunityDefenseDice}d6`,
      tone: 'info',
      hint: 'Ataques de oportunidade contra você perdem dados até o próximo turno.',
    });
  }
  if ((player.dodgeAllAttacksPenalty ?? 0) > 0) {
    conditions.push({
      id: 'maneuver-desvio-maximo',
      label: `Desvio -${player.dodgeAllAttacksPenalty}d6`,
      tone: 'success',
      hint: 'Todos os ataques contra você perdem dados até o próximo turno.',
    });
  } else if ((player.dodgeNextAttackPenalty ?? 0) > 0) {
    conditions.push({
      id: 'maneuver-desvio',
      label: `Desvio -${player.dodgeNextAttackPenalty}d6`,
      tone: 'info',
      hint: 'O próximo ataque contra você perde dados.',
    });
  }
  if (player.classHidden) {
    conditions.push({
      id: 'maneuver-esconder',
      label: 'Oculto',
      tone: 'info',
      hint: `Esconder: ataques inimigos sofrem +${player.classEnemyDifficulty ?? 0} de dificuldade até você atacar.`,
    });
  }
  if ((player.classDefenseDice ?? 0) > 0) {
    conditions.push({
      id: 'maneuver-defesa',
      label: `Defesa +${player.classDefenseDice}d6`,
      tone: 'success',
      hint: 'Desvio/Provocar: dados extras em defesa e reações até o próximo turno.',
    });
  }

  return conditions;
}

/** Enquanto o combate não emite `party`, o HUD mostra o jogador atual com segurança. */
export function getPartyFallback(player: PlayerStats): PartyMemberSummary[] {
  return [
    {
      id: 'player',
      name: player.name,
      pv: player.pv,
      maxPv: player.maxPv,
      shield: player.shield,
      isActive: true,
      conditions: getPlayerConditions(player).map((condition) => condition.label),
      // TODO(assets): usar retrato real quando `portraitUrl` existir no snapshot.
    },
  ];
}

/** Alcance legível para o tooltip; o combate continua usando sua própria validação. */
export function describeRuneRange(runa: Runa): string {
  const alcance = runa.efeitos.find((efeito) => efeito.tipo === 'ALCANCE');
  if (alcance?.tipo === 'ALCANCE') {
    return `${alcance.distancia} m`;
  }

  const area = runa.efeitos.find((efeito) => efeito.tipo === 'AREA');
  if (area?.tipo === 'AREA') {
    return `Área de ${area.raio}m`;
  }

  if (runa.circulo === 'Reforço' || runa.nome === 'Cura') {
    return 'Tile do conjurador';
  }

  return '3 tiles (combate)';
}

/** Resumo curto para o slot; o tooltip mostra `runa.descricao` completa. */
export function describeRuneEffect(runa: Runa): string {
  const firstSentence = runa.descricao.split('.')[0]?.trim() ?? runa.nome;
  return firstSentence.length > 58
    ? `${firstSentence.slice(0, 55)}…`
    : firstSentence;
}
