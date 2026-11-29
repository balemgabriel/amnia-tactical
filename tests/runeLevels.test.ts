import { describe, expect, it } from 'vitest';

import {
  getDefaultRuneLevel,
  getRuneSetPmCost,
  getRunaLevels,
  getRunaSlug,
  getSelectedRuneLevel,
  resolveRunaEntry,
} from '@/data/runas';

describe('escada de runas 1-5', () => {
  it('separa identidade da runa do sufixo de nível', () => {
    expect(getRunaSlug('elemento_fogo_n4')).toBe('elemento-fogo');
    expect(getRunaSlug('elemento-fogo')).toBe('elemento-fogo');
    expect(getRunaSlug('reforco_vontade_n7')).toBe('reforco-vontade');
  });

  it('respeita lacunas do catálogo', () => {
    expect(getRunaLevels('reforco_vontade')).toEqual([3, 4, 5, 6, 7]);
    expect(getRunaLevels('elemento_fogo_n2')).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('troca a entrada real quando o nível muda', () => {
    const n2 = resolveRunaEntry('elemento_fogo_n2', 2);
    const n5 = resolveRunaEntry('elemento_fogo_n2', 5);
    expect(n2?.id).toBe('elemento_fogo_n2');
    expect(n5?.id).toBe('elemento_fogo_n5');
    expect(n2?.efeitos[0]).not.toEqual(n5?.efeitos[0]);
  });

  it('usa o nível publicado mais próximo quando há lacuna', () => {
    expect(resolveRunaEntry('reforco_vontade', 1)?.id).toBe('reforco_vontade_n3');
    expect(getDefaultRuneLevel('elemento_fogo_n6')).toBe(5);
  });

  it('trava 6-7 e ignora níveis escolhidos fora da escada publicada', () => {
    expect(getSelectedRuneLevel('elemento_fogo_n2', { 'elemento-fogo': 5 })).toBe(5);
    expect(getSelectedRuneLevel('elemento_fogo_n2', { 'elemento-fogo': 6 })).toBe(2);
    expect(getSelectedRuneLevel('reforco_vontade_n3', { 'reforco-vontade': 4 })).toBe(4);
  });

  it('custa o nível escolhido uma única vez', () => {
    expect(getRuneSetPmCost(['elemento_fogo_n2'], {})).toBe(3);
    expect(getRuneSetPmCost(['elemento_fogo_n2'], { 'elemento-fogo': 5 })).toBe(6);
    expect(
      getRuneSetPmCost(['elemento_fogo_n2', 'reforco_forca_n2'], {
        'elemento-fogo': 5,
      }),
    ).toBe(9);
  });
});
