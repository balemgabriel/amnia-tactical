import { GRID_SIZE, posKey } from '@/game/isoMath';
import type { GridPos } from '@/types/game';

const DIRECTIONS: GridPos[] = [
  { col: 0, row: -1 },
  { col: 1, row: 0 },
  { col: 0, row: 1 },
  { col: -1, row: 0 },
];

export interface GridObstacles {
  blocked: boolean[][];
  occupiedKeys: Set<string>;
}

/** O próprio grid define os limites; tabuleiros customizados podem ser 4x4–20x20. */
function isInsideObstacleGrid(pos: GridPos, obstacles: GridObstacles): boolean {
  const row = obstacles.blocked[pos.row];
  return Boolean(row) && pos.col >= 0 && pos.col < row.length;
}

/** Retorna a distância mínima em tiles; a cena converte para custo em PA. */
export function getReachableTiles(
  start: GridPos,
  maxTiles: number,
  obstacles: GridObstacles,
): Map<string, number> {
  const reachable = new Map<string, number>();
  if (maxTiles <= 0) return reachable;

  const queue: { pos: GridPos; dist: number }[] = [{ pos: start, dist: 0 }];
  const visited = new Set<string>([posKey(start)]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.dist >= maxTiles) continue;

    for (const dir of DIRECTIONS) {
      const next: GridPos = {
        col: current.pos.col + dir.col,
        row: current.pos.row + dir.row,
      };
      const key = posKey(next);

      if (!isInsideObstacleGrid(next, obstacles)) continue;
      if (visited.has(key)) continue;
      if (obstacles.blocked[next.row][next.col]) continue;
      if (obstacles.occupiedKeys.has(key)) continue;

      const nextDist = current.dist + 1;
      visited.add(key);
      reachable.set(key, nextDist);
      queue.push({ pos: next, dist: nextDist });
    }
  }

  return reachable;
}

export function findPath(
  start: GridPos,
  goal: GridPos,
  obstacles: GridObstacles,
): GridPos[] | null {
  const startKey = posKey(start);
  const goalKey = posKey(goal);

  if (startKey === goalKey) return [];
  if (!isInsideObstacleGrid(goal, obstacles)) return null;
  if (obstacles.blocked[goal.row][goal.col]) return null;
  if (obstacles.occupiedKeys.has(goalKey)) return null;

  const queue: GridPos[] = [start];
  const cameFrom = new Map<string, GridPos | null>([[startKey, null]]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = posKey(current);

    if (currentKey === goalKey) {
      const path: GridPos[] = [];
      let step: GridPos | null = goal;
      while (step) {
        const prev: GridPos | null = cameFrom.get(posKey(step)) ?? null;
        if (prev !== null) path.push(step);
        step = prev;
      }
      return path.reverse();
    }

    for (const dir of DIRECTIONS) {
      const next: GridPos = {
        col: current.col + dir.col,
        row: current.row + dir.row,
      };
      const nextKey = posKey(next);

      if (!isInsideObstacleGrid(next, obstacles)) continue;
      if (cameFrom.has(nextKey)) continue;
      if (obstacles.blocked[next.row][next.col]) continue;
      if (obstacles.occupiedKeys.has(nextKey)) continue;

      cameFrom.set(nextKey, current);
      queue.push(next);
    }
  }

  return null;
}

export function getFreeAdjacentTiles(
  target: GridPos,
  obstacles: GridObstacles,
): GridPos[] {
  const result: GridPos[] = [];
  for (const dir of DIRECTIONS) {
    const next: GridPos = {
      col: target.col + dir.col,
      row: target.row + dir.row,
    };
    if (!isInsideObstacleGrid(next, obstacles)) continue;
    if (obstacles.blocked[next.row][next.col]) continue;
    if (obstacles.occupiedKeys.has(posKey(next))) continue;
    result.push(next);
  }
  return result;
}

export function createEmptyGrid(
  cols = GRID_SIZE,
  rows = GRID_SIZE,
): boolean[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => false),
  );
}
