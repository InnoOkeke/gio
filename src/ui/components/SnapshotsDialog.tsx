import { useMemo, useState } from 'react';
import type { Lang } from '../../i18n/types.js';
import { execute } from '../../logo/index.js';
import { useLang, useT } from '../lang';
import { clearSnapshots, readSnapshots, type SnapshotEntry } from '../snapshots/state';
import { CloseIcon, ResetIcon, TrashIcon } from './icons';
import { Sheet } from './Sheet';

const COPY: Record<Lang, { title: string; intro: string; empty: string; restore: string; clear: string }> = {
  en: {
    title: 'Version history',
    intro: 'Recover an earlier run of your drawing — even after reloading or clearing the stage.',
    empty: 'Run or save a drawing first and Gio will keep recent snapshots here.',
    restore: 'Restore',
    clear: 'Clear history',
  },
  pcm: {
    title: 'Version history',
    intro: 'Bring back earlier step of your drawing — even if you don clear or reload page.',
    empty: 'Run or save drawing first so Gio go keep snapshot here.',
    restore: 'Bring back',
    clear: 'Clear',
  },
  fr: {
    title: 'Historique des versions',
    intro: 'Retrouve une etape precedente de ton dessin — meme apres avoir efface ou recharge.',
    empty: 'Execute ou sauve un dessin pour garder des instantanes ici.',
    restore: 'Restaurer',
    clear: 'Effacer',
  },
  es: {
    title: 'Historial de versiones',
    intro: 'Recupera una version anterior de tu dibujo incluso despues de borrar o recargar.',
    empty: 'Ejecuta o guarda un dibujo primero para guardar copias aqui.',
    restore: 'Restaurar',
    clear: 'Borrar',
  },
};

function SnapThumb({ code }: { code: string }) {
  const lines = useMemo(() => {
    const res = execute(code);
    if (!res.ok) return [];
    const out: { x1: number; y1: number; x2: number; y2: number; color: string }[] = [];
    for (const e of res.result.events) {
      if (e.type === 'clear') out.length = 0;
      else if (e.type === 'line') out.push({ x1: e.x1, y1: -e.y1, x2: e.x2, y2: -e.y2, color: e.color });
    }
    return out;
  }, [code]);

  return (
    <svg viewBox="-160 -160 320 320" width="64" height="64" className="shrink-0 rounded-[12px] border border-line bg-white" aria-hidden="true">
      {lines.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} strokeWidth="5" strokeLinecap="round" />
      ))}
    </svg>
  );
}

interface SnapshotsDialogProps {
  onRestore(entry: SnapshotEntry): void;
  onClose(): void;
}

export default function SnapshotsDialog({ onRestore, onClose }: SnapshotsDialogProps) {
  const { lang } = useLang();
  const t = useT();
  const copy = COPY[lang] ?? COPY.en;
  const [entries, setEntries] = useState<SnapshotEntry[]>(() => readSnapshots());

  return (
    <Sheet open variant="sheet" labelledBy="snapshots-title" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-4 pt-1 sm:p-5">
        <div className="flex items-center justify-between gap-3" data-sheet-header>
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#fff4cc] text-[#8a5a00]" aria-hidden="true">
              <ResetIcon size={22} />
            </span>
            <div className="min-w-0">
              <h2 id="snapshots-title" className="m-0 text-[22px] font-black leading-tight text-ink">
                {copy.title}
              </h2>
              <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.intro}</p>
            </div>
          </div>
          <button type="button" className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]" onClick={onClose} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </div>

        {entries.length === 0 ? (
          <p className="m-0 rounded-[18px] bg-paper-3 p-4 text-[15px] font-semibold text-ink-2">{copy.empty}</p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {entries.map((item) => (
              <div key={item.id} className="rounded-[18px] bg-paper-3 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <SnapThumb code={item.code} />
                  <div className="min-w-0">
                    <div className="text-[16px] font-black text-ink truncate">{item.title}</div>
                    <div className="text-[14px] font-semibold text-ink-2 truncate">{item.at}</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary min-h-[48px] shrink-0"
                  onClick={() => {
                    onClose();
                    onRestore(item);
                  }}
                >
                  {copy.restore}
                </button>
              </div>
            ))}
            <button
              type="button"
              className="btn btn-ghost min-h-[48px] text-[#ef5a4c] self-end"
              onClick={() => {
                clearSnapshots();
                setEntries([]);
              }}
            >
              <TrashIcon size={16} />
              <span>{copy.clear}</span>
            </button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
