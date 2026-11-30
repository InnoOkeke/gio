import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Lang } from '../../i18n/types.js';
import { execute } from '../../logo/index.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { BulbIcon, SparkleIcon, TrashIcon } from '../components/icons';
import { useLang, useT } from '../lang';
import { useMode } from '../mode';
import {
  analyzeImageData,
  buildPresetChallenge,
  buildTracedChallenge,
  PHOTO_SAMPLES,
  type PhotoChallenge as PhotoChallengeItem,
  type PhotoSubjectId,
} from '../photo/analyze';
import { clearPhotoHistory, queuePhotoForStudio, readPhotoHistory, savePhotoHistory } from '../photo/state';

interface PhotoCopy {
  eyebrow: string;
  title: string;
  intro: string;
  uploadBtn: string;
  startCam: string;
  stopCam: string;
  snapBtn: string;
  camDenied: string;
  labelPrompt: string;
  labelPlaceholder: string;
  styleLabel: string;
  styleShape: string;
  styleTrace: string;
  askVision: string;
  askingVision: string;
  visionOfflineReady: string;
  visionFallback: string;
  visionRedirect: string;
  visionNoPhoto: string;
  visionApplied: string;
  samplesHeading: string;
  previewHeading: string;
  photoThumbAlt: string;
  showGuideLines: string;
  showSolidLines: string;
  badgeMatch: string;
  badgeTrace: string;
  badgeVision: string;
  hintButtons: [string, string, string];
  drawBtn: string;
  recentHeading: string;
  clearRecent: string;
  footer: string;
  samples: Record<Exclude<PhotoSubjectId, 'star'>, string>;
}

const COPY: Record<Lang, PhotoCopy> = {
  en: {
    eyebrow: 'Photo Challenges',
    title: 'Draw from real life',
    intro: 'Snap or pick a photo of something around you (or pick a sample below). Gio turns it into a turtle guide you can draw in Studio — works 100% offline.',
    uploadBtn: 'Choose or take photo',
    startCam: 'Start camera',
    stopCam: 'Stop camera',
    snapBtn: 'Snap photo',
    camDenied: 'Camera unavailable or permission denied — choose a photo file or try a sample below.',
    labelPrompt: 'What is it? (optional)',
    labelPlaceholder: 'e.g. house, flower, flag, boat',
    styleLabel: 'Challenge style',
    styleShape: 'Turtle shape',
    styleTrace: 'Trace outline',
    askVision: 'Ask AI Vision (online)',
    askingVision: 'Looking closely…',
    visionOfflineReady: 'On-device mode active (AI Vision off)',
    visionFallback: 'AI Vision is not active right now — using the on-device turtle challenge instead.',
    visionRedirect: 'Let us try drawing an everyday object like a house, flower, or sun instead!',
    visionNoPhoto: 'Take or choose a photo first to ask AI Vision.',
    visionApplied: 'AI Vision built a custom turtle challenge from your photo!',
    samplesHeading: 'Try a real-life sample',
    previewHeading: 'Your turtle challenge',
    photoThumbAlt: 'Your captured photo preview',
    showGuideLines: 'Show solid lines',
    showSolidLines: 'Show faint guide',
    badgeMatch: 'On-device shape',
    badgeTrace: 'Photo outline',
    badgeVision: 'AI Vision',
    hintButtons: ['Hint 1', 'Hint 2', 'Hint 3'],
    drawBtn: 'Draw in Studio',
    recentHeading: 'Recent photo challenges',
    clearRecent: 'Clear',
    footer: 'Photos stay on your device by default and are never saved in browser storage.',
    samples: {
      house: 'House',
      flower: 'Flower',
      flag: 'Flag',
      boat: 'Sailboat',
      tree: 'Tree',
      sun: 'Sun',
    },
  },
  pcm: {
    eyebrow: 'Photo Challenges',
    title: 'Draw wetin you see',
    intro: 'Snap or pick photo of something near you (or tap sample below). Gio go turn am to turtle guide wey you go draw for Studio — e dey work offline.',
    uploadBtn: 'Pick or snap photo',
    startCam: 'Open camera',
    stopCam: 'Stop camera',
    snapBtn: 'Snap now',
    camDenied: 'Camera no gree open — pick photo file or try sample below.',
    labelPrompt: 'Wetin be dis? (optional)',
    labelPlaceholder: 'like house, flower, flag, boat',
    styleLabel: 'How you wan trace am',
    styleShape: 'Turtle shape',
    styleTrace: 'Trace line',
    askVision: 'Ask AI Vision (online)',
    askingVision: 'De look photo…',
    visionOfflineReady: 'On-device mode ready (AI Vision off)',
    visionFallback: 'AI Vision never set here yet — we de use on-device turtle challenge instead.',
    visionRedirect: 'Make we try draw everyday thing like house, flower, or sun instead!',
    visionNoPhoto: 'Pick or snap photo first before you ask AI Vision.',
    visionApplied: 'AI Vision don prepare custom turtle challenge from your photo!',
    samplesHeading: 'Try real-life sample',
    previewHeading: 'Your turtle challenge',
    photoThumbAlt: 'Photo wey you snap',
    showGuideLines: 'Show bold line',
    showSolidLines: 'Show light guide',
    badgeMatch: 'On-device shape',
    badgeTrace: 'Photo outline',
    badgeVision: 'AI Vision',
    hintButtons: ['Hint 1', 'Hint 2', 'Hint 3'],
    drawBtn: 'Draw for Studio',
    recentHeading: 'Recent photo challenges',
    clearRecent: 'Clear',
    footer: 'Your photo dey stay inside dis device by default and we no dey save photo picture inside browser.',
    samples: {
      house: 'House',
      flower: 'Flower',
      flag: 'Flag',
      boat: 'Boat',
      tree: 'Tree',
      sun: 'Sun',
    },
  },
  fr: {
    eyebrow: 'Defis photo',
    title: 'Dessine d apres la vraie vie',
    intro: 'Prends ou choisis une photo autour de toi (ou essaye un exemple). Gio la transforme en modele tortue pour le Studio — fonctionne hors ligne.',
    uploadBtn: 'Choisir ou prendre une photo',
    startCam: 'Ouvrir la camera',
    stopCam: 'Fermer la camera',
    snapBtn: 'Capturer',
    camDenied: 'Camera indisponible ou refusee — choisis un fichier image ou un exemple ci-dessous.',
    labelPrompt: 'Qu est-ce que c est ? (optionnel)',
    labelPlaceholder: 'ex. maison, fleur, drapeau, bateau',
    styleLabel: 'Style du defi',
    styleShape: 'Forme tortue',
    styleTrace: 'Tracer le contour',
    askVision: 'Demander a AI Vision (en ligne)',
    askingVision: 'Analyse en cours…',
    visionOfflineReady: 'Mode local actif (AI Vision desactive)',
    visionFallback: 'AI Vision n est pas active ici — le defi sur appareil reste pret.',
    visionRedirect: 'Essayons plutot un objet du quotidien comme une maison, une fleur ou un soleil !',
    visionNoPhoto: 'Choisis ou prends d abord une photo pour demander a AI Vision.',
    visionApplied: 'AI Vision a cree un defi tortue sur mesure a partir de ta photo !',
    samplesHeading: 'Essayer un exemple',
    previewHeading: 'Ton defi tortue',
    photoThumbAlt: 'Apercu de ta photo',
    showGuideLines: 'Traits pleins',
    showSolidLines: 'Guide leger',
    badgeMatch: 'Forme locale',
    badgeTrace: 'Contour photo',
    badgeVision: 'AI Vision',
    hintButtons: ['Indice 1', 'Indice 2', 'Indice 3'],
    drawBtn: 'Dessiner dans le Studio',
    recentHeading: 'Defis photo recents',
    clearRecent: 'Effacer',
    footer: 'Les photos restent sur ton appareil par defaut et ne sont jamais enregistrees dans le navigateur.',
    samples: {
      house: 'Maison',
      flower: 'Fleur',
      flag: 'Drapeau',
      boat: 'Voilier',
      tree: 'Arbre',
      sun: 'Soleil',
    },
  },
  es: {
    eyebrow: 'Retos con foto',
    title: 'Dibuja de la vida real',
    intro: 'Toma o elige una foto de algo cercano (o prueba un ejemplo). Gio la convierte en una guia para dibujar en el Estudio — funciona sin internet.',
    uploadBtn: 'Elegir o tomar foto',
    startCam: 'Abrir camara',
    stopCam: 'Cerrar camara',
    snapBtn: 'Capturar',
    camDenied: 'Camara no disponible o sin permiso — elige un archivo o un ejemplo.',
    labelPrompt: 'Que es? (opcional)',
    labelPlaceholder: 'ej. casa, flor, bandera, barco',
    styleLabel: 'Estilo del reto',
    styleShape: 'Forma tortuga',
    styleTrace: 'Trazar contorno',
    askVision: 'Preguntar a AI Vision (en linea)',
    askingVision: 'Mirando la foto…',
    visionOfflineReady: 'Modo local activo (AI Vision desactivado)',
    visionFallback: 'AI Vision no esta activo aqui — usamos el reto local del dispositivo.',
    visionRedirect: 'Probemos dibujar un objeto cotidiano como una casa, una flor o un sol!',
    visionNoPhoto: 'Toma o elige una foto primero para usar AI Vision.',
    visionApplied: 'AI Vision creo un reto tortuga a medida con tu foto!',
    samplesHeading: 'Probar un ejemplo real',
    previewHeading: 'Tu reto tortuga',
    photoThumbAlt: 'Vista previa de tu foto',
    showGuideLines: 'Lineas solidas',
    showSolidLines: 'Guia suave',
    badgeMatch: 'Forma local',
    badgeTrace: 'Contorno foto',
    badgeVision: 'AI Vision',
    hintButtons: ['Pista 1', 'Pista 2', 'Pista 3'],
    drawBtn: 'Dibujar en Estudio',
    recentHeading: 'Retos con foto recientes',
    clearRecent: 'Borrar',
    footer: 'Las fotos permanecen en tu dispositivo por defecto y nunca se guardan en el navegador.',
    samples: {
      house: 'Casa',
      flower: 'Flor',
      flag: 'Bandera',
      boat: 'Velero',
      tree: 'Arbol',
      sun: 'Sol',
    },
  },
};

function SampleIcon({ id }: { id: Exclude<PhotoSubjectId, 'star'> }) {
  switch (id) {
    case 'house':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" />
          <path d="M9.5 20v-6h5v6" />
        </svg>
      );
    case 'flower':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="9" r="3" />
          <circle cx="12" cy="5" r="2" />
          <circle cx="16" cy="9" r="2" />
          <circle cx="8" cy="9" r="2" />
          <path d="M12 12v9" />
        </svg>
      );
    case 'flag':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 4v17" />
          <path d="M5 4h12l-2 4.5L17 13H5" />
        </svg>
      );
    case 'boat':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4v11M12 5l6 9h-6" />
          <path d="M3 16h18l-2 4H5Z" />
        </svg>
      );
    case 'tree':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 5 14h14Z" />
          <path d="M12 14v7" />
        </svg>
      );
    case 'sun':
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" />
          <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2 7 7M17 17l1.8 1.8M18.8 5.2 17 7M7 17l-1.8 1.8" />
        </svg>
      );
  }
}

function TargetPreviewSvg({ code, solid }: { code: string; solid: boolean }) {
  const art = useMemo(() => {
    const res = execute(code);
    if (!res.ok) return { lines: [], dots: [] };
    const lines: { x1: number; y1: number; x2: number; y2: number; color: string; size: number }[] = [];
    const dots: { x: number; y: number; r: number; color: string }[] = [];
    for (const e of res.result.events) {
      if (e.type === 'clear') {
        lines.length = 0;
        dots.length = 0;
      } else if (e.type === 'line') {
        lines.push({ x1: e.x1, y1: -e.y1, x2: e.x2, y2: -e.y2, color: e.color, size: e.size });
      } else if (e.type === 'dot') {
        dots.push({ x: e.x, y: -e.y, r: e.r, color: e.color });
      }
    }
    return { lines, dots };
  }, [code]);

  return (
    <svg viewBox="-160 -160 320 320" width="100%" className="aspect-square max-h-[300px] mx-auto block rounded-[20px] border border-line bg-white" aria-hidden="true">
      <circle cx="0" cy="0" r="3" fill="rgba(16, 40, 29, 0.16)" />
      {art.lines.map((l, i) => (
        <line
          key={i}
          x1={l.x1}
          y1={l.y1}
          x2={l.x2}
          y2={l.y2}
          stroke={solid ? l.color : '#0f8fa6'}
          strokeOpacity={solid ? 1 : 0.45}
          strokeWidth={Math.max(3, l.size + 1)}
          strokeDasharray={solid ? undefined : '7 5'}
          strokeLinecap="round"
        />
      ))}
      {art.dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={Math.max(3, d.r)} fill={solid ? d.color : '#0f8fa6'} fillOpacity={solid ? 1 : 0.45} />
      ))}
    </svg>
  );
}

/** Downscales any CanvasImageSource into RGBA buffer (<=128px) for offline matching and JPEG data URL (<=320px) for optional Vision. */
function captureSourcePixels(src: CanvasImageSource, naturalW: number, naturalH: number): {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  dataUrl: string;
} {
  const safeW = Math.max(1, naturalW);
  const safeH = Math.max(1, naturalH);
  const aScale = Math.min(1, 128 / Math.max(safeW, safeH));
  const aw = Math.max(16, Math.round(safeW * aScale));
  const ah = Math.max(16, Math.round(safeH * aScale));
  const aCanvas = document.createElement('canvas');
  aCanvas.width = aw;
  aCanvas.height = ah;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.drawImage(src, 0, 0, aw, ah);
  const pixels = aCtx.getImageData(0, 0, aw, ah).data;

  const vScale = Math.min(1, 320 / Math.max(safeW, safeH));
  const vw = Math.max(32, Math.round(safeW * vScale));
  const vh = Math.max(32, Math.round(safeH * vScale));
  const vCanvas = document.createElement('canvas');
  vCanvas.width = vw;
  vCanvas.height = vh;
  const vCtx = vCanvas.getContext('2d')!;
  vCtx.drawImage(src, 0, 0, vw, vh);
  const dataUrl = vCanvas.toDataURL('image/jpeg', 0.78);
  return { pixels, width: aw, height: ah, dataUrl };
}

export default function PhotoChallenge() {
  const t = useT();
  const { lang } = useLang();
  const { mode } = useMode();
  const effectiveMode = mode ?? 'coder';
  const copy = COPY[lang] ?? COPY.en;
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastCaptureRef = useRef<{ pixels: Uint8ClampedArray; width: number; height: number; dataUrl: string } | null>(null);

  const [camActive, setCamActive] = useState(false);
  const [camError, setCamError] = useState(false);
  const [photoThumb, setPhotoThumb] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [extractStyle, setExtractStyle] = useState<'shape' | 'trace'>('shape');
  const [solidPreview, setSolidPreview] = useState(false);
  const [revealedHints, setRevealedHints] = useState(0);
  const [visionAvailable, setVisionAvailable] = useState<boolean | null>(null);
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionNote, setVisionNote] = useState<{ kind: 'info' | 'ok'; text: string } | null>(null);
  const [history, setHistory] = useState<PhotoChallengeItem[]>(() => readPhotoHistory());
  const [challenge, setChallenge] = useState<PhotoChallengeItem>(() =>
    buildPresetChallenge('house', { mode: effectiveMode, lang }),
  );

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    let cancelled = false;
    void fetch('/api/health')
      .then((r) => r.json())
      .then((json: { data?: { capabilities?: { vision?: boolean } } }) => {
        if (!cancelled && typeof json?.data?.capabilities?.vision === 'boolean') {
          setVisionAvailable(json.data.capabilities.vision);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCamActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  useEffect(() => {
    const cap = lastCaptureRef.current;
    if (cap) {
      const next =
        extractStyle === 'trace'
          ? buildTracedChallenge(cap.pixels, cap.width, cap.height, { label, mode: effectiveMode, lang })
          : analyzeImageData(cap.pixels, cap.width, cap.height, { label, mode: effectiveMode, lang });
      setChallenge(next);
    } else if (challenge.subject) {
      setChallenge(buildPresetChallenge(challenge.subject, { color: challenge.color, mode: effectiveMode, lang }));
    }
    // Re-localize or re-adapt challenge when mode, language, extractStyle, or label updates for active input.
  }, [effectiveMode, lang, extractStyle]);

  const applyCaptured = (cap: { pixels: Uint8ClampedArray; width: number; height: number; dataUrl: string }, nextStyle = extractStyle, nextLabel = label) => {
    lastCaptureRef.current = cap;
    setPhotoThumb(cap.dataUrl);
    setVisionNote(null);
    setRevealedHints(0);
    const next =
      nextStyle === 'trace'
        ? buildTracedChallenge(cap.pixels, cap.width, cap.height, { label: nextLabel, mode: effectiveMode, lang })
        : analyzeImageData(cap.pixels, cap.width, cap.height, { label: nextLabel, mode: effectiveMode, lang });
    setChallenge(next);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        applyCaptured(captureSourcePixels(img, img.naturalWidth, img.naturalHeight));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startCamera = async () => {
    setCamError(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      streamRef.current = stream;
      setCamActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch {
      setCamError(true);
      stopCamera();
    }
  };

  const snapCamera = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth || !v.videoHeight) return;
    applyCaptured(captureSourcePixels(v, v.videoWidth, v.videoHeight));
    stopCamera();
  };

  const pickSample = (id: Exclude<PhotoSubjectId, 'star'>) => {
    lastCaptureRef.current = null;
    setPhotoThumb(null);
    setVisionNote(null);
    setRevealedHints(0);
    setChallenge(buildPresetChallenge(id, { mode: effectiveMode, lang }));
  };

  const handleLabelChange = (value: string) => {
    setLabel(value);
    const cap = lastCaptureRef.current;
    if (cap) {
      const next =
        extractStyle === 'trace'
          ? buildTracedChallenge(cap.pixels, cap.width, cap.height, { label: value, mode: effectiveMode, lang })
          : analyzeImageData(cap.pixels, cap.width, cap.height, { label: value, mode: effectiveMode, lang });
      setChallenge(next);
    }
  };

  const askAiVision = async () => {
    const cap = lastCaptureRef.current;
    if (!cap) {
      setVisionNote({ kind: 'info', text: copy.visionNoPhoto });
      return;
    }
    setVisionBusy(true);
    setVisionNote(null);
    try {
      const res = await fetch('/api/ai/photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Gio-Lang': lang },
        body: JSON.stringify({
          image: cap.dataUrl,
          label: label.trim() || undefined,
          style: effectiveMode === 'little' ? 'blocks' : 'code',
          lang,
        }),
      });
      const json = (await res.json().catch(() => ({ success: false }))) as {
        success?: boolean;
        code?: string;
        data?: { title: string; goal: string; hints: [string, string, string]; target: string; color: string };
      };
      if (res.ok && json.success && json.data) {
        setChallenge({
          id: `ph-vision-${Date.now().toString(36)}`,
          title: json.data.title,
          goal: json.data.goal,
          hints: json.data.hints,
          target: json.data.target,
          color: json.data.color,
          source: 'vision',
          exactCheck: true,
        });
        setRevealedHints(0);
        setVisionNote({ kind: 'ok', text: copy.visionApplied });
      } else if (json.code === 'redirect') {
        setVisionNote({ kind: 'info', text: copy.visionRedirect });
      } else {
        setVisionNote({ kind: 'info', text: copy.visionFallback });
      }
    } catch {
      setVisionNote({ kind: 'info', text: copy.visionFallback });
    } finally {
      setVisionBusy(false);
    }
  };

  const openInStudio = () => {
    queuePhotoForStudio(challenge);
    setHistory(savePhotoHistory(challenge));
    navigate('/');
  };

  const sourceBadge =
    challenge.source === 'vision' ? copy.badgeVision : challenge.source === 'offline-trace' ? copy.badgeTrace : copy.badgeMatch;

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="panel max-w-[1360px] w-full min-w-0 p-5 sm:p-8 flex flex-col gap-6 break-words">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2">
            <LanguageButton />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:w-full">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-paper-2 border border-line px-3 py-1 text-[14px] font-extrabold text-ink-2">
            <span>{copy.eyebrow}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{t(`mode.${effectiveMode}`)}</span>
          </span>
          <h1 id="photo-title" className="text-[28px] sm:text-[32px] font-black leading-tight m-0">
            {copy.title}
          </h1>
          <p className="m-0 text-[16px] font-semibold text-ink-2 max-w-[78ch]">{copy.intro}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
          <section className="lg:col-span-5 min-w-0 flex flex-col gap-4 rounded-[22px] border border-line bg-paper-2 p-4 sm:p-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="sr-only"
              aria-label={copy.uploadBtn}
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary min-h-[48px] flex-1 min-w-[160px] whitespace-normal text-center leading-tight py-2"
                onClick={() => fileInputRef.current?.click()}
              >
                {copy.uploadBtn}
              </button>
              <button
                type="button"
                className="btn btn-quiet min-h-[48px] whitespace-normal text-center leading-tight py-2"
                onClick={() => (camActive ? stopCamera() : void startCamera())}
              >
                {camActive ? copy.stopCam : copy.startCam}
              </button>
            </div>

            {camActive && (
              <div className="flex flex-col gap-2">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full rounded-[18px] border border-line bg-[#10281d] max-h-[240px] object-cover"
                />
                <button type="button" className="btn btn-primary min-h-[48px] w-full" onClick={snapCamera}>
                  {copy.snapBtn}
                </button>
              </div>
            )}

            {camError && (
              <p className="m-0 rounded-[14px] border border-line bg-white px-3 py-2 text-[14px] font-semibold text-ink-2">
                {copy.camDenied}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="photo-label-input" className="text-[14px] font-extrabold text-ink-2">
                {copy.labelPrompt}
              </label>
              <input
                id="photo-label-input"
                type="text"
                value={label}
                maxLength={60}
                onChange={(e) => handleLabelChange(e.target.value)}
                placeholder={copy.labelPlaceholder}
                className="min-h-[48px] w-full rounded-[14px] border border-line bg-white px-3.5 text-[16px] font-bold text-ink outline-none focus:border-[#0f8fa6]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[14px] font-extrabold text-ink-2">{copy.styleLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={extractStyle === 'shape'}
                  className={`btn min-h-[48px] ${extractStyle === 'shape' ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setExtractStyle('shape')}
                >
                  {copy.styleShape}
                </button>
                <button
                  type="button"
                  aria-pressed={extractStyle === 'trace'}
                  className={`btn min-h-[48px] ${extractStyle === 'trace' ? 'btn-primary' : 'btn-quiet'}`}
                  onClick={() => setExtractStyle('trace')}
                >
                  {copy.styleTrace}
                </button>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-quiet min-h-[48px] w-full whitespace-normal text-center leading-tight py-2"
              disabled={visionBusy || visionAvailable === false}
              onClick={() => void askAiVision()}
            >
              <SparkleIcon size={18} className="shrink-0" />
              <span>{visionBusy ? copy.askingVision : visionAvailable === false ? copy.visionOfflineReady : copy.askVision}</span>
            </button>

            {visionNote && (
              <p
                className={`m-0 rounded-[14px] border px-3 py-2 text-[14px] font-semibold ${
                  visionNote.kind === 'ok'
                    ? 'border-[#12a36b] bg-[#ecfdf5] text-[#0b7a4f]'
                    : 'border-line bg-white text-ink-2'
                }`}
              >
                {visionNote.text}
              </p>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <h2 className="m-0 text-[16px] font-black">{copy.samplesHeading}</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PHOTO_SAMPLES.map((s) => {
                  const active = challenge.subject === s.id && challenge.source === 'offline-match' && !photoThumb;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={active}
                      className={`btn min-h-[48px] justify-start gap-2 px-3 ${active ? 'btn-primary' : 'btn-quiet'}`}
                      onClick={() => pickSample(s.id)}
                    >
                      <SampleIcon id={s.id} />
                      <span className="truncate">{copy.samples[s.id]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="lg:col-span-7 min-w-0 flex flex-col gap-4 rounded-[22px] border border-line bg-paper-2 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="m-0 text-[20px] font-black">{challenge.title}</h2>
                <span className="rounded-full bg-white border border-line px-3 py-1 text-[14px] font-extrabold text-[#0f8fa6]">
                  {sourceBadge}
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost min-h-[48px]"
                onClick={() => setSolidPreview((v) => !v)}
              >
                {solidPreview ? copy.showSolidLines : copy.showGuideLines}
              </button>
            </div>

            <div className={`grid gap-4 items-center ${photoThumb ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {photoThumb && (
                <div className="flex justify-center">
                  <img
                    src={photoThumb}
                    alt={copy.photoThumbAlt}
                    className="w-full max-w-[300px] aspect-square object-cover rounded-[20px] border border-line bg-white"
                  />
                </div>
              )}
              <TargetPreviewSvg code={challenge.target} solid={solidPreview} />
            </div>

            <p className="m-0 text-[16px] font-bold text-ink">{challenge.goal}</p>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                {copy.hintButtons.map((btnLabel, idx) => (
                  <button
                    key={btnLabel}
                    type="button"
                    aria-pressed={revealedHints > idx}
                    className={`btn min-h-[48px] ${revealedHints > idx ? 'btn-primary' : 'btn-quiet'}`}
                    onClick={() => setRevealedHints((h) => Math.max(h, idx + 1))}
                  >
                    <BulbIcon size={18} />
                    <span>{btnLabel}</span>
                  </button>
                ))}
              </div>
              {revealedHints > 0 && (
                <ol className="m-0 pl-5 flex flex-col gap-1.5 rounded-[16px] border border-line bg-white py-3 pr-4 text-[15px] font-semibold text-ink-2">
                  {challenge.hints.slice(0, revealedHints).map((hint, idx) => (
                    <li key={idx}>{hint}</li>
                  ))}
                </ol>
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary min-h-[52px] w-full text-[18px]"
              onClick={openInStudio}
            >
              {copy.drawBtn}
            </button>
          </section>
        </div>

        {history.length > 0 && (
          <section className="flex flex-col gap-3 rounded-[22px] border border-line bg-paper-2 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-[18px] font-black">{copy.recentHeading}</h2>
              <button
                type="button"
                className="btn btn-ghost min-h-[48px]"
                onClick={() => {
                  clearPhotoHistory();
                  setHistory([]);
                }}
              >
                <TrashIcon size={18} />
                <span>{copy.clearRecent}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {history.map((item) => (
                <button
                  key={`${item.id}-${item.title}`}
                  type="button"
                  className="btn btn-quiet min-h-[48px]"
                  onClick={() => {
                    lastCaptureRef.current = null;
                    setPhotoThumb(null);
                    setRevealedHints(0);
                    setChallenge(item);
                  }}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </section>
        )}

        <p className="m-0 text-[14px] font-semibold text-ink-3 text-center">{copy.footer}</p>
      </main>
    </div>
  );
}
