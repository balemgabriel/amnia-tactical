'use client';

import { useGameCommands, useGameState } from '@/state/gameStore';

const PHASE_HINT: Record<string, string> = {
  PLAYER_TURN: 'Seu turno',
  ANIMATING: 'Animando…',
  ENEMY_TURN: 'Turno inimigo',
  REACTION_PROMPT: 'Escolha uma reação',
  VICTORY: 'Vitória',
  DEFEAT: 'Derrota',
};

/** Botão grande no canto direito da barra inferior. */
export function HudEndTurnButton() {
  const state = useGameState();
  const commands = useGameCommands();
  const enabled = state?.phase === 'PLAYER_TURN';
  const hint = PHASE_HINT[state?.phase ?? ''] ?? 'Aguardando…';

  return (
    <button
      type="button"
      disabled={!enabled}
      onClick={(event) => {
        commands?.endTurn();
        event.currentTarget.blur();
      }}
      aria-label={`Encerrar Turno, atalho Enter. ${hint}.`}
      className={`flex h-20 min-w-[10rem] flex-col items-center justify-center rounded-xl border-2 px-3 outline-none transition ${
        enabled
          ? 'border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 focus-visible:ring-2 focus-visible:ring-amber-300'
          : 'cursor-not-allowed border-slate-700 bg-slate-800 text-slate-500'
      }`}
    >
      <span aria-hidden="true" className="text-2xl leading-none">
        ⏭
      </span>
      <span className="mt-1 text-xs font-bold uppercase tracking-wide">
        Encerrar Turno
      </span>
      <span className="mt-0.5 font-mono text-[9px] text-current opacity-70">
        Enter · {hint}
      </span>
    </button>
  );
}
