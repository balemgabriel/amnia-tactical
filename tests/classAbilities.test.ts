import { describe, expect, it } from 'vitest';

import {
  CLASS_ABILITY_RULES,
  formatClassAbilityCost,
  getClassAbilityRule,
} from '@/game/classAbilities';
import {
  RUNE_CIRCLE_RGB,
  RUNE_CIRCLE_TONE,
  runeCircleTone,
} from '@/data/runeCircleColors';

describe('habilidades centrais das classes', () => {
  it('aceita o id cru da ficha e o prefixo usado no catálogo', () => {
    expect(getClassAbilityRule('furia-primal')?.name).toBe('Fúria Primal');
    expect(getClassAbilityRule('classe:furia-primal')?.classId).toBe('barbaro');
    expect(getClassAbilityRule(null)).toBeNull();
  });

  it('cobre as habilidades centrais das classes disponíveis na wiki', () => {
    const classIds = new Set(
      Object.values(CLASS_ABILITY_RULES).map((ability) => ability.classId),
    );
    expect([...classIds].sort()).toEqual([
      'artesao', 'bardo', 'barbaro', 'cacador', 'druida', 'feiticeiro',
      'ginete', 'guerreiro', 'ladino', 'lutador', 'mago',
    ].sort());
  });

  it('converte o custo de SP da wiki para Ímpeto', () => {
    const eco = getClassAbilityRule('eco-de-mana');
    expect(eco?.impetusCost).toBe(2);
    expect(formatClassAbilityCost(eco!)).toContain('2 Ímpeto');
    expect(getClassAbilityRule('juramento-do-cavaleiro')?.note).toContain('Ímpeto');
  });

  it('mantém custo de PA quando a habilidade central exige ação', () => {
    expect(formatClassAbilityCost(getClassAbilityRule('surto-de-acao')!)).toBe('1 Ímpeto');
    expect(formatClassAbilityCost(getClassAbilityRule('gambiarra-genial')!)).toBe('1 PA + 1 Ímpeto');
  });
});

describe('cores dos círculos de runa', () => {
  it('usa as cores definidas para cada círculo', () => {
    expect(RUNE_CIRCLE_RGB).toMatchObject({
      Reforço: '154 23 23',
      Elemento: '182 70 29',
      Alteração: '23 93 154',
      Multiplicação: '208 146 23',
      Projeção: '40 70 32',
      Ilusão: '121 47 145',
      Miscelâneas: '78 78 86',
    });
  });

  it('deriva um tom de HUD estável para cada círculo', () => {
    expect(runeCircleTone('Reforço')).toBe(RUNE_CIRCLE_TONE.Reforço);
    expect(runeCircleTone('Miscelâneas')).toBe('circle-miscelaneas');
  });
});
