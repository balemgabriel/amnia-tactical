import { notFound } from 'next/navigation';
import { EnemyEditor } from '@/components/editor/EnemyEditor';

export default function EnemyEditorPage() {
  const enabled = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_ENABLE_ENEMY_EDITOR === '1';
  if (!enabled) notFound();

  return (
    <main className="min-h-screen bg-slate-950 p-4 md:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-rose-300">Dev tool</p>
          <h1 className="text-2xl font-bold text-slate-100">Enemy Editor / Blueprint</h1>
          <p className="mt-1 text-sm text-slate-400">
            Crie e exporte blueprints JSON de inimigos (tier, relógio, ataques e regras por gatilho).
          </p>
        </div>
        <EnemyEditor />
      </div>
    </main>
  );
}
