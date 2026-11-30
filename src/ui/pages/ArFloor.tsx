import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Lang } from '../../i18n/types.js';
import { execute } from '../../logo/index.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { TurtleSprite } from '../components/TurtleSprite';
import { CompassIcon, PauseIcon, PlayIcon, ResetIcon } from '../components/icons';
import { useLang, useT } from '../lang';

export interface FloorSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  size: number;
  endX: number;
  endY: number;
  heading: number;
}

export interface FloorDot {
  x: number;
  y: number;
  r: number;
  color: string;
}

export interface FloorPath {
  ok: boolean;
  segments: FloorSegment[];
  dots: FloorDot[];
  endPose: { x: number; y: number; heading: number };
}

export const AR_PRESETS: readonly { id: string; code: string }[] = [
  { id: 'square', code: 'SETPENCOLOR "green\nREPEAT 4 [FD 90 RT 90]' },
  { id: 'star', code: 'SETPENCOLOR "orange\nREPEAT 5 [FD 110 RT 144]' },
  { id: 'flower', code: 'SETPENCOLOR "pink\nREPEAT 6 [CIRCLE 32 RT 60]' },
  { id: 'spiral', code: 'SETPENCOLOR "blue\nMAKE "n 15\nREPEAT 14 [FD :n RT 90 MAKE "n :n + 10]' },
];

export function buildFloorPath(code: string): FloorPath {
  const res = execute(code);
  if (!res.ok) {
    return { ok: false, segments: [], dots: [], endPose: { x: 0, y: 0, heading: 0 } };
  }
  const segments: FloorSegment[] = [];
  const dots: FloorDot[] = [];
  let endPose = { x: 0, y: 0, heading: 0 };

  for (const e of res.result.events) {
    if (e.type === 'clear') {
      segments.length = 0;
      dots.length = 0;
      endPose = { x: 0, y: 0, heading: 0 };
    } else if (e.type === 'line') {
      segments.push({
        x1: e.x1,
        y1: -e.y1,
        x2: e.x2,
        y2: -e.y2,
        color: e.color,
        size: e.size,
        endX: e.x2,
        endY: -e.y2,
        heading: e.state.heading,
      });
      endPose = { x: e.x2, y: -e.y2, heading: e.state.heading };
    } else if (e.type === 'dot') {
      dots.push({ x: e.x, y: -e.y, r: e.r, color: e.color });
      endPose = { x: e.x, y: -e.y, heading: e.state.heading };
    } else if (e.type === 'move' || e.type === 'turn') {
      endPose = { x: e.state.x, y: -e.state.y, heading: e.state.heading };
    }
  }
  return { ok: true, segments, dots, endPose };
}

interface ArCopy {
  eyebrow: string;
  title: string;
  intro: string;
  startCam: string;
  stopCam: string;
  camOff: string;
  camDenied: string;
  tapPlace: string;
  play: string;
  pause: string;
  replay: string;
  tilt: string;
  size: string;
  codeLabel: string;
  syntaxErr: string;
  presets: Record<string, string>;
  footer: string;
}

const COPY: Record<Lang, ArCopy> = {
  en: {
    eyebrow: 'AR Floor Turtle',
    title: 'Walk Gio on your floor',
    intro: 'Start your back camera (or preview on the classroom floor mat), tap to place Gio, and watch Logo draw in 3D.',
    startCam: 'Start camera',
    stopCam: 'Stop camera',
    camOff: 'Floor-mat preview mode (camera off)',
    camDenied: 'Camera unavailable or permission denied — using the floor-mat preview instead.',
    tapPlace: 'Tap anywhere on the floor stage to move the mat',
    play: 'Walk',
    pause: 'Pause',
    replay: 'Replay',
    tilt: 'Floor angle',
    size: 'Mat size',
    codeLabel: 'Logo code on floor',
    syntaxErr: 'Fix a small typo in the code above to watch Gio walk.',
    presets: { square: 'Square', star: 'Star', flower: 'Flower', spiral: 'Spiral' },
    footer: 'Camera video stays strictly on your device and is never recorded or sent anywhere.',
  },
  pcm: {
    eyebrow: 'AR Floor Turtle',
    title: 'Make Gio waka for your floor',
    intro: 'On back camera (or use floor mat preview), tap floor place Gio, and watch Logo draw for 3D.',
    startCam: 'On camera',
    stopCam: 'Off camera',
    camOff: 'Floor mat preview mode (camera dey off)',
    camDenied: 'Camera no gree open — we dey use floor mat preview instead.',
    tapPlace: 'Tap anywhere for stage to shift floor mat',
    play: 'Waka',
    pause: 'Pause',
    replay: 'Replay',
    tilt: 'Floor angle',
    size: 'Mat size',
    codeLabel: 'Logo code for floor',
    syntaxErr: 'Fix small mistake inside code make Gio fit waka.',
    presets: { square: 'Box', star: 'Star', flower: 'Flower', spiral: 'Spiral' },
    footer: 'Camera picture dey stay inside dis device only, nothing dey save or send go outside.',
  },
  fr: {
    eyebrow: 'Tortue de sol RA',
    title: 'Fais marcher Gio au sol',
    intro: 'Active la caméra arrière (ou utilise le tapis d’essai), touche le sol pour poser Gio et regarde-le dessiner.',
    startCam: 'Activer caméra',
    stopCam: 'Arrêter caméra',
    camOff: 'Mode tapis au sol (caméra coupée)',
    camDenied: 'Caméra indisponible ou refusée — aperçu sur tapis au sol activé.',
    tapPlace: 'Touche le sol pour déplacer le tapis de Gio',
    play: 'Avancer',
    pause: 'Pause',
    replay: 'Rejouer',
    tilt: 'Inclinaison',
    size: 'Taille',
    codeLabel: 'Code Logo au sol',
    syntaxErr: 'Corrige une petite erreur dans le code pour faire marcher Gio.',
    presets: { square: 'Carré', star: 'Étoile', flower: 'Fleur', spiral: 'Spirale' },
    footer: 'L’image de la caméra reste uniquement sur cet appareil et n’est jamais envoyée.',
  },
  es: {
    eyebrow: 'Tortuga en el suelo RA',
    title: 'Camina con Gio por el suelo',
    intro: 'Activa la cámara trasera (o usa la alfombra de vista previa), toca para colocar a Gio y míralo dibujar.',
    startCam: 'Activar cámara',
    stopCam: 'Parar cámara',
    camOff: 'Vista previa en alfombra (cámara apagada)',
    camDenied: 'Cámara no disponible o denegada — usando vista en alfombra.',
    tapPlace: 'Toca la escena para mover la alfombra de Gio',
    play: 'Caminar',
    pause: 'Pausa',
    replay: 'Repetir',
    tilt: 'Inclinación',
    size: 'Tamaño',
    codeLabel: 'Código Logo en el suelo',
    syntaxErr: 'Corrige un detalle en el código para ver caminar a Gio.',
    presets: { square: 'Cuadrado', star: 'Estrella', flower: 'Flor', spiral: 'Espiral' },
    footer: 'El vídeo de la cámara se queda solo en este dispositivo y nunca se graba ni envía.',
  },
};

function initialFloorCode(): string {
  try {
    const raw = window.localStorage.getItem('gio.draft');
    if (raw) {
      const parsed = JSON.parse(raw) as { code?: unknown };
      if (typeof parsed.code === 'string' && parsed.code.trim()) return parsed.code;
    }
  } catch {
    // Ignore storage read error.
  }
  return AR_PRESETS[1]!.code;
}

/**
 * AR floor turtle: overlays a 3D perspective Logo floor mat onto the device camera feed
 * (or a classroom wood-floor mat preview when offline/desktop) so kids see Gio draw on the floor.
 */
export default function ArFloor() {
  const t = useT();
  const { lang } = useLang();
  const c = COPY[lang] ?? COPY.en;

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState(false);

  const [code, setCode] = useState<string>(() => initialFloorCode());
  const [tilt, setTilt] = useState(56);
  const [scale, setScale] = useState(1);
  const [anchor, setAnchor] = useState({ x: 50, y: 66 });

  const path = useMemo(() => buildFloorPath(code), [code]);
  const [stepCount, setStepCount] = useState<number>(() => path.segments.length);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStepCount(path.segments.length);
    setPlaying(false);
  }, [code, path.segments.length]);

  useEffect(() => {
    if (!playing) return;
    const total = path.segments.length;
    if (stepCount >= total) {
      setPlaying(false);
      return;
    }
    const id = window.setInterval(() => {
      setStepCount((n) => {
        if (n + 1 >= total) {
          setPlaying(false);
          return total;
        }
        return n + 1;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [playing, stepCount, path.segments.length]);

  const stopCamera = () => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const toggleCamera = async () => {
    if (camActive) {
      stopCamera();
      return;
    }
    setCamError(false);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCamError(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCamActive(true);
    } catch {
      setCamError(true);
    }
  };

  const shownSegments = path.segments.slice(0, stepCount);
  const activePose =
    shownSegments.length > 0
      ? {
          x: shownSegments[shownSegments.length - 1]!.endX,
          y: shownSegments[shownSegments.length - 1]!.endY,
          heading: shownSegments[shownSegments.length - 1]!.heading,
        }
      : stepCount > 0
        ? path.endPose
        : { x: 0, y: 0, heading: 0 };

  const replay = () => {
    setStepCount(0);
    setPlaying(true);
  };

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="w-full max-w-[1360px] min-w-0 flex flex-col gap-5 break-words">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <section className="panel p-5 sm:p-8 flex flex-col gap-4" aria-labelledby="ar-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#e0f2fe] text-[#0369a1]" aria-hidden="true">
                <CompassIcon size={26} />
              </span>
              <div className="min-w-0 flex flex-col gap-1">
                <span className="eyebrow">{c.eyebrow}</span>
                <h1 id="ar-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
                  {c.title}
                </h1>
                <p className="m-0 text-[16px] font-semibold text-ink-2">{c.intro}</p>
              </div>
            </div>
            <button type="button" className={`btn min-h-[48px] ${camActive ? 'btn-magic' : 'btn-primary'}`} onClick={() => void toggleCamera()}>
              {camActive ? c.stopCam : c.startCam}
            </button>
          </div>
          {camError && (
            <p className="m-0 rounded-[14px] bg-[#fff4cc] px-4 py-2.5 text-[15px] font-bold text-[#5a3b00]">
              {c.camDenied}
            </p>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4 items-start">
          <div
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = Math.round(Math.max(20, Math.min(80, ((e.clientX - r.left) / r.width) * 100)));
              const y = Math.round(Math.max(30, Math.min(82, ((e.clientY - r.top) / r.height) * 100)));
              setAnchor({ x, y });
            }}
            className="panel relative overflow-hidden p-0 min-h-[340px] sm:min-h-[440px] cursor-crosshair select-none"
            style={{
              background: camActive
                ? '#0f172a'
                : 'linear-gradient(180deg, #dff3ff 0%, #f5efe2 52%, #e6d5b8 100%)',
            }}
          >
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`absolute inset-0 h-full w-full object-cover ${camActive ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            />

            <div className="relative z-10 flex items-center justify-between gap-2 p-3">
              <span className="rounded-full bg-white/85 px-3 py-1 text-[14px] font-bold text-ink">
                {camActive ? c.eyebrow : c.camOff}
              </span>
              <span className="rounded-full bg-white/85 px-3 py-1 text-[14px] font-semibold text-ink-2">
                {c.tapPlace}
              </span>
            </div>

            <div
              className="relative z-10 mx-auto my-2 w-[min(320px,82%)] aspect-square rounded-[24px] border-2 border-[#0b7a4f]/40 bg-white/60 backdrop-blur-[2px] shadow-[var(--shadow-2)]"
              style={{
                transform: `perspective(760px) rotateX(${tilt}deg) scale(${scale})`,
                transformOrigin: `${anchor.x}% ${anchor.y}%`,
                transition: 'transform 160ms ease-out',
              }}
            >
              <svg viewBox="-170 -170 340 340" width="100%" height="100%" className="block" aria-hidden="true">
                {[-100, -50, 0, 50, 100].map((g) => (
                  <g key={g} stroke="#0b7a4f" strokeOpacity="0.14" strokeWidth="1">
                    <line x1={g} y1="-160" x2={g} y2="160" />
                    <line x1="-160" y1={g} x2="160" y2={g} />
                  </g>
                ))}
                {shownSegments.map((s, i) => (
                  <line
                    key={i}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke={s.color}
                    strokeWidth={Math.max(2.5, s.size)}
                    strokeLinecap="round"
                  />
                ))}
                {stepCount >= path.segments.length &&
                  path.dots.map((d, i) => (
                    <circle key={i} cx={d.x} cy={d.y} r={Math.max(2.5, d.r)} fill={d.color} />
                  ))}
              </svg>
              <div
                className="pointer-events-none absolute w-11 h-11"
                style={{
                  left: `${((activePose.x + 170) / 340) * 100}%`,
                  top: `${((activePose.y + 170) / 340) * 100}%`,
                  transform: `translate(-50%, -50%) rotate(${activePose.heading}deg)`,
                }}
              >
                <TurtleSprite mood={playing ? 'happy' : 'idle'} />
              </div>
            </div>
          </div>

          <section className="panel p-5 flex flex-col gap-4 min-w-0">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary min-h-[48px] flex-1"
                onClick={() => {
                  if (stepCount >= path.segments.length) replay();
                  else setPlaying((p) => !p);
                }}
              >
                {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
                {playing ? c.pause : c.play}
              </button>
              <button type="button" className="btn btn-quiet min-h-[48px]" onClick={replay}>
                <ResetIcon size={18} /> {c.replay}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {AR_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={code.trim() === p.code}
                  className={`btn min-h-[48px] ${code.trim() === p.code ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setCode(p.code)}
                >
                  {c.presets[p.id]}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-[14px] font-extrabold text-ink">
                {c.tilt} ({tilt}°)
                <input type="range" min={35} max={72} value={tilt} onChange={(e) => setTilt(Number(e.target.value))} className="min-h-[48px]" />
              </label>
              <label className="flex flex-col gap-1 text-[14px] font-extrabold text-ink">
                {c.size} ({Math.round(scale * 100)}%)
                <input type="range" min={60} max={160} value={Math.round(scale * 100)} onChange={(e) => setScale(Number(e.target.value) / 100)} className="min-h-[48px]" />
              </label>
            </div>

            <label className="flex flex-col gap-1.5 text-[15px] font-extrabold text-ink">
              {c.codeLabel}
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={4}
                spellCheck={false}
                className="rounded-[18px] border border-line bg-white p-3.5 font-mono text-[15px] font-bold text-ink outline-none focus:border-[#12a36b]"
              />
            </label>

            {!path.ok && (
              <p className="m-0 rounded-[14px] bg-[#fee2e2] px-3.5 py-2.5 text-[14px] font-bold text-[#991b1b]">
                {c.syntaxErr}
              </p>
            )}
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pb-6 text-[14px] font-semibold text-ink-3">
          <span>{c.footer}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/mathland" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.mathland')}
            </Link>
            <Link to="/stories" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.stories')}
            </Link>
            <Link to="/seasonal" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.seasonal')}
            </Link>
            <Link to="/classrooms" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.classrooms')}
            </Link>
            <Link to="/parents" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.parents')}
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
