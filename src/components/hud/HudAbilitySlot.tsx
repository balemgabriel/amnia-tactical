'use client';

import { useGameCommands } from '@/state/gameStore';

import {
  activateHudAbility,
  isAbilityEnabled,
  type HudAbility,
  type HudAbilityStatus,
  type HudAbilityTone,
} from './abilityCatalog';
import { HudTooltip } from './HudTooltip';

const TONE_CLASSES: Record<HudAbilityTone, string> = {
  sky: 'border-sky-500/50 bg-sky-500/10 text-sky-200',
  rose: 'border-rose-500/50 bg-rose-500/10 text-rose-200',
  amber: 'border-amber-500/50 bg-amber-500/10 text-amber-200',
  purple: 'border-purple-500/50 bg-purple-500/10 text-purple-200',
  cyan: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-200',
  indigo: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-200',
  slate: 'border-slate-600 bg-slate-800 text-slate-300',
};

const STATUS_LABELS: Record<HudAbilityStatus, string> = {
  READY: 'Pronto',
  SELECTED: 'Ativo',
  NO_PA: 'Sem PA',
  NO_PM: 'Sem PM',
  LOCKED: 'Bloqueado',
  COOLDOWN: 'Em recarga',
  UNAVAILABLE: 'Indisponível',
};

interface HudAbilitySlotProps {
  ability: HudAbility;
  onPreviewChange: (paCost: number | null) => void;
  wide?: boolean;
  /** Quadrado pequeno para a barra de magias/itens. */
  compact?: boolean;
}

export function HudAbilitySlot({
  ability,
  onPreviewChange,
  wide = false,
  compact = false,
}: HudAbilitySlotProps) {
  const commands = useGameCommands();
  const enabled = isAbilityEnabled(ability);
  const selected = ability.status === 'SELECTED';

  const tooltipDetails = [
    `${ability.paCost} PA${ability.pmCost ? ` • ${ability.pmCost} PM` : ''}`,
    `Alcance: ${ability.range}`,
    ability.effect,
    ability.requirements,
    ability.note,
    ability.cooldown && ability.cooldown > 0
      ? `Recarga: ${ability.cooldown} turno(s).`
      : undefined,
  ].filter((detail): detail is string => Boolean(detail));

  return (
    <HudTooltip
      label={ability.label}
      details={tooltipDetails}
      footer={STATUS_LABELS[ability.status]}
      wide={
        ability.action.command === 'rune' ||
        ability.action.command === 'ability'
      }
      side="top"
    >
      <button
        type="button"
        aria-disabled={!enabled}
        aria-pressed={selected}
        aria-label={`${ability.label}, atalho ${ability.shortcut}, ${ability.paCost} PA, ${STATUS_LABELS[ability.status]}`}
        onMouseEnter={() => onPreviewChange(ability.paCost)}
        onMouseLeave={() => onPreviewChange(null)}
        onFocus={() => onPreviewChange(ability.paCost)}
        onBlur={() => onPreviewChange(null)}
        onClick={(event) => {
          activateHudAbility(ability, commands);
          // Sem o blur, o Enter seguinte repetiria a habilidade clicada em vez
          // de acionar o atalho global de "Encerrar Turno".
          event.currentTarget.blur();
        }}
        className={`relative flex flex-col items-center justify-center rounded-lg border text-center outline-none transition ${
          compact
            ? 'h-10 w-10'
            : `h-14 sm:h-16 ${wide ? 'w-20 sm:w-24' : 'w-14 sm:w-16'}`
        } ${TONE_CLASSES[ability.tone]} ${
          selected
            ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-slate-900'
            : ''
        } ${
          enabled
            ? 'hover:brightness-125 focus-visible:ring-2 focus-visible:ring-sky-400'
            : 'cursor-not-allowed opacity-45'
        }`}
      >
        <span
          className={`absolute font-mono font-bold text-slate-400 ${
            compact ? 'right-0.5 top-0 text-[8px]' : 'right-1 top-0.5 text-[9px]'
          }`}
        >
          {ability.shortcut}
        </span>
        <span
          className={`leading-none ${compact ? 'text-base' : 'text-xl sm:text-2xl'}`}
          aria-hidden="true"
        >
          {ability.icon}
        </span>
        {!compact && (
          <span className="mt-0.5 max-w-full truncate px-0.5 text-[9px] font-semibold">
            {ability.label}
          </span>
        )}
      </button>
    </HudTooltip>
  );
}
