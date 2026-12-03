import { isInsideGrid, type GridBounds } from '@/game/isoMath';
import type {
  GridPos,
  MapFeature,
  MapFeatureKind,
  WallMaterial,
} from '@/types/game';

/** PV e RD (redução subtrativa de dano) de cada material de parede. */
export const WALL_MATERIAL_STATS: Record<WallMaterial, { pv: number; rd: number }> = {
  madeira: { pv: 5, rd: 1 },
  tijolos: { pv: 6, rd: 2 },
  pedra: { pv: 7, rd: 3 },
};

const MATERIAL_LABELS: Record<WallMaterial, string> = {
  madeira: 'madeira',
  tijolos: 'tijolos',
  pedra: 'pedra',
};

const KIND_LABELS: Record<MapFeatureKind, string> = {
  wall: 'Parede de',
  door: 'Porta de',
  window: 'Janela de',
};

export function createMapFeature(
  seed: Pick<MapFeature, 'id' | 'kind' | 'material' | 'col' | 'row'> &
    Partial<Pick<MapFeature, 'open'>>,
): MapFeature {
  const stats = WALL_MATERIAL_STATS[seed.material];
  return {
    id: seed.id,
    kind: seed.kind,
    material: seed.material,
    col: seed.col,
    row: seed.row,
    hp: stats.pv,
    maxHp: stats.pv,
    rd: stats.rd,
    open: seed.open ?? false,
    destroyed: false,
  };
}

export function describeMapFeature(feature: MapFeature): string {
  return `${KIND_LABELS[feature.kind]} ${MATERIAL_LABELS[feature.material]}`;
}

/** Uma parede nunca bloqueia o movimento "normal" de outra forma além de existir. */
export function blocksMovement(feature: MapFeature): boolean {
  if (feature.destroyed) return false;
  if (feature.kind === 'wall' || feature.kind === 'window') return true;
  return !feature.open;
}

export function blocksSight(feature: MapFeature): boolean {
  if (feature.destroyed) return false;
  return feature.kind === 'wall' || !feature.open;
}

/** Portas e janelas alternam entre aberta/fechada com ação menor; paredes não. */
export function toggleMapFeature(feature: MapFeature): MapFeature {
  if (feature.destroyed || feature.kind === 'wall') return feature;
  return { ...feature, open: !feature.open };
}

/**
 * RD é subtrativa: o dano que sobra depois da redução é descontado dos PV.
 * Nunca devolve PV negativo nem "cura" uma parede já destruída.
 */
export function damageMapFeature(
  feature: MapFeature,
  rawDamage: number,
): { feature: MapFeature; damageApplied: number; destroyed: boolean } {
  if (feature.destroyed) {
    return { feature, damageApplied: 0, destroyed: true };
  }
  const damageApplied = Math.max(0, Math.floor(rawDamage) - feature.rd);
  const hp = Math.max(0, feature.hp - damageApplied);
  const destroyed = hp === 0;
  return {
    feature: { ...feature, hp, destroyed },
    damageApplied,
    destroyed,
  };
}

/**
 * Tiles percorridos por uma linha reta entre os centros de duas casas.
 * Em passos diagonais inclui as duas casas orthogonais de canto, para que
 * uma parede no canto também interrompa a visão.
 */
export function lineTilesBetween(from: GridPos, to: GridPos): GridPos[] {
  const tiles: GridPos[] = [{ ...from }];
  let col = from.col;
  let row = from.row;
  const dx = Math.abs(to.col - from.col);
  const dy = Math.abs(to.row - from.row);
  const stepCol = from.col < to.col ? 1 : -1;
  const stepRow = from.row < to.row ? 1 : -1;
  let error = dx - dy;

  while (col !== to.col || row !== to.row) {
    const previous = { col, row };
    const doubledError = 2 * error;
    let movedCol = false;
    let movedRow = false;

    if (doubledError > -dy) {
      error -= dy;
      col += stepCol;
      movedCol = true;
    }
    if (doubledError < dx) {
      error += dx;
      row += stepRow;
      movedRow = true;
    }

    if (movedCol && movedRow) {
      tiles.push({ col: previous.col + stepCol, row: previous.row });
      tiles.push({ col: previous.col, row: previous.row + stepRow });
    }
    tiles.push({ col, row });
  }

  return tiles;
}

/** A linha de visão ignorou a origem e o destino; paredes no meio bloqueiam. */
export function hasLineOfSight(
  from: GridPos,
  to: GridPos,
  features: readonly MapFeature[],
): boolean {
  const blocking = new Set(
    features
      .filter((feature) => blocksSight(feature))
      .map((feature) => `${feature.col},${feature.row}`),
  );
  const tiles = lineTilesBetween(from, to);
  return !tiles
    .slice(1, -1)
    .some((tile) => blocking.has(`${tile.col},${tile.row}`));
}

/**
 * Destino de quem escala uma janela aberta: o tile imediatamente além dela.
 * Exige adjacência ortogonal para não atravessar o canto de uma parede.
 */
export function windowCrossing(
  feature: MapFeature,
  from: GridPos,
  bounds?: GridBounds,
): GridPos | null {
  if (feature.kind !== 'window' || feature.destroyed || !feature.open) return null;
  const deltaCol = feature.col - from.col;
  const deltaRow = feature.row - from.row;
  if (Math.abs(deltaCol) + Math.abs(deltaRow) !== 1) return null;
  const destination = {
    col: feature.col + Math.sign(deltaCol),
    row: feature.row + Math.sign(deltaRow),
  };
  if (!bounds) return isInsideGrid(destination.col, destination.row) ? destination : null;
  if (
    destination.col < 0 ||
    destination.col >= bounds.cols ||
    destination.row < 0 ||
    destination.row >= bounds.rows
  ) {
    return null;
  }
  return destination;
}
