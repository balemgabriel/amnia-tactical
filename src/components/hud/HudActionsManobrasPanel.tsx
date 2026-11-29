'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { ACOES_MANOBRAS_COMBATE } from '@/data/actionsManobras';
import { useGameCommands, useGameState } from '@/state/gameStore';

import { HudManeuverList } from './HudManeuverList';
import { getGrupoManobras, getManobrasDoGrupo, MANOBRA_QUICK_GROUPS } from './manobrasView';

/**
 * Catálogo do Codex em um botão da base: abre um popup com as categorias.
 * Clicar em "Manobras Defensivas" (ou outra categoria) abre a lista daquele
 * grupo; usar uma manobra aplica a regra pela mesma ponte de comandos.
 */
export function HudActionsManobrasPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(false);
  const [groupId, setGroupId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const term = filter.trim().toLocaleLowerCase('pt-BR');
  const matches = useMemo(
    () => (entry: { nome: string; efeito: string; teste?: string }) =>
      `${entry.nome} ${entry.efeito} ${entry.teste ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(term),
    [term],
  );

  const groups = useMemo(
    () =>
      MANOBRA_QUICK_GROUPS.map((group) => ({
        group,
        entries: getManobrasDoGrupo(group.id).filter(matches),
      })).filter((item) => item.entries.length > 0),
    [matches],
  );

  const activeGroup = groupId ? getGrupoManobras(groupId) : null;
  const activeEntries = groupId
    ? getManobrasDoGrupo(groupId).filter(matches)
    : [];
  const implemented = ACOES_MANOBRAS_COMBATE.filter((entry) => entry.implementada).length;

  // Esc ou clique fora fecham o popup.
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

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Ações e manobras"
        onClick={(event) => {
          setOpen((current) => !current);
          setGroupId(null);
          // Mantém o atalho Enter livre para “Encerrar Turno”.
          event.currentTarget.blur();
        }}
        className={`hud-slot hud-tint-amber relative flex h-[6vmin] w-[6vmin] flex-col items-center justify-center text-center text-amber-200 outline-none transition hover:brightness-125 focus-visible:ring-2 focus-visible:ring-amber-300 ${
          open ? 'hud-slot-on' : ''
        }`}
      >
        <span className="text-[length:var(--hud-icon)] leading-none" aria-hidden="true">
          ◈
        </span>
        <span className="mt-[0.2vmin] max-w-full truncate px-[0.2vmin] text-[length:var(--hud-xs)] font-semibold">
          Manobras
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Ações e manobras"
          className="hud-panel absolute bottom-full right-0 z-50 mb-[1.5vmin] w-[min(26rem,45vw)] max-w-[calc(100vw-4vmin)] p-[1.2vmin]"
        >
          <div className="mb-[1vmin] flex items-baseline justify-between gap-[1vmin]">
            <h2 className="truncate text-[length:var(--hud-md)] text-amber-200">
              {activeGroup ? activeGroup.label : 'Ações & Manobras'}
            </h2>
            <div className="flex shrink-0 items-center gap-[1vmin]">
              <span className="font-mono text-[length:var(--hud-sm)] text-slate-500">
                {implemented} prontas
              </span>
              <button
                type="button"
                aria-label="Fechar ações e manobras"
                onClick={(event) => {
                  setOpen(false);
                  event.currentTarget.blur();
                }}
                className="rounded px-1.5 text-[length:var(--hud-md)] leading-none text-slate-500 hover:bg-slate-800 hover:text-slate-200"
              >
                ×
              </button>
            </div>
          </div>

          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder={activeGroup ? `Filtrar ${activeGroup.label}…` : 'Filtrar manobras…'}
            aria-label="Filtrar ações e manobras"
            className="w-full rounded border border-slate-700 bg-slate-950 px-[1vmin] py-[0.4vmin] text-[length:var(--hud-sm)] text-slate-200 outline-none placeholder:text-slate-600 focus:border-amber-400"
          />

          <div className="mt-[1vmin] max-h-[min(22rem,45vmin)] space-y-[0.7vmin] overflow-y-auto pr-[0.5vmin]">
            {activeGroup ? (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    setGroupId(null);
                    event.currentTarget.blur();
                  }}
                  className="w-full rounded border border-slate-800 px-2 py-1 text-[length:var(--hud-sm)] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
                >
                  ‹ Voltar às categorias
                </button>
                <HudManeuverList
                  entries={activeEntries}
                  state={state}
                  commands={commands}
                />
              </>
            ) : (
              <>
                {groups.length === 0 && (
                  <p className="text-[length:var(--hud-sm)] text-slate-500">Nenhuma manobra encontrada.</p>
                )}
                <div className="grid grid-cols-1 gap-[0.7vmin] sm:grid-cols-2">
                  {groups.map(({ group, entries }) => (
                    <button
                      key={group.id}
                      type="button"
                      aria-haspopup="dialog"
                      onClick={(event) => {
                        setGroupId(group.id);
                        event.currentTarget.blur();
                      }}
                      className="flex items-center gap-[1vmin] rounded-lg border border-slate-800 bg-slate-950/60 px-[1vmin] py-[0.7vmin] text-left text-[length:var(--hud-sm)] text-slate-200 outline-none transition hover:border-amber-400/60 hover:bg-amber-400/10 focus-visible:ring-2 focus-visible:ring-amber-300"
                    >
                      <span aria-hidden="true" className="text-[length:var(--hud-sm)]">
                        {group.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">
                        {group.label}
                      </span>
                      <span className="shrink-0 font-mono text-[length:var(--hud-xs)] text-slate-500">
                        {entries.length}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
