'use client';

import { useEffect, useState } from 'react';

import { useGameCommands, useGameState } from '@/state/gameStore';

import {
  applyAcaoManobra,
  getManobrasDoGrupo,
  MANOBRA_QUICK_GROUPS,
  podeUsarManobra,
} from './manobrasView';

/** Botões de grupos no lugar das ações rápidas; cada um abre um card compacto. */
export function HudManobraQuickPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);

  useEffect(() => {
    if (!openGroupId) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenGroupId(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openGroupId]);

  const entries = openGroupId ? getManobrasDoGrupo(openGroupId) : [];
  const group = MANOBRA_QUICK_GROUPS.find((item) => item.id === openGroupId);

  return (
    <div className="relative">
      <div className="flex flex-wrap gap-1.5">
        {MANOBRA_QUICK_GROUPS.map((item) => {
          const active = item.id === openGroupId;
          return (
            <button
              key={item.id}
              type="button"
              aria-expanded={active}
              onClick={(event) => {
                setOpenGroupId(active ? null : item.id);
                event.currentTarget.blur();
              }}
              className={`flex min-w-[4.5rem] items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold uppercase tracking-wide outline-none transition ${
                active
                  ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                  : 'border-slate-700 bg-slate-950/60 text-slate-400 hover:border-slate-500 hover:text-slate-200 focus-visible:ring-2 focus-visible:ring-sky-400'
              }`}
            >
              <span aria-hidden="true" className="text-xs">
                {item.icon}
              </span>
              {item.label}
            </button>
          );
        })}
      </div>

      {group && (
        <div className="absolute left-0 top-full z-30 mt-2 w-[min(28rem,90vw)] rounded-xl border border-slate-700 bg-slate-950/95 p-2 shadow-2xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-200">
              {group.label}
              <span className="ml-2 font-mono text-[9px] font-normal text-slate-500">
                {entries.length} manobra(s)
              </span>
            </p>
            <button
              type="button"
              onClick={(event) => {
                setOpenGroupId(null);
                event.currentTarget.blur();
              }}
              className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 hover:text-slate-200"
            >
              Fechar
            </button>
          </div>

          <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
            {entries.map((entry) => {
              const usable = podeUsarManobra(entry, state);
              return (
                <li
                  key={entry.id}
                  className="rounded border border-slate-800 bg-slate-900/80 px-2 py-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-200">
                      {entry.nome}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] text-slate-500">
                      {entry.custo}
                    </span>
                  </div>
                  {entry.teste && (
                    <p className="text-[9px] leading-snug text-slate-500">
                      Teste: {entry.teste}
                    </p>
                  )}
                  <p className="text-[10px] leading-snug text-slate-400">{entry.efeito}</p>
                  <div className="mt-1">
                    {entry.comando ? (
                      <button
                        type="button"
                        disabled={!usable}
                        onClick={(event) => {
                          applyAcaoManobra(entry, commands, state);
                          setOpenGroupId(null);
                          event.currentTarget.blur();
                        }}
                        className="rounded border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Usar
                      </button>
                    ) : entry.implementada ? (
                      <span className="text-[9px] font-semibold uppercase text-emerald-500/80">
                        No prompt de reação
                      </span>
                    ) : (
                      <span className="text-[9px] font-semibold uppercase text-slate-600">
                        Regra de referência
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
