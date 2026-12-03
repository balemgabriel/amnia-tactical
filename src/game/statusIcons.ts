import type { EnemyStats } from '@/types/game';

export type EnemyConditionTone = 'amber' | 'rose' | 'sky' | 'violet' | 'orange';

export interface EnemyConditionTag {
  id: string;
  label: string;
  icon: string;
  tone: EnemyConditionTone;
  hint: string;
}

type EnemyConditionSource = Pick<
  EnemyStats,
  | 'grappledBy'
  | 'restrained'
  | 'prone'
  | 'staggered'
  | 'charmed'
  | 'disarmed'
  | 'intimidated'
  | 'provokedByPlayer'
>;

/**
 * Condições de agarrão e controle derivadas do estado do inimigo. O mesmo
 * helper alimenta as tags do HUD e o ícone desenhado sob o sprite no Phaser.
 */
export function getEnemyConditionTags(
  enemy: EnemyConditionSource,
): EnemyConditionTag[] {
  const tags: EnemyConditionTag[] = [];

  if (enemy.grappledBy === 'player') {
    tags.push({
      id: 'grappled',
      label: 'Agarrado',
      icon: '✊',
      tone: 'amber',
      hint: 'Agarrado por você: deslocamento zero e pode ser restringido ou arremessado.',
    });
  } else if (enemy.grappledBy) {
    tags.push({
      id: 'frozen',
      label: 'Congelado',
      icon: '❄',
      tone: 'sky',
      hint: 'Preso por uma runa de gelo: deslocamento zero até o próximo turno.',
    });
  }

  if (enemy.restrained) {
    tags.push({
      id: 'restrained',
      label: 'Restringido',
      icon: '⛓',
      tone: 'rose',
      hint: 'Restringido: -1d6 em ataques e +1d6 em ataques contra ele.',
    });
  }
  if (enemy.prone) {
    tags.push({
      id: 'prone',
      label: 'Caído',
      icon: '▼',
      tone: 'orange',
      hint: 'Caído: ataques contra ele são mais fáceis.',
    });
  }
  if (enemy.staggered) {
    tags.push({
      id: 'staggered',
      label: 'Desequilibrado',
      icon: '⚡',
      tone: 'sky',
      hint: 'Desequilibrado por uma manobra.',
    });
  }
  if (enemy.charmed) {
    tags.push({
      id: 'charmed',
      label: 'Encantado',
      icon: '💫',
      tone: 'violet',
      hint: 'Encantado: sofre -1d6 em ataques.',
    });
  }
  if (enemy.disarmed) {
    tags.push({
      id: 'disarmed',
      label: 'Desarmado',
      icon: '🗡',
      tone: 'rose',
      hint: 'Desarmado: perdeu o item empunhado.',
    });
  }
  if (enemy.intimidated) {
    tags.push({
      id: 'intimidated',
      label: 'Intimidado',
      icon: '😱',
      tone: 'amber',
      hint: 'Intimidado: -1d6 em ataques enquanto vê o jogador.',
    });
  }
  if (enemy.provokedByPlayer) {
    tags.push({
      id: 'provoked',
      label: 'Provocado',
      icon: '🎯',
      tone: 'orange',
      hint: 'Provocado: prioriza atacar você.',
    });
  }

  return tags;
}

/** Ícones compactos desenhados sob o inimigo no tabuleiro. */
export function getEnemyBoardIcons(enemy: EnemyConditionSource): string {
  return getEnemyConditionTags(enemy)
    .filter((tag) =>
      ['grappled', 'frozen', 'restrained', 'prone'].includes(tag.id),
    )
    .map((tag) => tag.icon)
    .join('');
}
