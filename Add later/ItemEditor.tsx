'use client';

import { useState } from 'react';

import type { DamageType } from '@/game/combat/types';
import {
  DEFAULT_ITEM_POOL,
  type ItemCategory,
  type ItemDef,
  type ItemRarity,
} from '@/types/items';

export function ItemEditor({
  items,
  onChangeItems,
}: {
  items?: ItemDef[];
  onChangeItems?: (next: ItemDef[]) => void;
}) {
  const [localPool, setLocalPool] = useState<ItemDef[]>(DEFAULT_ITEM_POOL);
  const pool = items ?? localPool;

  function commitPool(next: ItemDef[]) {
    if (onChangeItems) onChangeItems(next);
    else setLocalPool(next);
  }

  const [selectedId, setSelectedId] = useState<string>(pool[0]?.id ?? '');
  const current = pool.find((i) => i.id === selectedId) ?? pool[0];

  function createNewItem() {
    const id = `item-${Math.random().toString(36).slice(2, 7)}`;
    const nextItem: ItemDef = {
      id,
      name: 'Novo Item',
      category: 'ARMA',
      rarity: 'COMUM',
      valueGold: 20,
      description: '',
      stats: { baseDamage: 2, damageType: 'CORTANTE', range: 1 },
    };
    commitPool([...pool, nextItem]);
    setSelectedId(id);
  }

  function updateCurrent(patch: Partial<ItemDef>) {
    if (!current) return;
    commitPool(pool.map((i) => (i.id === current.id ? { ...i, ...patch } : i)));
  }

  function removeCurrent() {
    if (!current) return;
    const filtered = pool.filter((i) => i.id !== current.id);
    commitPool(filtered);
    setSelectedId(filtered[0]?.id ?? '');
  }

  function downloadPoolJson() {
    const blob = new Blob([JSON.stringify(pool, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'items-pool.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function importPoolJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = JSON.parse(String(reader.result)) as ItemDef[];
      commitPool(parsed);
      setSelectedId(parsed[0]?.id ?? '');
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-amber-300">Editor de Pool de Itens</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={createNewItem}
            className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
          >
            + Novo Item
          </button>
          <button
            type="button"
            onClick={downloadPoolJson}
            className="rounded bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
          >
            Salvar Pool (.json)
          </button>
          <label className="cursor-pointer rounded bg-slate-800 px-3 py-1.5 text-xs font-semibold">
            Carregar .json
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => importPoolJson(e.target.files?.[0])}
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-[240px_1fr]">
        {/* Lista do Pool */}
        <div className="max-h-72 space-y-1.5 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950 p-2">
          {pool.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`w-full rounded px-2.5 py-1.5 text-left text-xs ${
                current?.id === item.id
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-500/50'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="font-semibold">{item.name}</div>
              <div className="text-[10px] text-slate-400">
                {item.category} • {item.rarity} • {item.valueGold}g
              </div>
            </button>
          ))}
        </div>

        {/* Formulário do Item */}
        {current && (
          <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950 p-4 text-xs">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div>
                <label className="block text-slate-400">Nome</label>
                <input
                  value={current.name}
                  onChange={(e) => updateCurrent({ name: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-slate-400">Categoria</label>
                <select
                  value={current.category}
                  onChange={(e) =>
                    updateCurrent({ category: e.target.value as ItemCategory })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                >
                  <option value="ARMA">Arma</option>
                  <option value="ARMADURA">Armadura</option>
                  <option value="CONSUMIVEL">Consumível</option>
                  <option value="TESOURO">Tesouro</option>
                  <option value="RELICARIO">Relicário</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400">Raridade</label>
                <select
                  value={current.rarity}
                  onChange={(e) =>
                    updateCurrent({ rarity: e.target.value as ItemRarity })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                >
                  <option value="COMUM">Comum</option>
                  <option value="RARO">Raro</option>
                  <option value="EPICO">Épico</option>
                  <option value="LENDARIO">Lendário</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <label>
                Dano Base:
                <input
                  type="number"
                  value={current.stats.baseDamage ?? 0}
                  onChange={(e) =>
                    updateCurrent({
                      stats: { ...current.stats, baseDamage: Number(e.target.value) },
                    })
                  }
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                />
              </label>
              <label>
                Tipo Dano:
                <select
                  value={current.stats.damageType ?? 'CORTANTE'}
                  onChange={(e) =>
                    updateCurrent({
                      stats: {
                        ...current.stats,
                        damageType: e.target.value as DamageType,
                      },
                    })
                  }
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                >
                  <option value="CORTANTE">Cortante</option>
                  <option value="PERFURANTE">Perfurante</option>
                  <option value="CONTUNDENTE">Contundente</option>
                  <option value="MAGICO">Mágico</option>
                </select>
              </label>
              <label>
                +Defesa (d6):
                <input
                  type="number"
                  value={current.stats.bonusDefenseDice ?? 0}
                  onChange={(e) =>
                    updateCurrent({
                      stats: {
                        ...current.stats,
                        bonusDefenseDice: Number(e.target.value),
                      },
                    })
                  }
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                />
              </label>
              <label>
                Valor (Ouro):
                <input
                  type="number"
                  value={current.valueGold}
                  onChange={(e) =>
                    updateCurrent({ valueGold: Number(e.target.value) })
                  }
                  className="mt-0.5 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(current.stats.grantResilience)}
                  onChange={(e) =>
                    updateCurrent({
                      stats: {
                        ...current.stats,
                        grantResilience: e.target.checked,
                      },
                    })
                  }
                />
                Concede Resilience quando equipado
              </label>
              <button
                type="button"
                onClick={removeCurrent}
                className="rounded bg-rose-900/60 px-2.5 py-1 text-rose-200 hover:bg-rose-800"
              >
                Excluir Item
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}