'use client';

import { useEffect, useRef, useState } from 'react';

import { describeEnemySecret } from '@/game/combat/analysis';
import { useGameCommands, useGameState } from '@/state/gameStore';

import {
  applyAcaoManobra,
  getManobrasDoGrupo,
  MANOBRA_QUICK_GROUPS,
  podeUsarManobra,
} from './manobrasView';

type Section = 'root' | 'manobras' | 'inspecionar';

/** Card aberto pelo botão direito sobre um tile do tabuleiro. */
export function HudContextMenu() {
  const state = useGameState();
  const commands = useGameCommands();
  const [section, setSection] = useState<Section>('root');
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      // O botão direito abre o card; outros cliques fora dele o fecham.
      if (event.button === 2) return;
      const target = event.target;
      if (target instanceof Node && cardRef.current?.contains(target)) return;
      commands?.closeContextMenu();
    }
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  }, [commands]);

  const contextTarget = state?.contextTarget;
  if (!contextTarget || state?.phase !== 'PLAYER_TURN') return null;

  const enemy = state.enemies.find((entry) => entry.id === contextTarget.enemyId);
  const revealed = enemy ? (state.revealedSecrets[enemy.id] ?? []) : [];
  const canSpendPa = state.player.pa >= 1;
  const flipX = contextTarget.xRatio > 0.68;
  const flipY = contextTarget.yRatio > 0.62;

  function goTo(next: Section) {
    setSection(next);
    setOpenGroupId(null);
  }

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label="Ações sobre o alvo"
      onContextMenu={(event) => event.preventDefault()}
      style={{
        left: `${contextTarget.xRatio * 100}%`,
        top: `${contextTarget.yRatio * 100}%`,
      }}
      className={`absolute z-40 w-[17rem] max-w-[calc(100%-1rem)] rounded-xl border border-slate-600/60 bg-slate-950/95 p-2 shadow-2xl backdrop-blur ${
        flipX ? '-translate-x-full' : 'translate-x-2'
      } ${flipY ? '-translate-y-full' : 'translate-y-2'}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-300">
            {section === 'root'
              ? 'Ações sobre o alvo'
              : section === 'manobras'
                ? 'Usar manobras'
                : 'Inspecionar'}
          </p>
          <p className="truncate text-[10px] text-slate-500">
            {enemy ? enemy.name : `Tile ${contextTarget.tile.col},${contextTarget.tile.row}`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Fechar menu de ações"
          onClick={(event) => {
            commands?.closeContextMenu();
            event.currentTarget.blur();
          }}
          className="rounded px-1.5 text-xs leading-none text-slate-500 hover:bg-slate-800 hover:text-slate-200"
        >
          ×
        </button>
      </div>

      <div className="max-h-[min(24rem,60vh)] space-y-1 overflow-y-auto pr-0.5">
        {section === 'root' && (
          <>
            <MenuButton
              icon="⚔"
              title="Atacar"
              detail="1 PA • corpo a corpo (8 dirs)"
              disabled={!enemy || !canSpendPa}
              onClick={() => {
                if (!enemy) return;
                commands?.attackEnemy(enemy.id);
              }}
            />
            <MenuButton
              icon="◈"
              title="Usar manobras"
              detail="Ações, reações e perícias"
              onClick={() => goTo('manobras')}
            />
            <MenuButton
              icon="⌕"
              title="Inspecionar"
              detail={enemy ? 'Analisar criatura • 1 PA' : 'Sem criatura neste tile'}
              onClick={() => goTo('inspecionar')}
            />
          </>
        )}

        {section === 'manobras' && (
          <div className="space-y-1">
            {MANOBRA_QUICK_GROUPS.map((group) => {
              const open = group.id === openGroupId;
              const entries = open ? getManobrasDoGrupo(group.id) : [];
              return (
                <div key={group.id}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={(event) => {
                      setOpenGroupId(open ? null : group.id);
                      event.currentTarget.blur();
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-[11px] outline-none transition focus-visible:ring-2 focus-visible:ring-sky-400 ${
                      open
                        ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                        : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span aria-hidden="true">{group.icon}</span>
                    <span className="flex-1">{group.label}</span>
                    <span className="font-mono text-[9px] text-slate-500">
                      {getManobrasDoGrupo(group.id).length}
                    </span>
                  </button>

                  {open && (
                    <div className="ml-3 mt-1 space-y-1 border-l border-slate-800 pl-2">
                      {entries.map((entry) => {
                        const usable = podeUsarManobra(entry, state);
                        return (
                          <div
                            key={entry.id}
                            className="rounded border border-slate-800 bg-slate-900/60 px-1.5 py-1"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[10px] font-semibold text-slate-200">
                                {entry.nome}
                              </span>
                              <span className="font-mono text-[9px] text-slate-500">
                                {entry.custo}
                              </span>
                            </div>
                            {entry.comando ? (
                              <button
                                type="button"
                                disabled={!usable}
                                onClick={(event) => {
                                  applyAcaoManobra(entry, commands, state);
                                  commands?.closeContextMenu();
                                  event.currentTarget.blur();
                                }}
                                className="mt-0.5 rounded border border-emerald-500/50 bg-emerald-500/10 px-1.5 text-[9px] font-bold text-emerald-300 hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                Usar
                              </button>
                            ) : (
                              <p className="mt-0.5 text-[9px] uppercase text-slate-600">
                                Regra de referência
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <BackButton onClick={() => goTo('root')} />
          </div>
        )}

        {section === 'inspecionar' && (
          <div className="space-y-2">
            {!enemy ? (
              <p className="text-[11px] text-slate-500">
                Não há criatura neste tile para analisar.
              </p>
            ) : (
              <>
                <div>
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Analisar criatura
                  </p>
                  <p className="text-[10px] leading-snug text-slate-500">
                    1 PA • Natureza/Ocultismo/Religião • cada acerto revela 1 informação.
                  </p>
                  <button
                    type="button"
                    disabled={!canSpendPa}
                    onClick={(event) => {
                      commands?.analyzeEnemy(enemy.id);
                      event.currentTarget.blur();
                    }}
                    className="mt-2 w-full rounded-lg border border-sky-500/60 bg-sky-500/15 px-2 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Usar análise · 1 PA
                  </button>
                </div>

                <div className="border-t border-slate-800 pt-2">
                  <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    Informações conhecidas
                  </p>
                  {revealed.length === 0 ? (
                    <p className="text-[10px] text-slate-600">
                      Nenhuma informação revelada ainda.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {revealed.map((kind) => (
                        <li
                          key={kind}
                          className="rounded border border-slate-800 bg-slate-900/60 px-1.5 py-1 text-[10px] leading-snug text-slate-300"
                        >
                          {describeEnemySecret(enemy, kind)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
            <BackButton onClick={() => goTo('root')} />
          </div>
        )}
      </div>
    </div>
  );
}

function MenuButton({
  icon,
  title,
  detail,
  disabled = false,
  onClick,
}: {
  icon: string;
  title: string;
  detail: string;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(event) => {
        onClick();
        event.currentTarget.blur();
      }}
      className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-2 text-left outline-none transition hover:border-slate-600 hover:bg-slate-800/70 focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span aria-hidden="true" className="text-base">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold text-slate-200">{title}</span>
        <span className="block truncate text-[9px] text-slate-500">{detail}</span>
      </span>
      <span aria-hidden="true" className="text-slate-600">
        ›
      </span>
    </button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={(event) => {
        onClick();
        event.currentTarget.blur();
      }}
      className="w-full rounded-lg border border-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
    >
      ‹ Voltar
    </button>
  );
}
