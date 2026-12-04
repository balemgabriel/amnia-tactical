import { describe, expect, it } from 'vitest';
import {
  createItemCatalog,
  getDiceBonusForTarget,
  getItemById,
  getItemsByCategory,
  getItemsByTag,
  loadItemsCatalogFromCsvText,
  parseItemsCsv,
  sumItemBonuses,
} from '@/systems/items/ItemCatalogLoader';

const CSV = `id;name;category;slot;bonusDamage;diceBonus;diceBonusTarget;tags;icon;description;stackable;maxStack
adaga;Adaga;weapon;main_hand;0;1;ataque;leve|ocultavel;icon_adaga;Arma leve.;false;1
martelo;Martelo;weapon;main_hand;1;0;ataque;contundente;icon_martelo;Impacto.;false;1
kit-ladrao;Kit de Ladrão;tool;none;0;1;ladroagem;kit|ferramentas;icon_kit;Gazuas.;false;1
pocao;Poção;consumable;none;0;0;none;cura;icon_pocao;Cura.;true;99
`;

describe('ItemCatalogLoader', () => {
  it('parseia CSV e valida campos', () => {
    const items = parseItemsCsv(CSV);
    expect(items).toHaveLength(4);
    expect(items[0]).toMatchObject({ id: 'adaga', category: 'weapon', bonusDamage: 0, diceBonus: 1, diceBonusTarget: 'ataque' });
    expect(items[0].tags).toEqual(['leve', 'ocultavel']);
    expect(items[3].stackable).toBe(true);
    expect(items[3].maxStack).toBe(99);
  });

  it('detecta IDs duplicados', () => {
    const bad = CSV + 'adaga;Adaga 2;weapon;main_hand;0;0;ataque;leve;icon_x;dup;false;1\n';
    expect(() => loadItemsCatalogFromCsvText(bad)).toThrow(/duplicado/i);
  });

  it('detecta linha mal formatada/valor inválido', () => {
    const bad = `id;name;category;slot;bonusDamage;diceBonus;diceBonusTarget;tags;icon;description;stackable;maxStack
x;X;weapon;main_hand;nope;1;ataque;tag;icon;desc;false;1
`;
    expect(() => parseItemsCsv(bad)).toThrow(/bonusDamage/);
  });

  it('expõe consultas por id/categoria/tag', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    expect(getItemById(catalog, 'adaga')?.name).toBe('Adaga');
    expect(getItemsByCategory(catalog, 'weapon').map((i) => i.id)).toEqual(['adaga', 'martelo']);
    expect(getItemsByTag(catalog, 'kit').map((i) => i.id)).toEqual(['kit-ladrao']);
  });

  it('aplica diceBonus apenas quando alvo corresponde', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    const adaga = getItemById(catalog, 'adaga')!;
    const kit = getItemById(catalog, 'kit-ladrao')!;
    expect(getDiceBonusForTarget(adaga, 'ataque')).toBe(1);
    expect(getDiceBonusForTarget(adaga, 'furtividade')).toBe(0);
    expect(getDiceBonusForTarget(kit, 'ladroagem')).toBe(1);
    expect(getDiceBonusForTarget(kit, 'ataque')).toBe(0);
  });

  it('soma bonusDamage (MoS) e diceBonus por alvo', () => {
    const catalog = loadItemsCatalogFromCsvText(CSV);
    const total = sumItemBonuses([getItemById(catalog, 'adaga')!, getItemById(catalog, 'martelo')!], 'ataque');
    expect(total).toEqual({ bonusDamage: 1, diceBonus: 1 });
  });
});
