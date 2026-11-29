import { describe, expect, it } from 'vitest';

import { RUNAS_DATABASE, type Runa } from '@/data/runas';
import {
  appliesDebuff,
  isSelfCast,
  spellComplexity,
  spellSaveDc,
} from '@/game/magicRules';

function runes(...ids: string[]): Runa[] {
  return ids.map((id) => {
    const runa = RUNAS_DATABASE.find((entry) => entry.id === id);
    if (!runa) throw new Error(`Runa de teste não encontrada: ${id}`);
    return runa;
  });
}

describe('regras de conjuração do Codex', () => {
  it('SAVE DC é 1 + VON, com +1 quando Vontade é a chave', () => {
    expect(spellSaveDc(2, null)).toBe(3);
    expect(spellSaveDc(2, 'vontade')).toBe(4);
    expect(spellSaveDc(2, 'carisma')).toBe(3);
    expect(spellSaveDc(2, 'inteligencia')).toBe(3);
  });

  it('Cx sobe com runas e círculos, e INT-chave reduz em 1', () => {
    expect(spellComplexity(runes('elemento_fogo_n2'), null)).toBe(1);
    expect(
      spellComplexity(runes('elemento_fogo_n2', 'reforco_forca_n2'), null),
    ).toBe(2);
    expect(
      spellComplexity(
        runes('elemento_fogo_n2', 'reforco_forca_n2', 'reforco_velocidade_n2'),
        null,
      ),
    ).toBe(4);
    expect(
      spellComplexity(
        runes('elemento_fogo_n2', 'reforco_forca_n2', 'reforco_velocidade_n2'),
        'inteligencia',
      ),
    ).toBe(3);
    expect(spellComplexity(runes('elemento_fogo_n2'), 'inteligencia')).toBe(1);
  });

  it('Reforço e Cura são autoaplicáveis; magias ofensivas não', () => {
    expect(isSelfCast(runes('reforco_forca_n2', 'miscelaneas_cura_n2'))).toBe(true);
    expect(isSelfCast(runes('elemento_fogo_n2'))).toBe(false);
    expect(isSelfCast(runes('reforco_forca_n2', 'elemento_fogo_n2'))).toBe(false);
  });

  it('identifica magias que impõem debuff no alvo', () => {
    expect(appliesDebuff(runes('elemento_fogo_n2'))).toBe(true);
    expect(appliesDebuff(runes('projecao_presenca_n3'))).toBe(true);
    expect(appliesDebuff(runes('alteracao_tempo_n3'))).toBe(true);
    expect(appliesDebuff(runes('miscelaneas_cura_n2'))).toBe(false);
    expect(appliesDebuff(runes('reforco_forca_n2'))).toBe(false);
  });
});
