'use client';

import { useMemo, useState } from 'react';

import {
  ACOES_CATEGORIAS,
  ACOES_MANOBRAS,
  type AcaoComando,
  type AcaoManobra,
} from '@/data/actionsManobras';
import { useGameCommands, useGameState } from '@/state/gameStore';

/** Catálogo do Codex: ações implementadas viram botão; demais são referência. */
export function HudActionsManobrasPanel() {
  const state = useGameState();
  const commands = useGameCommands();
  const [filter, setFilter] = useState('');

  const { grouped, total, implemented } = useMemo(() => {
    const term = filter.trim().toLocaleLowerCase('pt-BR');
    const matching = ACOES_MANOBRAS.filter((entry) =>
      `${entry.nome} ${entry.efeito} ${entry.teste ?? ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(term),
    );
    return {
      grouped: ACOES_CATEGORIAS.map((categoria) => ({
        categoria,
        entries: matching.filter((entry) => entry.categoria === categoria),
      })).filter((group) => group.entries.length > 0),
      total: ACOES_MANOBRAS.length,
      implemented: ACOES_MANOBRAS.filter((entry) => entry.implementada).length,
    };
  }, [filter]);

  function handleUse(entry: AcaoManobra) {
    if (!commands || !entry.comando || state?.phase !== 'PLAYER_TURN') return;
    applyCommand(entry.comando, commands, Boolean(state.pendingReaction));
  }

  return (
    <details className="rounded-xl border border-slate-800 bg-slate-900/80 shadow-lg backdrop-blur">
      <summary className="cursor-pointer list-none px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-sky-400">
        Ações &amp; Manobras
        <span className="ml-2 font-mono text-[10px] normal-case text-slate-600">
          {implemented} prontas • {total} possibilidades
        </span>
      </summary>
      <div className="space-y-2 border-t border-slate-800 px-3 py-2">
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Filtrar manobras…"
          aria-label="Filtrar ações e manobras"
          className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-sky-500"
        />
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
                      onClick={() => handleUse(entry)}
                      disabled={
                        state?.phase !== 'PLAYER_TURN' ||
                        (entry.comando === 'STANDARD_REACTION' &&
                          !state.pendingReaction)
                      }
                      className="mt-1 rounded border border-emerald-500/50 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {entry.comando === 'STANDARD_REACTION'
                        ? 'Usar no prompt'
                        : 'Usar'}
                    </button>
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
    </details>
  );
}

function applyCommand(
  comando: AcaoComando,
  commands: NonNullable<ReturnType<typeof useGameCommands>>,
  hasReaction: boolean,
) {
  switch (comando) {
    case 'MOVE':
    case 'BASIC_ATTACK':
    case 'COMPLEX_ATTACK':
      commands.setActionMode(comando);
      break;
    case 'SUPPRESS':
      commands.suppress();
      break;
    case 'STANDARD_REACTION':
      if (hasReaction) commands.resolveReaction('STANDARD');
      break;
  }
}
