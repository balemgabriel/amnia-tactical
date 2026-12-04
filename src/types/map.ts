import type { EnemyTier } from '@/types/combat';
import type {
  MapFeatureKind,
  StructureItemStack,
  WallMaterial,
} from '@/types/game';

/** Terreno de uma célula. Obstáculos e estruturas ficam em listas próprias. */
export type CellType =
  | 'FLOOR'
  | 'DIFFICULT'
  | 'HAZARD'
  | 'PLAYER_SPAWN'
  | 'ENEMY_SPAWN';

export interface MapCell {
  col: number;
  row: number;
  type: CellType;
  /** Tier usado quando `type === 'ENEMY_SPAWN'`. */
  enemyTier?: EnemyTier;
}

/** Pilar/obstáculo com altura e superfície escalável. */
export interface MapObstacle {
  col: number;
  row: number;
  height: number;
  climbable: boolean;
}

/** Parede, porta, janela ou estrutura interativa destrutível do mapa. */
export interface MapStructure {
  id: string;
  col: number;
  row: number;
  kind: MapFeatureKind;
  material: WallMaterial;
  /** Portas/janelas podem começar abertas; paredes ignoram este campo. */
  open?: boolean;
  /** Altura efetiva em unidades do grid (janela = 2, balcão/baú = 1). */
  height?: number;
  /** Ativa a mecânica de resiliência (dano final ÷2, mínimo 1). */
  resilience?: number;
  /** Slots de contêiner (baú/barril). */
  capacity?: number;
  /** Itens guardados no contêiner. */
  items?: StructureItemStack[];
}

/**
 * Formato exportado pelo Editor de Mapas. `cells` sempre cobre o grid inteiro;
 * `obstacles` e `features` são opcionais para aceitar arquivos antigos.
 */
export interface AmniaMapData {
  version: 1;
  name: string;
  cols: number;
  rows: number;
  cells: MapCell[];
  obstacles?: MapObstacle[];
  features?: MapStructure[];
}
