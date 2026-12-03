import { describe, expect, it } from 'vitest';

import {
  getEnemyBoardIcons,
  getEnemyConditionTags,
} from '@/game/statusIcons';

const base = {
  grappledBy: null,
  restrained: false,
  prone: false,
  staggered: false,
  charmed: false,
  disarmed: false,
  intimidated: false,
  provokedByPlayer: false,
};

describe('condições de inimigos', () => {
  it('mostra a mão fechada sob o alvo agarrado pelo jogador', () => {
    const tags = getEnemyConditionTags({ ...base, grappledBy: 'player' });
    expect(tags).toEqual([
      expect.objectContaining({ id: 'grappled', label: 'Agarrado', icon: '✊' }),
    ]);
    expect(getEnemyBoardIcons({ ...base, grappledBy: 'player' })).toBe('✊');
  });

  it('distingue congelamento de agarrão do jogador', () => {
    const tags = getEnemyConditionTags({ ...base, grappledBy: 'rune:gelo' });
    expect(tags[0]).toMatchObject({ id: 'frozen', label: 'Congelado' });
    expect(getEnemyBoardIcons({ ...base, grappledBy: 'rune:gelo' })).toBe('❄');
  });

  it('acumula restrição, queda e demais condições de controle', () => {
    const tags = getEnemyConditionTags({
      ...base,
      grappledBy: 'player',
      restrained: true,
      prone: true,
      staggered: true,
      charmed: true,
      disarmed: true,
      intimidated: true,
      provokedByPlayer: true,
    });

    expect(tags.map((tag) => tag.id)).toEqual([
      'grappled',
      'restrained',
      'prone',
      'staggered',
      'charmed',
      'disarmed',
      'intimidated',
      'provoked',
    ]);
    expect(getEnemyBoardIcons({ ...base, grappledBy: 'player', restrained: true, prone: true })).toBe(
      '✊⛓▼',
    );
  });
});
