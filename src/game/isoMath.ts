import type { GridPos } from '@/types/game';

export const GRID_SIZE = 10;
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

export interface IsoOrigin {
  x: number;
  y: number;
}

/** Dimensões de um tabuleiro não quadrado (editor de mapas). */
export interface GridBounds {
  cols: number;
  rows: number;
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
  bounds?: GridBounds,
): GridPos | null {
  const dx = screenX - origin.x;
  const dy = screenY - origin.y;
  const halfW = TILE_WIDTH / 2;
  const halfH = TILE_HEIGHT / 2;

  const col = Math.round((dx / halfW + dy / halfH) / 2);
  const row = Math.round((dy / halfH - dx / halfW) / 2);

  const inside = bounds
    ? col >= 0 && col < bounds.cols && row >= 0 && row < bounds.rows
    : isInsideGrid(col, row);
  if (!inside) return null;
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

/** As 8 direções do grid, em ordem circular (45° entre vizinhas). */
const RING_DIRECTIONS: GridPos[] = [
  { col: 1, row: 0 },
  { col: 1, row: 1 },
  { col: 0, row: 1 },
  { col: -1, row: 1 },
  { col: -1, row: 0 },
  { col: -1, row: -1 },
  { col: 0, row: -1 },
  { col: 1, row: -1 },
];

/**
 * Casas de um cone de 90° (3 direções) apontado de `from` para `to`.
 * `distance` é o alcance em tiles; o padrão é 1 (Varrer: centro + 2 laterais).
 */
export function coneTilesToward(
  from: GridPos,
  to: GridPos,
  distance = 1,
): GridPos[] {
  const radius = Math.max(0, Math.floor(distance));
  if (radius === 0) return [];

  const stepCol = Math.sign(to.col - from.col);
  const stepRow = Math.sign(to.row - from.row);
  if (stepCol === 0 && stepRow === 0) return [];

  const center = RING_DIRECTIONS.findIndex(
    (dir) => dir.col === stepCol && dir.row === stepRow,
  );
  if (center < 0) return [];

  const tiles: GridPos[] = [];
  for (let ring = 1; ring <= radius; ring += 1) {
    for (const offset of [-1, 0, 1]) {
      const dir = RING_DIRECTIONS[(center + offset + RING_DIRECTIONS.length) % RING_DIRECTIONS.length];
      tiles.push({
        col: from.col + dir.col * ring,
        row: from.row + dir.row * ring,
      });
    }
  }
  return tiles;
}

export function posKey(pos: GridPos): string {
  return `${pos.col},${pos.row}`;
}
