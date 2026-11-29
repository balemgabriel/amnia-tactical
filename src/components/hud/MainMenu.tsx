'use client';

import { useState } from 'react';

import { useShop } from '@/state/shopStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';

import { EquipmentShopPanel } from './EquipmentShopPanel';
import { ImportCharacterPanel } from './ImportCharacterPanel';

interface MainMenuProps {
  onEnterArena: () => void;
  /** Importação guarda a ficha-base e abre a loja antes da arena. */
  onImport: (loadout: ImportedCharacterLoadout) => void;
}

type View = 'menu' | 'import' | 'shop';

/** Portal pequeno: o jogo só é montado depois que o jogador escolhe uma opção. */
export function MainMenu({ onEnterArena, onImport }: MainMenuProps) {
  const [view, setView] = useState<View>('menu');
  const shop = useShop();

  return (
    <main className="flex h-screen items-center justify-center overflow-hidden p-4 text-slate-100">
      <div className="hud-panel w-full max-w-2xl px-5 py-6 text-center md:px-8 md:py-9">
        <p className="font-display text-[11px] uppercase tracking-[0.3em] text-amber-300/80">
          Amnia Tactical
        </p>
        <h1 className="mt-1 font-display text-3xl tracking-wide text-amber-200 md:text-4xl">
          {view === 'menu'
            ? 'Escolha sua próxima ação'
            : view === 'shop'
              ? 'Loja de equipamentos'
              : 'Importar ficha do Amnia v2'}
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
          {view === 'menu'
            ? 'Entre na arena de playtest, visite a loja de equipamentos ou traga uma ficha do criador do Amnia v2.'
            : view === 'shop'
              ? 'Compre com zigs, equipamentos e aliados antes de entrar na arena de teste.'
              : 'Cole o código exportado ou o JSON, valide a prévia e entre na arena com o personagem.'}
        </p>

        {view === 'menu' ? (
          <div className="mx-auto mt-7 flex w-full max-w-md flex-col gap-3">
            <MenuOption
              icon="📜"
              label="Importar Ficha do Amniav2"
              detail="Usar um personagem do criador de fichas"
              onClick={() => setView('import')}
            />
            <MenuOption
              icon="⚔"
              label="Arena de test"
              detail="Playtest isométrico com o grupo padrão"
              onClick={onEnterArena}
            />
            <button
              type="button"
              onClick={() => setView('shop')}
              className="mx-auto flex w-full max-w-md items-center justify-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/40 px-4 py-2 text-xs font-semibold text-slate-400 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <span aria-hidden="true">🛒</span>
              Loja de equipamentos · {shop.state.zigs} zigs
              <span className="text-amber-300">›</span>
            </button>
            <MenuOption
              icon="🎓"
              label="Tutorial"
              detail="Em breve"
              disabled
            />
          </div>
        ) : view === 'shop' ? (
          <EquipmentShopPanel
            onClose={() => setView('menu')}
            onEnterArena={onEnterArena}
          />
        ) : (
          <div className="mt-6 text-left">
            <button
              type="button"
              onClick={() => setView('menu')}
              className="mb-3 rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
            >
              ‹ Voltar ao menu
            </button>
            <ImportCharacterPanel
              initiallyOpen
              applyLabel="Visitar a loja com esta ficha"
              onApply={onImport}
            />
          </div>
        )}
      </div>
    </main>
  );
}

function MenuOption({
  icon,
  label,
  detail,
  disabled = false,
  onClick,
}: {
  icon: string;
  label: string;
  detail: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-lg border px-5 py-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 ${
        disabled
          ? 'cursor-not-allowed border-slate-900 bg-slate-950/50 text-slate-600'
          : 'border-brass/50 bg-slate-950/70 text-slate-100 hover:border-brass hover:bg-amber-400/10'
      }`}
    >
      <span aria-hidden="true" className={`text-2xl ${disabled ? 'opacity-40' : ''}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg text-inherit">{label}</span>
        <span className="block text-[11px] text-slate-500">{detail}</span>
      </span>
      {!disabled && (
        <span aria-hidden="true" className="text-amber-300">
          ›
        </span>
      )}
    </button>
  );
}
