import type { GridPos } from '@/types/game';

export const GRID_SIZE = 10;
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface IsoOrigin {
  x: number;
  y: number;
}

export function gridToIso(
  col: number,
  row: number,
  origin: IsoOrigin,
): { x: number; y: number } {
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  return {
    x: origin.x + (col - row) * halfW,
    y: origin.y + (col + row) * halfH,
  };
}

export function isoToGrid(
  screenX: number,
  screenY: number,
  origin: IsoOrigin,
): GridPos | null {
  const dx = screenX - origin.x;
  const dy = screenY - origin.y;
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  const col = Math.round((dx / halfW + dy / halfH) / 2);
  const row = Math.round((dy / halfH - dx / halfW) / 2);

  if (!isInsideGrid(col, row)) return null;
  return { col, row };
}

export function isInsideGrid(col: number, row: number): boolean {
  return col >= 0 && col < GRID_SIZE && row >= 0 && row < GRID_SIZE;
}

export function manhattanDistance(a: GridPos, b: GridPos): number {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row);
}

/** Distância em tabs: 1 para qualquer uma das 8 casas vizinhas, incluindo diagonais. */
export function chebyshevDistance(a: GridPos, b: GridPos): number {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

/** Corpo a corpo cobre as 8 casas ao redor, não apenas as 4 ortogonais. */
export function isMeleeAdjacent(a: GridPos, b: GridPos): boolean {
  return chebyshevDistance(a, b) === 1;
}

export function posKey(pos: GridPos): string {
  return `${pos.col},${pos.row}`;
}
