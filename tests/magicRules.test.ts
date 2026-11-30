import { describe, expect, it } from 'vitest';

import { RUNAS_DATABASE, type Runa } from '@/data/runas';
import { DEFAULT_PLAYER_STATS } from '@/game/defaultLoadout';
import {
  appliesDebuff,
  isOverloaded,
  isSelfCast,
  overloadFailureDamage,
  overloadMagicBonusDamage,
  overloadSaveDc,
  overloadSaveDice,
  spellComplexity,
  spellSaveDc,
  syncOverloadCondition,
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

describe('Sobrecarga e Mácula', () => {
  const stats = () => ({
    ...DEFAULT_PLAYER_STATS,
    arcaneLimit: 10,
    arcaneHeat: 10,
    keyAttributeValue: 3,
    arcanismo: 2,
  });

  it('Sobrecarga é um switch sincronizado com o Limiar', () => {
    const player = stats();
    expect(isOverloaded(player)).toBe(false);

    // Limiar 10 → 11: condição entra agora, sem SAVE nesta magia.
    player.arcaneHeat = 11;
    expect(syncOverloadCondition(player)).toBe(true);
    expect(isOverloaded(player)).toBe(true);
    expect(overloadSaveDc(player)).toBe(1);

    // 11 → 13: já estava em Sobrecarga; DIF é o excesso sobre o Limiar.
    player.arcaneHeat = 13;
    expect(syncOverloadCondition(player)).toBe(false);
    expect(overloadSaveDc(player)).toBe(3);

    player.arcaneHeat = 9;
    expect(syncOverloadCondition(player)).toBe(false);
    expect(isOverloaded(player)).toBe(false);
  });

  it('SAVE usa Arcanismo + atributo-chave, ou apenas o que existir', () => {
    const player = stats();
    expect(overloadSaveDice(player)).toBe(5);
    expect(overloadSaveDice({ ...player, arcanismo: 0 })).toBe(3);
    expect(overloadSaveDice({ ...player, keyAttributeValue: 0 })).toBe(2);
    expect(
      overloadSaveDice({ ...player, arcanismo: 0, keyAttributeValue: 0 }),
    ).toBe(0);
  });

  it('Mácula simplificada causa dano igual à margem de falha do SAVE', () => {
    expect(overloadFailureDamage(3, 1)).toBe(2);
    expect(overloadFailureDamage(5, 2)).toBe(3);
    expect(overloadFailureDamage(3, 4)).toBe(0);
  });

  it('magias causam +2 de dano apenas com a condição ativa', () => {
    const player = stats();
    expect(overloadMagicBonusDamage(player)).toBe(0);
    player.arcaneHeat = 11;
    syncOverloadCondition(player);
    expect(overloadMagicBonusDamage(player)).toBe(2);
  });
});
