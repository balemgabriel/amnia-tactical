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
  sky: 'hud-tint-sky text-sky-200',
  rose: 'hud-tint-rose text-rose-200',
  amber: 'hud-tint-amber text-amber-200',
  purple: 'hud-tint-purple text-purple-200',
  cyan: 'hud-tint-cyan text-cyan-200',
  indigo: 'hud-tint-indigo text-indigo-200',
  slate: 'hud-tint-slate text-slate-300',
  'circle-reforco': 'hud-circle-reforco',
  'circle-elemento': 'hud-circle-elemento',
  'circle-alteracao': 'hud-circle-alteracao',
  'circle-multiplicacao': 'hud-circle-multiplicacao',
  'circle-projecao': 'hud-circle-projecao',
  'circle-ilusao': 'hud-circle-ilusao',
  'circle-miscelaneas': 'hud-circle-miscelaneas',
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
    [
      ability.paCost > 0 ? `${ability.paCost} PA` : null,
      ability.impetusCost ? `${ability.impetusCost} Ímpeto` : null,
      ability.pmCost ? `${ability.pmCost} PM` : null,
    ]
      .filter(Boolean)
      .join(' + ') || 'Sem custo',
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
        className={`hud-slot relative flex flex-col items-center justify-center text-center outline-none transition ${
          compact
            ? 'h-[5.2vmin] w-[5.2vmin]'
            : `h-[6vmin] ${wide ? 'w-[8vmin]' : 'w-[6vmin]'}`
        } ${TONE_CLASSES[ability.tone]} ${
          selected
            ? 'hud-slot-on'
            : ''
        } ${
          enabled
            ? 'hover:brightness-125 focus-visible:ring-2 focus-visible:ring-amber-300'
            : 'cursor-not-allowed opacity-45'
        }`}
      >
        <span
          className={`absolute font-mono font-bold text-slate-400 ${
            compact
              ? 'right-[0.4vmin] top-[0.2vmin] text-[length:var(--hud-2xs)]'
              : 'right-[0.6vmin] top-[0.3vmin] text-[length:var(--hud-xs)]'
          }`}
        >
          {ability.shortcut}
        </span>
        <span
          className={`leading-none ${compact ? 'text-[length:var(--hud-icon-sm)]' : 'text-[length:var(--hud-icon)]'}`}
          aria-hidden="true"
        >
          {ability.icon}
        </span>
        {!compact && (
          <span className="mt-[0.2vmin] max-w-full truncate px-[0.2vmin] text-[length:var(--hud-xs)] font-semibold">
            {ability.label}
          </span>
        )}
      </button>
    </HudTooltip>
  );
}
