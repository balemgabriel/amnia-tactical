import { describe, expect, it } from 'vitest';

import {
  createSpellId,
  describeSpellForm,
  formatCreatedSpellName,
  FORM_PM_COST,
  getFormPmCost,
  getSpellPmCost,
  getSpellSizeCap,
  normalizeSpellSize,
  revalidateCreatedSpell,
  SPELL_FORMS,
} from '@/game/spellCreation';

describe('criação de magias — forma e tamanho', () => {
  it('define o acréscimo fixo de PM por forma', () => {
    expect(FORM_PM_COST).toEqual({
      toque: 0,
      projatil: 1,
      linha: 1,
      cone: 1,
      area: 2,
    });
    expect(SPELL_FORMS).toEqual(['toque', 'projatil', 'linha', 'cone', 'area']);
    expect(describeSpellForm('area')).toBe('Área (+2 PM)');
  });

  it('calcula o custo final somando a forma ao custo das runas', () => {
    expect(getSpellPmCost(3, 'cone')).toBe(4);
    expect(getSpellPmCost(3, 'area')).toBe(5);
    expect(getSpellPmCost(3, 'toque')).toBe(3);
    expect(getFormPmCost('projatil')).toBe(1);
  });

  it('limita o tamanho ao atributo-chave e ignora tamanho em Toque', () => {
    expect(getSpellSizeCap(3)).toBe(3);
    expect(normalizeSpellSize('cone', 2, 3)).toBe(2);
    expect(normalizeSpellSize('cone', 7, 3)).toBe(3);
    expect(normalizeSpellSize('area', 3, 2)).toBe(2);
    expect(normalizeSpellSize('toque', 3, 2)).toBeNull();
  });

  it('revalida magias salvas quando o atributo-chave cai', () => {
    const spell = { form: 'area' as const, size: 3, name: 'Bola de Fogo' };
    expect(revalidateCreatedSpell(spell, 2)).toMatchObject({
      form: 'area',
      size: 2,
      name: 'Bola de Fogo',
    });
    expect(revalidateCreatedSpell({ form: 'cone' as const, size: null }, 3).size).toBe(1);
  });

  it('trocar para Toque zera o tamanho; voltar ao Cone retoma o padrão 1', () => {
    let size: number | null = 3;
    size = normalizeSpellSize('toque', size, 3);
    expect(size).toBeNull();
    size = normalizeSpellSize('cone', size, 3);
    expect(size).toBe(1);
  });

  it('gera ids estáveis para magias criadas', () => {
    expect(createSpellId('elemento_fogo_n3', 1)).toBe('custom:elemento-fogo-n3-1');
    expect(createSpellId('Cone de Gelo', 2)).toBe('custom:cone-de-gelo-2');
  });

  it('atualiza o nome da magia quando o tamanho é rebaixado', () => {
    expect(formatCreatedSpellName('Fogo', 'cone', 3)).toBe('Fogo Cone 3');
    expect(formatCreatedSpellName('Fogo Cone 3', 'cone', 1)).toBe('Fogo Cone 1');
    expect(formatCreatedSpellName('Fogo Cone 3', 'toque', null)).toBe('Fogo Toque');
  });
});
