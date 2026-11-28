import { describe, expect, it } from 'vitest';

import { chebyshevDistance, isMeleeAdjacent } from '@/game/isoMath';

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
