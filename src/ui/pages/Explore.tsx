import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { Lang } from '../../i18n/types.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { TurtleSprite } from '../components/TurtleSprite';
import { useLang, useT } from '../lang';
import { useMode } from '../mode';
import { readSketchbook } from '../sketchbook/state';

interface TileSpec {
  id: string;
  to: string;
  bg: string;
  accent: string;
  badge?: string;
}

interface ExploreCopy {
  eyebrow: string;
  morning: string;
  afternoon: string;
  evening: string;
  intro: string;
  pickLabel: string;
  pickAction: string;
  sketchCount: string;
  tiles: Record<string, { title: string; desc: string }>;
  picks: { title: string; desc: string; to: string }[];
  footer: string;
}

const COPY: Record<Lang, ExploreCopy> = {
  en: {
    eyebrow: "Gio's World",
    morning: 'Good morning, explorer!',
    afternoon: 'Good afternoon, explorer!',
    evening: 'Good evening, explorer!',
    intro: 'Pick any turtle world below to draw, play games, read coding stories, snap real-life puzzles, or learn together.',
    pickLabel: "Today's pick",
    pickAction: 'Jump in',
    sketchCount: 'saved',
    picks: [
      { title: 'Try a Photo Challenge', desc: 'Snap a house, flower, or flag and turn it into a turtle guide.', to: '/photo' },
      { title: 'Sail Mathland', desc: 'Explore angles, symmetry, and geometry through turtle art.', to: '/mathland' },
      { title: 'Open a Story Adventure', desc: 'Help Gio solve picture puzzles in Lagos and beyond.', to: '/stories' },
      { title: 'Walk Gio on your floor', desc: 'See Logo drawings step across your room in 3D perspective.', to: '/ar' },
      { title: 'Open Gio’s Adventure', desc: 'Guide Gio past rivers and bosses with code.', to: '/adventure' },
    ],
    tiles: {
      studio: { title: 'Turtle Studio', desc: 'Draw freehand, run coding quests, Python & JavaScript.' },
      sketchbook: { title: 'My Sketchbook', desc: 'Your saved drawings, remixes, and printable mini art book.' },
      adventure: { title: "Gio's Adventure", desc: 'Walk mazes, swim rivers, collect gems, beat bosses.' },
      mathland: { title: 'Mathland', desc: 'Angles, perimeter, symmetry & shapes mapped to school maths.' },
      stories: { title: 'Story Adventures', desc: 'Interactive illustrated books with read-aloud narration.' },
      seasonal: { title: 'Seasonal Events', desc: 'Festive themed challenges that unlock turtle outfits.' },
      photo: { title: 'Photo Challenges', desc: 'Turn real-life photos into Logo guides offline.' },
      ar: { title: 'AR Floor Turtle', desc: 'Watch Gio draw on the floor with camera or mat.' },
      classrooms: { title: 'Classrooms', desc: 'Join with a 6-letter class code and share to your gallery.' },
      parents: { title: 'Parents & Co-Play', desc: 'Weekly recap, co-play games, bedtime timer & backup.' },
    },
    footer: 'Everything works privately on your device — no stranger feeds or logins.',
  },
  pcm: {
    eyebrow: "Gio's World",
    morning: 'Good morning, explorer!',
    afternoon: 'Good afternoon, explorer!',
    evening: 'Good evening, explorer!',
    intro: 'Pick any world down here go draw, play games, hear story books, snap photo puzzle, or learn together.',
    pickLabel: "Today's pick",
    pickAction: 'Start now',
    sketchCount: 'saved',
    picks: [
      { title: 'Try Photo Challenge', desc: 'Snap house, flower, or flag make Gio turn am to turtle guide.', to: '/photo' },
      { title: 'Go Mathland', desc: 'Learn angles, shapes, and symmetry with turtle art.', to: '/mathland' },
      { title: 'Read Story Adventure', desc: 'Help Gio solve picture puzzle inside Lagos market story.', to: '/stories' },
      { title: 'Walk Gio for floor', desc: 'Watch Logo picture draw across your room floor for 3D.', to: '/ar' },
      { title: "Play Gio's Adventure", desc: 'Carry Gio pass river and beat boss with code.', to: '/adventure' },
    ],
    tiles: {
      studio: { title: 'Turtle Studio', desc: 'Draw anything, solve quests, Python & JavaScript.' },
      sketchbook: { title: 'My Sketchbook', desc: 'Your saved drawings, remixes, and mini art book.' },
      adventure: { title: "Gio's Adventure", desc: 'Waka maze, swim river, pack gem, beat boss.' },
      mathland: { title: 'Mathland', desc: 'Angles, shapes, symmetry & maths for primary school.' },
      stories: { title: 'Story Adventures', desc: 'Picture storybooks with read-aloud voice.' },
      seasonal: { title: 'Seasonal Events', desc: 'Holiday puzzles wey dey unlock outfit for Gio.' },
      photo: { title: 'Photo Challenges', desc: 'Turn real-life photo go turtle guide offline.' },
      ar: { title: 'AR Floor Turtle', desc: 'Watch Gio walk and draw on top floor.' },
      classrooms: { title: 'Classrooms', desc: 'Enter 6-letter class code share drawing with class.' },
      parents: { title: 'Parents & Family', desc: 'Weekly card, co-play games, bedtime timer & backup.' },
    },
    footer: 'Everything dey work private for your device — no login wahala.',
  },
  fr: {
    eyebrow: 'Le monde de Gio',
    morning: 'Bonjour, explorateur !',
    afternoon: 'Bon apres-midi, explorateur !',
    evening: 'Bonsoir, explorateur !',
    intro: 'Choisis un univers ci-dessous pour dessiner, jouer, lire des histoires codees, lancer un defi photo ou apprendre ensemble.',
    pickLabel: 'Suggestion du jour',
    pickAction: 'Y aller',
    sketchCount: 'sauves',
    picks: [
      { title: 'Essayer un defi photo', desc: 'Prends une maison ou une fleur et cree un modele tortue.', to: '/photo' },
      { title: 'Explorer Mathland', desc: 'Angles, symetrie et perimetre par le dessin Logo.', to: '/mathland' },
      { title: 'Ouvrir une histoire', desc: 'Aide Gio a resoudre des enigmes dessinees.', to: '/stories' },
      { title: 'Tortue de sol RA', desc: 'Regarde Gio tracer ses figures en 3D sur le sol.', to: '/ar' },
      { title: "L'aventure de Gio", desc: 'Guide Gio a travers rivieres et defis.', to: '/adventure' },
    ],
    tiles: {
      studio: { title: 'Studio Tortue', desc: 'Dessin libre, quetes, Python et JavaScript.' },
      sketchbook: { title: 'Mon carnet', desc: 'Tes dessins sauves, remixes et mini livre imprimable.' },
      adventure: { title: "L'aventure de Gio", desc: 'Labyrinthes, rivieres, gemmes et boss.' },
      mathland: { title: 'Mathland', desc: 'Angles, symetrie et geometrie scolaire.' },
      stories: { title: 'Histoires', desc: 'Livres illustres avec lecture audio.' },
      seasonal: { title: 'Saisons', desc: 'Defis festifs pour debloquer des tenues.' },
      photo: { title: 'Defis photo', desc: 'Transforme une photo en guide tortue hors ligne.' },
      ar: { title: 'Tortue de sol RA', desc: 'Dessin Logo en perspective sur le sol.' },
      classrooms: { title: 'Classes', desc: 'Code classe a 6 lettres et galerie privee.' },
      parents: { title: 'Parents et famille', desc: 'Bilan hebdo, jeux a deux, minuterie et sauvegarde.' },
    },
    footer: 'Tout reste prive sur votre appareil — sans compte ni fil d actualite.',
  },
  es: {
    eyebrow: 'Mundo de Gio',
    morning: 'Buenos dias, explorador!',
    afternoon: 'Buenas tardes, explorador!',
    evening: 'Buenas noches, explorador!',
    intro: 'Elige cualquier mundo abajo para dibujar, jugar, leer cuentos con codigo, crear retos con fotos o aprender juntos.',
    pickLabel: 'Sugerencia de hoy',
    pickAction: 'Vamos',
    sketchCount: 'guardados',
    picks: [
      { title: 'Probar un reto con foto', desc: 'Toma una casa o flor y vuelvela una guia tortuga.', to: '/photo' },
      { title: 'Explorar Mathland', desc: 'Angulos, simetria y geometria con la tortuga.', to: '/mathland' },
      { title: 'Leer una historia', desc: 'Ayuda a Gio con retos ilustrados paso a paso.', to: '/stories' },
      { title: 'Tortuga en el suelo RA', desc: 'Mira a Gio caminar y dibujar en el suelo en 3D.', to: '/ar' },
      { title: 'Aventura de Gio', desc: 'Supera laberintos, rios y jefes con codigo.', to: '/adventure' },
    ],
    tiles: {
      studio: { title: 'Estudio Tortuga', desc: 'Dibuja libre, misiones, Python y JavaScript.' },
      sketchbook: { title: 'Mi cuaderno', desc: 'Tus dibujos guardados, remixes y mini libro.' },
      adventure: { title: 'Aventura de Gio', desc: 'Laberintos, rios, gemas y jefes finales.' },
      mathland: { title: 'Mathland', desc: 'Angulos, simetria y mates de primaria.' },
      stories: { title: 'Cuentos', desc: 'Libros ilustrados con voz en voz alta.' },
      seasonal: { title: 'Eventos', desc: 'Retos de temporada con atuendos para Gio.' },
      photo: { title: 'Retos con foto', desc: 'Convierte fotos reales en guias Logo sin conexion.' },
      ar: { title: 'Tortuga en suelo RA', desc: 'Dibuja Logo en 3D sobre el suelo.' },
      classrooms: { title: 'Aulas', desc: 'Codigo de clase de 6 letras y galeria privada.' },
      parents: { title: 'Familias y padres', desc: 'Resumen semanal, juegos juntos, reloj y respaldo.' },
    },
    footer: 'Todo funciona en privado en tu dispositivo — sin cuentas ni redes.',
  },
};

const TILES: readonly TileSpec[] = [
  { id: 'studio', to: '/', bg: '#e1f7ec', accent: '#0b7a4f' },
  { id: 'sketchbook', to: '/sketchbook', bg: '#fff4cc', accent: '#8a5a00' },
  { id: 'adventure', to: '/adventure', bg: '#ece6ff', accent: '#5b36c4' },
  { id: 'mathland', to: '/mathland', bg: '#e3f2ff', accent: '#0b4f86' },
  { id: 'stories', to: '/stories', bg: '#fde7f0', accent: '#a3245a' },
  { id: 'seasonal', to: '/seasonal', bg: '#f3e8ff', accent: '#6d28d9' },
  { id: 'photo', to: '/photo', bg: '#e0f7fa', accent: '#0f766e' },
  { id: 'ar', to: '/ar', bg: '#ecfdf5', accent: '#047857' },
  { id: 'classrooms', to: '/classrooms', bg: '#e0f2fe', accent: '#0369a1' },
  { id: 'parents', to: '/parents', bg: '#f5f2ea', accent: '#44554c' },
];

export default function Explore() {
  const { lang } = useLang();
  const { mode } = useMode();
  const t = useT();
  const copy = COPY[lang] ?? COPY.en;
  const effectiveMode = mode ?? 'coder';
  const sketchCount = useMemo(() => readSketchbook().length, []);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return copy.morning;
    if (h < 18) return copy.afternoon;
    return copy.evening;
  }, [copy]);

  const todaysPick = useMemo(() => {
    const dayIndex = Math.floor(Date.now() / 86_400_000);
    return copy.picks[dayIndex % copy.picks.length]!;
  }, [copy]);

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="panel max-w-[1360px] w-full min-w-0 p-5 sm:p-8 flex flex-col gap-6 break-words">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <section className="rounded-[26px] bg-paper-2 border border-line p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 shrink-0 turtle is-happy" style={{ position: 'static', margin: 0 }} aria-hidden="true">
              <TurtleSprite mood="cheer" />
            </div>
            <div className="min-w-0 flex flex-col gap-1">
              <span className="eyebrow">{copy.eyebrow}</span>
              <h1 id="explore-title" className="m-0 text-[26px] sm:text-[32px] font-black leading-tight text-ink">
                {greeting}
              </h1>
              <p className="m-0 text-[16px] font-semibold text-ink-2">{copy.intro}</p>
            </div>
          </div>
          <span className="rounded-full bg-white border border-line px-3.5 py-1.5 text-[14px] font-extrabold text-ink-2">
            {t(`mode.${effectiveMode}`)}
          </span>
        </section>

        <section className="rounded-[24px] bg-[#fff4cc] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1 min-w-0">
            <span className="eyebrow">{copy.pickLabel}</span>
            <h2 className="m-0 text-[22px] font-black text-ink">{todaysPick.title}</h2>
            <p className="m-0 text-[16px] font-semibold text-ink-2">{todaysPick.desc}</p>
          </div>
          <Link to={todaysPick.to} className="btn btn-primary min-h-[52px] max-sm:w-full">
            {copy.pickAction}
          </Link>
        </section>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0">
          {TILES.map((tile) => {
            const text = copy.tiles[tile.id]!;
            return (
              <Link
                key={tile.id}
                to={tile.to}
                className="min-h-[112px] min-w-0 rounded-[22px] border border-line p-5 flex flex-col justify-between gap-2 no-underline shadow-[var(--shadow-1)] hover:-translate-y-0.5 transition-transform"
                style={{ backgroundColor: tile.bg }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[20px] font-black leading-tight" style={{ color: tile.accent }}>
                    {text.title}
                  </span>
                  {tile.id === 'sketchbook' && sketchCount > 0 && (
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[14px] font-black text-ink tabular-nums">
                      {sketchCount} {copy.sketchCount}
                    </span>
                  )}
                </div>
                <span className="text-[15px] font-semibold text-ink-2 leading-snug">{text.desc}</span>
              </Link>
            );
          })}
        </div>

        <p className="m-0 text-[14px] font-semibold text-ink-3 text-center">{copy.footer}</p>
      </main>
    </div>
  );
}
