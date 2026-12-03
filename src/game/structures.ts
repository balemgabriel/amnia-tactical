import { getThrowDistance } from '@/game/grapple';
import type {
  GridPos,
  MapFeature,
  MapFeatureKind,
  StructureItemStack,
  WallMaterial,
} from '@/types/game';

/**
 * Regras puras das estruturas interativas de cenário
 * (`Add later/novas estruturas.md`).
 *
 * Nada aqui depende do Phaser: a cena apenas aplica os resultados. As alturas
 * usam a mesma unidade do sistema de verticalidade, com a janela valendo 2.
 */
export const WINDOW_HEIGHT = 2;

export const STRUCTURE_KINDS = [
  'counter',
  'chest',
  'barrel',
  'crate',
  'staircase',
] as const;

export type StructureKind = (typeof STRUCTURE_KINDS)[number];

/** PV e RD (redução subtrativa de dano) de cada material. */
export const WALL_MATERIAL_STATS: Record<WallMaterial, { pv: number; rd: number }> = {
  madeira: { pv: 5, rd: 1 },
  tijolos: { pv: 6, rd: 2 },
  pedra: { pv: 7, rd: 3 },
  ferro: { pv: 12, rd: 4 },
};

export const MATERIAL_LABELS: Record<WallMaterial, string> = {
  madeira: 'madeira',
  tijolos: 'tijolos',
  pedra: 'pedra',
  ferro: 'ferro',
};

export const STRUCTURE_KIND_LABELS: Record<MapFeatureKind, string> = {
  wall: 'Parede de',
  door: 'Porta de',
  window: 'Janela de',
  counter: 'Balcão de',
  chest: 'Baú de',
  barrel: 'Barril de',
  crate: 'Caixote de',
  staircase: 'Escadaria de',
};

export const STRUCTURE_ACTION_LABELS: Record<MapFeatureKind, string> = {
  wall: 'parede',
  door: 'porta',
  window: 'janela',
  counter: 'balcão',
  chest: 'baú',
  barrel: 'barril',
  crate: 'caixote',
  staircase: 'escadaria',
};

export interface StructureSpec {
  height: number;
  hp: number;
  rd: number;
  /** > 0 ativa resiliência (dano final ÷2, mínimo 1). */
  resilience: number;
  capacity: number;
  standable: boolean;
  climbable: boolean;
  blocksMovement: boolean;
  blocksSight: boolean;
}

export function isStructureKind(kind: MapFeatureKind): kind is StructureKind {
  return (STRUCTURE_KINDS as readonly string[]).includes(kind);
}

/** Baú só aceita madeira/ferro; barril e caixote são sempre de madeira. */
export function normalizeStructureMaterial(
  kind: MapFeatureKind,
  material: WallMaterial,
): WallMaterial {
  if (kind === 'chest') return material === 'ferro' ? 'ferro' : 'madeira';
  if (kind === 'barrel' || kind === 'crate') return 'madeira';
  return material;
}

/** Propriedades físicas e de interação da estrutura já resolvidas. */
export function structureStats(
  kind: StructureKind,
  material: WallMaterial,
): StructureSpec {
  const resolvedMaterial = normalizeStructureMaterial(kind, material);
  const base = WALL_MATERIAL_STATS[resolvedMaterial];
  const halfWindow = WINDOW_HEIGHT / 2;

  if (kind === 'counter') {
    return {
      height: halfWindow,
      hp: base.pv,
      rd: base.rd,
      resilience: 0,
      capacity: 0,
      standable: true,
      climbable: true,
      blocksMovement: true,
      blocksSight: false,
    };
  }

  if (kind === 'chest') {
    return resolvedMaterial === 'ferro'
      ? {
          height: halfWindow,
          hp: 12,
          rd: 8,
          resilience: 8,
          capacity: 8,
          standable: true,
          climbable: true,
          blocksMovement: true,
          blocksSight: true,
        }
      : {
          height: halfWindow,
          hp: 6,
          rd: 0,
          resilience: 1,
          capacity: 6,
          standable: true,
          climbable: true,
          blocksMovement: true,
          blocksSight: true,
        };
  }

  if (kind === 'barrel') {
    return {
      height: 1,
      hp: base.pv,
      rd: base.rd,
      resilience: 0,
      capacity: 4,
      standable: false,
      climbable: false,
      blocksMovement: true,
      blocksSight: true,
    };
  }

  if (kind === 'crate') {
    return {
      height: 1,
      hp: base.pv,
      rd: base.rd,
      resilience: 0,
      capacity: 0,
      standable: true,
      climbable: true,
      blocksMovement: true,
      blocksSight: true,
    };
  }

  return {
    height: 1,
    hp: base.pv,
    rd: base.rd,
    resilience: 0,
    capacity: 0,
    standable: true,
    climbable: false,
    blocksMovement: false,
    blocksSight: false,
  };
}

export function getStructureHeight(structure: MapFeature): number {
  if (structure.height !== undefined) return Math.max(0, structure.height);
  if (!isStructureKind(structure.kind)) return 0;
  return structureStats(structure.kind, structure.material).height;
}

export interface StructureActor extends GridPos {
  elevation?: number;
  forca?: number;
  /** Id do caixote atualmente agarrado. */
  carryingStructureId?: string | null;
}

export interface StructureTargetTile extends GridPos {
  blocked?: boolean;
  occupied?: boolean;
  occupiedByPlayer?: boolean;
  occupiedByAlly?: boolean;
  hasLineOfSight?: boolean;
  hasEnemy?: boolean;
}

/** Balcão, baú e caixote podem ser pulados/escalados como uma janela. */
export function canClimbOrVault(
  entity: StructureActor,
  structure: MapFeature,
): boolean {
  if (!entity || structure.destroyed || !isStructureKind(structure.kind)) return false;
  return structureStats(structure.kind, structure.material).climbable;
}

/** Estruturas com superfície ocupável (balcão, baú, caixote e escadaria). */
export function standOnStructure(
  entity: StructureActor,
  structure: MapFeature,
): boolean {
  if (!entity || structure.destroyed || !isStructureKind(structure.kind)) return false;
  return structureStats(structure.kind, structure.material).standable;
}

export interface StructureDamageResult {
  structure: MapFeature;
  damageApplied: number;
  destroyed: boolean;
  droppedItems: StructureItemStack[];
  damageType: string;
}

function cloneItems(items: readonly StructureItemStack[] | undefined): StructureItemStack[] {
  return (items ?? []).map((item) => ({ ...item }));
}

/**
 * RD subtrativa seguida de resiliência (÷2, mínimo 1). Ao chegar a 0 PV, a
 * estrutura é marcada como destruída e devolve os itens que estavam guardados.
 */
export function damageStructure(
  structure: MapFeature,
  rawDamage: number,
  damageType = 'IMPACT',
): StructureDamageResult {
  if (structure.destroyed) {
    return {
      structure,
      damageApplied: 0,
      destroyed: true,
      droppedItems: [],
      damageType,
    };
  }

  const incoming = Math.max(0, Math.floor(Number.isFinite(rawDamage) ? rawDamage : 0));
  const afterRd = Math.max(0, incoming - Math.max(0, structure.rd));
  const resilient = (structure.resilience ?? 0) > 0;
  const damageApplied =
    afterRd === 0 ? 0 : resilient ? Math.max(1, Math.ceil(afterRd / 2)) : afterRd;
  const hp = Math.max(0, structure.hp - damageApplied);
  const destroyed = hp === 0 && structure.hp > 0;

  return {
    structure: { ...structure, hp, destroyed },
    damageApplied,
    destroyed,
    droppedItems: destroyed ? cloneItems(structure.items) : [],
    damageType,
  };
}

export interface StructureContainer {
  capacity: number;
  items: StructureItemStack[];
}

export interface TransferItemResult {
  ok: boolean;
  transferred: number;
  from: StructureContainer;
  to: StructureContainer;
  reason?: string;
}

function cloneContainer(container: StructureContainer): StructureContainer {
  return {
    capacity: Math.max(0, Math.floor(container.capacity)),
    items: cloneItems(container.items),
  };
}

export function createStructureContainer(
  capacity: number,
  items: readonly StructureItemStack[] = [],
): StructureContainer {
  return {
    capacity: Math.max(0, Math.floor(capacity)),
    items: cloneItems(items),
  };
}

/**
 * Transfere itens entre inventários/contêineres. Cada item distinto ocupa um
 * slot; empilhar no mesmo `itemId` não gasta slot adicional.
 */
export function transferItem(
  fromInventory: StructureContainer,
  toContainer: StructureContainer,
  itemId: string,
  quantity: number,
): TransferItemResult {
  const from = cloneContainer(fromInventory);
  const to = cloneContainer(toContainer);
  const amount = Math.max(0, Math.floor(quantity));

  if (!itemId) {
    return { ok: false, transferred: 0, from, to, reason: 'Item inválido.' };
  }
  if (amount <= 0) {
    return { ok: false, transferred: 0, from, to, reason: 'Quantidade inválida.' };
  }

  const sourceStack = from.items.find((item) => item.itemId === itemId);
  const available = sourceStack?.quantity ?? 0;
  if (available <= 0) {
    return { ok: false, transferred: 0, from, to, reason: 'Item não encontrado.' };
  }

  const destinationStack = to.items.find((item) => item.itemId === itemId);
  if (!destinationStack && to.items.length >= to.capacity) {
    return { ok: false, transferred: 0, from, to, reason: 'Contêiner cheio.' };
  }

  const transferred = Math.min(amount, available);
  if (destinationStack) {
    destinationStack.quantity += transferred;
  } else {
    to.items.push({ itemId, quantity: transferred });
  }

  if (sourceStack) {
    sourceStack.quantity -= transferred;
    if (sourceStack.quantity <= 0) {
      from.items = from.items.filter((item) => item !== sourceStack);
    }
  }

  return { ok: true, transferred, from, to };
}

function tileDistance(a: GridPos, b: GridPos): number {
  return Math.max(Math.abs(a.col - b.col), Math.abs(a.row - b.row));
}

/**
 * Agarrar um caixote usa o mesmo fluxo do agarrão de inimigos, mas não causa
 * dano: exige apenas adjacência e mãos livres.
 */
export function grappleStructure(
  entity: StructureActor,
  crate: MapFeature,
): boolean {
  if (crate.destroyed || crate.kind !== 'crate') return false;
  if (entity.carryingStructureId === crate.id) return true;
  if (entity.carryingStructureId) return false;
  return tileDistance(entity, crate) === 1;
}

/** Reposiciona o caixote agarrado para um tile livre, sem dano. */
export function repositionStructure(
  entity: StructureActor,
  crate: MapFeature,
  targetTile: StructureTargetTile,
): boolean {
  if (crate.destroyed || crate.kind !== 'crate') return false;
  if (entity.carryingStructureId !== crate.id) return false;
  if (targetTile.col === crate.col && targetTile.row === crate.row) return false;
  if (targetTile.col < 0 || targetTile.row < 0) return false;
  if (targetTile.blocked || targetTile.occupied) return false;
  return true;
}

export interface StructureThrowResult {
  ok: boolean;
  reason?: string;
  distance: number;
  maxDistance: number;
  collision: boolean;
  /** Dano que o próprio caixote sofre no impacto. */
  crateDamage: number;
  /** Dano aplicado ao alvo atingido (0 para tile vazio). */
  targetDamage: number;
}

/**
 * Valida o arremesso do caixote. O caixote sempre sofre dano de impacto; se o
 * destino tem inimigo, ele também recebe o impacto correspondente.
 */
export function throwStructure(
  entity: StructureActor,
  crate: MapFeature,
  target: StructureTargetTile,
): StructureThrowResult {
  const distance = tileDistance(crate, target);
  const maxDistance = getThrowDistance(entity.forca ?? 0);
  const base: StructureThrowResult = {
    ok: false,
    distance,
    maxDistance,
    collision: Boolean(target.hasEnemy),
    crateDamage: 0,
    targetDamage: 0,
  };

  if (crate.destroyed || crate.kind !== 'crate') {
    return { ...base, reason: 'Só é possível arremessar um caixote.' };
  }
  if (entity.carryingStructureId !== crate.id) {
    return { ...base, reason: 'Agarrar o caixote antes de arremessar.' };
  }
  if (distance < 1) {
    return { ...base, reason: 'Escolha um tile diferente do caixote.' };
  }
  if (distance > maxDistance) {
    return { ...base, reason: `O arremesso alcança até ${maxDistance} espaço(s).` };
  }
  if (target.blocked) {
    return { ...base, reason: 'O tile de destino está bloqueado.' };
  }
  if (target.occupiedByPlayer) {
    return { ...base, reason: 'O tile de destino é o seu.' };
  }
  if (target.occupiedByAlly || target.occupied) {
    return { ...base, reason: 'O tile está ocupado por um aliado.' };
  }
  if (target.hasLineOfSight === false) {
    return { ...base, reason: 'Sem linha de visão para o destino.' };
  }

  const impact = Math.max(1, distance);
  return {
    ...base,
    ok: true,
    crateDamage: impact,
    targetDamage: target.hasEnemy ? impact : 0,
  };
}

export interface ElevationTile extends GridPos {
  elevation?: number;
  structure?: Pick<MapFeature, 'kind' | 'destroyed'>;
  staircase?: boolean;
}

export interface ElevationStep {
  from: number;
  to: number;
  /** Escadaria ignora a ação de Escalar/Pular e não gasta PA extra. */
  automatic: boolean;
  paCost: number;
}

/** Transição natural de altura ao caminhar por uma escadaria. */
export function resolveElevationStep(
  entity: StructureActor,
  currentTile: ElevationTile,
  nextTile: ElevationTile,
): ElevationStep {
  const currentStair =
    currentTile.staircase === true ||
    (currentTile.structure?.kind === 'staircase' && !currentTile.structure.destroyed);
  const nextStair =
    nextTile.staircase === true ||
    (nextTile.structure?.kind === 'staircase' && !nextTile.structure.destroyed);

  const stairHeight = WINDOW_HEIGHT / 2;
  const from =
    currentTile.elevation ?? (currentStair ? stairHeight : entity.elevation ?? 0);
  // Ao sair da escadaria para um tile sem altura declarada, a entidade desce
  // naturalmente ao chão; ao subir, chega ao nível intermediário da escada.
  const to =
    nextTile.elevation ??
    (nextStair ? stairHeight : currentStair ? 0 : from);
  const automatic = currentStair || nextStair;

  return {
    from,
    to,
    automatic,
    paCost: automatic ? 0 : to > from ? 1 : 0,
  };
}
