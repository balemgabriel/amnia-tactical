import { describe, expect, it } from 'vitest';

import {
  createEmptyGrid,
  findPath,
  getFreeAdjacentTiles,
  getReachableTiles,
  type GridObstacles,
} from '@/game/pathfinding';
import { posKey } from '@/game/isoMath';

function makeObstacles(
  cols: number,
  rows: number,
  blocked: Array<[number, number]> = [],
  occupied: Array<[number, number]> = [],
): GridObstacles {
  const grid = createEmptyGrid(cols, rows);
  for (const [col, row] of blocked) grid[row][col] = true;
  return {
    blocked: grid,
    occupiedKeys: new Set(occupied.map(([col, row]) => posKey({ col, row }))),
  };
}

describe('createEmptyGrid', () => {
  it('respeita tabuleiros não quadrados', () => {
    const grid = createEmptyGrid(6, 3);
    expect(grid).toHaveLength(3);
    expect(grid.every((row) => row.length === 6)).toBe(true);
    expect(grid.every((row) => row.every((value) => value === false))).toBe(true);
  });
});

describe('getReachableTiles em grid dinâmico', () => {
  it('percorre o tabuleiro inteiro de um canto até o canto oposto', () => {
    const reachable = getReachableTiles(
      { col: 0, row: 0 },
      99,
      makeObstacles(6, 3),
    );

    expect(reachable.size).toBe(17);
    expect(reachable.get('5,0')).toBe(5);
    expect(reachable.get('0,2')).toBe(2);
    expect(reachable.get('5,2')).toBe(7);
  });

  it('não sai dos limites de um grid 5x3', () => {
    const reachable = getReachableTiles(
      { col: 4, row: 2 },
      1,
      makeObstacles(5, 3),
    );

    expect([...reachable.keys()].sort()).toEqual(['3,2', '4,1']);
  });

  it('respeita paredes e tiles ocupados', () => {
    const obstacles = makeObstacles(
      4,
      4,
      [[1, 0]],
      [[0, 1]],
    );
    const reachable = getReachableTiles({ col: 0, row: 0 }, 1, obstacles);

    expect(reachable.has('1,0')).toBe(false);
    expect(reachable.has('0,1')).toBe(false);
    expect([...reachable.keys()]).toEqual([]);
  });
});

describe('findPath em grid dinâmico', () => {
  it('desvia de obstáculos e devolve o caminho até o destino', () => {
    const obstacles = makeObstacles(
      5,
      5,
      [
        [1, 1],
        [2, 1],
        [3, 1],
      ],
    );
    const path = findPath({ col: 0, row: 1 }, { col: 4, row: 1 }, obstacles);

    expect(path).not.toBeNull();
    expect(path).toHaveLength(6);
    expect(path?.[0]).toEqual({ col: 0, row: 0 });
    expect(path?.at(-1)).toEqual({ col: 4, row: 1 });
    expect(
      path?.some((tile) => tile.col === 2 && tile.row === 1),
    ).toBe(false);
  });

  it('devolve null para destino fora do grid, bloqueado ou ocupado', () => {
    const obstacles = makeObstacles(4, 3, [[1, 1]], [[2, 1]]);

    expect(findPath({ col: 0, row: 0 }, { col: 4, row: 0 }, obstacles)).toBeNull();
    expect(findPath({ col: 0, row: 0 }, { col: 0, row: 3 }, obstacles)).toBeNull();
    expect(findPath({ col: 0, row: 0 }, { col: 1, row: 1 }, obstacles)).toBeNull();
    expect(findPath({ col: 0, row: 0 }, { col: 2, row: 1 }, obstacles)).toBeNull();
  });

  it('devolve caminho vazio quando já está no destino', () => {
    const obstacles = makeObstacles(4, 4);
    expect(findPath({ col: 2, row: 2 }, { col: 2, row: 2 }, obstacles)).toEqual([]);
  });
});

describe('getFreeAdjacentTiles em grid dinâmico', () => {
  it('limita os vizinhos pelas bordas, obstáculos e ocupantes', () => {
    const obstacles = makeObstacles(
      4,
      4,
      [[1, 0]],
      [[0, 1]],
    );
    const neighbors = getFreeAdjacentTiles({ col: 0, row: 0 }, obstacles);

    expect(neighbors).toEqual([]);

    const center = getFreeAdjacentTiles(
      { col: 2, row: 2 },
      makeObstacles(4, 4, [[2, 1]], [[3, 2]]),
    );
    expect(center.sort((a, b) => a.row - b.row || a.col - b.col)).toEqual([
      { col: 1, row: 2 },
      { col: 2, row: 3 },
    ]);
  });
});
