'use client';

import { useCallback, useEffect, useState } from 'react';

import { RUNAS_DATABASE } from '@/data/runas';
import {
  extractSheetCodeFromQuery,
  parseExternalSheetInput,
  SheetImportError,
} from '@/game/characterSheetParser';
import { mapExternalSheet } from '@/game/mapExternalCharacter';
import { useGameCommands } from '@/state/gameStore';
import type {
  ImportedCharacterLoadout,
  ParsedExternalSheet,
} from '@/types/characterImport';

interface Preview {
  loadout: ImportedCharacterLoadout;
  source: ParsedExternalSheet['source'];
}

interface ImportCharacterPanelProps {
  /** Menu inicial abre o painel já expandido. */
  initiallyOpen?: boolean;
  /** No menu, a ficha entra na arena em vez de falar com a cena ainda inexistente. */
  onApply?: (loadout: ImportedCharacterLoadout) => void;
  applyLabel?: string;
}

const SOURCE_LABELS: Record<ParsedExternalSheet['source'], string> = {
  code: 'código colado',
  json: 'JSON',
  query: 'URL (?sheet=)',
  fetch: 'URL buscada',
};

/** UI pura do DOM: parse/validação/mapeamento ficam em módulos fora de Phaser. */
export function ImportCharacterPanel({
  initiallyOpen = false,
  onApply,
  applyLabel = 'Usar no combate',
}: ImportCharacterPanelProps) {
  const commands = useGameCommands();
  const [raw, setRaw] = useState('');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [appliedName, setAppliedName] = useState<string | null>(null);

  const prepare = useCallback(
    async (input: string, source: ParsedExternalSheet['source']) => {
      setIsParsing(true);
      setError(null);
      setAppliedName(null);
      try {
        const parsed = await parseExternalSheetInput(input, source);
        setPreview({ loadout: mapExternalSheet(parsed), source: parsed.source });
      } catch (cause) {
        setPreview(null);
        setError(
          cause instanceof SheetImportError || cause instanceof Error
            ? cause.message
            : 'Não foi possível importar a ficha.',
        );
      } finally {
        setIsParsing(false);
      }
    },
    [],
  );

  // ?sheet=AMNIA1-Z... abre a prévia automaticamente, sem aplicar ao combate.
  useEffect(() => {
    const code = extractSheetCodeFromQuery(window.location.search);
    if (!code) return;
    setRaw(code);
    void prepare(code, 'query');
  }, [prepare]);

  function handleApply() {
    if (!preview) return;
    if (onApply) {
      onApply(preview.loadout);
      setAppliedName(preview.loadout.stats.name);
      return;
    }
    if (!commands) return;
    commands.applyImportedCharacter(preview.loadout);
    setAppliedName(preview.loadout.stats.name);
  }

  return (
    <details open={initiallyOpen} className="hud-panel mx-auto w-full max-w-[1400px]">
      <summary className="cursor-pointer list-none px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-400 outline-none focus-visible:ring-2 focus-visible:ring-amber-300">
        Importar ficha do Amnia v2
        <span className="ml-2 font-mono text-[10px] normal-case text-slate-600">
          código AMNIA1… ou JSON
        </span>
      </summary>

      <div className="space-y-3 border-t border-slate-800 px-3 py-3 md:px-4">
        <div>
          <label
            htmlFor="sheet-code"
            className="block text-[11px] font-semibold text-slate-400"
          >
            Código exportado pelo criador de fichas
          </label>
          <textarea
            id="sheet-code"
            value={raw}
            onChange={(event) => setRaw(event.target.value)}
            rows={3}
            spellCheck={false}
            placeholder="Cole aqui o código AMNIA1-Z... ou o JSON da ficha"
            className="mt-1 w-full resize-y rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 font-mono text-[11px] text-slate-200 outline-none placeholder:text-slate-600 focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void prepare(raw, 'code')}
            disabled={isParsing || raw.trim() === ''}
            className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500"
          >
            {isParsing ? 'Validando…' : 'Validar e pré-visualizar'}
          </button>
          <button
            type="button"
            onClick={handleApply}
            disabled={!preview || (!commands && !onApply)}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-500"
          >
            {applyLabel}
          </button>
          {!commands && !onApply && (
            <span className="text-[11px] text-slate-500">
              Aguarde o tabuleiro inicializar…
            </span>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-2 text-xs text-rose-300"
          >
            {error}
          </p>
        )}
        {appliedName && (
          <p
            role="status"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-2 text-xs text-emerald-300"
          >
            {appliedName}
            {onApply
              ? ' pronta para a arena. Escolha comprar equipamento ou ir direto ao combate.'
              : ' entrou em combate. O botão “Reiniciar combate” mantém a ficha.'}
          </p>
        )}

        {preview && (
          <CharacterPreview
            loadout={preview.loadout}
            sourceLabel={SOURCE_LABELS[preview.source]}
          />
        )}
      </div>
    </details>
  );
}

export interface CharacterPreviewProps {
  loadout: ImportedCharacterLoadout;
  /** Texto curto exibido na linha de origem do resumo. */
  sourceLabel?: string;
}

/** Resumo reutilizável: prévia da importação e etapa de preparação da arena. */
export function CharacterPreview({
  loadout,
  sourceLabel = 'ficha importada',
}: CharacterPreviewProps) {
  const { stats, metadata, warnings } = loadout;

  return (
    <section
      aria-label="Resumo do personagem"
      className="rounded-lg border border-slate-700 bg-slate-950/70 p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-bold text-slate-100">{stats.name}</h3>
        <p className="font-mono text-[10px] text-slate-500">
          origem: {sourceLabel} • ficha v{metadata.sheetVersion} • {metadata.rulesVersion}
        </p>
      </div>

      <p className="mt-1 text-[11px] text-slate-400">
        {[
          metadata.className ? `Classe: ${metadata.className}` : null,
          metadata.ancestryId ? `Raça: ${metadata.ancestryId}` : null,
          metadata.level ? `Nível: ${metadata.level}` : null,
          metadata.keyAttribute ? `Atributo-chave: ${metadata.keyAttribute}` : null,
          metadata.channelingLevel
            ? `Canalização: nível ${metadata.channelingLevel}`
            : null,
        ]
          .filter(Boolean)
          .join(' • ') || 'Sem metadados adicionais'}
      </p>

      <dl className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
        <PreviewStat label="PV" value={stats.maxPv} />
        <PreviewStat label="PM" value={stats.maxPm} />
        <PreviewStat label="PA" value={stats.maxPa} />
        <PreviewStat label="Espaços/PA" value={`1 + DES = ${loadout.movementTilesPerPa}`} />
        <PreviewStat label="Limiar" value={stats.arcaneLimit} />
        <PreviewStat
          label="Dados (corpo/mágia)"
          value={`${
            stats.combatAttributeDice +
            stats.combatSkillDice +
            stats.combatSpecializationDice +
            stats.attackBonus
          }/${stats.attribute + stats.magicBonus}`}
        />
        <PreviewStat label="Defesa" value={`${stats.defenseDice}d6`} />
      </dl>

      <div className="mt-2">
        <p className="text-[11px] font-semibold text-slate-400">
          Runas ({loadout.runaIds.length})
        </p>
        <div className="mt-1 flex flex-wrap gap-1">
          {loadout.runaIds.length === 0 ? (
            <span className="text-[11px] text-slate-600">Nenhuma</span>
          ) : (
            loadout.runaIds.map((id) => (
              <span
                key={id}
                className="rounded border border-purple-500/40 bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-200"
              >
                {describeRuna(id)}
              </span>
            ))
          )}
        </div>
      </div>

      {loadout.spells.length > 0 && (
        <div className="mt-2">
          <p className="text-[11px] font-semibold text-slate-400">
            Magias ({loadout.spells.length})
          </p>
          <ul className="mt-1 space-y-0.5 text-[11px] text-slate-300">
            {loadout.spells.slice(0, 5).map((spell) => (
              <li key={spell.id} className="truncate">
                <span className="text-slate-200">{spell.name}</span>
                <span className="ml-1 font-mono text-[10px] text-slate-500">
                  {spell.runes
                    .map((rune) =>
                      rune.internalRunaId
                        ? describeRuna(rune.internalRunaId)
                        : `${rune.externalRuneId} (ignorada)`,
                    )
                    .join(' + ')}{' '}
                  • {spell.basePmCost} PM base
                </span>
              </li>
            ))}
            {loadout.spells.length > 5 && (
              <li className="text-slate-500">
                +{loadout.spells.length - 5} magia(s) omitida(s) na prévia
              </li>
            )}
          </ul>
        </div>
      )}

      {loadout.abilities.length > 0 && (
        <p className="mt-2 text-[11px] text-slate-500">
          {loadout.abilities.length} habilidade(s) da ficha como possibilidade(s)
          informativa(s): {loadout.abilities.slice(0, 4).map((ability) => ability.label).join(', ')}.
        </p>
      )}

      {metadata.equipment.length > 0 && (
        <p className="mt-2 text-[11px] text-slate-500">
          Equipamento: {metadata.equipment.length} item(ns) salvo(s) como metadado.
        </p>
      )}

      {warnings.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-slate-800 pt-2">
          {warnings.map((warning) => (
            <li key={warning} className="text-[11px] text-amber-300">
              Aviso: {warning}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PreviewStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border border-slate-800 bg-slate-900/70 px-2 py-1">
      <dt className="text-[10px] uppercase text-slate-500">{label}</dt>
      <dd className="font-mono text-xs font-bold text-slate-100">{value}</dd>
    </div>
  );
}

function describeRuna(internalId: string): string {
  const runa = RUNAS_DATABASE.find((entry) => entry.id === internalId);
  return runa ? `${runa.nome} N${runa.nivel}` : internalId;
}
