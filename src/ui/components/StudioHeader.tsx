import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { AgeMode } from '../mode';
import { LANGS } from '../../i18n/index.js';
import { useLang, useT } from '../lang';
import { Wordmark } from './GioMark';
import { LanguageButton, LanguageSheet } from './LanguageButton';
import { Sheet } from './Sheet';
import {
  BookOpenIcon,
  CameraIcon,
  CloseIcon,
  CompassIcon,
  GamepadIcon,
  HeartIcon,
  LeafIcon,
  MapIcon,
  MicIcon,
  MusicIcon,
  PencilIcon,
  PlusIcon,
  SaveIcon,
  ShareIcon,
  SlidersIcon,
  SparkleIcon,
  SparklesIcon,
  UsersIcon,
} from './icons';

export interface StudioHeaderProps {
  /** Phones in portrait: icon buttons, a More menu, and the drawing name on its own row. */
  compact: boolean;
  /** Phones in landscape (600px+ wide, <=500px tall): compact controls with Ask Gio in the bar. */
  shortLandscape: boolean;
  showAsk?: boolean;
  askOpen?: boolean;
  onToggleAsk?(): void;
  mode: AgeMode;
  title: string;
  onTitle(value: string): void;
  /** The GIO logo: start a new drawing. */
  onHome(): void;
  onChooseAgain(): void;
  onGarden(): void;
  onMap(): void;
  /** Open Gio's Adventure. */
  onPlay(): void;
  sailed: number;
  islands: number;
  reviewDue: boolean;
  saveLabel: string;
  saveDisabled: boolean;
  onSave(): void;
  sharing: boolean;
  onShare(): void;
  onNew(): void;
  onMathland(): void;
  onStories(): void;
  onSeasonal(): void;
  onTalk(): void;
  onSongs(): void;
  onTurns(): void;
  onParents(): void;
  onClassrooms(): void;
  onAr(): void;
  onPhoto(): void;
  onExplore(): void;
  onSketchbook(): void;
}

function TitleInput({ title, onTitle, className }: Pick<StudioHeaderProps, 'title' | 'onTitle'> & { className: string }) {
  const t = useT();
  return (
    <>
      <label htmlFor="title" className="sr-only">
        {t('studio.titleLabel')}
      </label>
      <input id="title" value={title} onChange={(e) => onTitle(e.target.value)} maxLength={80} className={className} />
    </>
  );
}

/** One row of the menu: a tinted icon tile and a label, in the style of a system settings list. */
function MenuItem({ icon, tint, label, onClick, disabled, buttonRef, langButton }: { icon: ReactNode; tint: string; label: string; onClick(): void; disabled?: boolean; buttonRef?: RefObject<HTMLButtonElement>; langButton?: boolean }) {
  return (
    <button ref={buttonRef} type="button" className="save-row more-item" onClick={onClick} disabled={disabled} data-lang-button={langButton ? '' : undefined}>
      <span className="more-item-icon" style={{ ['--tint' as string]: tint }} aria-hidden="true">
        {icon}
      </span>
      <span className="more-item-label">{label}</span>
    </button>
  );
}

function MenuSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="more-section" aria-labelledby={id}>
      <h3 id={id} className="more-section-title">
        {title}
      </h3>
      <div className="more-grid">{children}</div>
    </section>
  );
}

/** The menu behind the ⋯ button: everything that is not on the header, grouped by what it is for. */
function MoreMenu({ p }: { p: StudioHeaderProps }) {
  const [open, setOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const t = useT();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const close = () => {
    setOpen(false);
    window.setTimeout(() => buttonRef.current?.focus(), 0);
  };
  const pick = (action: () => void) => () => {
    close();
    action();
  };
  return (
    <>
      <button ref={buttonRef} type="button" className="hdr-btn hdr-icon-btn" aria-haspopup="dialog" aria-expanded={open} aria-label={t('btn.more')} onClick={() => setOpen(true)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>
      {/* Portalled: the header's backdrop blur would otherwise trap the fixed sheet inside the header. */}
      {open && createPortal(<MoreSheet p={p} firstRef={firstRef} titleId={titleId} close={close} pick={pick} onLanguage={() => setLangOpen(true)} />, document.body)}
      <LanguageSheet open={langOpen} onClose={() => setLangOpen(false)} />
    </>
  );
}

function MoreSheet({ p, firstRef, titleId, close, pick, onLanguage }: { p: StudioHeaderProps; firstRef: RefObject<HTMLButtonElement>; titleId: string; close(): void; pick(action: () => void): () => void; onLanguage(): void }) {
  const t = useT();
  const { lang } = useLang();
  const langName = LANGS.find((l) => l.id === lang)!.name;
  const showSave = p.compact || p.shortLandscape;
  const showShare = p.compact;
  const showLang = p.compact;
  return (
    <Sheet open variant="sheet" labelledBy={titleId} onClose={close} initialFocus={firstRef} className="bottom-sheet save-panel more-panel">
      <div className="more-body">
        <div className="more-head" data-sheet-header>
          <h2 id={titleId} className="m-0 text-[20px] font-black tracking-[-0.01em]">
            {t('btn.more')}
          </h2>
          <button type="button" className="hdr-btn hdr-icon-btn" onClick={close} aria-label={t('btn.close')}>
            <CloseIcon />
          </button>
        </div>

        <MenuSection title={t('more.s.drawing')}>
          {showSave && <MenuItem buttonRef={firstRef} icon={<SaveIcon />} tint="#0b7a4f" label={p.saveLabel} onClick={pick(p.onSave)} disabled={p.saveDisabled} />}
          {showShare && <MenuItem icon={<ShareIcon />} tint="#0b7a4f" label={t('btn.share')} onClick={pick(p.onShare)} disabled={p.sharing} />}
          <MenuItem buttonRef={showSave ? undefined : firstRef} icon={<PlusIcon />} tint="#44554c" label={t('btn.newDrawing')} onClick={pick(p.onNew)} />
          <MenuItem icon={<BookOpenIcon />} tint="#8a5a00" label={t('mode.sketchbook')} onClick={pick(p.onSketchbook)} />
        </MenuSection>

        <MenuSection title={t('more.s.learn')}>
          <MenuItem icon={<CompassIcon />} tint="#0b7a4f" label={t('mode.mathland')} onClick={pick(p.onMathland)} />
          <MenuItem icon={<BookOpenIcon />} tint="#c2410c" label={t('mode.stories')} onClick={pick(p.onStories)} />
          <MenuItem icon={<SparklesIcon />} tint="#6d28d9" label={t('mode.seasonal')} onClick={pick(p.onSeasonal)} />
          <MenuItem icon={<CameraIcon />} tint="#0f8fa6" label={t('mode.photo')} onClick={pick(p.onPhoto)} />
          <MenuItem icon={<CompassIcon />} tint="#0369a1" label={t('mode.explore')} onClick={pick(p.onExplore)} />
        </MenuSection>

        <MenuSection title={t('more.s.make')}>
          <MenuItem icon={<MicIcon />} tint="#0369a1" label={t('talk.row')} onClick={pick(p.onTalk)} />
          <MenuItem icon={<MusicIcon />} tint="#be185d" label={t('fun.songs.row')} onClick={pick(p.onSongs)} />
          <MenuItem icon={<UsersIcon />} tint="#8a5a00" label={t('fun.turns.row')} onClick={pick(p.onTurns)} />
          <MenuItem icon={<CompassIcon />} tint="#0b7a4f" label={t('mode.ar')} onClick={pick(p.onAr)} />
        </MenuSection>

        <MenuSection title={t('more.s.grownups')}>
          <MenuItem icon={<UsersIcon />} tint="#0369a1" label={t('mode.classrooms')} onClick={pick(p.onClassrooms)} />
          <MenuItem icon={<HeartIcon />} tint="#be185d" label={t('studio.parents')} onClick={pick(p.onParents)} />
        </MenuSection>

        <MenuSection title={t('more.s.settings')}>
          <MenuItem icon={<SlidersIcon />} tint="#44554c" label={t('more.switchMode', { mode: t(`mode.${p.mode}`) })} onClick={pick(p.onChooseAgain)} />
          {showLang && <MenuItem langButton icon={<SlidersIcon />} tint="#44554c" label={t('lang.button', { name: langName })} onClick={pick(onLanguage)} />}
        </MenuSection>
      </div>
    </Sheet>
  );
}

/** Map, Adventure and Garden: the places a child goes, as one segmented control. */
function PlacesNav({ p, labels }: { p: StudioHeaderProps; labels: boolean }) {
  const t = useT();
  const mapLabel = t('studio.map.aria', { sailed: p.sailed, islands: p.islands }) + (p.reviewDue ? t('studio.map.review') : '');
  const label = (text: string) => (labels ? <span className="hdr-seg-label">{text}</span> : null);
  return (
    <nav className="hdr-seg" aria-label={t('nav.places')}>
      <button type="button" className="hdr-seg-btn" onClick={p.onMap} aria-label={mapLabel}>
        <MapIcon />
        {label(t('nav.map'))}
        <span className="hdr-badge">
          {p.sailed}/{p.islands}
        </span>
        {p.reviewDue && <span className="hdr-dot" aria-hidden="true" />}
      </button>
      <button type="button" className="hdr-seg-btn" onClick={p.onPlay} aria-label={t('nav.play.aria')}>
        <GamepadIcon />
        {label(t('nav.play'))}
      </button>
      <button type="button" className="hdr-seg-btn" onClick={p.onGarden} aria-label={t('nav.garden.aria')}>
        <LeafIcon />
        {label(t('nav.garden'))}
      </button>
    </nav>
  );
}

/**
 * The studio header, in three zones on one surface: who and what (logo and the drawing's name), where to go
 * (Map, Adventure, Garden as one segmented control), and what to do (Save, Share, language and the menu).
 * Phones keep the places and the menu, with the drawing's name on its own row below.
 */
export function StudioHeader(p: StudioHeaderProps) {
  const t = useT();
  const wide = !p.compact && !p.shortLandscape;
  return (
    <>
      <header className="studio-header sticky top-0 z-30">
        <div className="studio-header-bar hdr-bar mx-auto max-w-[1360px] px-3 medium:px-6">
          <div className="hdr-left">
            <a href="/" onClick={(e) => (e.preventDefault(), p.onHome())} aria-label={t('nav.home')} className="studio-logo shrink-0 rounded-2xl">
              <Wordmark />
            </a>
            {!p.compact && (
              <>
                <span className="hdr-divider" aria-hidden="true" />
                <div className="hdr-title-wrap" title={t('studio.titleEdit')}>
                  <TitleInput title={p.title} onTitle={p.onTitle} className="hdr-title" />
                  <PencilIcon size={16} className="hdr-title-pencil" aria-hidden="true" />
                </div>
              </>
            )}
          </div>

          <PlacesNav p={p} labels={wide} />

          <div className="hdr-right">
            {p.shortLandscape && p.showAsk && p.onToggleAsk && (
              <button type="button" className="hdr-btn hdr-icon-btn" aria-expanded={p.askOpen} aria-controls="ask-fold-body" aria-label={t('tutor.askGio')} onClick={p.onToggleAsk}>
                <SparkleIcon size={22} />
              </button>
            )}
            {wide && (
              <button type="button" className="hdr-btn" onClick={p.onSave} disabled={p.saveDisabled} aria-label={p.saveLabel}>
                <SaveIcon /> <span className="hidden expanded:inline">{p.saveLabel}</span>
              </button>
            )}
            {!p.compact && (
              <button type="button" className="hdr-btn hdr-btn-primary" onClick={p.onShare} disabled={p.sharing} aria-label={t('btn.share')}>
                <ShareIcon /> <span className={wide ? 'hidden expanded:inline' : 'hidden'}>{t('btn.share')}</span>
              </button>
            )}
            {!p.compact && (
              <>
                <span className="hdr-divider" aria-hidden="true" />
                <LanguageButton className="hdr-btn hdr-icon-btn" codeClass="sr-only" />
              </>
            )}
            <MoreMenu p={p} />
          </div>
        </div>
      </header>
      {p.compact && (
        <div className="studio-title-row">
          <TitleInput
            title={p.title}
            onTitle={p.onTitle}
            className="w-full min-h-[48px] px-4 rounded-2xl bg-white border border-line text-center text-[18px] font-extrabold text-ink outline-none"
          />
        </div>
      )}
    </>
  );
}
