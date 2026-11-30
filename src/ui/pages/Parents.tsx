import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { localizeSource } from '../../logo/index.js';
import { pluralIn, type Lang } from '../../i18n/index.js';
import { readA11y, writeA11y, type A11yPrefs } from '../a11y/state';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { PrintIcon } from '../components/icons';
import { useAdventure } from '../adventure/useAdventure';
import { useCertificateName } from '../certificate';
import { readDaily } from '../daily';
import { localDateKey } from '../gio/rewards';
import { useLang, useT } from '../lang';
import { useMode, type AgeMode } from '../mode';
import { applyGioBackup, exportGioBackup, parseAndValidateBackup } from '../parents/backup';
import { readBedtime, setBedtimeMinutes } from '../parents/bedtime';
import { buildWeeklySummary, readParentLog, suggestTogether } from '../parents/weekly';
import { NAME_MAX } from '../path/certificate';
import { useProgress } from '../progress';
import { useRewards } from '../rewards';

const GUIDE_CONCEPTS = [
  { id: 'order', code: 'FD 60\nRT 90\nFD 60' },
  { id: 'loops', code: 'REPEAT 4 [FD 60 RT 90]' },
  { id: 'procs', code: 'TO BOX\n  REPEAT 4 [FD 60 RT 90]\nEND' },
  { id: 'debug', code: '' },
] as const;

const BEDTIME_CHOICES = [null, 10, 15, 20, 30] as const;
const SPEECH_RATES = [
  { id: 'slow', rate: 0.75 },
  { id: 'normal', rate: 0.95 },
  { id: 'brisk', rate: 1.15 },
] as const;

const EXTRA_COPY: Record<
  Lang,
  {
    coplayTitle: string;
    coplayIntro: string;
    coplayToggle: string;
    coplayCards: { id: string; title: string; role: string; steps: string }[];
    bedtimeTitle: string;
    bedtimeIntro: string;
    bedtimeOff: string;
    bedtimeMin: string;
    bedtimeSaved: string;
    a11yTitle: string;
    a11yIntro: string;
    contrastBtn: string;
    dyslexiaBtn: string;
    rateLabel: string;
    rates: Record<'slow' | 'normal' | 'brisk', string>;
    posterTitle: string;
    posterIntro: string;
    posterAward: string;
    posterBtn: string;
    posterAngles: string;
    backupTitle: string;
    backupIntro: string;
    backupExport: string;
    backupImport: string;
    backupOk: string;
    backupErr: string;
  }
> = {
  en: {
    coplayTitle: '10-Minute Co-Play Games',
    coplayIntro: 'Play side-by-side on the couch — zero coding experience needed.',
    coplayToggle: 'Show parent script',
    coplayCards: [
      { id: 'secret', title: 'Secret Shape', role: 'Draw a quick house or boat on paper. Give step-by-step directions without showing it while your child codes Gio!', steps: 'Ask: "How many steps forward? Should Gio turn right 90 or 120?"' },
      { id: 'bug', title: 'Spot the Silly Bug', role: 'Type REPEAT 4 [FD 80 RT 60] and ask why the square stays open.', steps: 'Prompt: "Four right corners need 360 divided by 4 = 90 degrees!"' },
      { id: 'mirror', title: 'Mirror Challenge', role: 'Take turns adding one command at a time until a colorful pattern appears.', steps: 'Use Picture -> Take-turns drawing so both players swap seats.' },
      { id: 'story', title: 'Story Director', role: 'Open Story Adventures and read a chapter aloud while your child builds Gio’s path.', steps: 'Celebrate creative colours or sizes before checking the target.' },
    ],
    bedtimeTitle: 'Gentle Bedtime Turtle Timer',
    bedtimeIntro: 'Pick a calm session length. When time is up, Gio celebrates today’s work and gently winds down.',
    bedtimeOff: 'Off',
    bedtimeMin: 'min',
    bedtimeSaved: 'Session timer active',
    a11yTitle: 'Comfort & Accessibility',
    a11yIntro: 'Saved privately in gio.a11y across all GIO screens.',
    contrastBtn: 'High contrast',
    dyslexiaBtn: 'Easy-read spacing',
    rateLabel: 'Read-aloud voice speed',
    rates: { slow: 'Slow', normal: 'Normal', brisk: 'Brisk' },
    posterTitle: 'Printable Fridge Angle Wheel & Mini-Award',
    posterIntro: 'Print a one-page cheat sheet for turtle turns and celebrate weekly milestones.',
    posterAward: 'Super Turtle Coder',
    posterBtn: 'Print poster & award',
    posterAngles: 'FD 80 · RT 90 (Square) · RT 120 (Triangle) · RT 144 (Star) · RT 60 (Hexagon)',
    backupTitle: 'Zero-Account Progress Backup',
    backupIntro: 'Move stars, Sketchbook, and garden friends cleanly to a new phone or tablet.',
    backupExport: 'Download backup (.json)',
    backupImport: 'Restore from backup',
    backupOk: 'Progress restored! Reload or head back to Studio to see it.',
    backupErr: 'Please pick a valid GIO backup JSON file.',
  },
  pcm: {
    coplayTitle: '10-Minute Co-Play Games',
    coplayIntro: 'Play together for parlour — parent no need sabi coding before.',
    coplayToggle: 'See parent guide',
    coplayCards: [
      { id: 'secret', title: 'Secret Shape', role: 'Draw small house for paper make child no see am, then direct dem with steps!', steps: 'Ask: "How many steps front? Right 90 or 120?"' },
      { id: 'bug', title: 'Find Silly Bug', role: 'Put REPEAT 4 [FD 80 RT 60] make child discover why e no close.', steps: 'Hint: "Four sharp corners share 360 = 90 degrees!"' },
      { id: 'mirror', title: 'Take-Turns Art', role: 'Join hand add one command each reach time fine pattern show.', steps: 'Open Picture -> Take-turns drawing swap turns.' },
      { id: 'story', title: 'Story Time', role: 'Open Story Adventures read story loud make child build path.', steps: 'Praise bright colours before checking target.' },
    ],
    bedtimeTitle: 'Gentle Bedtime Turtle Timer',
    bedtimeIntro: 'Set calm play time. When e finish, Gio go salute wetin child build for today.',
    bedtimeOff: 'Off',
    bedtimeMin: 'min',
    bedtimeSaved: 'Timer don set',
    a11yTitle: 'Comfort & Accessibility',
    a11yIntro: 'Saved inside browser under gio.a11y across all GIO pages.',
    contrastBtn: 'High contrast',
    dyslexiaBtn: 'Wide text spacing',
    rateLabel: 'Voice speed',
    rates: { slow: 'Slow', normal: 'Normal', brisk: 'Fast' },
    posterTitle: 'Printable Angle Wheel & Mini-Award',
    posterIntro: 'Print one-page angle poster give fridge or wall.',
    posterAward: 'Super Turtle Coder',
    posterBtn: 'Print poster',
    posterAngles: 'FD 80 · RT 90 (Box) · RT 120 (Triangle) · RT 144 (Star) · RT 60 (6-Side)',
    backupTitle: 'Save or Move Progress File',
    backupIntro: 'Carry stars, Sketchbook, and garden go another phone with no account.',
    backupExport: 'Download backup (.json)',
    backupImport: 'Restore backup',
    backupOk: 'Progress don restore! Go back Studio check am.',
    backupErr: 'Abeg choose correct GIO backup JSON file.',
  },
  fr: {
    coplayTitle: 'Jeux a deux de 10 minutes',
    coplayIntro: 'Jouez ensemble sur le canape — aucune base en code requise.',
    coplayToggle: 'Voir le script parent',
    coplayCards: [
      { id: 'secret', title: 'Forme secrete', role: 'Dessinez une maison en cachette et dictez chaque pas a votre enfant.', steps: 'Demandez : "De combien avancer ? Tourner de 90 ou 120 degres ?"' },
      { id: 'bug', title: 'Chasse au bug', role: 'Tapez REPEAT 4 [FD 80 RT 60] et observez pourquoi le carre ne ferme pas.', steps: 'Indice : "Quatre coins droits demandent 360 / 4 = 90 degres !"' },
      { id: 'mirror', title: 'A tour de role', role: 'Ajoutez chacun une instruction tour a tour pour creer un motif.', steps: 'Utilisez Image -> Dessiner a deux.' },
      { id: 'story', title: 'Conteur', role: 'Ouvrez les Histoires et lisez le recit pendant que l enfant trace la figure.', steps: 'Valorisez la creativite avant la validation.' },
    ],
    bedtimeTitle: 'Minuterie douce du soir',
    bedtimeIntro: 'Reglez une duree calme : a la fin, Gio felicite l enfant pour aujourd hui.',
    bedtimeOff: 'Arret',
    bedtimeMin: 'min',
    bedtimeSaved: 'Minuterie active',
    a11yTitle: 'Confort et accessibilite',
    a11yIntro: 'Enregistre localement sous gio.a11y.',
    contrastBtn: 'Contraste eleve',
    dyslexiaBtn: 'Espacement facilite',
    rateLabel: 'Vitesse de lecture vocale',
    rates: { slow: 'Lent', normal: 'Normal', brisk: 'Rapide' },
    posterTitle: 'Roue des angles et mini diplome',
    posterIntro: 'Imprimez une feuille memo d angles pour le frigo.',
    posterAward: 'Super Codeur Tortue',
    posterBtn: 'Imprimer affiche et diplome',
    posterAngles: 'FD 80 · RT 90 (Carre) · RT 120 (Triangle) · RT 144 (Etoile) · RT 60 (Hexagone)',
    backupTitle: 'Sauvegarde sans compte',
    backupIntro: 'Transferez etoiles, carnet et jardin vers un nouvel appareil.',
    backupExport: 'Telecharger (.json)',
    backupImport: 'Restaurer un fichier',
    backupOk: 'Progres restaures ! Revenez au Studio pour les voir.',
    backupErr: 'Veuillez choisir un fichier JSON GIO valide.',
  },
  es: {
    coplayTitle: 'Juegos en familia de 10 minutos',
    coplayIntro: 'Juega lado a lado — no necesitas saber programar.',
    coplayToggle: 'Ver guia para adultos',
    coplayCards: [
      { id: 'secret', title: 'Figura secreta', role: 'Dibuja una casa en papel sin mostrarla y dicta cada paso a tu hijo.', steps: 'Pregunta: "Cuantos pasos avanza? Gira 90 o 120 grados?"' },
      { id: 'bug', title: 'Caza el error', role: 'Escribe REPEAT 4 [FD 80 RT 60] y descubre por que no cierra el cuadrado.', steps: 'Pista: "Cuatro esquinas iguales suman 360 / 4 = 90 grados!"' },
      { id: 'mirror', title: 'Por turnos', role: 'Alternen un comando a la vez hasta crear un patron colorido.', steps: 'Usa Dibujo -> Por turnos.' },
      { id: 'story', title: 'Cuentacuentos', role: 'Abre Cuentos y lee la historia mientras dibujan el reto juntos.', steps: 'Celebra su intento antes de revisar la meta.' },
    ],
    bedtimeTitle: 'Reloj tranquilo de descanso',
    bedtimeIntro: 'Elige la duracion de la sesion: al terminar, Gio celebra lo logrado hoy.',
    bedtimeOff: 'Apagado',
    bedtimeMin: 'min',
    bedtimeSaved: 'Temporizador activo',
    a11yTitle: 'Comodidad y accesibilidad',
    a11yIntro: 'Guardado localmente en gio.a11y para todo GIO.',
    contrastBtn: 'Alto contraste',
    dyslexiaBtn: 'Espaciado facil',
    rateLabel: 'Velocidad de voz',
    rates: { slow: 'Lenta', normal: 'Normal', brisk: 'Rapida' },
    posterTitle: 'Rueda de angulos y mini diploma',
    posterIntro: 'Imprime una hoja guia de angulos para la nevera.',
    posterAward: 'Super Programador Tortuga',
    posterBtn: 'Imprimir cartel y diploma',
    posterAngles: 'FD 80 · RT 90 (Cuadrado) · RT 120 (Triangulo) · RT 144 (Estrella) · RT 60 (Hexagono)',
    backupTitle: 'Respaldo sin cuentas',
    backupIntro: 'Mueve estrellas, cuaderno y jardin a otro telefono o tableta.',
    backupExport: 'Descargar respaldo (.json)',
    backupImport: 'Restaurar respaldo',
    backupOk: 'Progreso restaurado! Vuelve al Estudio para verlo.',
    backupErr: 'Elige un archivo JSON de respaldo valido de GIO.',
  },
};

function weekdayShort(date: string, lang: Lang): string {
  try {
    const dt = new Date(`${date}T12:00:00`);
    return new Intl.DateTimeFormat(lang === 'pcm' ? 'en' : lang, { weekday: 'short' }).format(dt).replace(/\.$/, '');
  } catch {
    return date.slice(-2);
  }
}

/**
 * Parents learn along: a local weekly progress card, tailored 5-minute activities, and a plain guide
 * for grown-ups who have never coded. Everything comes from browser storage and works offline.
 */
export default function Parents() {
  const { mode: chosen } = useMode();
  const mode: AgeMode = chosen ?? 'coder';
  const t = useT();
  const { lang } = useLang();
  const { name, setName, forget } = useCertificateName();
  const rewards = useRewards();
  const progress = useProgress(mode);
  const adventure = useAdventure();
  const daily = useMemo(() => readDaily(), []);
  const parentLog = useMemo(() => readParentLog(), []);
  const today = useMemo(() => localDateKey(new Date()), []);
  const [copied, setCopied] = useState(false);
  const [openScript, setOpenScript] = useState<string | null>(null);
  const [bedtimeMin, setBedtimeMin] = useState<number | null>(() => (typeof window === 'undefined' ? null : readBedtime().minutes));
  const [a11y, setA11y] = useState<A11yPrefs>(() => (typeof window === 'undefined' ? { highContrast: false, dyslexiaFont: false, speechRate: 0.95 } : readA11y()));
  const [backupStatus, setBackupStatus] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const extra = EXTRA_COPY[lang] ?? EXTRA_COPY.en;

  const downloadBackup = () => {
    const data = exportGioBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gio-backup-${today}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importBackupFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const parsed = parseAndValidateBackup(reader.result);
      if (!parsed.ok) {
        setBackupStatus({ kind: 'err', text: extra.backupErr });
        return;
      }
      applyGioBackup(parsed.keys);
      setBackupStatus({ kind: 'ok', text: extra.backupOk });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const updateA11y = (patch: Partial<A11yPrefs>) => {
    setA11y(writeA11y({ ...a11y, ...patch }));
  };

  const summary = useMemo(
    () =>
      buildWeeklySummary({
        rewards: rewards.state,
        path: progress.path,
        adventure: adventure.state,
        daily,
        parentLog,
        today,
        mode,
        lang,
        name,
      }),
    [rewards.state, progress.path, adventure.state, daily, parentLog, today, mode, lang, name],
  );

  const ideas = useMemo(() => suggestTogether(summary, mode, lang), [summary, mode, lang]);

  const copySummary = async () => {
    try {
      await navigator.clipboard?.writeText(summary.shareSummary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="w-full max-w-[1360px] min-w-0 flex flex-col gap-5 break-words">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <section className="panel p-5 sm:p-8 flex flex-col gap-5" aria-labelledby="parents-title">
          <div className="flex flex-col gap-1.5">
            <span className="eyebrow">{t('parents.weekEyebrow')}</span>
            <h1 id="parents-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
              {t('parents.title')}
            </h1>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{t('parents.intro')}</p>
          </div>

          <div className="no-print flex flex-col gap-2 rounded-[18px] bg-paper-3 px-4 py-3.5">
            <label htmlFor="parents-child-name" className="text-[15px] font-extrabold text-ink">
              {t('parents.nameLabel')}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="parents-child-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={NAME_MAX}
                autoComplete="off"
                spellCheck={false}
                placeholder={t('parents.namePh')}
                className="min-h-[48px] min-w-0 flex-1 max-sm:basis-full rounded-full border border-line bg-white px-4 text-[16px] font-extrabold text-ink outline-none focus:border-[#12a36b]"
              />
              {name && (
                <button type="button" className="btn btn-quiet min-h-[48px] max-sm:w-full" onClick={forget}>
                  {t('btn.forgetName')}
                </button>
              )}
            </div>
            <p className="m-0 text-[14px] font-semibold text-ink-3">{t('parents.nameNote')}</p>
          </div>

          <div className="rounded-[22px] bg-[#e1f7ec] px-5 py-4 flex flex-col gap-4">
            <p className="m-0 text-[20px] sm:text-[22px] font-black leading-snug text-ink">{summary.headline}</p>

            <div className="grid grid-cols-7 gap-1 sm:gap-2" role="list" aria-label={t('parents.stripLabel')}>
              {summary.weekDays.map((day) => (
                <div
                  key={day.date}
                  role="listitem"
                  aria-label={`${weekdayShort(day.date, lang)}: ${day.active ? t('parents.dayActive') : t('parents.dayRest')}`}
                  className={`flex flex-col items-center justify-center gap-1 rounded-[14px] py-2 px-0.5 sm:px-1 min-w-0 text-center ${
                    day.active ? 'bg-[#0b7a4f] text-white' : 'bg-white/80 text-ink-2'
                  } ${day.isToday ? 'ring-2 ring-ink/30' : ''}`}
                >
                  <span className="text-[14px] font-extrabold leading-tight truncate max-w-full">{weekdayShort(day.date, lang)}</span>
                  <span className="text-[15px] font-black tabular-nums">{day.active ? '✓' : '·'}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-[18px] bg-paper-3 px-4 py-3 flex flex-col gap-0.5">
              <span className="text-[24px] font-black tabular-nums text-ink">{summary.drawingsCount}</span>
              <span className="text-[14px] font-extrabold text-ink-2">{pluralIn(lang, 'parents.drawings', summary.drawingsCount)}</span>
            </div>
            <div className="rounded-[18px] bg-paper-3 px-4 py-3 flex flex-col gap-0.5">
              <span className="text-[24px] font-black tabular-nums text-ink">{summary.questsSolved}</span>
              <span className="text-[14px] font-extrabold text-ink-2">{pluralIn(lang, 'parents.quests', summary.questsSolved)}</span>
            </div>
            <div className="rounded-[18px] bg-paper-3 px-4 py-3 flex flex-col gap-0.5">
              <span className="text-[24px] font-black tabular-nums text-ink">{summary.adventureWon}</span>
              <span className="text-[14px] font-extrabold text-ink-2">{pluralIn(lang, 'parents.adventures', summary.adventureWon)}</span>
            </div>
            <div className="rounded-[18px] bg-paper-3 px-4 py-3 flex flex-col gap-0.5">
              <span className="text-[24px] font-black tabular-nums text-ink">{summary.daysActive}</span>
              <span className="text-[14px] font-extrabold text-ink-2">{pluralIn(lang, 'parents.days', summary.daysActive)}</span>
            </div>
          </div>

          {summary.conceptsThisWeek.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-[14px] font-extrabold text-ink-2">{t('parents.conceptsLabel')}</span>
              <div className="flex flex-wrap gap-2">
                {summary.conceptsThisWeek.map((concept) => (
                  <span key={concept} className="rounded-full bg-[#fff4cc] px-3.5 py-1.5 text-[14px] font-extrabold text-ink">
                    {concept}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(summary.allTimeQuests > 0 || summary.allTimeAdventure > 0 || summary.totalDays > 0) && (
            <p className="m-0 text-[15px] font-semibold text-ink-2">
              {t('parents.allTime', {
                quests: pluralIn(lang, 'parents.quests', summary.allTimeQuests),
                adventures: pluralIn(lang, 'parents.adventures', summary.allTimeAdventure),
                days: pluralIn(lang, 'parents.days', summary.totalDays),
              })}
            </p>
          )}

          <div className="no-print flex flex-wrap gap-2">
            <button type="button" className="btn btn-quiet min-h-[48px] max-sm:flex-1" onClick={() => void copySummary()}>
              {copied ? t('parents.copied') : t('parents.copy')}
            </button>
            <button type="button" className="btn btn-quiet min-h-[48px] max-sm:flex-1" onClick={() => window.print()}>
              {t('btn.print')}
            </button>
          </div>
        </section>

        <section className="no-print panel p-5 sm:p-7 flex flex-col gap-4" aria-labelledby="together-title">
          <div className="flex flex-col gap-1">
            <span className="eyebrow">{t('parents.together.eyebrow')}</span>
            <h2 id="together-title" className="m-0 text-[22px] font-black text-ink">
              {t('parents.together.title')}
            </h2>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{t('parents.together.intro')}</p>
          </div>

          <div className="grid grid-cols-1 gap-4 min-w-0">
            {ideas.map((idea) => (
              <article key={idea.id} className="min-w-0 rounded-[20px] bg-paper-3 p-4 sm:p-5 flex flex-col gap-3">
                <h3 className="m-0 text-[18px] font-black text-ink">{idea.title}</h3>
                <p className="m-0 text-[16px] font-semibold text-ink-2">{idea.body}</p>
                {idea.code && (
                  <pre className="m-0 max-w-full overflow-x-auto rounded-[14px] bg-white px-3.5 py-2.5 font-mono text-[14px] leading-relaxed font-bold text-ink">
                    {idea.code}
                  </pre>
                )}
                <div className="flex">
                  <Link
                    to={idea.actionKind === 'adventure' ? '/adventure' : '/'}
                    className="btn btn-quiet min-h-[48px] max-sm:w-full"
                  >
                    {t(idea.actionKind === 'adventure' ? 'parents.openAdventure' : 'parents.openStudio')}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel p-5 sm:p-7 flex flex-col gap-5" aria-labelledby="guide-title">
          <div className="flex flex-col gap-1">
            <span className="eyebrow">{t('parents.guide.eyebrow')}</span>
            <h2 id="guide-title" className="m-0 text-[22px] font-black text-ink">
              {t('parents.guide.title')}
            </h2>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{t('parents.guide.intro')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 min-w-0">
            {GUIDE_CONCEPTS.map((item) => (
              <div key={item.id} className="min-w-0 rounded-[20px] bg-paper-3 p-4 flex flex-col gap-2">
                <h3 className="m-0 text-[17px] font-black text-ink">{t(`parents.guide.${item.id}.title`)}</h3>
                <p className="m-0 text-[15px] font-semibold text-ink-2">{t(`parents.guide.${item.id}.body`)}</p>
                {item.code && (
                  <pre className="m-0 max-w-full overflow-x-auto rounded-[12px] bg-white px-3 py-2 font-mono text-[14px] font-bold text-ink">
                    {localizeSource(item.code, lang)}
                  </pre>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-[20px] bg-[#fff4cc] p-4 sm:p-5 flex flex-col gap-2">
            <h3 className="m-0 text-[18px] font-black text-ink">{t('parents.questions.title')}</h3>
            <ul className="m-0 pl-5 flex flex-col gap-1.5 text-[15px] font-semibold text-ink">
              <li>{t('parents.questions.0')}</li>
              <li>{t('parents.questions.1')}</li>
              <li>{t('parents.questions.2')}</li>
            </ul>
          </div>
        </section>

        <section className="panel p-5 sm:p-7 flex flex-col gap-5" aria-labelledby="coplay-title">
          <div className="flex flex-col gap-1">
            <h2 id="coplay-title" className="m-0 text-[22px] font-black text-ink">
              {extra.coplayTitle}
            </h2>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{extra.coplayIntro}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
            {extra.coplayCards.map((c) => (
              <article key={c.id} className="min-w-0 rounded-[20px] bg-paper-3 p-4 flex flex-col gap-2.5">
                <h3 className="m-0 text-[18px] font-black text-ink">{c.title}</h3>
                <p className="m-0 text-[15px] font-semibold text-ink-2">{c.role}</p>
                {openScript === c.id && (
                  <p className="m-0 rounded-[14px] bg-white px-3.5 py-2.5 text-[15px] font-bold text-[#0b7a4f]">{c.steps}</p>
                )}
                <button
                  type="button"
                  aria-expanded={openScript === c.id}
                  className="no-print btn btn-quiet min-h-[48px] self-start"
                  onClick={() => setOpenScript((cur) => (cur === c.id ? null : c.id))}
                >
                  {extra.coplayToggle}
                </button>
              </article>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <section className="no-print panel p-5 sm:p-6 flex flex-col gap-3 min-w-0">
            <h2 className="m-0 text-[20px] font-black text-ink">{extra.bedtimeTitle}</h2>
            <p className="m-0 text-[15px] font-semibold text-ink-2">{extra.bedtimeIntro}</p>
            <div className="flex flex-wrap gap-2">
              {BEDTIME_CHOICES.map((min) => (
                <button
                  key={String(min)}
                  type="button"
                  aria-pressed={bedtimeMin === min}
                  className={`btn min-h-[48px] ${bedtimeMin === min ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setBedtimeMin(setBedtimeMinutes(min).minutes)}
                >
                  {min === null ? extra.bedtimeOff : `${min} ${extra.bedtimeMin}`}
                </button>
              ))}
            </div>
            {bedtimeMin !== null && (
              <p className="m-0 text-[14px] font-extrabold text-[#0b7a4f]">{extra.bedtimeSaved}</p>
            )}
          </section>

          <section className="no-print panel p-5 sm:p-6 flex flex-col gap-3 min-w-0">
            <h2 className="m-0 text-[20px] font-black text-ink">{extra.a11yTitle}</h2>
            <p className="m-0 text-[15px] font-semibold text-ink-2">{extra.a11yIntro}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={a11y.highContrast}
                className={`btn min-h-[48px] ${a11y.highContrast ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => updateA11y({ highContrast: !a11y.highContrast })}
              >
                {extra.contrastBtn}
              </button>
              <button
                type="button"
                aria-pressed={a11y.dyslexiaFont}
                className={`btn min-h-[48px] ${a11y.dyslexiaFont ? 'btn-primary' : 'btn-quiet'}`}
                onClick={() => updateA11y({ dyslexiaFont: !a11y.dyslexiaFont })}
              >
                {extra.dyslexiaBtn}
              </button>
            </div>
            <span className="text-[14px] font-extrabold text-ink-2">{extra.rateLabel}</span>
            <div className="flex flex-wrap gap-2">
              {SPEECH_RATES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={Math.abs(a11y.speechRate - r.rate) < 0.05}
                  className={`btn min-h-[48px] ${Math.abs(a11y.speechRate - r.rate) < 0.05 ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => updateA11y({ speechRate: r.rate })}
                >
                  {extra.rates[r.id]}
                </button>
              ))}
            </div>
          </section>
        </div>

        <section className="panel p-5 sm:p-7 flex flex-col gap-4" aria-labelledby="poster-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1 min-w-0">
              <h2 id="poster-title" className="m-0 text-[22px] font-black text-ink">
                {extra.posterTitle}
              </h2>
              <p className="m-0 text-[15px] font-semibold text-ink-2">{extra.posterIntro}</p>
            </div>
            <button type="button" className="no-print btn btn-primary min-h-[48px]" onClick={() => window.print()}>
              <PrintIcon size={18} />
              <span>{extra.posterBtn}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="rounded-[20px] bg-[#fff4cc] p-5 text-center flex flex-col gap-1.5 border border-line">
              <span className="eyebrow">{extra.posterAward}</span>
              <span className="text-[24px] font-black text-ink">{name || t('mode.coder')}</span>
              <span className="text-[15px] font-bold text-ink-2">{summary.headline}</span>
            </div>
            <div className="rounded-[20px] bg-paper-3 p-4 flex flex-col gap-2 border border-line">
              <svg viewBox="0 0 220 90" width="100%" className="max-h-[96px]" aria-hidden="true">
                <circle cx="45" cy="45" r="32" fill="#fff" stroke="#0f8fa6" strokeWidth="2.5" />
                <line x1="45" y1="45" x2="45" y2="15" stroke="#17261f" strokeWidth="2" />
                <line x1="45" y1="45" x2="75" y2="45" stroke="#ec3f86" strokeWidth="2.5" />
                <rect x="105" y="16" width="48" height="48" fill="none" stroke="#12a36b" strokeWidth="3" />
                <polygon points="188,16 212,64 164,64" fill="none" stroke="#7a4cf0" strokeWidth="3" />
              </svg>
              <p className="m-0 font-mono text-[14px] font-bold text-ink">{extra.posterAngles}</p>
            </div>
          </div>
        </section>

        <section className="no-print panel p-5 sm:p-6 flex flex-col gap-3">
          <h2 className="m-0 text-[20px] font-black text-ink">{extra.backupTitle}</h2>
          <p className="m-0 text-[15px] font-semibold text-ink-2">{extra.backupIntro}</p>
          <input ref={backupInputRef} type="file" accept="application/json,.json" onChange={importBackupFile} className="sr-only" aria-label={extra.backupImport} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary min-h-[48px]" onClick={downloadBackup}>
              {extra.backupExport}
            </button>
            <button type="button" className="btn btn-quiet min-h-[48px]" onClick={() => backupInputRef.current?.click()}>
              {extra.backupImport}
            </button>
          </div>
          {backupStatus && (
            <p className={`m-0 text-[15px] font-bold ${backupStatus.kind === 'ok' ? 'text-[#0b7a4f]' : 'text-[#ef5a4c]'}`}>
              {backupStatus.text}
            </p>
          )}
        </section>

        <footer className="no-print flex flex-wrap items-center justify-between gap-3 px-1 pb-6 text-[14px] font-semibold text-ink-3">
          <span>{t('parents.footer')}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/stories" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.stories')}
            </Link>
            <Link to="/mathland" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.mathland')}
            </Link>
            <Link to="/seasonal" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.seasonal')}
            </Link>
            <Link to="/privacy" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('studio.privacy')}
            </Link>
            <Link to="/" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
