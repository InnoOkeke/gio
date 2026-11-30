import { useMemo, useState } from 'react';
import type { Lang } from '../../i18n/types.js';
import { execute } from '../../logo/index.js';
import { useLang, useT } from '../lang';
import { encodeFriendPuzzle } from '../puzzle/share';
import { CloseIcon, PlayIcon, ShareIcon, SparklesIcon } from './icons';
import { Sheet } from './Sheet';

interface PuzzleCopy {
  title: string;
  intro: string;
  nameLabel: string;
  hintLabel: string;
  hintPh: string;
  copyLink: string;
  copied: string;
  playOwn: string;
}

const COPY: Record<Lang, PuzzleCopy> = {
  en: {
    title: 'Make a puzzle for a friend',
    intro: 'Share only the faint target outline of your drawing with a clue — let a friend or parent figure out the Logo code!',
    nameLabel: 'Puzzle name',
    hintLabel: 'Clue for your friend',
    hintPh: 'e.g. Try REPEAT 4 with 90-degree turns!',
    copyLink: 'Copy puzzle link',
    copied: 'Puzzle link copied!',
    playOwn: 'Try in puzzle mode',
  },
  pcm: {
    title: 'Make puzzle give friend',
    intro: 'Share only faint shape outline of your drawing with clue — make friend or parent try code am!',
    nameLabel: 'Puzzle name',
    hintLabel: 'Clue for your friend',
    hintPh: 'like: Try REPEAT 4 with RT 90!',
    copyLink: 'Copy puzzle link',
    copied: 'Puzzle link don copy!',
    playOwn: 'Try am inside Studio',
  },
  fr: {
    title: 'Creer un defi pour un ami',
    intro: 'Partage uniquement le modele en pointilles avec un indice — un ami ou un parent devra trouver le code !',
    nameLabel: 'Nom du defi',
    hintLabel: 'Indice pour ton ami',
    hintPh: 'ex. Essaye REPEAT 4 avec des virages a 90 degres !',
    copyLink: 'Copier le lien du defi',
    copied: 'Lien du defi copie !',
    playOwn: 'Essayer en mode defi',
  },
  es: {
    title: 'Crear un reto para un amigo',
    intro: 'Comparte solo la guia suave de tu dibujo con una pista para que un amigo o familiar descubra el codigo!',
    nameLabel: 'Nombre del reto',
    hintLabel: 'Pista para tu amigo',
    hintPh: 'ej. Prueba REPEAT 4 con giros de 90 grados!',
    copyLink: 'Copiar enlace del reto',
    copied: 'Enlace del reto copiado!',
    playOwn: 'Probar como reto',
  },
};

function GuidePreviewSvg({ code }: { code: string }) {
  const lines = useMemo(() => {
    const res = execute(code);
    if (!res.ok) return [];
    const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (const e of res.result.events) {
      if (e.type === 'clear') out.length = 0;
      else if (e.type === 'line') out.push({ x1: e.x1, y1: -e.y1, x2: e.x2, y2: -e.y2 });
    }
    return out;
  }, [code]);

  return (
    <svg viewBox="-160 -160 320 320" width="100%" className="aspect-square max-h-[210px] mx-auto block rounded-[18px] border border-line bg-white" aria-hidden="true">
      {lines.map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke="#2b9bf4"
          strokeOpacity="0.48"
          strokeWidth="5"
          strokeDasharray="6 6"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}

interface PuzzleMakerDialogProps {
  defaultTitle: string;
  code: string;
  onPlayPuzzle(payload: { title: string; hint: string; target: string }): void;
  onClose(): void;
}

export default function PuzzleMakerDialog({ defaultTitle, code, onPlayPuzzle, onClose }: PuzzleMakerDialogProps) {
  const { lang } = useLang();
  const t = useT();
  const copy = COPY[lang] ?? COPY.en;
  const [name, setName] = useState(defaultTitle);
  const [hint, setHint] = useState('');
  const [copied, setCopied] = useState(false);

  const shareUrl = useMemo(() => {
    const token = encodeFriendPuzzle({ title: name, hint, target: code });
    const origin = typeof window === 'undefined' ? 'https://giogame.fun' : window.location.origin;
    return `${origin}/?puzzle=${encodeURIComponent(token)}`;
  }, [name, hint, code]);

  const copyUrl = async () => {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Sheet open variant="sheet" labelledBy="puzzle-maker-title" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-4 pt-1 sm:p-5">
        <div className="flex items-center justify-between gap-3" data-sheet-header>
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#e3f2ff] text-[#0b4f86]" aria-hidden="true">
              <SparklesIcon size={24} />
            </span>
            <div className="min-w-0">
              <h2 id="puzzle-maker-title" className="m-0 text-[22px] font-black leading-tight text-ink">
                {copy.title}
              </h2>
              <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.intro}</p>
            </div>
          </div>
          <button type="button" className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]" onClick={onClose} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </div>

        <GuidePreviewSvg code={code} />

        <div className="flex flex-col gap-1.5">
          <label htmlFor="puzzle-name-input" className="text-[14px] font-extrabold text-ink-2">
            {copy.nameLabel}
          </label>
          <input
            id="puzzle-name-input"
            type="text"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[48px] w-full rounded-[14px] border border-line bg-white px-3.5 text-[16px] font-bold text-ink"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="puzzle-hint-input" className="text-[14px] font-extrabold text-ink-2">
            {copy.hintLabel}
          </label>
          <input
            id="puzzle-hint-input"
            type="text"
            value={hint}
            maxLength={160}
            placeholder={copy.hintPh}
            onChange={(e) => setHint(e.target.value)}
            className="min-h-[48px] w-full rounded-[14px] border border-line bg-white px-3.5 text-[16px] font-bold text-ink"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary min-h-[48px] flex-1" onClick={() => void copyUrl()}>
            <ShareIcon size={18} />
            <span>{copied ? copy.copied : copy.copyLink}</span>
          </button>
          <button
            type="button"
            className="btn btn-quiet min-h-[48px]"
            onClick={() => {
              onClose();
              onPlayPuzzle({ title: name.trim() || copy.title, hint: hint.trim(), target: code });
            }}
          >
            <PlayIcon size={18} />
            <span>{copy.playOwn}</span>
          </button>
        </div>
      </div>
    </Sheet>
  );
}
