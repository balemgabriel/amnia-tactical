import { describe, expect, it } from 'vitest';

import { chebyshevDistance, coneTilesToward, isMeleeAdjacent } from '@/game/isoMath';

describe('alcance corpo a corpo', () => {
  it('trata as 8 casas vizinhas como adjacentes', () => {
    const origin = { col: 4, row: 4 };
    const neighbors = [
      { col: 3, row: 3 },
      { col: 4, row: 3 },
      { col: 5, row: 3 },
      { col: 3, row: 4 },
      { col: 5, row: 4 },
      { col: 3, row: 5 },
      { col: 4, row: 5 },
      { col: 5, row: 5 },
    ];

    for (const neighbor of neighbors) {
      expect(isMeleeAdjacent(origin, neighbor)).toBe(true);
      expect(chebyshevDistance(origin, neighbor)).toBe(1);
    }
  });

  it('não trata distâncias maiores ou a própria casa como ataque corpo a corpo', () => {
    const origin = { col: 4, row: 4 };

    expect(isMeleeAdjacent(origin, origin)).toBe(false);
    expect(isMeleeAdjacent(origin, { col: 6, row: 4 })).toBe(false);
    expect(isMeleeAdjacent(origin, { col: 6, row: 6 })).toBe(false);
    expect(chebyshevDistance(origin, { col: 6, row: 6 })).toBe(2);
  });
});

describe('cone de Varrer', () => {
  it('abre 3 casas na direção do alvo (centro + 2 laterais)', () => {
    const origin = { col: 4, row: 4 };
    const east = coneTilesToward(origin, { col: 5, row: 4 });
    expect(new Set(east.map((tile) => `${tile.col},${tile.row}`))).toEqual(
      new Set(['5,3', '5,4', '5,5']),
    );

    const diagonal = coneTilesToward(origin, { col: 5, row: 5 });
    expect(new Set(diagonal.map((tile) => `${tile.col},${tile.row}`))).toEqual(
      new Set(['5,4', '5,5', '4,5']),
    );
  });

  it('não gera cone sem direção ou com alcance zero', () => {
    const origin = { col: 4, row: 4 };
    expect(coneTilesToward(origin, origin)).toEqual([]);
    expect(coneTilesToward(origin, { col: 5, row: 4 }, 0)).toEqual([]);
  });
});
