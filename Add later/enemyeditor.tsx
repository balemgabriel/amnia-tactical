'use client';

import { useState } from 'react';

import { TIER_SPECS } from '@/game/combat/enemies';
import type {
  AIBehaviorStance,
  BehaviorRuleDef,
  ConditionTrigger,
  EnemyAttackDef,
  EnemyBlueprint,
  RuleActionType,
  TriggerMetric,
} from '@/game/combat/enemyBlueprint';
import type { DamageType, EnemyTier } from '@/game/combat/types';

function makeId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

const DEFAULT_BLUEPRINT: EnemyBlueprint = {
  version: 1,
  id: 'inimigo-custom-1',
  name: 'Guardião das Cinzas',
  tier: 'ELITE',
  maxClockSegments: 8,
  dicePool: 6,
  baseDamage: 3,
  baseStance: 'AGRESSIVO',
  flags: {
    resilience: true,
    innateArmor: 0,
    bluntWeakness: false,
    soulShield: false,
    weakPoints: { head: 1 },
  },
  attacks: [
    {
      id: 'atk-basico',
      name: 'Golpe de Alabarda',
      damageType: 'CORTANTE',
      baseDamage: 3,
      range: 1,
      actionCost: 1,
    },
    {
      id: 'atk-furia',
      name: 'Erupção Desesperada',
      damageType: 'MAGICO',
      baseDamage: 5,
      range: 2,
      actionCost: 1,
      bonusDice: 2,
      isArea: true,
      unlockCondition: { metric: 'REMAINING_LTE', value: 4 },
    },
  ],
  rules: [
    {
      id: 'rule-1',
      name: 'Frenesi abaixo da metade',
      trigger: { metric: 'CLOCK_PERCENT_GTE', value: 0.5 },
      actionType: 'ADD_DICE',
      numericValue: 1,
      once: true,
    },
  ],
};

export function EnemyEditor({
  onExportToGame,
}: {
  onExportToGame?: (blueprint: EnemyBlueprint) => void;
}) {
  const [bp, setBp] = useState<EnemyBlueprint>(DEFAULT_BLUEPRINT);

  function handleTierChange(tier: EnemyTier) {
    const spec = TIER_SPECS[tier];
    setBp((prev) => ({
      ...prev,
      tier,
      maxClockSegments: spec.defaultClock,
      dicePool: spec.defaultDice,
      baseDamage: spec.baseDamage,
      flags: { ...prev.flags, resilience: spec.defaultResilience },
    }));
  }

  function addAttack() {
    const nextAtk: EnemyAttackDef = {
      id: makeId('atk'),
      name: 'Novo Ataque',
      damageType: 'CORTANTE',
      baseDamage: bp.baseDamage,
      range: 1,
      actionCost: 1,
    };
    setBp((prev) => ({ ...prev, attacks: [...prev.attacks, nextAtk] }));
  }

  function updateAttack(id: string, patch: Partial<EnemyAttackDef>) {
    setBp((prev) => ({
      ...prev,
      attacks: prev.attacks.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }

  function removeAttack(id: string) {
    setBp((prev) => ({
      ...prev,
      attacks: prev.attacks.filter((a) => a.id !== id),
    }));
  }

  function addRule() {
    const nextRule: BehaviorRuleDef = {
      id: makeId('rule'),
      name: 'Nova Regra',
      trigger: { metric: 'REMAINING_LTE', value: 4 },
      actionType: 'CHANGE_STANCE',
      nextStance: 'FRENETICO',
      once: true,
    };
    setBp((prev) => ({ ...prev, rules: [...prev.rules, nextRule] }));
  }

  function updateRule(id: string, patch: Partial<BehaviorRuleDef>) {
    setBp((prev) => ({
      ...prev,
      rules: prev.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  }

  function removeRule(id: string) {
    setBp((prev) => ({
      ...prev,
      rules: prev.rules.filter((r) => r.id !== id),
    }));
  }

  function downloadJson() {
    const json = JSON.stringify(bp, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bp.name.toLowerCase().replace(/\s+/g, '-') || 'inimigo'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJson(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = JSON.parse(String(reader.result)) as EnemyBlueprint;
      setBp(parsed);
    };
    reader.readAsText(file);
  }

  const spec = TIER_SPECS[bp.tier];

  return (
    <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-rose-300">
          Criador de Inimigos — Amnia
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={downloadJson}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950"
          >
            Salvar Inimigo (.json)
          </button>
          <label className="cursor-pointer rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold hover:bg-slate-700">
            Carregar .json
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => importJson(e.target.files?.[0])}
            />
          </label>
          {onExportToGame && (
            <button
              type="button"
              onClick={() => onExportToGame(bp)}
              className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950"
            >
              Usar no Combate
            </button>
          )}
        </div>
      </div>

      {/* Dados Básicos e Tier */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="block text-xs text-slate-400">Nome</label>
          <input
            value={bp.name}
            onChange={(e) => setBp({ ...bp, name: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400">Tier</label>
          <select
            value={bp.tier}
            onChange={(e) => handleTierChange(e.target.value as EnemyTier)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          >
            <option value="MOOK">MOOK (Capanga)</option>
            <option value="ROOK">ROOK (Padrão)</option>
            <option value="ELITE">ELITE</option>
            <option value="LENDARIO">LENDÁRIO</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-slate-400">
            Relógio ({spec.minClock}–{spec.maxClock} padrão)
          </label>
          <input
            type="number"
            min={1}
            max={30}
            value={bp.maxClockSegments}
            onChange={(e) =>
              setBp({ ...bp, maxClockSegments: Number(e.target.value) })
            }
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-slate-400">
            Pilha d6 ({spec.minDice}–{spec.maxDice}d6)
          </label>
          <input
            type="number"
            min={1}
            max={15}
            value={bp.dicePool}
            onChange={(e) => setBp({ ...bp, dicePool: Number(e.target.value) })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Postura Inicial e Flags */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-3 md:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-300">
            Comportamento Base (IA)
          </label>
          <select
            value={bp.baseStance}
            onChange={(e) =>
              setBp({ ...bp, baseStance: e.target.value as AIBehaviorStance })
            }
            className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs"
          >
            <option value="AGRESSIVO">Agressivo (Persegue e bate)</option>
            <option value="TATICO_DISTANCIA">Tático à Distância</option>
            <option value="DEFENSIVO">Defensivo (Guarda posição)</option>
            <option value="FRENETICO">Frenético (Prioriza dano máximo)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(bp.flags.resilience)}
              onChange={(e) =>
                setBp({
                  ...bp,
                  flags: { ...bp.flags, resilience: e.target.checked },
                })
              }
            />
            Resilience (÷2 dano)
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(bp.flags.bluntWeakness)}
              onChange={(e) =>
                setBp({
                  ...bp,
                  flags: { ...bp.flags, bluntWeakness: e.target.checked },
                })
              }
            />
            Blunt Weakness (2x Contundente)
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={Boolean(bp.flags.soulShield)}
              onChange={(e) =>
                setBp({
                  ...bp,
                  flags: { ...bp.flags, soulShield: e.target.checked },
                })
              }
            />
            Soul Shield
          </label>
          <label className="flex items-center gap-1.5">
            Innate Armor:
            <input
              type="number"
              min={0}
              max={5}
              value={bp.flags.innateArmor ?? 0}
              onChange={(e) =>
                setBp({
                  ...bp,
                  flags: {
                    ...bp.flags,
                    innateArmor: Number(e.target.value) || undefined,
                  },
                })
              }
              className="w-12 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5"
            />
          </label>
        </div>
      </div>

      {/* Lista de Ataques */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-amber-300">Ataques</h3>
          <button
            type="button"
            onClick={addAttack}
            className="rounded bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950"
          >
            + Adicionar Ataque
          </button>
        </div>

        <div className="space-y-2">
          {bp.attacks.map((atk) => (
            <div
              key={atk.id}
              className="grid grid-cols-1 gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs md:grid-cols-6"
            >
              <input
                value={atk.name}
                onChange={(e) => updateAttack(atk.id, { name: e.target.value })}
                placeholder="Nome do ataque"
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1 md:col-span-2"
              />
              <select
                value={atk.damageType}
                onChange={(e) =>
                  updateAttack(atk.id, {
                    damageType: e.target.value as DamageType,
                  })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
              >
                <option value="CORTANTE">Cortante</option>
                <option value="PERFURANTE">Perfurante</option>
                <option value="CONTUNDENTE">Contundente</option>
                <option value="MAGICO">Mágico</option>
              </select>
              <label className="flex items-center gap-1">
                Dano:
                <input
                  type="number"
                  min={1}
                  value={atk.baseDamage}
                  onChange={(e) =>
                    updateAttack(atk.id, { baseDamage: Number(e.target.value) })
                  }
                  className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1"
                />
              </label>
              <label className="flex items-center gap-1">
                Alc:
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={atk.range}
                  onChange={(e) =>
                    updateAttack(atk.id, { range: Number(e.target.value) })
                  }
                  className="w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-1"
                />
              </label>
              <button
                type="button"
                onClick={() => removeAttack(atk.id)}
                className="rounded bg-rose-900/60 px-2 py-1 text-rose-200 hover:bg-rose-800"
              >
                Remover
              </button>

              {/* Condição de Desbloqueio do Ataque */}
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2 md:col-span-6">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={Boolean(atk.unlockCondition)}
                    onChange={(e) =>
                      updateAttack(atk.id, {
                        unlockCondition: e.target.checked
                          ? { metric: 'REMAINING_LTE', value: 4 }
                          : undefined,
                      })
                    }
                  />
                  Só liberar sob condição:
                </label>

                {atk.unlockCondition && (
                  <ConditionFields
                    trigger={atk.unlockCondition}
                    onChange={(next) =>
                      updateAttack(atk.id, { unlockCondition: next })
                    }
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Regras de Comportamento Programável */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-purple-300">
            Regras de Comportamento &amp; Fases (Gatilhos)
          </h3>
          <button
            type="button"
            onClick={addRule}
            className="rounded bg-purple-500 px-2.5 py-1 text-xs font-bold text-slate-950"
          >
            + Nova Regra
          </button>
        </div>

        <div className="space-y-2">
          {bp.rules.map((rule) => (
            <div
              key={rule.id}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950 p-3 text-xs"
            >
              <input
                value={rule.name}
                onChange={(e) => updateRule(rule.id, { name: e.target.value })}
                className="w-40 rounded border border-slate-700 bg-slate-900 px-2 py-1"
              />

              <span className="text-slate-400">Quando</span>
              <ConditionFields
                trigger={rule.trigger}
                onChange={(next) => updateRule(rule.id, { trigger: next })}
              />

              <span className="text-slate-400">→</span>
              <select
                value={rule.actionType}
                onChange={(e) =>
                  updateRule(rule.id, {
                    actionType: e.target.value as RuleActionType,
                  })
                }
                className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
              >
                <option value="CHANGE_STANCE">Mudar Postura IA</option>
                <option value="ADD_DICE">Ganhar +Xd6</option>
                <option value="ADD_ACTIONS">Ganhar +X Ações</option>
                <option value="SET_RESILIENCE">Alterar Resilience</option>
                <option value="SUMMON_MOOKS">Invocar Capangas</option>
              </select>

              {rule.actionType === 'CHANGE_STANCE' ? (
                <select
                  value={rule.nextStance ?? 'FRENETICO'}
                  onChange={(e) =>
                    updateRule(rule.id, {
                      nextStance: e.target.value as AIBehaviorStance,
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
                >
                  <option value="AGRESSIVO">Agressivo</option>
                  <option value="TATICO_DISTANCIA">Tático à Distância</option>
                  <option value="DEFENSIVO">Defensivo</option>
                  <option value="FRENETICO">Frenético</option>
                </select>
              ) : rule.actionType === 'SET_RESILIENCE' ? (
                <select
                  value={rule.booleanValue ? 'true' : 'false'}
                  onChange={(e) =>
                    updateRule(rule.id, {
                      booleanValue: e.target.value === 'true',
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1"
                >
                  <option value="false">Desativar</option>
                  <option value="true">Ativar</option>
                </select>
              ) : (
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={rule.numericValue ?? 1}
                  onChange={(e) =>
                    updateRule(rule.id, { numericValue: Number(e.target.value) })
                  }
                  className="w-14 rounded border border-slate-700 bg-slate-900 px-2 py-1"
                />
              )}

              <button
                type="button"
                onClick={() => removeRule(rule.id)}
                className="ml-auto rounded bg-rose-900/60 px-2 py-1 text-rose-200"
              >
                Remover
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function ConditionFields({
  trigger,
  onChange,
}: {
  trigger: ConditionTrigger;
  onChange: (next: ConditionTrigger) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <select
        value={trigger.metric}
        onChange={(e) =>
          onChange({ ...trigger, metric: e.target.value as TriggerMetric })
        }
        className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
      >
        <option value="REMAINING_LTE">Integridade restante ≤</option>
        <option value="CLOCK_STEP_GTE">Passo do Relógio ≥</option>
        <option value="CLOCK_PERCENT_GTE">% do Relógio ≥ (ex: 0.5)</option>
      </select>
      <input
        type="number"
        step={trigger.metric === 'CLOCK_PERCENT_GTE' ? 0.05 : 1}
        min={0}
        value={trigger.value}
        onChange={(e) => onChange({ ...trigger, value: Number(e.target.value) })}
        className="w-16 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs"
      />
    </div>
  );
}