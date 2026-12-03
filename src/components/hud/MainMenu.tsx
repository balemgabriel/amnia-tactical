'use client';

import { useMemo, useState } from 'react';

import { getShopLoadout } from '@/game/equipmentShop';
import { withShopLoadout } from '@/game/loadoutWithShop';
import { useShop } from '@/state/shopStore';
import type { ImportedCharacterLoadout } from '@/types/characterImport';

import { CharacterPreview, ImportCharacterPanel } from './ImportCharacterPanel';
import { EquipmentShopPanel } from './EquipmentShopPanel';

interface MainMenuProps {
  /** Prepara a arena de teste com o grupo padrão, sem iniciar o combate. */
  onPrepareArena: () => void;
  /** Inicia o combate com o personagem que está na etapa de preparação. */
  onStartCombat: () => void;
  /** Entra na área de treino com o personagem em preparação. */
  onStartTraining: () => void;
  /** Entra na área isolada de stealth com o personagem em preparação. */
  onStartStealth: () => void;
  /** Abre o editor de mapas (ferramenta exclusiva de desenvolvimento). */
  onOpenMapEditor: () => void;
  /** Exibe ferramentas de dev (editor de mapas) apenas em desenvolvimento. */
  showDevTools?: boolean;
  /** A importação guarda a ficha-base e substitui carteira/itens da loja. */
  onImport: (loadout: ImportedCharacterLoadout) => void;
}

type View = 'menu' | 'import' | 'prepare' | 'prepare-training' | 'prepare-stealth' | 'shop';

const TITLES: Record<View, string> = {
  menu: 'Escolha sua próxima ação',
  import: 'Importar ficha do Amnia v2',
  prepare: 'Personagem pronto para a arena',
  'prepare-training': 'Personagem pronto para treinar',
  'prepare-stealth': 'Personagem pronto para testar furtividade',
  shop: 'Loja de equipamentos',
};

const DESCRIPTIONS: Record<View, string> = {
  menu: 'Entre na arena de playtest, visite a loja de equipamentos ou traga uma ficha do criador do Amnia v2.',
  import: 'Cole o código exportado ou o JSON, valide a prévia e revise o personagem antes do combate.',
  prepare:
    'Revise o personagem antes da arena: compre equipamentos com zigs ou vá direto para o combate.',
  'prepare-training':
    'Teste escalada, pulo e combate sem risco: os dummies não atacam e revivem ao morrer.',
  'prepare-stealth':
    'Área isolada: cones por tier, ruído 0-3 e Furtividade + DES. As sentinelas não atacam.',
  shop: 'Compre com zigs, equipamentos e aliados antes de entrar na arena de teste.',
};

/** Portal pequeno: o jogo só é montado depois que o jogador escolhe uma opção. */
export function MainMenu({
  onPrepareArena,
  onStartCombat,
  onStartTraining,
  onStartStealth,
  onOpenMapEditor,
  showDevTools = false,
  onImport,
}: MainMenuProps) {
  const [view, setView] = useState<View>('menu');
  const [shopReturn, setShopReturn] = useState<View>('prepare');
  const [pendingLoadout, setPendingLoadout] = useState<ImportedCharacterLoadout | null>(
    null,
  );
  const shop = useShop();

  /** O resumo reflete o que a cena receberá, já com os bônus da loja. */
  const previewLoadout = useMemo(
    () => withShopLoadout(pendingLoadout, getShopLoadout(shop.state)),
    [pendingLoadout, shop.state],
  );

  function prepareDefaultArena() {
    onPrepareArena();
    setPendingLoadout(null);
    setView('prepare');
  }

  function prepareTraining() {
    // Não limpa a ficha-base: a área de treino usa o personagem já escolhido.
    setView('prepare-training');
  }

  function prepareStealth() {
    // Não limpa a ficha-base: a área de stealth usa o personagem já escolhido.
    setView('prepare-stealth');
  }

  function applyImport(loadout: ImportedCharacterLoadout) {
    onImport(loadout);
    setPendingLoadout(loadout);
    setView('prepare');
  }

  return (
    <main className="flex h-screen items-center justify-center overflow-hidden p-4 text-slate-100">
      <div className="hud-panel w-full max-w-2xl px-5 py-6 text-center md:px-8 md:py-9">
        <p className="font-display text-[11px] uppercase tracking-[0.3em] text-amber-300/80">
          Amnia Tactical
        </p>
        <h1 className="mt-1 font-display text-3xl tracking-wide text-amber-200 md:text-4xl">
          {TITLES[view]}
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
          {DESCRIPTIONS[view]}
        </p>

        {view === 'menu' ? (
          <div className="mx-auto mt-7 flex w-full max-w-md flex-col gap-3">
            <MenuOption
              icon="📜"
              label="Importar Ficha do Amniav2"
              detail="Usar um personagem do criador de fichas"
              onClick={() => setView('import')}
            />
            <MenuOption
              icon="⚔"
              label="Arena de test"
              detail="Playtest isométrico: revisar personagem, comprar ou lutar"
              onClick={prepareDefaultArena}
            />
            <MenuOption
              icon="🎯"
              label="Área de Treino"
              detail="Escalar, pular e testar combate: dummies não atacam e revivem"
              onClick={prepareTraining}
            />
            <MenuOption
              icon="🥷"
              label="Área de Testes de Furtividade"
              detail="Cones, ruído e percepção por tier sem afetar o combate normal"
              onClick={prepareStealth}
            />
            <button
              type="button"
              onClick={() => {
                setShopReturn('prepare');
                setView('shop');
              }}
              className="mx-auto flex w-full max-w-md items-center justify-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/40 px-4 py-2 text-xs font-semibold text-slate-400 transition hover:border-amber-500/50 hover:text-amber-200"
            >
              <span aria-hidden="true">🛒</span>
              Loja de equipamentos · {shop.state.zigs} zigs
              <span className="text-amber-300">›</span>
            </button>
            <MenuOption icon="🎓" label="Tutorial" detail="Em breve" disabled />
            {showDevTools && (
              <MenuOption
                icon="🛠"
                label="Editor de Mapas"
                detail="Dev: grid 4–20, obstáculos, paredes, portas e janelas"
                onClick={onOpenMapEditor}
              />
            )}
          </div>
        ) : view === 'import' ? (
          <div className="mt-6 text-left">
            <button
              type="button"
              onClick={() => setView('menu')}
              className="mb-3 rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
            >
              ‹ Voltar ao menu
            </button>
            <ImportCharacterPanel
              initiallyOpen
              applyLabel="Ver personagem e escolher"
              onApply={applyImport}
            />
          </div>
        ) : view === 'shop' ? (
          <EquipmentShopPanel
            onClose={() => setView(shopReturn)}
            onEnterArena={
              shopReturn === 'prepare-training'
                ? onStartTraining
                : shopReturn === 'prepare-stealth'
                  ? onStartStealth
                  : onStartCombat
            }
          />
        ) : view === 'prepare-training' ? (
          <PreparePanel
            loadout={previewLoadout}
            sourceLabel={pendingLoadout ? 'Ficha importada' : 'Playtest padrão'}
            zigs={shop.state.zigs}
            onShop={() => {
              setShopReturn('prepare-training');
              setView('shop');
            }}
            onFight={onStartTraining}
            onBack={() => setView('menu')}
            fightLabel="Entrar na área de treino"
          />
        ) : view === 'prepare-stealth' ? (
          <PreparePanel
            loadout={previewLoadout}
            sourceLabel={pendingLoadout ? 'Ficha importada' : 'Playtest padrão'}
            zigs={shop.state.zigs}
            onShop={() => {
              setShopReturn('prepare-stealth');
              setView('shop');
            }}
            onFight={onStartStealth}
            onBack={() => setView('menu')}
            fightLabel="Entrar na área de furtividade"
          />
        ) : (
          <PreparePanel
            loadout={previewLoadout}
            sourceLabel={pendingLoadout ? 'Ficha importada' : 'Playtest padrão'}
            zigs={shop.state.zigs}
            onShop={() => {
              setShopReturn('prepare');
              setView('shop');
            }}
            onFight={onStartCombat}
            onBack={() => setView('menu')}
          />
        )}
      </div>
    </main>
  );
}

function PreparePanel({
  loadout,
  sourceLabel,
  zigs,
  onShop,
  onFight,
  onBack,
  fightLabel = '⚔ Ir direto para o combate',
}: {
  loadout: ImportedCharacterLoadout;
  sourceLabel: string;
  zigs: number;
  onShop: () => void;
  onFight: () => void;
  onBack: () => void;
  fightLabel?: string;
}) {
  const equipped = loadout.shop?.equipped.length ?? 0;
  const companions = loadout.shop?.companions.length ?? 0;

  return (
    <div className="mt-4 text-left">
      <button
        type="button"
        onClick={onBack}
        className="rounded-lg border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-400 hover:border-slate-600 hover:text-slate-200"
      >
        ‹ Menu
      </button>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-400/5 px-3 py-2">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-amber-300/80">
            Personagem em preparação
          </p>
          <p className="font-display text-lg text-amber-200">{loadout.stats.name}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
          <span className="rounded border border-amber-500/30 px-2 py-1 text-amber-200">
            {zigs} zigs
          </span>
          <span className="rounded border border-slate-700 px-2 py-1">
            {equipped} equipamento(s)
          </span>
          <span className="rounded border border-slate-700 px-2 py-1">
            {companions} companheiro(s)
          </span>
        </div>
      </div>

      <div className="mt-3 max-h-[52vh] overflow-y-auto pr-1">
        <CharacterPreview loadout={loadout} sourceLabel={sourceLabel} />
      </div>

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onShop}
          className="rounded-lg border border-amber-500/50 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400/20"
        >
          🛒 Comprar equipamento
        </button>
        <button
          type="button"
          onClick={onFight}
          className="rounded-lg border border-brass bg-brass/10 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-brass/20"
        >
          {fightLabel}
        </button>
      </div>
    </div>
  );
}

function MenuOption({
  icon,
  label,
  detail,
  disabled = false,
  onClick,
}: {
  icon: string;
  label: string;
  detail: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-lg border px-5 py-4 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-amber-300 ${
        disabled
          ? 'cursor-not-allowed border-slate-900 bg-slate-950/50 text-slate-600'
          : 'border-brass/50 bg-slate-950/70 text-slate-100 hover:border-brass hover:bg-amber-400/10'
      }`}
    >
      <span aria-hidden="true" className={`text-2xl ${disabled ? 'opacity-40' : ''}`}>
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg text-inherit">{label}</span>
        <span className="block text-[11px] text-slate-500">{detail}</span>
      </span>
      {!disabled && (
        <span aria-hidden="true" className="text-amber-300">
          ›
        </span>
      )}
    </button>
  );
}
