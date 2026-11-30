import { useLang, useT } from '../lang';
import type { Lang } from '../../i18n/types.js';
import { BACKDROPS, STAMPS, type BackdropId, type StageStamp, type StampKind } from '../stage/decor';
import { CloseIcon, SparklesIcon, TrashIcon } from './icons';
import { Sheet } from './Sheet';

interface DecorCopy {
  title: string;
  intro: string;
  backdropsTitle: string;
  stampsTitle: string;
  stampsHint: string;
  stampOff: string;
  clearStamps: string;
  protractorTitle: string;
  protractorHint: string;
  protractorOn: string;
  protractorOff: string;
  backdrops: Record<BackdropId, string>;
  stamps: Record<StampKind, string>;
}

const COPY: Record<Lang, DecorCopy> = {
  en: {
    title: 'Stage studio tools',
    intro: 'Pick a stage backdrop, stamp stickers onto your drawing, or turn on the live angle helper.',
    backdropsTitle: 'Stage backdrop',
    stampsTitle: 'Canvas stamps',
    stampsHint: 'Choose a stamp then tap anywhere on the drawing canvas to place it.',
    stampOff: 'Tap lines',
    clearStamps: 'Clear stamps',
    protractorTitle: 'Live angle protractor',
    protractorHint: 'Shows an angle ring around Gio as the turtle turns.',
    protractorOn: 'Protractor on',
    protractorOff: 'Protractor off',
    backdrops: { plain: 'Plain', grid: 'Math grid', night: 'Night sky', ocean: 'Ocean', market: 'Market' },
    stamps: { star: 'Star', heart: 'Heart', flower: 'Flower', tree: 'Tree', boat: 'Boat', rocket: 'Rocket', crown: 'Crown', turtle: 'Turtle' },
  },
  pcm: {
    title: 'Stage studio tools',
    intro: 'Pick stage background, press stamp sticker put for canvas, or on live angle wheel.',
    backdropsTitle: 'Stage background',
    stampsTitle: 'Canvas stamps',
    stampsHint: 'Pick one stamp then tap anywhere for canvas put am.',
    stampOff: 'Tap lines',
    clearStamps: 'Clear stamps',
    protractorTitle: 'Live angle wheel',
    protractorHint: 'De show degree circle around Gio as turtle de turn.',
    protractorOn: 'Protractor on',
    protractorOff: 'Protractor off',
    backdrops: { plain: 'Plain', grid: 'Math grid', night: 'Night sky', ocean: 'Ocean', market: 'Market' },
    stamps: { star: 'Star', heart: 'Heart', flower: 'Flower', tree: 'Tree', boat: 'Boat', rocket: 'Rocket', crown: 'Crown', turtle: 'Turtle' },
  },
  fr: {
    title: 'Outils du studio',
    intro: 'Choisis un decor de scene, pose des tampons sur le dessin ou active le rapporteur d angles.',
    backdropsTitle: 'Decor de scene',
    stampsTitle: 'Tampons',
    stampsHint: 'Choisis un tampon puis touche le canvas pour le poser.',
    stampOff: 'Toucher traits',
    clearStamps: 'Effacer tampons',
    protractorTitle: 'Rapporteur d angles',
    protractorHint: 'Affiche les degres autour de Gio quand la tortue tourne.',
    protractorOn: 'Rapporteur actif',
    protractorOff: 'Rapporteur inactif',
    backdrops: { plain: 'Uni', grid: 'Grille maths', night: 'Nuit', ocean: 'Ocean', market: 'Marche' },
    stamps: { star: 'Etoile', heart: 'Coeur', flower: 'Fleur', tree: 'Arbre', boat: 'Bateau', rocket: 'Fusee', crown: 'Couronne', turtle: 'Tortue' },
  },
  es: {
    title: 'Herramientas del lienzo',
    intro: 'Elige un fondo, pega sellos en el dibujo o activa el transportador de angulos.',
    backdropsTitle: 'Fondo del escenario',
    stampsTitle: 'Sellos',
    stampsHint: 'Elige un sello y toca cualquier parte del lienzo para pegarlo.',
    stampOff: 'Tocar lineas',
    clearStamps: 'Borrar sellos',
    protractorTitle: 'Transportador de angulos',
    protractorHint: 'Muestra el arco en grados alrededor de Gio cuando gira.',
    protractorOn: 'Transportador activo',
    protractorOff: 'Transportador apagado',
    backdrops: { plain: 'Liso', grid: 'Cuadricula', night: 'Noche', ocean: 'Oceano', market: 'Mercado' },
    stamps: { star: 'Estrella', heart: 'Corazon', flower: 'Flor', tree: 'Arbol', boat: 'Barco', rocket: 'Cohete', crown: 'Corona', turtle: 'Tortuga' },
  },
};

interface StageDecorSheetProps {
  backdrop: BackdropId;
  activeStamp: StampKind | null;
  stamps: readonly StageStamp[];
  showProtractor: boolean;
  onBackdrop(id: BackdropId): void;
  onStamp(kind: StampKind | null): void;
  onClearStamps(): void;
  onToggleProtractor(): void;
  onClose(): void;
}

export default function StageDecorSheet({
  backdrop,
  activeStamp,
  stamps,
  showProtractor,
  onBackdrop,
  onStamp,
  onClearStamps,
  onToggleProtractor,
  onClose,
}: StageDecorSheetProps) {
  const { lang } = useLang();
  const t = useT();
  const copy = COPY[lang] ?? COPY.en;

  return (
    <Sheet open variant="sheet" labelledBy="decor-title" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-4 pt-1 sm:p-5">
        <div className="flex items-center justify-between gap-3" data-sheet-header>
          <div className="flex items-center gap-3 min-w-0">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-[#e1f7ec] text-[#0b7a4f]" aria-hidden="true">
              <SparklesIcon size={24} />
            </span>
            <div className="min-w-0">
              <h2 id="decor-title" className="m-0 text-[22px] font-black leading-tight text-ink">
                {copy.title}
              </h2>
              <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.intro}</p>
            </div>
          </div>
          <button type="button" className="btn btn-quiet btn-icon min-h-[48px] min-w-[48px]" onClick={onClose} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </div>

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-[15px] font-black text-ink">{copy.backdropsTitle}</h3>
          <div className="flex flex-wrap gap-2">
            {BACKDROPS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={backdrop === id}
                className={`btn min-h-[48px] ${backdrop === id ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => onBackdrop(id)}
              >
                {copy.backdrops[id]}
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-[15px] font-black text-ink">{copy.stampsTitle}</h3>
            {stamps.length > 0 && (
              <button type="button" className="btn btn-ghost min-h-[48px] text-[#ef5a4c]" onClick={onClearStamps}>
                <TrashIcon size={16} />
                <span>{copy.clearStamps}</span>
              </button>
            )}
          </div>
          <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.stampsHint}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={activeStamp === null}
              className={`btn min-h-[48px] ${activeStamp === null ? 'btn-primary' : 'btn-quiet'}`}
              onClick={() => onStamp(null)}
            >
              {copy.stampOff}
            </button>
            {STAMPS.map((kind) => (
              <button
                key={kind}
                type="button"
                aria-pressed={activeStamp === kind}
                className={`btn min-h-[48px] ${activeStamp === kind ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => onStamp(kind)}
              >
                {copy.stamps[kind]}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-[18px] bg-paper-3 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="m-0 text-[15px] font-black text-ink">{copy.protractorTitle}</h3>
            <p className="m-0 text-[14px] font-semibold text-ink-2">{copy.protractorHint}</p>
          </div>
          <button
            type="button"
            aria-pressed={showProtractor}
            className={`btn min-h-[48px] ${showProtractor ? 'btn-primary' : 'btn-quiet'}`}
            onClick={onToggleProtractor}
          >
            {showProtractor ? copy.protractorOn : copy.protractorOff}
          </button>
        </section>
      </div>
    </Sheet>
  );
}
