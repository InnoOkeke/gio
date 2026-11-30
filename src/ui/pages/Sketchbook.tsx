import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Lang } from '../../i18n/types.js';
import { execute } from '../../logo/index.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { PlayIcon, PlusIcon, PrintIcon, TrashIcon } from '../components/icons';
import { useLang, useT } from '../lang';
import { useMode } from '../mode';
import {
  deleteSketch,
  duplicateSketch,
  queueSketchForStudio,
  readDraftForSketchbook,
  readSketchbook,
  saveToSketchbook,
  type SketchItem,
} from '../sketchbook/state';

interface SketchCopy {
  eyebrow: string;
  title: string;
  intro: string;
  saveDraft: string;
  saveStarter: string;
  printBook: string;
  emptyTitle: string;
  emptyBody: string;
  openStudio: string;
  remixBtn: string;
  remixSuffix: string;
  deleteBtn: string;
  savedToast: string;
  footer: string;
  sampleTitle: string;
}

const COPY: Record<Lang, SketchCopy> = {
  en: {
    eyebrow: 'My Sketchbook',
    title: 'Your offline art wall',
    intro: 'Save up to 40 turtle drawings right in this browser, reopen or remix them anytime, or print a mini art book.',
    saveDraft: 'Save current draft',
    saveStarter: 'Add sample drawing',
    printBook: 'Print Mini Art Book',
    emptyTitle: 'Your sketchbook is waiting',
    emptyBody: 'Save a drawing from Studio Picture menu or click above to add a sample turtle creation.',
    openStudio: 'Open',
    remixBtn: 'Remix',
    remixSuffix: 'Remix',
    deleteBtn: 'Delete',
    savedToast: 'Saved to My Sketchbook!',
    footer: 'Drawings stay locally in browser storage under gio.sketchbook — completely private and offline.',
    sampleTitle: 'Rainbow Hexagon',
  },
  pcm: {
    eyebrow: 'My Sketchbook',
    title: 'Your offline art wall',
    intro: 'Save up to 40 turtle drawings inside dis browser, open or remix dem anytime, or print mini art book.',
    saveDraft: 'Save current draft',
    saveStarter: 'Add sample drawing',
    printBook: 'Print Mini Art Book',
    emptyTitle: 'Your sketchbook still empty',
    emptyBody: 'Save drawing from Studio Picture menu or press button up to add sample drawing.',
    openStudio: 'Open',
    remixBtn: 'Remix',
    remixSuffix: 'Remix',
    deleteBtn: 'Delete',
    savedToast: 'Don save inside My Sketchbook!',
    footer: 'Drawings dey stay inside browser storage under gio.sketchbook — private and offline.',
    sampleTitle: 'Rainbow Hexagon',
  },
  fr: {
    eyebrow: 'Mon carnet',
    title: 'Ton mur de dessins hors ligne',
    intro: 'Garde jusqu a 40 dessins tortue dans ce navigateur, rouvre ou remixe-les a tout moment, ou imprime un mini livre.',
    saveDraft: 'Sauver le brouillon',
    saveStarter: 'Ajouter un exemple',
    printBook: 'Imprimer le mini livre',
    emptyTitle: 'Ton carnet attend ton premier dessin',
    emptyBody: 'Enregistre un dessin depuis le menu Image du Studio ou ajoute un modele ci-dessus.',
    openStudio: 'Ouvrir',
    remixBtn: 'Remixer',
    remixSuffix: 'Remix',
    deleteBtn: 'Supprimer',
    savedToast: 'Enregistre dans Mon carnet !',
    footer: 'Tes dessins restent en local sous gio.sketchbook — prives et disponibles hors ligne.',
    sampleTitle: 'Hexagone arc-en-ciel',
  },
  es: {
    eyebrow: 'Mi cuaderno',
    title: 'Tu mural de arte sin conexion',
    intro: 'Guarda hasta 40 dibujos tortuga en este navegador, abrelos o remezclalos cuando quieras, o imprime un mini libro.',
    saveDraft: 'Guardar borrador',
    saveStarter: 'Agregar ejemplo',
    printBook: 'Imprimir mini libro',
    emptyTitle: 'Tu cuaderno esta esperando',
    emptyBody: 'Guarda un dibujo desde el menu Dibujo del Estudio o agrega uno de prueba arriba.',
    openStudio: 'Abrir',
    remixBtn: 'Remezclar',
    remixSuffix: 'Remix',
    deleteBtn: 'Borrar',
    savedToast: 'Guardado en Mi cuaderno!',
    footer: 'Tus dibujos se quedan en el navegador bajo gio.sketchbook — privados y sin conexion.',
    sampleTitle: 'Hexagono arcoiris',
  },
};

function SketchThumb({ code }: { code: string }) {
  const art = useMemo(() => {
    const res = execute(code);
    if (!res.ok) return { bg: '#ffffff', lines: [], dots: [] };
    let bg = '#ffffff';
    const lines: { x1: number; y1: number; x2: number; y2: number; color: string; size: number }[] = [];
    const dots: { x: number; y: number; r: number; color: string }[] = [];
    for (const e of res.result.events) {
      if (e.type === 'clear') {
        lines.length = 0;
        dots.length = 0;
      } else if (e.type === 'background') {
        bg = e.color;
      } else if (e.type === 'line') {
        lines.push({ x1: e.x1, y1: -e.y1, x2: e.x2, y2: -e.y2, color: e.color, size: e.size });
      } else if (e.type === 'dot') {
        dots.push({ x: e.x, y: -e.y, r: e.r, color: e.color });
      }
    }
    return { bg, lines, dots };
  }, [code]);

  return (
    <svg viewBox="-160 -160 320 320" width="100%" className="aspect-square rounded-[18px] border border-line block" style={{ background: art.bg }} aria-hidden="true">
      {art.lines.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} strokeWidth={Math.max(2, l.size)} strokeLinecap="round" />
      ))}
      {art.dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={Math.max(2, d.r)} fill={d.color} />
      ))}
    </svg>
  );
}

export default function Sketchbook() {
  const { lang } = useLang();
  const { mode } = useMode();
  const t = useT();
  const navigate = useNavigate();
  const copy = COPY[lang] ?? COPY.en;
  const effectiveMode = mode ?? 'coder';
  const [items, setItems] = useState<SketchItem[]>(() => readSketchbook());
  const [note, setNote] = useState<string | null>(null);
  const draft = useMemo(() => readDraftForSketchbook(), []);

  const addDraftOrSample = () => {
    const source = draft ?? {
      title: copy.sampleTitle,
      code: effectiveMode === 'little'
        ? 'SETPENCOLOR "purple\nREPEAT 6 [FD 65 RT 60]'
        : 'SETPENCOLOR "purple\nREPEAT 6 [FD 65 RT 60]',
    };
    const res = saveToSketchbook({ title: source.title, code: source.code, mode: effectiveMode });
    setItems(res.items);
    setNote(copy.savedToast);
    window.setTimeout(() => setNote(null), 2500);
  };

  const openSketch = (item: SketchItem) => {
    queueSketchForStudio(item);
    navigate('/');
  };

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="panel max-w-[1360px] w-full min-w-0 p-5 sm:p-8 flex flex-col gap-6 break-words">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/explore" className="btn btn-quiet min-h-[48px]">
              {t('mode.explore')}
            </Link>
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="eyebrow">{copy.eyebrow}</span>
          <h1 id="sketchbook-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
            {copy.title}
          </h1>
          <p className="m-0 text-[16px] font-semibold text-ink-2 max-w-[78ch]">{copy.intro}</p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button type="button" className="btn btn-primary min-h-[48px]" onClick={addDraftOrSample}>
            <PlusIcon size={18} />
            <span>{draft ? copy.saveDraft : copy.saveStarter}</span>
          </button>
          <button
            type="button"
            className="btn btn-quiet min-h-[48px]"
            disabled={items.length === 0}
            onClick={() => window.print()}
          >
            <PrintIcon size={18} />
            <span>{copy.printBook}</span>
          </button>
          {note && (
            <span className="rounded-full bg-[#e1f7ec] px-3.5 py-2 text-[14px] font-extrabold text-[#0b7a4f]">
              {note}
            </span>
          )}
        </div>

        {items.length === 0 ? (
          <section className="rounded-[24px] bg-paper-2 border border-line p-6 sm:p-8 flex flex-col gap-2 text-center">
            <h2 className="m-0 text-[20px] font-black text-ink">{copy.emptyTitle}</h2>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{copy.emptyBody}</p>
          </section>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:grid-cols-2 min-w-0">
            {items.map((item) => (
              <article key={item.id} className="min-w-0 rounded-[22px] border border-line bg-paper-2 p-4 flex flex-col gap-3 break-inside-avoid">
                <SketchThumb code={item.code} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 text-[18px] font-black text-ink truncate">{item.title}</h2>
                  <span className="rounded-full bg-white border border-line px-2.5 py-0.5 text-[14px] font-extrabold text-ink-2">
                    {item.savedAt}
                  </span>
                </div>
                <div className="no-print flex flex-wrap gap-2 pt-1">
                  <button type="button" className="btn btn-primary min-h-[48px] flex-1" onClick={() => openSketch(item)}>
                    <PlayIcon size={16} />
                    <span>{copy.openStudio}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet min-h-[48px]"
                    onClick={() => setItems(duplicateSketch(item.id, copy.remixSuffix))}
                  >
                    {copy.remixBtn}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost min-h-[48px] min-w-[48px] text-[#ef5a4c]"
                    aria-label={copy.deleteBtn}
                    onClick={() => setItems(deleteSketch(item.id))}
                  >
                    <TrashIcon size={18} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <p className="no-print m-0 text-[14px] font-semibold text-ink-3 text-center">{copy.footer}</p>
      </main>
    </div>
  );
}
