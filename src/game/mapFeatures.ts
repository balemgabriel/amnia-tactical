import { isInsideGrid, type GridBounds } from '@/game/isoMath';
import {
  MATERIAL_LABELS,
  STRUCTURE_KIND_LABELS,
  damageStructure,
  isStructureKind,
  normalizeStructureMaterial,
  structureStats,
  WALL_MATERIAL_STATS,
} from '@/game/structures';
import type {
  GridPos,
  MapFeature,
  StructureItemStack,
} from '@/types/game';

export { WALL_MATERIAL_STATS };

const KIND_LABELS = STRUCTURE_KIND_LABELS;

function cloneItems(items: readonly StructureItemStack[] | undefined): StructureItemStack[] {
  return (items ?? []).map((item) => ({ ...item }));
}

export function createMapFeature(
  seed: Pick<MapFeature, 'id' | 'kind' | 'material' | 'col' | 'row'> &
    Partial<
      Pick<MapFeature, 'open' | 'height' | 'resilience' | 'capacity' | 'items'>
    >,
): MapFeature {
  if (isStructureKind(seed.kind)) {
    const stats = structureStats(seed.kind, seed.material);
    return {
      id: seed.id,
      kind: seed.kind,
      material: normalizeStructureMaterial(seed.kind, seed.material),
      col: seed.col,
      row: seed.row,
      hp: stats.hp,
      maxHp: stats.hp,
      rd: stats.rd,
      open: false,
      destroyed: false,
      height: seed.height ?? stats.height,
      resilience: seed.resilience ?? stats.resilience,
      capacity: seed.capacity ?? stats.capacity,
      items: cloneItems(seed.items),
    };
  }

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
  if (isStructureKind(feature.kind)) {
    const label = `${KIND_LABELS[feature.kind]} ${MATERIAL_LABELS[feature.material]}`;
    if (feature.capacity && feature.capacity > 0) {
      return `${label} (${feature.items?.length ?? 0}/${feature.capacity})`;
    }
    return label;
  }
  return `${KIND_LABELS[feature.kind]} ${MATERIAL_LABELS[feature.material]}`;
}

/** Estruturas novas seguem suas próprias regras; paredes/portas/janelas mantêm as antigas. */
export function blocksMovement(feature: MapFeature): boolean {
  if (feature.destroyed) return false;
  if (isStructureKind(feature.kind)) {
    return structureStats(feature.kind, feature.material).blocksMovement;
  }
  if (feature.kind === 'wall' || feature.kind === 'window') return true;
  return !feature.open;
}

export function blocksSight(feature: MapFeature): boolean {
  if (feature.destroyed) return false;
  if (isStructureKind(feature.kind)) {
    return structureStats(feature.kind, feature.material).blocksSight;
  }
  return feature.kind === 'wall' || !feature.open;
}

/** Portas e janelas alternam entre aberta/fechada com ação menor; o resto não. */
export function toggleMapFeature(feature: MapFeature): MapFeature {
  if (feature.destroyed || feature.kind !== 'door' && feature.kind !== 'window') {
    return feature;
  }
  return { ...feature, open: !feature.open };
}

/**
 * RD é subtrativa e resiliência divide o dano restante pela metade (mínimo 1).
 * Nunca devolve PV negativo nem "cura" uma estrutura já destruída. Ao chegar a
 * 0 PV, os itens guardados são devolvidos para serem dropados no tile.
 */
export function damageMapFeature(
  feature: MapFeature,
  rawDamage: number,
): {
  feature: MapFeature;
  damageApplied: number;
  destroyed: boolean;
  droppedItems: StructureItemStack[];
} {
  const result = damageStructure(feature, rawDamage);
  return {
    feature: result.structure,
    damageApplied: result.damageApplied,
    destroyed: result.destroyed,
    droppedItems: result.droppedItems,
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
