import { describe, expect, it } from 'vitest';

import {
  createSpellId,
  describeSpellForm,
  describeSpellReach,
  formatCreatedSpellName,
  FORM_PM_COST,
  getFormPmCost,
  getSpellPmCost,
  getSpellShapeTiles,
  getSpellSizeCap,
  normalizeSpellSize,
  revalidateCreatedSpell,
  SPELL_FORMS,
} from '@/game/spellCreation';
import { runeCircleColorNumber } from '@/data/runeCircleColors';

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

describe('alcance e formato da magia', () => {
  const origin = { col: 5, row: 5 };
  const key = (tile: { col: number; row: number }) => `${tile.col},${tile.row}`;

  it('Toque cobre as 8 casas vizinhas e ignora o tamanho', () => {
    const tiles = getSpellShapeTiles({ form: 'toque', origin, size: 3 });
    expect(tiles).toHaveLength(8);
    expect(tiles.map(key)).toContain('6,5');
    expect(tiles.map(key)).toContain('6,6');
    expect(tiles.map(key)).not.toContain('5,5');
    expect(tiles.map(key)).not.toContain('7,5');
  });

  it('Linha segue a direção do mouse e para no tamanho escolhido', () => {
    const tiles = getSpellShapeTiles({
      form: 'linha',
      origin,
      target: { col: 8, row: 5 },
      size: 3,
    });
    expect(tiles.map(key)).toEqual(['6,5', '7,5', '8,5']);

    const shorter = getSpellShapeTiles({
      form: 'linha',
      origin,
      target: { col: 9, row: 5 },
      size: 1,
    });
    expect(shorter.map(key)).toEqual(['6,5']);
  });

  it('Cone abre na direção do mouse e não atinge as costas', () => {
    const tiles = getSpellShapeTiles({
      form: 'cone',
      origin,
      target: { col: 8, row: 5 },
      size: 2,
    });
    const keys = tiles.map(key);
    expect(keys).toContain('6,5');
    expect(keys).toContain('7,5');
    expect(keys).toContain('6,4');
    expect(keys).toContain('6,6');
    expect(keys).not.toContain('4,5');
  });

  it('Área e Projétil usam disco de alcance ao redor do conjurador', () => {
    const area = getSpellShapeTiles({ form: 'area', origin, size: 2 });
    const projectile = getSpellShapeTiles({
      form: 'projatil',
      origin,
      target: { col: 9, row: 9 },
      size: 2,
    });
    expect(area).toHaveLength(24);
    expect(projectile).toHaveLength(24);
    expect(area.map(key)).toContain('7,7');
    expect(area.map(key)).not.toContain('8,8');
  });

  it('Sem hover, formas direcionais mostram o alcance máximo', () => {
    const tiles = getSpellShapeTiles({ form: 'linha', origin, size: 2 });
    expect(tiles).toHaveLength(24);
  });

  it('Respeita os limites do tabuleiro', () => {
    const tiles = getSpellShapeTiles({
      form: 'toque',
      origin: { col: 0, row: 0 },
      gridSize: 3,
    });
    expect(tiles.every((tile) => tile.col >= 0 && tile.row >= 0)).toBe(true);
    expect(tiles).toHaveLength(3);
  });

  it('descreve o alcance real de cada forma', () => {
    expect(describeSpellReach('toque', null)).toContain('8 casas');
    expect(describeSpellReach('linha', 3)).toBe('linha de 3 espaços');
    expect(describeSpellReach('cone', 1)).toBe('cone de 1 espaço');
    expect(describeSpellReach('area', 2)).toBe('área de raio 2 espaços');
  });

  it('gera a cor numérica da esfera a partir do círculo da runa', () => {
    expect(runeCircleColorNumber('Reforço')).toBe(0x9a1717);
    expect(runeCircleColorNumber('Ilusão')).toBe(0x792f91);
  });
});
