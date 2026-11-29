'use client';

import { useMemo, useState } from 'react';

import {
  SHOP_CATEGORIES,
  SHOP_ITEMS,
  isEquippable,
  isQualityItem,
} from '@/data/shop';
import { getPurchasePrice } from '@/game/equipmentShop';
import { useShop } from '@/state/shopStore';
import { MAX_COMPANIONS } from '@/types/shop';
import type { ShopCategory, ShopQuality } from '@/types/shop';

interface EquipmentShopPanelProps {
  onClose: () => void;
  onEnterArena: () => void;
}

const QUALITIES: { id: ShopQuality; label: string }[] = [
  { id: 'comum', label: 'Comum' },
  { id: 'boa', label: 'Boa +1' },
  { id: 'obra-prima', label: 'Obra-prima +2' },
  { id: 'lendaria', label: 'Lendária +3' },
];

/** Loja da wiki, aberta antes da arena de teste. Toda compra debita zigs. */
export function EquipmentShopPanel({ onClose, onEnterArena }: EquipmentShopPanelProps) {
  const shop = useShop();
  const [category, setCategory] = useState<ShopCategory | 'all'>('all');
  const [quality, setQuality] = useState<ShopQuality>('comum');
  const [message, setMessage] = useState('');

  const items = useMemo(
    () =>
      category === 'all'
        ? SHOP_ITEMS
        : SHOP_ITEMS.filter((item) => item.category === category),
    [category],
  );

  function run(action: () => { ok: boolean; message: string }) {
    const result = action();
    setMessage(result.message);
  }

  return (
    <div className="mt-4 flex max-h-[68vh] min-h-0 flex-col text-left">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-xl text-amber-200">Loja de equipamentos</h2>
          <p className="text-[11px] text-slate-400">
            Preços da wiki em zigs · qualidade altera o bônus principal
          </p>
        </div>
        <div className="rounded-lg border border-amber-500/40 bg-amber-400/10 px-3 py-1.5">
          <span className="text-[11px] uppercase tracking-widest text-amber-300/80">
            Saldo
          </span>
          <span className="ml-2 font-display text-lg text-amber-200">
            {shop.state.zigs} zigs
          </span>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {SHOP_CATEGORIES.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => setCategory(entry.id)}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition ${
              category === entry.id
                ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                : 'border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {category !== 'consumable' && category !== 'ally' && category !== 'pet' && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-slate-500">Qualidade da compra:</span>
          {QUALITIES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              disabled={!isQualityItem(
                SHOP_ITEMS.find((item) => item.category === category) ?? SHOP_ITEMS[0],
              )}
              onClick={() => setQuality(entry.id)}
              className={`rounded border px-2 py-0.5 text-[11px] ${
                quality === entry.id
                  ? 'border-amber-400 text-amber-200'
                  : 'border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              {entry.label}
            </button>
          ))}
        </div>
      )}

      <p aria-live="polite" className="mt-2 min-h-[1.2rem] text-[11px] text-amber-300">
        {message}
      </p>

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {items.map((item) => {
          const purchase = shop.state.purchases[item.id];
          const owned = purchase?.quantity ?? 0;
          const equipped = shop.state.equipped.includes(item.id);
          const price = getPurchasePrice(item, quality);
          const unavailable = item.available === false;
          const isAlly = item.category === 'ally';
          const atCompanionLimit = shop.state.companions.length >= MAX_COMPANIONS;
          return (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-lg border px-3 py-2 ${
                unavailable
                  ? 'border-slate-900 bg-slate-950/40 opacity-60'
                  : 'border-slate-800 bg-slate-950/70'
              }`}
            >
              <span aria-hidden="true" className="mt-0.5 text-lg">
                {item.category === 'consumable'
                  ? '🧪'
                  : isAlly
                    ? '🤝'
                    : item.category === 'pet'
                      ? '🐾'
                      : item.category === 'armor'
                        ? '🛡'
                        : '⚔'}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-display text-sm text-slate-100">{item.name}</span>
                  <span className="text-[11px] text-amber-300">{price}zg</span>
                  {owned > 0 && (
                    <span className="text-[11px] text-emerald-300">
                      {item.stackable ? `x${owned}` : equipped ? 'equipado' : 'na bolsa'}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
                  {item.description}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  disabled={
                    unavailable ||
                    shop.state.zigs < price ||
                    (!item.stackable && owned > 0) ||
                    (isAlly && (atCompanionLimit || owned > 0))
                  }
                  onClick={() => run(() => shop.buy(item.id, quality))}
                  className="rounded border border-amber-500/50 px-2 py-1 text-[11px] font-semibold text-amber-200 hover:border-amber-300 disabled:cursor-not-allowed disabled:border-slate-800 disabled:text-slate-600"
                >
                  {unavailable ? 'Em breve' : isAlly ? 'Contratar' : 'Comprar'}
                </button>
                {isEquippable(item) && owned > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      run(() => (equipped ? shop.unequip(item.id) : shop.equip(item.id)))
                    }
                    className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-500"
                  >
                    {equipped ? 'Guardar' : 'Equipar'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
        <p className="text-[11px] text-slate-500">
          Companheiros: {shop.state.companions.length}/{MAX_COMPANIONS} · pets e montarias
          depois
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
          >
            ‹ Resumo do personagem
          </button>
          <button
            type="button"
            onClick={onEnterArena}
            className="rounded-lg border border-brass bg-amber-400/10 px-4 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
          >
            Entrar na arena ›
          </button>
        </div>
      </div>
    </div>
  );
}
