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
      className={`flex h-[9.6vmin] min-w-[17vmin] flex-col items-center justify-center px-[1.2vmin] outline-none transition ${
        enabled
          ? 'hud-seal hover:brightness-110 focus-visible:ring-2 focus-visible:ring-amber-300'
          : 'hud-seal-off cursor-not-allowed'
      }`}
    >
      <span aria-hidden="true" className="mt-[0.4vmin] text-[length:var(--hud-icon)] leading-none">
        ⏭
      </span>
      <span className="mt-[0.2vmin] text-[length:var(--hud-md)] font-bold uppercase tracking-wide">
        Encerrar Turno
      </span>
      <span className="mt-[0.2vmin] font-mono text-[length:var(--hud-xs)] text-current opacity-70">
        Enter · {hint}
      </span>
    </button>
  );
}
