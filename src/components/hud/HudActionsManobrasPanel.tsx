'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import {
  ACOES_CATEGORIAS_COMBATE,
  ACOES_MANOBRAS_COMBATE,
  type AcaoManobra,
} from '@/data/actionsManobras';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { applyAcaoManobra } from './manobrasView';

/**
 * Catálogo do Codex em um botão da base: abre um card acima dele.
 * Ações implementadas viram botão; as demais são referência.
 */
export function HudActionsManobrasPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const { grouped, total, implemented } = useMemo(() => {
    const term = filter.trim().toLocaleLowerCase('pt-BR');
    const matching = ACOES_MANOBRAS_COMBATE.filter((entry) =>
      `${entry.nome} ${entry.efeito} ${entry.teste ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(term),
    );
    return {
      grouped: ACOES_CATEGORIAS_COMBATE.map((categoria) => ({
        categoria,
        entries: matching.filter((entry) => entry.categoria === categoria),
      })).filter((group) => group.entries.length > 0),
      total: ACOES_MANOBRAS_COMBATE.length,
      implemented: ACOES_MANOBRAS_COMBATE.filter((entry) => entry.implementada).length,
    };
  }, [filter]);

  // Esc ou clique fora fecham o card.
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && rootRef.current?.contains(target)) return;
      setOpen(false);
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [open]);

  function handleUse(entry: AcaoManobra, button: HTMLButtonElement) {
    applyAcaoManobra(entry, commands, state);
    button.blur();
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Ações e manobras"
        onClick={(event) => {
          setOpen((current) => !current);
          // Mantém o atalho Enter livre para “Encerrar Turno”.
          event.currentTarget.blur();
        }}
        className={`hud-slot hud-tint-amber relative flex h-14 w-14 flex-col items-center justify-center text-center text-amber-200 outline-none transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-amber-300 sm:h-16 sm:w-16 ${
          open ? 'hud-slot-on' : ''
        }`}
      >
        <span className="text-xl leading-none sm:text-2xl" aria-hidden="true">
          ◈
        </span>
        <span className="mt-0.5 max-w-full truncate px-0.5 text-[9px] font-semibold">
          Manobras
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Ações e manobras"
          className="hud-panel absolute bottom-full right-0 z-50 mb-3 w-[min(26rem,92vw)] p-3"
        >
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <h2 className="text-sm text-amber-200">Ações &amp; Manobras</h2>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-slate-500">
                {implemented} prontas • {total} possibilidades
              </span>
              <button
                type="button"
                aria-label="Fechar ações e manobras"
                onClick={(event) => {
                  setOpen(false);
                  event.currentTarget.blur();
                }}
                className="rounded px-1.5 text-sm leading-none text-slate-500 hover:bg-slate-800 hover:text-slate-200"
              >
                ×
              </button>
            </div>
          </div>

          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filtrar manobras…"
            aria-label="Filtrar ações e manobras"
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-amber-400"
          />

          <div className="mt-2 max-h-[min(22rem,48vh)] space-y-2 overflow-y-auto pr-1">
            {grouped.length === 0 && (
              <p className="text-[11px] text-slate-500">Nenhuma manobra encontrada.</p>
            )}
            {grouped.map(({ categoria, entries }) => (
              <div key={categoria}>
                <p className="mb-1 mt-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                  {categoria}
                </p>
                <ul className="space-y-1">
                  {entries.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded border border-slate-800 bg-slate-950/60 px-2 py-1.5"
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-[11px] font-semibold text-slate-200">
                          {entry.nome}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-slate-500">
                          {entry.custo}
                        </span>
                      </div>
                      {entry.teste && (
                        <p className="text-[10px] leading-snug text-slate-500">
                          Teste: {entry.teste}
                        </p>
                      )}
                      <p className="text-[10px] leading-snug text-slate-400">
                        {entry.efeito}
                      </p>
                      {entry.implementada && entry.comando ? (
                        <button
                          type="button"
                          onClick={(event) => handleUse(entry, event.currentTarget)}
                          disabled={state?.phase !== 'PLAYER_TURN'}
                          className="mt-1 rounded border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Usar
                        </button>
                      ) : entry.implementada ? (
                        <p className="mt-1 text-[9px] font-semibold uppercase text-emerald-500/80">
                          Disponível no prompt de reação
                        </p>
                      ) : (
                        <p className="mt-1 text-[9px] font-semibold uppercase text-slate-600">
                          Possibilidade — regra não implementada
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
