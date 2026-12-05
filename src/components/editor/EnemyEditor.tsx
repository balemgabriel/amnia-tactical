'use client';

import { useMemo, useState } from 'react';
import { TIER_PROFILES } from '@/types/combat';
import type { DamageType, EnemyTier } from '@/types/combat';
import type { EnemyLootEntry, ItemDef } from '@/types/items';
import { EnemyLootSection } from '@/components/editor/EnemyLootSection';
import { ITEMS_CATALOG } from '@/data/itemsCatalog';
import {
  createDefaultBlueprint,
  type AIBehaviorStance,
  type BehaviorRuleDef,
  type ConditionTrigger,
  type EnemyAttackDef,
  type EnemyBlueprint,
  type RuleActionType,
  type TriggerMetric,
} from '@/game/combat/enemyBlueprint';

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const DAMAGE_TYPES: DamageType[] = ['CORTE', 'PERFURANTE', 'CONTUNDENTE', 'FOGO', 'GELO', 'ARCANO'];
const STANCES: { value: AIBehaviorStance; label: string }[] = [
  { value: 'AGRESSIVO', label: 'Agressivo (persegue e bate)' },
  { value: 'TATICO_DISTANCIA', label: 'Tático à distância' },
  { value: 'DEFENSIVO', label: 'Defensivo (guarda posição)' },
  { value: 'FRENETICO', label: 'Frenético (dano máximo)' },
];
const METRICS: { value: TriggerMetric; label: string }[] = [
  { value: 'CLOCK_PERCENT_GTE', label: 'Relógio >= %' },
  { value: 'CLOCK_STEP_GTE', label: 'Relógio >= passo' },
  { value: 'REMAINING_LTE', label: 'Restante <= passos' },
];
const RULE_ACTIONS: { value: RuleActionType; label: string }[] = [
  { value: 'CHANGE_STANCE', label: 'Mudar postura' },
  { value: 'ADD_DICE', label: '+ Dados' },
  { value: 'ADD_ACTIONS', label: '+ Ações' },
  { value: 'SET_RESILIENCE', label: 'Definir resiliência' },
  { value: 'SUMMON_MOOKS', label: 'Invocar capangas' },
];

function downloadJson(bp: EnemyBlueprint) {
  const blob = new Blob([JSON.stringify(bp, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${bp.name.toLowerCase().replace(/\s+/g, '-') || 'inimigo'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function TriggerFields({
  trigger,
  onChange,
}: {
  trigger: ConditionTrigger;
  onChange: (next: ConditionTrigger) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={trigger.metric}
        onChange={(e) => onChange({ ...trigger, metric: e.target.value as TriggerMetric })}
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
      >
        {METRICS.map((m) => (
          <option key={m.value} value={m.value}>{m.label}</option>
        ))}
      </select>
      <input
        type="number"
        step={trigger.metric === 'CLOCK_PERCENT_GTE' ? 0.05 : 1}
        min={0}
        value={trigger.value}
        onChange={(e) => onChange({ ...trigger, value: Number(e.target.value) })}
        className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1"
      />
      <span className="text-slate-400">
        {trigger.metric === 'CLOCK_PERCENT_GTE' ? '(0.5 = 50%)' : '(passos)'}
      </span>
    </div>
  );
}

export function EnemyEditor({ onExportToGame }: { onExportToGame?: (bp: EnemyBlueprint) => void }) {
  const [bp, setBp] = useState<EnemyBlueprint>(createDefaultBlueprint);
  const spec = useMemo(() => TIER_PROFILES[bp.tier], [bp.tier]);
  const itemPool = useMemo<ItemDef[]>(
    () => ITEMS_CATALOG.map((item) => ({ id: item.id, name: item.name, category: item.category })),
    [],
  );

  function handleTierChange(tier: EnemyTier) {
    const s = TIER_PROFILES[tier];
    setBp((prev) => ({
      ...prev,
      tier,
      maxClockSegments: s.clock.default,
      dicePool: s.dicePool.default,
      baseDamage: s.baseDamage,
      flags: { ...prev.flags, resilience: s.resilience },
    }));
  }

  function addAttack() {
    const next: EnemyAttackDef = {
      id: makeId('atk'), name: 'Novo Ataque', damageType: 'CORTE', baseDamage: bp.baseDamage, range: 1, actionCost: 1,
    };
    setBp((prev) => ({ ...prev, attacks: [...prev.attacks, next] }));
  }
  function updateAttack(id: string, patch: Partial<EnemyAttackDef>) {
    setBp((prev) => ({ ...prev, attacks: prev.attacks.map((a) => (a.id === id ? { ...a, ...patch } : a)) }));
  }
  function removeAttack(id: string) {
    setBp((prev) => ({ ...prev, attacks: prev.attacks.filter((a) => a.id !== id) }));
  }

  function addRule() {
    const next: BehaviorRuleDef = {
      id: makeId('rule'), name: 'Nova Regra', trigger: { metric: 'REMAINING_LTE', value: 4 },
      actionType: 'CHANGE_STANCE', nextStance: 'FRENETICO', once: true,
    };
    setBp((prev) => ({ ...prev, rules: [...prev.rules, next] }));
  }
  function updateRule(id: string, patch: Partial<BehaviorRuleDef>) {
    setBp((prev) => ({ ...prev, rules: prev.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
  }
  function removeRule(id: string) {
    setBp((prev) => ({ ...prev, rules: prev.rules.filter((r) => r.id !== id) }));
  }

  function importJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as EnemyBlueprint;
        if (parsed?.version === 1 && parsed.name && parsed.tier) setBp(parsed);
      } catch {
        // ignore invalid json
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-rose-300">Criador de Inimigos - Amnia</h2>
          <p className="text-xs text-slate-400">Blueprint JSON (v1) compatível com o sistema de combate.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => downloadJson(bp)} className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950">Salvar .json</button>
          <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700">
            Carregar .json
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => importJson(e.target.files?.[0])} />
          </label>
          {onExportToGame && (
            <button type="button" onClick={() => onExportToGame(bp)} className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950">Usar no combate</button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="block text-xs text-slate-400">Nome</label>
          <input value={bp.name} onChange={(e) => setBp({ ...bp, name: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400">Tier</label>
          <select value={bp.tier} onChange={(e) => handleTierChange(e.target.value as EnemyTier)} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm">
            <option value="MOOK">MOOK (Capanga)</option>
            <option value="ROOK">ROOK (Padrão)</option>
            <option value="ELITE">ELITE</option>
            <option value="LENDARIO">LENDÁRIO</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-400">Relógio ({spec.clock.min}-{spec.clock.max})</label>
          <input type="number" min={1} max={30} value={bp.maxClockSegments} onChange={(e) => setBp({ ...bp, maxClockSegments: Number(e.target.value) })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm" />
        </div>
        <div>
          <label className="block text-xs text-slate-400">Pilha d6 ({spec.dicePool.min}-{spec.dicePool.max})</label>
          <input type="number" min={1} max={20} value={bp.dicePool} onChange={(e) => setBp({ ...bp, dicePool: Number(e.target.value) })} className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">Postura base (IA)</label>
          <select value={bp.baseStance} onChange={(e) => setBp({ ...bp, baseStance: e.target.value as AIBehaviorStance })} className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs">
            {STANCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <label className="block text-xs text-slate-400">Dano base</label>
          <input type="number" min={0} value={bp.baseDamage} onChange={(e) => setBp({ ...bp, baseDamage: Number(e.target.value) })} className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm" />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(bp.flags.resilience)} onChange={(e) => setBp({ ...bp, flags: { ...bp.flags, resilience: e.target.checked } })} />Resiliência (1/2 dano)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(bp.flags.bluntWeakness)} onChange={(e) => setBp({ ...bp, flags: { ...bp.flags, bluntWeakness: e.target.checked } })} />Fraqueza contundente (x2)</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(bp.flags.soulShield)} onChange={(e) => setBp({ ...bp, flags: { ...bp.flags, soulShield: e.target.checked } })} />Soul Shield</label>
          <label className="flex items-center gap-1.5">Armadura inata:
            <input type="number" min={0} max={10} value={bp.flags.innateArmor ?? 0} onChange={(e) => setBp({ ...bp, flags: { ...bp.flags, innateArmor: Number(e.target.value) || undefined } })} className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5" />
          </label>
        </div>
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-amber-300">Ataques</h3>
          <button type="button" onClick={addAttack} className="rounded bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950">+ Ataque</button>
        </div>
        <div className="space-y-2">
          {bp.attacks.map((atk) => (
            <div key={atk.id} className="grid grid-cols-1 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs md:grid-cols-6">
              <input value={atk.name} onChange={(e) => updateAttack(atk.id, { name: e.target.value })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 md:col-span-2" placeholder="Nome" />
              <select value={atk.damageType} onChange={(e) => updateAttack(atk.id, { damageType: e.target.value as DamageType })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
                {DAMAGE_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
              </select>
              <label className="flex items-center gap-1">Dano<input type="number" min={0} value={atk.baseDamage} onChange={(e) => updateAttack(atk.id, { baseDamage: Number(e.target.value) })} className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1" /></label>
              <label className="flex items-center gap-1">Alc<input type="number" min={1} max={20} value={atk.range} onChange={(e) => updateAttack(atk.id, { range: Number(e.target.value) })} className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1" /></label>
              <button type="button" onClick={() => removeAttack(atk.id)} className="rounded bg-rose-900/60 px-2 py-1 text-rose-200 hover:bg-rose-800">Remover</button>

              <div className="flex flex-wrap items-center gap-3 border-t border-slate-800 pt-2 md:col-span-6">
                <label className="flex items-center gap-1">PA<input type="number" min={1} max={5} value={atk.actionCost} onChange={(e) => updateAttack(atk.id, { actionCost: Number(e.target.value) })} className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1" /></label>
                <label className="flex items-center gap-1">+d6<input type="number" min={0} max={10} value={atk.bonusDice ?? 0} onChange={(e) => updateAttack(atk.id, { bonusDice: Number(e.target.value) || undefined })} className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1" /></label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(atk.isArea)} onChange={(e) => updateAttack(atk.id, { isArea: e.target.checked })} />Área</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={Boolean(atk.isSpecialOncePerCombat)} onChange={(e) => updateAttack(atk.id, { isSpecialOncePerCombat: e.target.checked })} />Especial 1x/combate</label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(atk.unlockCondition)} onChange={(e) => updateAttack(atk.id, { unlockCondition: e.target.checked ? { metric: 'REMAINING_LTE', value: 4 } : undefined })} />
                  Condição de desbloqueio
                </label>
                {atk.unlockCondition && <TriggerFields trigger={atk.unlockCondition} onChange={(next) => updateAttack(atk.id, { unlockCondition: next })} />}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-violet-300">Regras de comportamento</h3>
          <button type="button" onClick={addRule} className="rounded bg-violet-500 px-2.5 py-1 text-xs font-bold text-slate-950">+ Regra</button>
        </div>
        <div className="space-y-2">
          {bp.rules.map((rule) => (
            <div key={rule.id} className="space-y-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                <input value={rule.name} onChange={(e) => updateRule(rule.id, { name: e.target.value })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1 md:col-span-2" placeholder="Nome da regra" />
                <select value={rule.actionType} onChange={(e) => updateRule(rule.id, { actionType: e.target.value as RuleActionType })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
                  {RULE_ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
                <button type="button" onClick={() => removeRule(rule.id)} className="rounded bg-rose-900/60 px-2 py-1 text-rose-200 hover:bg-rose-800">Remover</button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-slate-400">Gatilho:</span>
                <TriggerFields trigger={rule.trigger} onChange={(next) => updateRule(rule.id, { trigger: next })} />
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={rule.once} onChange={(e) => updateRule(rule.id, { once: e.target.checked })} />Uma vez</label>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {rule.actionType === 'CHANGE_STANCE' && (
                  <label className="flex items-center gap-2">Postura:
                    <select value={rule.nextStance ?? 'FRENETICO'} onChange={(e) => updateRule(rule.id, { nextStance: e.target.value as AIBehaviorStance })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
                      {STANCES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </label>
                )}
                {(rule.actionType === 'ADD_DICE' || rule.actionType === 'ADD_ACTIONS' || rule.actionType === 'SUMMON_MOOKS') && (
                  <label className="flex items-center gap-2">Valor:
                    <input type="number" value={rule.numericValue ?? 1} onChange={(e) => updateRule(rule.id, { numericValue: Number(e.target.value) })} className="w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1" />
                  </label>
                )}
                {rule.actionType === 'SET_RESILIENCE' && (
                  <label className="flex items-center gap-2">Resiliência:
                    <select value={rule.booleanValue ? 'on' : 'off'} onChange={(e) => updateRule(rule.id, { booleanValue: e.target.value === 'on' })} className="rounded border border-slate-700 bg-slate-900 px-2 py-1">
                      <option value="on">Ativar</option>
                      <option value="off">Desativar</option>
                    </select>
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      <EnemyLootSection
        itemPool={itemPool}
        lootPool={bp.lootPool ?? []}
        onChangeLoot={(next: EnemyLootEntry[]) => setBp((prev) => ({ ...prev, lootPool: next }))}
      />

      <section className="space-y-2">
        <h3 className="text-sm font-bold text-slate-300">JSON (preview)</h3>
        <pre className="max-h-72 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-300">{JSON.stringify(bp, null, 2)}</pre>
      </section>
    </div>
  );
}
