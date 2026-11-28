'use client';

import type { ReactNode } from 'react';

interface HudTooltipProps {
  label: string;
  details?: string[];
  footer?: string;
  side?: 'top' | 'bottom' | 'right';
  wide?: boolean;
  children: ReactNode;
}

const SIDE_CLASSES: Record<NonNullable<HudTooltipProps['side']>, string> = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  right: 'left-full top-0 ml-2',
};

/**
 * Tooltip puramente CSS: abre no hover e no foco do filho.
 * Mantém o HUD sem estado global de UI só para mostrar descrições.
 */
export function HudTooltip({
  label,
  details = [],
  footer,
  side = 'top',
  wide = false,
  children,
}: HudTooltipProps) {
  return (
    <span className="group/tooltip relative inline-flex">
      {children}
      <span
        role="tooltip"
        aria-hidden="true"
        className={`pointer-events-none absolute z-50 rounded-lg border border-slate-700 bg-slate-950/95 p-2.5 text-left text-xs text-slate-200 opacity-0 shadow-xl backdrop-blur transition-opacity duration-100 group-hover/tooltip:opacity-100 group-focus-within/tooltip:opacity-100 ${
          wide ? 'w-72' : 'w-60'
        } ${SIDE_CLASSES[side]}`}
      >
        <span className="mb-1 block font-bold text-slate-50">{label}</span>
        {details.map((detail) => (
          <span key={detail} className="block text-[11px] leading-snug text-slate-400">
            {detail}
          </span>
        ))}
        {footer && (
          <span className="mt-1.5 block border-t border-slate-800 pt-1.5 text-[11px] font-semibold text-sky-300">
            {footer}
          </span>
        )}
      </span>
    </span>
  );
}
