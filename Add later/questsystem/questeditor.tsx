'use client';

import { useState } from 'react';

import {
  generateRoguelikeQuest,
  type QuestDef,
  type QuestObjective,
  type QuestObjectiveType,
} from '@/game/quests/questSystem';
import { DEFAULT_ITEM_POOL, type ItemDef } from '@/types/items';
import type { AmniaMapData } from '@/types/map';

export function QuestEditor({
  itemPool = DEFAULT_ITEM_POOL,
  onPlayQuest,
}: {
  itemPool?: ItemDef[];
  onPlayQuest?: (quest: QuestDef) => void;
}) {
  const [floor, setFloor] = useState(1);
  const [seedInput, setSeedInput] = useState('');
  const [quest, setQuest] = useState<QuestDef>(() =>
    generateRoguelikeQuest({ floorLevel: 1, seed: 1024, itemPool }),
  );

  function handleGenerateRandom() {
    const parsedSeed = seedInput.trim() ? Number(seedInput) : undefined;
    const generated = generateRoguelikeQuest({
      floorLevel: floor,
      seed: parsedSeed,
      itemPool,
    });
    setQuest(generated);
  }

  function addObjective() {
    const next: QuestObjective = {
      id: `obj-${Math.random().toString(36).slice(2, 6)}`,
      type: 'ELIMINAR_TODOS',
      description: 'Novo objetivo',
      targetCount: 1,
      optional: false,
    };
    setQuest((prev) => ({
      ...prev,
      isProcedural: false,
      objectives: [...prev.objectives, next],
    }));
  }

  function updateObjective(id: string, patch: Partial<QuestObjective>) {
    setQuest((prev) => ({
      ...prev,
      objectives: prev.objectives.map((o) =>
        o.id === id ? { ...o, ...patch } : o,
      ),
    }));
  }

  function attachMapJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const mapData = JSON.parse(String(reader.result)) as AmniaMapData;
      setQuest((prev) => ({ ...prev, isProcedural: false, mapData }));
    };
    reader.readAsText(file);
  }

  function downloadQuestJson() {
    const blob = new Blob([JSON.stringify(quest, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${quest.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100">
      {/* Barra Roguelike + Ações */}
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-lg border border-purple-500/30 bg-purple-950/20 p-3">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label className="block text-[11px] text-purple-200">
              Andar Roguelike
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={floor}
              onChange={(e) => setFloor(Number(e.target.value))}
              className="w-20 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-purple-200">
              Seed (opcional)
            </label>
            <input
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="Aleatória"
              className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={handleGenerateRandom}
            className="rounded-lg bg-purple-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-purple-400"
          >
            🎲 Gerar Quest Roguelike
          </button>
        </div>

        <div className="flex gap-2">
          <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700">
            Vincular Mapa (.json)
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => attachMapJson(e.target.files?.[0])}
            />
          </label>
          <button
            type="button"
            onClick={downloadQuestJson}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
          >
            Salvar Quest (.json)
          </button>
          {onPlayQuest && (
            <button
              type="button"
              onClick={() => onPlayQuest(quest)}
              className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              Jogar Quest
            </button>
          )}
        </div>
      </div>

      {/* Informações da Quest */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label className="block text-xs text-slate-400">Título da Quest</label>
          <input
            value={quest.title}
            onChange={(e) => setQuest({ ...quest, title: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400">Descrição</label>
          <input
            value={quest.description}
            onChange={(e) => setQuest({ ...quest, description: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          />
        </div>
      </div>

      {quest.affix && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
          <strong>Afijo Roguelike ({quest.affix.name}):</strong>{' '}
          {quest.affix.description}
        </div>
      )}

      {/* Objetivos */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-sky-300">Objetivos</h3>
          <button
            type="button"
            onClick={addObjective}
            className="rounded bg-sky-500 px-2.5 py-1 text-xs font-bold text-slate-950"
          >
            + Objetivo
          </button>
        </div>
        {quest.objectives.map((obj) => (
          <div
            key={obj.id}
            className="flex flex-wrap items-center gap-2 rounded border border-slate-800 bg-slate-950 p-2.5 text-xs"
          >
            <select
              value={obj.type}
              onChange={(e) =>
                updateObjective(obj.id, {
                  type: e.target.value as QuestObjectiveType,
                })
              }
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
            >
              <option value="ELIMINAR_TODOS">Eliminar Todos</option>
              <option value="ELIMINAR_CHEFE">Eliminar Chefe</option>
              <option value="SOBREVIVER_TURNOS">Sobreviver X Turnos</option>
              <option value="COLETAR_RELIQUIA">Coletar Relíquia</option>
              <option value="FURTAR_ITEM">Furtar Item (Pickpocket)</option>
            </select>
            <input
              value={obj.description}
              onChange={(e) =>
                updateObjective(obj.id, { description: e.target.value })
              }
              className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1"
            />
            <label className="flex items-center gap-1">
              Meta:
              <input
                type="number"
                min={1}
                value={obj.targetCount}
                onChange={(e) =>
                  updateObjective(obj.id, { targetCount: Number(e.target.value) })
                }
                className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-1"
              />
            </label>
            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={Boolean(obj.optional)}
                onChange={(e) =>
                  updateObjective(obj.id, { optional: e.target.checked })
                }
              />
              Opcional
            </label>
          </div>
        ))}
      </section>

      {/* Preview do Mapa Gerado */}
      <section className="space-y-2">
        <div className="flex justify-between text-xs text-slate-400">
          <span>
            Mapa vinculado: <strong className="text-slate-200">{quest.mapData.name}</strong> (
            {quest.mapData.cols}x{quest.mapData.rows})
          </span>
          <span>
            Recompensa: {quest.rewards.gold} Ouro • {quest.rewards.xp} XP
          </span>
        </div>

        <div
          className="inline-grid gap-0.5 rounded border border-slate-800 bg-slate-950 p-2"
          style={{
            gridTemplateColumns: `repeat(${quest.mapData.cols}, minmax(0, 1fr))`,
          }}
        >
          {quest.mapData.cells.map((cell) => (
            <div
              key={`${cell.col}-${cell.row}`}
              title={`(${cell.col},${cell.row}) ${cell.type}`}
              className={`flex h-5 w-5 items-center justify-center rounded-sm text-[9px] font-bold ${
                cell.type === 'PLAYER_SPAWN'
                  ? 'bg-sky-500 text-slate-950'
                  : cell.type === 'ENEMY_SPAWN'
                    ? 'bg-rose-600 text-white'
                    : cell.type === 'OBSTACLE'
                      ? 'bg-slate-500'
                      : cell.type === 'HAZARD'
                        ? 'bg-orange-600/80'
                        : cell.type === 'DIFFICULT'
                          ? 'bg-amber-800/80'
                          : 'bg-slate-800'
              }`}
            >
              {cell.type === 'PLAYER_SPAWN'
                ? 'J'
                : cell.type === 'ENEMY_SPAWN'
                  ? cell.enemyTier?.[0]
                  : ''}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}