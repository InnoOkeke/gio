import { useT } from '../lang';
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { DEFAULT_BACKGROUND, type RunResult, type TurtleEvent } from '../../logo/index.js';
import { Player, WORLD_HALF, type PlayerStatus, type Speed, type SpriteState } from '../runtime/player';
import { nearestSegmentLine, paintBackdrop, paintStamp, type BackdropId, type StageStamp, type StampKind } from '../stage/decor';
import type { StickerId } from '../gio/catalog';
import type { GioMood } from '../gio/mood';
import { NOTE_KEYS, keyIndexForHz } from '../runtime/keys';
import { sound } from '../runtime/sound';
import type { Tone } from '../runtime/timeline';
import { haptic } from '../haptics';
import { renderRatio } from '../responsive/zoom';
import { StageView, type StageViewHandle } from './StageView';
import { TurtleSprite } from './TurtleSprite';

export interface StageHandle {
  load(result: RunResult): void;
  play(): void;
  pause(): void;
  step(): void;
  finish(): void;
  reset(): void;
  setSpeed(speed: Speed): void;
  /** PNG of the drawing on its background, for downloading. */
  toPNG(): string;
  /** Every event of the drawing so far, for saving it as a movie or a drawing file. */
  events(): readonly TurtleEvent[];
  /** The stage background colour. */
  background(): string;
  /** Games: draw the moves from one key press, without a celebration each time. */
  appendEvents(events: TurtleEvent[]): void;
  /** How many moves are still waiting to be drawn. */
  pending(): number;
  /** A faint target drawing under the child's own, for quests. */
  setGuide(result: RunResult | null): void;
  /** A faint past solution ("ghost turtle") that replays alongside the child's run. */
  setGhost(result: RunResult | null): void;
  /** Back to the whole picture after a pinch or zoom. */
  resetView(): void;
}

interface StageProps {
  onGameOver(): void;
  onLine(line: number | null): void;
  onPrint(text: string): void;
  onStatus(status: PlayerStatus): void;
  mood?: GioMood;
  stickers?: readonly (StickerId | null)[];
  backdrop?: BackdropId;
  stamps?: readonly StageStamp[];
  activeStamp?: StampKind | null;
  showProtractor?: boolean;
  onPlaceStamp?(x: number, y: number): void;
  onPickLine?(line: number): void;
}

const NOTE_GLYPHS = ['\u266a', '\u266b', '\u2669'];
const BURST_COLORS = ['#ffc93c', '#12a36b', '#2b9bf4', '#ec3f86', '#7a4cf0', '#ef5a4c'];

export const Stage = forwardRef<StageHandle, StageProps>(function Stage(
  {
    onLine,
    onPrint,
    onStatus,
    onGameOver,
    mood,
    stickers,
    backdrop = 'plain',
    stamps = [],
    activeStamp = null,
    showProtractor = false,
    onPlaceStamp,
    onPickLine,
  },
  ref,
) {
  const t = useT();
  const stageRef = useRef<HTMLDivElement>(null);
  const decorRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stampsRef = useRef<HTMLCanvasElement>(null);
  const ghostCanvasRef = useRef<HTMLCanvasElement>(null);
  const guideRef = useRef<HTMLCanvasElement>(null);
  const guideResultRef = useRef<RunResult | null>(null);
  const turtleRef = useRef<HTMLDivElement>(null);
  const ghostTurtleRef = useRef<HTMLDivElement>(null);
  const burstRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const ghostPlayerRef = useRef<Player | null>(null);
  const ghostRunRef = useRef<RunResult | null>(null);
  const viewRef = useRef<StageViewHandle>(null);
  const renderScaleRef = useRef(1);
  const spriteRef = useRef<SpriteState>({ x: 0, y: 0, heading: 0, visible: true });
  const ghostSpriteRef = useRef<SpriteState>({ x: 0, y: 0, heading: 0, visible: false });
  const [hasGhost, setHasGhost] = useState(false);
  const [poseState, setPoseState] = useState<{ x: number; y: number; heading: number }>({ x: 0, y: 0, heading: 0 });
  const [stepProtractor, setStepProtractor] = useState(false);
  const backgroundRef = useRef(DEFAULT_BACKGROUND);
  const decorState = useRef<{ backdrop: BackdropId; stamps: readonly StageStamp[] }>({ backdrop, stamps });
  decorState.current = { backdrop, stamps };
  const lastStatusRef = useRef<PlayerStatus>('idle');
  const gameRef = useRef(false);
  const scoreRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onLine, onPrint, onStatus, onGameOver, onPlaceStamp, onPickLine });
  callbacks.current = { onLine, onPrint, onStatus, onGameOver, onPlaceStamp, onPickLine };
  const notesRef = useRef<HTMLDivElement>(null);
  const [litKey, setLitKey] = useState<number | null>(null);
  const [keysOn, setKeysOn] = useState(false);
  const [picture, setPicture] = useState<number | null>(null);
  /** The tune on screen: lit keys follow the Player's clock, so Pause holds them too. */
  const tuneRef = useRef<{ tones: Tone[]; i: number; left: number } | null>(null);
  const tuneRaf = useRef(0);

  const floatNote = (hz: number | null) => {
    const layer = notesRef.current;
    const stage = stageRef.current;
    const index = keyIndexForHz(hz);
    if (!layer || !stage || index === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const { x, y } = spriteRef.current;
    const size = stage.clientWidth;
    const glyph = document.createElement('span');
    glyph.textContent = NOTE_GLYPHS[Math.floor(Math.random() * NOTE_GLYPHS.length)]!;
    glyph.style.left = `${((x + WORLD_HALF) / (WORLD_HALF * 2)) * size}px`;
    glyph.style.top = `${((WORLD_HALF - y) / (WORLD_HALF * 2)) * size - 18}px`;
    glyph.style.color = NOTE_KEYS[index]!.color;
    glyph.style.setProperty('--drift', `${Math.round((Math.random() - 0.5) * 36)}px`);
    glyph.addEventListener('animationend', () => glyph.remove());
    layer.appendChild(glyph);
  };

  const stopTune = () => {
    cancelAnimationFrame(tuneRaf.current);
    tuneRaf.current = 0;
    tuneRef.current = null;
    setLitKey(null);
    setKeysOn(false);
  };

  const startTune = (tones: Tone[]) => {
    stopTune();
    if (!tones.length) return;
    tuneRef.current = { tones, i: 0, left: tones[0]!.seconds };
    setKeysOn(true);
    setLitKey(keyIndexForHz(tones[0]!.hz));
    floatNote(tones[0]!.hz);
    let last = performance.now();
    const tick = (now: number) => {
      const tune = tuneRef.current;
      if (!tune) return;
      const playing = lastStatusRef.current === 'playing';
      if (playing) tune.left -= Math.min(0.25, (now - last) / 1000);
      last = now;
      while (tune.left <= 0 && tune.i < tune.tones.length - 1) {
        tune.i++;
        const next = tune.tones[tune.i]!;
        tune.left += next.seconds;
        setLitKey(keyIndexForHz(next.hz));
        floatNote(next.hz);
      }
      if (tune.left <= 0) {
        stopTune();
        return;
      }
      tuneRaf.current = requestAnimationFrame(tick);
    };
    tuneRaf.current = requestAnimationFrame(tick);
  };

  const showScore = (text: string | null) => {
    const el = scoreRef.current;
    if (!el) return;
    el.hidden = text === null;
    if (text !== null && el.textContent !== text) {
      el.textContent = text;
      el.classList.remove('score-pop');
      void el.offsetWidth;
      el.classList.add('score-pop');
    }
  };

  const placeSprite = (
    el: HTMLDivElement | null,
    sprite: SpriteState,
    moving: boolean,
  ) => {
    const stage = stageRef.current;
    if (!stage || !el) return;
    const size = stage.clientWidth;
    const px = ((sprite.x + WORLD_HALF) / (WORLD_HALF * 2)) * size;
    const py = ((WORLD_HALF - sprite.y) / (WORLD_HALF * 2)) * size;
    el.style.transform = `translate(${px}px, ${py}px) rotate(${sprite.heading}deg)`;
    el.style.opacity = sprite.visible ? '' : '0';
    el.classList.toggle('is-moving', moving);
    el.classList.toggle('is-idle', !moving);
  };

  const protractorVisible = showProtractor || stepProtractor;
  const protractorRef = useRef(protractorVisible);
  protractorRef.current = protractorVisible;

  const placeTurtle = (sprite: SpriteState, moving: boolean) => {
    spriteRef.current = sprite;
    placeSprite(turtleRef.current, sprite, moving);
    if (protractorRef.current) {
      setPoseState({ x: sprite.x, y: sprite.y, heading: Math.round(((sprite.heading % 360) + 360) % 360) });
    }
  };

  const placeGhostTurtle = (sprite: SpriteState, moving: boolean) => {
    ghostSpriteRef.current = sprite;
    placeSprite(ghostTurtleRef.current, sprite, moving);
  };

  const celebrate = () => {
    const turtle = turtleRef.current;
    const burst = burstRef.current;
    const stage = stageRef.current;
    if (!turtle || !burst || !stage) return;
    haptic('win');
    turtle.classList.add('is-happy');
    window.setTimeout(() => turtle.classList.remove('is-happy'), 1500);

    const { x, y } = spriteRef.current;
    const size = stage.clientWidth;
    burst.style.left = `${((x + WORLD_HALF) / (WORLD_HALF * 2)) * size}px`;
    burst.style.top = `${((WORLD_HALF - y) / (WORLD_HALF * 2)) * size}px`;
    burst.replaceChildren();
    // Lighter devices (data-perf='lite') get half the confetti.
    const pieces = document.documentElement.dataset['perf'] === 'lite' ? 8 : 16;
    for (let k = 0; k < pieces; k++) {
      const piece = document.createElement('span');
      const angle = (k / pieces) * Math.PI * 2;
      const dist = 46 + Math.random() * 40;
      piece.style.background = BURST_COLORS[k % BURST_COLORS.length]!;
      piece.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
      piece.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
      piece.style.setProperty('--rot', `${Math.random() * 360}deg`);
      burst.appendChild(piece);
    }
  };

  const drawDecor = useCallback(() => {
    const stage = stageRef.current;
    const decorCanvas = decorRef.current;
    const stampsCanvas = stampsRef.current;
    if (!stage || !decorCanvas || !stampsCanvas) return;
    const px = Math.max(1, Math.round(stage.clientWidth * renderRatio(window.devicePixelRatio || 1, renderScaleRef.current, stage.clientWidth)));
    decorCanvas.width = px;
    decorCanvas.height = px;
    stampsCanvas.width = px;
    stampsCanvas.height = px;
    const dCtx = decorCanvas.getContext('2d');
    if (dCtx) paintBackdrop(dCtx, px, decorState.current.backdrop);
    const sCtx = stampsCanvas.getContext('2d');
    if (sCtx) {
      sCtx.clearRect(0, 0, px, px);
      for (const st of decorState.current.stamps) paintStamp(sCtx, st, px, WORLD_HALF);
    }
  }, []);

  useEffect(() => {
    drawDecor();
  }, [backdrop, stamps, drawDecor]);

  useEffect(() => {
    if (protractorVisible) {
      const s = spriteRef.current;
      setPoseState({ x: s.x, y: s.y, heading: Math.round(((s.heading % 360) + 360) % 360) });
    }
  }, [protractorVisible]);

  const drawGuide = () => {
    const canvas = guideRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const px = Math.max(1, Math.round(stage.clientWidth * renderRatio(window.devicePixelRatio || 1, renderScaleRef.current, stage.clientWidth)));
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, px, px);
    const result = guideResultRef.current;
    if (!result) return;
    const scale = px / (WORLD_HALF * 2);
    ctx.setTransform(scale, 0, 0, -scale, px / 2, px / 2);
    ctx.strokeStyle = 'rgba(43, 155, 244, 0.38)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([2, 12]);
    for (const e of result.events) {
      if (e.type === 'clear') ctx.clearRect(-WORLD_HALF, -WORLD_HALF, WORLD_HALF * 2, WORLD_HALF * 2);
      if (e.type !== 'line') continue;
      ctx.beginPath();
      ctx.moveTo(e.x1, e.y1);
      ctx.lineTo(e.x2, e.y2);
      ctx.stroke();
    }
  };

  const applyBackground = (color: string) => {
    backgroundRef.current = color;
    const stage = stageRef.current;
    if (!stage) return;
    const isDefault = color.toLowerCase() === DEFAULT_BACKGROUND;
    stage.style.backgroundColor = color;
    stage.style.backgroundImage = isDefault ? '' : 'none';
  };

  useEffect(() => {
    const player = new Player(canvasRef.current!, {
      onSprite: placeTurtle,
      onLine: (line) => callbacks.current.onLine(line),
      onPrint: (text) => callbacks.current.onPrint(text),
      onBackground: applyBackground,
      onShow: showScore,
      onGameOver: () => callbacks.current.onGameOver(),
      onPlay: (tones) => {
        sound.play(tones);
        startTune(tones);
      },
      onFrame: setPicture,
      onStatus: (status) => {
        if (status === 'paused') sound.pause();
        else if (status === 'playing') sound.resume();
        else {
          sound.stop();
          stopTune();
        }
        if (status === 'done' && lastStatusRef.current === 'playing' && !gameRef.current) celebrate();
        lastStatusRef.current = status;
        callbacks.current.onStatus(status);
      },
    });
    playerRef.current = player;

    const noop = () => undefined;
    const ghostPlayer = new Player(ghostCanvasRef.current!, {
      onSprite: placeGhostTurtle,
      onLine: noop,
      onPrint: noop,
      onBackground: noop,
      onShow: noop,
      onGameOver: noop,
      onPlay: noop,
      onFrame: noop,
      onStatus: noop,
    });
    ghostPlayerRef.current = ghostPlayer;

    const observer = new ResizeObserver(() => {
      player.resize();
      ghostPlayer.resize();
      drawGuide();
      drawDecor();
      placeTurtle(spriteRef.current, false);
      placeGhostTurtle(ghostSpriteRef.current, false);
    });
    observer.observe(stageRef.current!);
    return () => {
      sound.stop();
      stopTune();
      observer.disconnect();
      player.destroy();
      ghostPlayer.destroy();
      playerRef.current = null;
      ghostPlayerRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    load: (result) => {
      gameRef.current = false;
      viewRef.current?.reset();
      playerRef.current?.load(result);
      if (ghostRunRef.current) ghostPlayerRef.current?.load(ghostRunRef.current);
    },
    appendEvents: (events) => {
      gameRef.current = true;
      playerRef.current?.append(events);
    },
    play: () => {
      playerRef.current?.play();
      if (ghostRunRef.current) ghostPlayerRef.current?.play();
    },
    pause: () => {
      playerRef.current?.pause();
      if (ghostRunRef.current) ghostPlayerRef.current?.pause();
    },
    step: () => {
      setStepProtractor(true);
      playerRef.current?.step();
      if (ghostRunRef.current) ghostPlayerRef.current?.step();
    },
    finish: () => {
      setStepProtractor(false);
      playerRef.current?.finish();
      if (ghostRunRef.current) ghostPlayerRef.current?.finish();
    },
    reset: () => {
      setStepProtractor(false);
      gameRef.current = false;
      viewRef.current?.reset();
      playerRef.current?.reset();
      if (ghostRunRef.current) ghostPlayerRef.current?.load(ghostRunRef.current);
      else ghostPlayerRef.current?.reset();
    },
    setSpeed: (speed) => {
      playerRef.current?.setSpeed(speed);
      ghostPlayerRef.current?.setSpeed(speed);
    },
    pending: () => playerRef.current?.pending() ?? 0,
    events: () => playerRef.current?.getEvents() ?? [],
    background: () => backgroundRef.current,
    resetView: () => viewRef.current?.reset(),
    setGuide(result) {
      guideResultRef.current = result;
      drawGuide();
    },
    setGhost(result) {
      ghostRunRef.current = result;
      setHasGhost(result !== null);
      if (result) {
        ghostPlayerRef.current?.load(result);
      } else {
        ghostPlayerRef.current?.reset();
      }
    },
    toPNG() {
      const source = canvasRef.current!;
      // Always the unzoomed size, so a saved picture does not depend on how far the child zoomed in.
      const out = document.createElement('canvas');
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      out.width = Math.max(1, Math.round(source.clientWidth * ratio));
      out.height = out.width;
      const ctx = out.getContext('2d')!;
      ctx.fillStyle = backgroundRef.current;
      ctx.fillRect(0, 0, out.width, out.height);
      if (decorRef.current) ctx.drawImage(decorRef.current, 0, 0, out.width, out.height);
      ctx.drawImage(source, 0, 0, out.width, out.height);
      if (stampsRef.current) ctx.drawImage(stampsRef.current, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    },
  }));

  const handleStageClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const wx = ((e.clientX - rect.left) / rect.width) * (WORLD_HALF * 2) - WORLD_HALF;
    const wy = WORLD_HALF - ((e.clientY - rect.top) / rect.height) * (WORLD_HALF * 2);
    if (activeStamp) {
      callbacks.current.onPlaceStamp?.(Math.round(wx), Math.round(wy));
      return;
    }
    const line = nearestSegmentLine(playerRef.current?.getEvents() ?? [], wx, wy);
    if (line !== null) callbacks.current.onPickLine?.(line);
  };

  const rad = ((poseState.heading - 90) * Math.PI) / 180;
  const arcX = Math.cos(rad) * 32;
  const arcY = Math.sin(rad) * 32;

  return (
    <div
      ref={stageRef}
      className="stage"
      role="img"
      aria-label={t('stage.area')}
      onClick={handleStageClick}
      style={activeStamp ? { cursor: 'crosshair' } : undefined}
    >
      <StageView
        ref={viewRef}
        isGame={() => gameRef.current}
        onSettle={(scale) => {
          renderScaleRef.current = scale;
          playerRef.current?.setRenderScale(scale);
          ghostPlayerRef.current?.setRenderScale(scale);
          drawGuide();
          drawDecor();
        }}
      >
        <canvas ref={decorRef} aria-hidden="true" />
        <canvas ref={guideRef} aria-hidden="true" />
        <canvas ref={ghostCanvasRef} className="stage-ghost-canvas" hidden={!hasGhost} aria-hidden="true" />
        <canvas ref={canvasRef} />
        <canvas ref={stampsRef} aria-hidden="true" />
        <div ref={burstRef} className="burst" aria-hidden="true" />
        <div ref={notesRef} className="stage-notes" aria-hidden="true" />
        <div ref={ghostTurtleRef} className="turtle turtle-ghost is-idle" hidden={!hasGhost} aria-hidden="true">
          <TurtleSprite />
        </div>
        {protractorVisible && (
          <svg
            aria-hidden="true"
            viewBox="-55 -55 110 110"
            className="pointer-events-none absolute w-[110px] h-[110px] -translate-x-1/2 -translate-y-1/2 z-10"
            style={{
              left: `${((poseState.x + WORLD_HALF) / (WORLD_HALF * 2)) * 100}%`,
              top: `${((WORLD_HALF - poseState.y) / (WORLD_HALF * 2)) * 100}%`,
            }}
          >
            <circle cx="0" cy="0" r="42" fill="rgba(255,255,255,0.72)" stroke="#0f8fa6" strokeWidth="1.8" strokeDasharray="3 3" />
            <line x1="0" y1="0" x2="0" y2="-38" stroke="rgba(16,40,29,0.28)" strokeWidth="1.6" />
            <line x1="0" y1="0" x2={arcX} y2={arcY} stroke="#ec3f86" strokeWidth="2.5" strokeLinecap="round" />
            <text x="0" y="34" textAnchor="middle" fill="#17261f" fontSize="14" fontWeight="900">
              {`${poseState.heading}\u00b0`}
            </text>
          </svg>
        )}
        <div ref={turtleRef} className="turtle is-idle">
          <TurtleSprite mood={mood} stickers={stickers} />
        </div>
      </StageView>
      {picture !== null && <div className="picture-chip">{t('stage.picture', { n: picture })}</div>}
      {keysOn ? (
        <div className="note-keys" aria-hidden="true">
          {NOTE_KEYS.map((key, k) => (
            <span key={k} className={k === litKey ? 'note-key is-lit' : 'note-key'} style={{ ['--key' as string]: key.color }}>
              {key.label}
            </span>
          ))}
        </div>
      ) : null}
      <div ref={scoreRef} className="scoreboard" role="status" aria-live="polite" hidden />
    </div>
  );
});
