'use client';

import { useMemo, useState } from 'react';

import {
  clampMapSize,
  createMapCells,
  MAP_MAX_SIZE,
  MAP_MIN_SIZE,
  normalizeAmniaMap,
} from '@/game/customMap';
import { normalizeStructureMaterial } from '@/game/structures';
import type { EnemyTier } from '@/types/combat';
import type { MapFeatureKind, WallMaterial } from '@/types/game';
import type {
  AmniaMapData,
  CellType,
  MapCell,
  MapObstacle,
  MapStructure,
} from '@/types/map';

type Brush =
  | CellType
  | 'OBSTACLE'
  | 'WALL'
  | 'DOOR'
  | 'WINDOW'
  | 'COUNTER'
  | 'CHEST'
  | 'BARREL'
  | 'CRATE'
  | 'STAIRCASE'
  | 'ERASE';

const ENEMY_TIERS: EnemyTier[] = ['MOOK', 'ROOK', 'ELITE', 'LENDARIO'];

const MATERIALS: Array<{
  id: WallMaterial;
  label: string;
  swatch: string;
  cell: string;
}> = [
  {
    id: 'madeira',
    label: 'Madeira',
    swatch: 'bg-amber-600',
    cell: 'bg-amber-800/90 border-amber-400 text-amber-100',
  },
  {
    id: 'tijolos',
    label: 'Tijolos',
    swatch: 'bg-red-500',
    cell: 'bg-red-900/90 border-red-400 text-red-100',
  },
  {
    id: 'pedra',
    label: 'Pedra',
    swatch: 'bg-indigo-400',
    cell: 'bg-indigo-900/90 border-indigo-400 text-indigo-100',
  },
  {
    id: 'ferro',
    label: 'Ferro',
    swatch: 'bg-slate-300',
    cell: 'bg-slate-600/90 border-slate-300 text-slate-50',
  },
];

const CELL_STYLES: Record<CellType, string> = {
  FLOOR: 'bg-slate-800 border-slate-700 text-slate-400',
  DIFFICULT: 'bg-amber-900/70 border-amber-500 text-amber-100',
  HAZARD: 'bg-orange-800/80 border-orange-400 text-orange-100',
  PLAYER_SPAWN: 'bg-sky-600 border-sky-300 text-sky-50',
  ENEMY_SPAWN: 'bg-rose-700 border-rose-300 text-rose-50',
};

const BRUSH_INFO: Record<Brush, string> = {
  FLOOR: 'Piso normal. Pinta por cima de terreno e remove obstáculos/estruturas do tile.',
  DIFFICULT: 'Terreno difícil: piso tingido de âmbar (visual).',
  HAZARD: 'Perigo: piso tingido de laranja (visual).',
  PLAYER_SPAWN: 'Spawn do jogador. Apenas um tile pode ter este brush.',
  ENEMY_SPAWN: 'Spawn de inimigo. O tier define a definição usada no teste.',
  OBSTACLE: 'Pilar com altura de 1 a 3 e opção de superfície escalável.',
  WALL: 'Parede destrutível do material escolhido.',
  DOOR: 'Porta destrutível; pode começar aberta ou fechada.',
  WINDOW: 'Janela destrutível; aberta permite atravessar com Escalar.',
  COUNTER: 'Balcão com metade da altura de uma janela; pode ser escalado e ocupado.',
  CHEST: 'Baú contêiner de madeira (6 slots) ou ferro (8 slots); pode ser escalado e ocupado.',
  BARREL: 'Barril de madeira com 4 slots; ao ser destruído, dropa os itens guardados.',
  CRATE: 'Caixote de madeira ocupável; pode ser agarrado, reposicionado e arremessado.',
  STAIRCASE: 'Escadaria que eleva/desce a entidade naturalmente ao caminhar.',
  ERASE: 'Limpa o tile: remove spawn, obstáculo e estrutura.',
};

function cellKey(col: number, row: number): string {
  return `${col},${row}`;
}

function brushKind(brush: Brush): MapFeatureKind | null {
  if (brush === 'WALL') return 'wall';
  if (brush === 'DOOR') return 'door';
  if (brush === 'WINDOW') return 'window';
  if (brush === 'COUNTER') return 'counter';
  if (brush === 'CHEST') return 'chest';
  if (brush === 'BARREL') return 'barrel';
  if (brush === 'CRATE') return 'crate';
  if (brush === 'STAIRCASE') return 'staircase';
  return null;
}

const FEATURE_LABELS: Record<MapFeatureKind, string> = {
  wall: 'Parede',
  door: 'Porta',
  window: 'Janela',
  counter: 'Balcão',
  chest: 'Baú',
  barrel: 'Barril',
  crate: 'Caixote',
  staircase: 'Escadaria',
};

const FEATURE_SYMBOLS: Record<MapFeatureKind, string> = {
  wall: '▮',
  door: '▯',
  window: '▫',
  counter: '▬',
  chest: '▣',
  barrel: '◉',
  crate: '▦',
  staircase: '≋',
};

function paintCells(
  cells: MapCell[],
  col: number,
  row: number,
  brush: Brush,
  enemyTier: EnemyTier,
): MapCell[] {
  const next: MapCell[] = cells.map((cell): MapCell => {
    if (cell.col !== col || cell.row !== row) return cell;
    if (brush === 'PLAYER_SPAWN' || brush === 'ENEMY_SPAWN') {
      return {
        col,
        row,
        type: brush,
        enemyTier: brush === 'ENEMY_SPAWN' ? enemyTier : undefined,
      };
    }
    if (brush === 'FLOOR' || brush === 'DIFFICULT' || brush === 'HAZARD') {
      return { col, row, type: brush };
    }
    // Obstáculos, estruturas e borracha limpam qualquer spawn do tile.
    return { col, row, type: 'FLOOR' };
  });

  if (brush !== 'PLAYER_SPAWN') return next;
  return next.map((cell): MapCell =>
    cell.type === 'PLAYER_SPAWN' && (cell.col !== col || cell.row !== row)
      ? { col: cell.col, row: cell.row, type: 'FLOOR' }
      : cell,
  );
}

function describeCell(
  cell: MapCell,
  obstacle: MapObstacle | undefined,
  feature: MapStructure | undefined,
): { className: string; label: string; title: string } {
  const coord = `(${cell.col}, ${cell.row})`;

  if (feature) {
    const material = MATERIALS.find((entry) => entry.id === feature.material);
    const kindLabel = FEATURE_LABELS[feature.kind];
    const openLabel =
      feature.kind === 'door' || feature.kind === 'window'
        ? feature.open
          ? ' · aberta'
          : ' · fechada'
        : '';
    const slotsLabel =
      feature.kind === 'chest' || feature.kind === 'barrel'
        ? ` · ${feature.items?.length ?? 0}/${feature.kind === 'chest' ? (feature.material === 'ferro' ? 8 : 6) : 4} slots`
        : '';
    return {
      className: material?.cell ?? 'bg-slate-700 border-slate-400 text-slate-100',
      label: FEATURE_SYMBOLS[feature.kind],
      title: `${coord} ${kindLabel} de ${material?.label ?? feature.material}${openLabel}${slotsLabel}`,
    };
  }

  if (obstacle) {
    return {
      className: obstacle.climbable
        ? 'bg-emerald-800 border-emerald-400 text-emerald-50'
        : 'bg-slate-500 border-slate-300 text-slate-950',
      label: `■${obstacle.height}`,
      title: `${coord} Obstáculo h${obstacle.height}${
        obstacle.climbable ? ' · escalável' : ' · não escalável'
      }`,
    };
  }

  const terrainLabel: Record<CellType, string> = {
    FLOOR: 'Piso',
    DIFFICULT: 'Terreno difícil',
    HAZARD: 'Perigo',
    PLAYER_SPAWN: 'Spawn do jogador',
    ENEMY_SPAWN: 'Spawn de inimigo',
  };
  const label =
    cell.type === 'PLAYER_SPAWN'
      ? 'J'
      : cell.type === 'ENEMY_SPAWN'
        ? (cell.enemyTier ?? 'MOOK').slice(0, 1)
        : cell.type === 'DIFFICULT'
          ? '~'
          : cell.type === 'HAZARD'
            ? '!'
            : '';
  const tierLabel =
    cell.type === 'ENEMY_SPAWN' ? ` · ${cell.enemyTier ?? 'MOOK'}` : '';

  return {
    className: CELL_STYLES[cell.type],
    label,
    title: `${coord} ${terrainLabel[cell.type]}${tierLabel}`,
  };
}

/** Editor de mapas exclusivo de desenvolvimento. */
export function MapEditor({
  onPlayMap,
}: {
  onPlayMap?: (map: AmniaMapData) => void;
}) {
  const [name, setName] = useState('Mapa Customizado');
  const [cols, setCols] = useState(10);
  const [rows, setRows] = useState(10);
  const [cells, setCells] = useState<MapCell[]>(() => createMapCells(10, 10));
  const [obstacles, setObstacles] = useState<MapObstacle[]>([]);
  const [features, setFeatures] = useState<MapStructure[]>([]);
  const [brush, setBrush] = useState<Brush>('OBSTACLE');
  const [enemyTier, setEnemyTier] = useState<EnemyTier>('MOOK');
  const [obstacleHeight, setObstacleHeight] = useState(1);
  const [obstacleClimbable, setObstacleClimbable] = useState(true);
  const [wallMaterial, setWallMaterial] = useState<WallMaterial>('madeira');
  const [structureOpen, setStructureOpen] = useState(false);
  const [isPainting, setIsPainting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const obstacleByKey = useMemo(
    () => new Map(obstacles.map((entry) => [cellKey(entry.col, entry.row), entry])),
    [obstacles],
  );
  const featureByKey = useMemo(
    () => new Map(features.map((entry) => [cellKey(entry.col, entry.row), entry])),
    [features],
  );

  const playerSpawns = cells.filter((cell) => cell.type === 'PLAYER_SPAWN').length;
  const enemySpawns = cells.filter((cell) => cell.type === 'ENEMY_SPAWN').length;
  const warnings: string[] = [];
  if (playerSpawns === 0) {
    warnings.push('Sem spawn do jogador: o teste usará um tile livre.');
  }
  if (enemySpawns === 0) {
    warnings.push('Sem spawn de inimigo: o mapa será testado sem inimigos.');
  }
  if (playerSpawns > 1) {
    warnings.push('Mais de um spawn do jogador: o primeiro será usado.');
  }
  if (obstacles.some((entry) => featureByKey.has(cellKey(entry.col, entry.row)))) {
    warnings.push('Há obstáculo e estrutura no mesmo tile.');
  }

  function paintCell(col: number, row: number) {
    setCells((prev) => paintCells(prev, col, row, brush, enemyTier));

    setObstacles((prev) => {
      const without = prev.filter(
        (entry) => entry.col !== col || entry.row !== row,
      );
      if (brush !== 'OBSTACLE') return without;
      return [...without, { col, row, height: obstacleHeight, climbable: obstacleClimbable }];
    });

    setFeatures((prev) => {
      const without = prev.filter(
        (entry) => entry.col !== col || entry.row !== row,
      );
      const kind = brushKind(brush);
      if (!kind) return without;
      const material = normalizeStructureMaterial(kind, wallMaterial);
      const capacity =
        kind === 'chest' ? (material === 'ferro' ? 8 : 6) : kind === 'barrel' ? 4 : 0;
      return [
        ...without,
        {
          id: `feature-${col}-${row}`,
          col,
          row,
          kind,
          material,
          open: kind === 'door' || kind === 'window' ? structureOpen : false,
          ...(capacity > 0 ? { capacity, items: [] } : {}),
        },
      ];
    });
  }

  function resizeGrid(nextCols: number, nextRows: number) {
    const safeCols = clampMapSize(nextCols);
    const safeRows = clampMapSize(nextRows);
    setCols(safeCols);
    setRows(safeRows);

    setCells((prev) => {
      const byKey = new Map(
        prev.map((cell) => [cellKey(cell.col, cell.row), cell]),
      );
      return createMapCells(safeCols, safeRows).map(
        (cell) => byKey.get(cellKey(cell.col, cell.row)) ?? cell,
      );
    });
    setObstacles((prev) =>
      prev.filter((entry) => entry.col < safeCols && entry.row < safeRows),
    );
    setFeatures((prev) =>
      prev.filter((entry) => entry.col < safeCols && entry.row < safeRows),
    );
  }

  function resetMap() {
    setCells(createMapCells(cols, rows));
    setObstacles([]);
    setFeatures([]);
  }

  function buildPayload(): AmniaMapData {
    return {
      version: 1,
      name,
      cols,
      rows,
      cells,
      obstacles,
      features,
    };
  }

  function downloadJson() {
    const json = JSON.stringify(buildPayload(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'mapa'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const normalized = normalizeAmniaMap(JSON.parse(String(reader.result)));
        if (!normalized) throw new Error('Formato inválido');
        setName(normalized.name);
        setCols(normalized.cols);
        setRows(normalized.rows);
        setCells(normalized.cells);
        setObstacles(normalized.obstacles ?? []);
        setFeatures(normalized.features ?? []);
        setImportError(null);
      } catch {
        setImportError('Não foi possível ler este arquivo como um mapa Amnia.');
      }
    };
    reader.onerror = () =>
      setImportError('Falha ao ler o arquivo selecionado.');
    reader.readAsText(file);
  }

  return (
    <div
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100"
      onMouseUp={() => setIsPainting(false)}
      onMouseLeave={() => setIsPainting(false)}
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="block text-[10px] uppercase tracking-widest text-slate-400">
            Nome do mapa
          </span>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </label>
        <label className="block">
          <span className="block text-[10px] uppercase tracking-widest text-slate-400">
            Colunas ({MAP_MIN_SIZE}–{MAP_MAX_SIZE})
          </span>
          <input
            type="number"
            min={MAP_MIN_SIZE}
            max={MAP_MAX_SIZE}
            value={cols}
            onChange={(event) => resizeGrid(Number(event.target.value), rows)}
            className="mt-1 w-20 rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </label>
        <label className="block">
          <span className="block text-[10px] uppercase tracking-widest text-slate-400">
            Linhas ({MAP_MIN_SIZE}–{MAP_MAX_SIZE})
          </span>
          <input
            type="number"
            min={MAP_MIN_SIZE}
            max={MAP_MAX_SIZE}
            value={rows}
            onChange={(event) => resizeGrid(cols, Number(event.target.value))}
            className="mt-1 w-20 rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </label>

        <button
          type="button"
          onClick={resetMap}
          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500"
        >
          Limpar tiles
        </button>
        <button
          type="button"
          onClick={downloadJson}
          className="rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950"
        >
          Salvar .json
        </button>
        <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold hover:bg-slate-700">
          Carregar .json
          <input
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => importJson(event.target.files?.[0])}
          />
        </label>

        {onPlayMap && (
          <button
            type="button"
            onClick={() => onPlayMap(buildPayload())}
            className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            Testar no Grid Isométrico
          </button>
        )}
      </div>

      {importError && (
        <p className="rounded border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200">
          {importError}
        </p>
      )}

      <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="mr-1 text-[10px] uppercase tracking-widest text-slate-500">
            Terreno e spawns
          </span>
          {(
            [
              ['FLOOR', 'Piso'],
              ['DIFFICULT', 'Difícil'],
              ['HAZARD', 'Perigo'],
              ['PLAYER_SPAWN', 'Spawn Jogador'],
              ['ENEMY_SPAWN', 'Spawn Inimigo'],
            ] as [Brush, string][]
          ).map(([type, label]) => (
            <BrushButton
              key={type}
              active={brush === type}
              onClick={() => setBrush(type)}
              label={label}
            />
          ))}
          <BrushButton
            active={brush === 'ERASE'}
            onClick={() => setBrush('ERASE')}
            label="Borracha"
          />
          <label className="ml-2 flex items-center gap-1 text-slate-300">
            Tier do inimigo
            <select
              value={enemyTier}
              onChange={(event) => {
                setEnemyTier(event.target.value as EnemyTier);
                setBrush('ENEMY_SPAWN');
              }}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1"
            >
              {ENEMY_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-3 text-xs">
          <span className="text-[10px] uppercase tracking-widest text-slate-500">
            Obstáculo
          </span>
          <BrushButton
            active={brush === 'OBSTACLE'}
            onClick={() => setBrush('OBSTACLE')}
            label="Pilar"
          />
          <label className="flex items-center gap-1 text-slate-300">
            Altura
            <select
              value={obstacleHeight}
              onChange={(event) => setObstacleHeight(Number(event.target.value))}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1"
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </label>
          <label className="flex items-center gap-1 text-slate-300">
            <input
              type="checkbox"
              checked={obstacleClimbable}
              onChange={(event) => setObstacleClimbable(event.target.checked)}
            />
            Escalável
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-3 text-xs">
          <span className="text-[10px] uppercase tracking-widest text-slate-500">
            Estruturas
          </span>
          {MATERIALS.map((material) => (
            <button
              key={material.id}
              type="button"
              onClick={() => setWallMaterial(material.id)}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1.5 font-semibold border ${
                wallMaterial === material.id
                  ? 'border-amber-400 bg-slate-700'
                  : 'border-slate-700 bg-slate-950'
              }`}
            >
              <span className={`h-3 w-3 rounded-sm ${material.swatch}`} />
              {material.label}
            </button>
          ))}
          {(
            [
              ['WALL', 'Parede'],
              ['DOOR', 'Porta'],
              ['WINDOW', 'Janela'],
              ['COUNTER', 'Balcão'],
              ['CHEST', 'Baú'],
              ['BARREL', 'Barril'],
              ['CRATE', 'Caixote'],
              ['STAIRCASE', 'Escadaria'],
            ] as [Brush, string][]
          ).map(([type, label]) => (
            <BrushButton
              key={type}
              active={brush === type}
              onClick={() => setBrush(type)}
              label={label}
            />
          ))}
          <label className="flex items-center gap-1 text-slate-300">
            <input
              type="checkbox"
              checked={structureOpen}
              onChange={(event) => setStructureOpen(event.target.checked)}
            />
            Começa aberta
          </label>
        </div>

        <p className="text-[11px] leading-relaxed text-slate-400">
          {BRUSH_INFO[brush]}
        </p>
      </div>

      <div
        className="inline-grid select-none gap-0.5"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => {
          const key = cellKey(cell.col, cell.row);
          const visual = describeCell(
            cell,
            obstacleByKey.get(key),
            featureByKey.get(key),
          );
          return (
            <button
              key={key}
              type="button"
              onMouseDown={(event) => {
                if (event.button !== 0) return;
                setIsPainting(true);
                paintCell(cell.col, cell.row);
              }}
              onMouseEnter={() => {
                if (isPainting) paintCell(cell.col, cell.row);
              }}
              className={`flex h-8 w-8 items-center justify-center rounded border text-[9px] font-bold leading-none ${visual.className}`}
              title={visual.title}
            >
              {visual.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 text-[11px] text-slate-400">
        <span>{cols}x{rows} tiles</span>
        <span>{playerSpawns}/1 spawn do jogador</span>
        <span>{enemySpawns} spawn(s) de inimigo</span>
        <span>{obstacles.length} obstáculo(s)</span>
        <span>{features.length} estrutura(s)</span>
      </div>

      {warnings.length > 0 && (
        <ul className="space-y-1 text-[11px] text-amber-200">
          {warnings.map((warning) => (
            <li key={warning}>• {warning}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BrushButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded px-2.5 py-1.5 font-semibold border ${
        active ? 'border-amber-400 bg-slate-700' : 'border-slate-700 bg-slate-950'
      }`}
    >
      {label}
    </button>
  );
}
