'use client';

import { useState } from 'react';

import type { EnemyTier } from '@/game/combat/types';
import type { AmniaMapData, CellType, MapCell } from '@/types/map';

const CELL_STYLES: Record<CellType, string> = {
  FLOOR: 'bg-slate-800 border-slate-700',
  OBSTACLE: 'bg-slate-500 border-slate-400',
  DIFFICULT: 'bg-amber-900/70 border-amber-500',
  HAZARD: 'bg-orange-700/70 border-orange-400',
  PLAYER_SPAWN: 'bg-sky-600 border-sky-300',
  ENEMY_SPAWN: 'bg-rose-700 border-rose-300',
};

function createCells(cols: number, rows: number): MapCell[] {
  const cells: MapCell[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      cells.push({ col, row, type: 'FLOOR' });
    }
  }
  return cells;
}

export function MapEditor({
  onPlayMap,
}: {
  onPlayMap?: (map: AmniaMapData) => void;
}) {
  const [name, setName] = useState('Arena Amnia');
  const [cols, setCols] = useState(10);
  const [rows, setRows] = useState(10);
  const [cells, setCells] = useState<MapCell[]>(() => createCells(10, 10));
  const [brush, setBrush] = useState<CellType>('OBSTACLE');
  const [enemyTier, setEnemyTier] = useState<EnemyTier>('MOOK');
  const [isPainting, setIsPainting] = useState(false);

  function resizeGrid(nextCols: number, nextRows: number) {
    const safeCols = Math.max(4, Math.min(20, nextCols));
    const safeRows = Math.max(4, Math.min(20, nextRows));
    setCols(safeCols);
    setRows(safeRows);

    setCells((prev) => {
      const mapByCoord = new Map(prev.map((c) => [`${c.col},${c.row}`, c]));
      const next: MapCell[] = [];
      for (let r = 0; r < safeRows; r++) {
        for (let c = 0; c < safeCols; c++) {
          next.push(mapByCoord.get(`${c},${r}`) ?? { col: c, row: r, type: 'FLOOR' });
        }
      }
      return next;
    });
  }

  function paintCell(col: number, row: number) {
    setCells((prev) =>
      prev.map((cell) => {
        if (brush === 'PLAYER_SPAWN' && cell.type === 'PLAYER_SPAWN') {
          return { col: cell.col, row: cell.row, type: 'FLOOR' };
        }
        if (cell.col !== col || cell.row !== row) return cell;
        return {
          col,
          row,
          type: brush,
          enemyTier: brush === 'ENEMY_SPAWN' ? enemyTier : undefined,
        };
      }),
    );
  }

  function buildPayload(): AmniaMapData {
    return {
      version: 1,
      name,
      cols,
      rows,
      cells,
    };
  }

  function downloadJson() {
    const json = JSON.stringify(buildPayload(), null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/\s+/g, '-') || 'mapa'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = JSON.parse(String(reader.result)) as AmniaMapData;
      setName(data.name);
      setCols(data.cols);
      setRows(data.rows);
      setCells(data.cells);
    };
    reader.readAsText(file);
  }

  return (
    <div
      className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-4 text-slate-100"
      onMouseUp={() => setIsPainting(false)}
      onMouseLeave={() => setIsPainting(false)}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs text-slate-400">Nome do Mapa</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400">Colunas (4–20)</label>
          <input
            type="number"
            min={4}
            max={20}
            value={cols}
            onChange={(e) => resizeGrid(Number(e.target.value), rows)}
            className="w-20 rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400">Linhas (4–20)</label>
          <input
            type="number"
            min={4}
            max={20}
            value={rows}
            onChange={(e) => resizeGrid(cols, Number(e.target.value))}
            className="w-20 rounded bg-slate-950 px-2.5 py-1.5 text-sm border border-slate-700"
          />
        </div>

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
            onChange={(e) => importJson(e.target.files?.[0])}
          />
        </label>

        {onPlayMap && (
          <button
            type="button"
            onClick={() => onPlayMap(buildPayload())}
            className="rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950"
          >
            Testar no Grid Isométrico
          </button>
        )}
      </div>

      {/* Paleta de Células */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {(
          [
            ['FLOOR', 'Piso'],
            ['OBSTACLE', 'Obstáculo'],
            ['DIFFICULT', 'Terreno Difícil'],
            ['HAZARD', 'Perigo'],
            ['PLAYER_SPAWN', 'Spawn Jogador'],
            ['ENEMY_SPAWN', 'Spawn Inimigo'],
          ] as [CellType, string][]
        ).map(([type, label]) => (
          <button
            key={type}
            type="button"
            onClick={() => setBrush(type)}
            className={`rounded px-2.5 py-1.5 font-semibold border ${
              brush === type
                ? 'border-amber-400 bg-slate-700'
                : 'border-slate-700 bg-slate-950'
            }`}
          >
            {label}
          </button>
        ))}

        {brush === 'ENEMY_SPAWN' && (
          <select
            value={enemyTier}
            onChange={(e) => setEnemyTier(e.target.value as EnemyTier)}
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
          >
            <option value="MOOK">MOOK</option>
            <option value="ROOK">ROOK</option>
            <option value="ELITE">ELITE</option>
            <option value="LENDARIO">LENDARIO</option>
          </select>
        )}
      </div>

      {/* Grid Interativo de Cells */}
      <div
        className="inline-grid gap-1 select-none"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {cells.map((cell) => (
          <button
            key={`${cell.col}-${cell.row}`}
            type="button"
            onMouseDown={() => {
              setIsPainting(true);
              paintCell(cell.col, cell.row);
            }}
            onMouseEnter={() => {
              if (isPainting) paintCell(cell.col, cell.row);
            }}
            className={`flex h-8 w-8 items-center justify-center rounded border text-[10px] font-bold ${CELL_STYLES[cell.type]}`}
            title={`(${cell.col}, ${cell.row}) ${cell.type}`}
          >
            {cell.type === 'PLAYER_SPAWN'
              ? 'J'
              : cell.type === 'ENEMY_SPAWN'
                ? cell.enemyTier?.[0]
                : cell.type === 'OBSTACLE'
                  ? '■'
                  : ''}
          </button>
        ))}
      </div>
    </div>
  );
}