'use client';

import type { EnemyLootEntry, ItemDef } from '@/types/items';

export function EnemyLootSection({
  itemPool,
  lootPool,
  onChangeLoot,
}: {
  itemPool: ItemDef[];
  lootPool: EnemyLootEntry[];
  onChangeLoot: (next: EnemyLootEntry[]) => void;
}) {
  function addLootEntry() {
    if (itemPool.length === 0) return;
    const entry: EnemyLootEntry = {
      id: `loot-${Math.random().toString(36).slice(2, 7)}`,
      itemId: itemPool[0].id,
      quantity: 1,
      dropChancePercent: 100,
      stealable: true,
      pickpocketDifficulty: 1,
      isEquipped: false,
    };
    onChangeLoot([...lootPool, entry]);
  }

  function updateEntry(id: string, patch: Partial<EnemyLootEntry>) {
    onChangeLoot(lootPool.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  }

  function removeEntry(id: string) {
    onChangeLoot(lootPool.filter((e) => e.id !== id));
  }

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-emerald-300">
          Equipamento &amp; Pool de Loot (Corpo / Pickpocket)
        </h3>
        <button
          type="button"
          onClick={addLootEntry}
          className="rounded bg-emerald-500 px-2.5 py-1 text-xs font-bold text-slate-950"
        >
          + Adicionar Item ao Inimigo
        </button>
      </div>

      <div className="space-y-2">
        {lootPool.map((entry) => (
          <div
            key={entry.id}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
          >
            <select
              value={entry.itemId}
              onChange={(e) => updateEntry(entry.id, { itemId: e.target.value })}
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
            >
              {itemPool.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.category})
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1">
              Qtd:
              <input
                type="number"
                min={1}
                value={entry.quantity}
                onChange={(e) =>
                  updateEntry(entry.id, { quantity: Number(e.target.value) })
                }
                className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-1"
              />
            </label>

            <label className="flex items-center gap-1">
              Drop %:
              <input
                type="number"
                min={1}
                max={100}
                value={entry.dropChancePercent}
                onChange={(e) =>
                  updateEntry(entry.id, {
                    dropChancePercent: Number(e.target.value),
                  })
                }
                className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1"
              />
            </label>

            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={entry.isEquipped}
                onChange={(e) =>
                  updateEntry(entry.id, { isEquipped: e.target.checked })
                }
              />
              Equipado
            </label>

            <label className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={entry.stealable}
                onChange={(e) =>
                  updateEntry(entry.id, { stealable: e.target.checked })
                }
              />
              Roubável (Dif:
              <input
                type="number"
                min={0}
                max={5}
                disabled={!entry.stealable}
                value={entry.pickpocketDifficulty}
                onChange={(e) =>
                  updateEntry(entry.id, {
                    pickpocketDifficulty: Number(e.target.value),
                  })
                }
                className="w-10 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 disabled:opacity-40"
              />
              )
            </label>

            <button
              type="button"
              onClick={() => removeEntry(entry.id)}
              className="ml-auto rounded bg-rose-900/60 px-2 py-1 text-rose-200"
            >
              Remover
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}