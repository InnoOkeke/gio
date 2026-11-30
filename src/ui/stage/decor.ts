import type { TurtleEvent } from '../../logo/index.js';

export type BackdropId = 'plain' | 'grid' | 'night' | 'ocean' | 'market';
export const BACKDROPS: readonly BackdropId[] = ['plain', 'grid', 'night', 'ocean', 'market'];

export type StampKind = 'star' | 'heart' | 'flower' | 'tree' | 'boat' | 'rocket' | 'crown' | 'turtle';
export const STAMPS: readonly StampKind[] = ['star', 'heart', 'flower', 'tree', 'boat', 'rocket', 'crown', 'turtle'];

export interface StageStamp {
  id: string;
  kind: StampKind;
  x: number;
  y: number;
}

/** Paints themed stage backdrops (keeping 'plain' transparent so SETBG colour still shines through). */
export function paintBackdrop(ctx: CanvasRenderingContext2D, size: number, backdrop: BackdropId): void {
  ctx.clearRect(0, 0, size, size);
  if (backdrop === 'plain') return;

  ctx.save();
  if (backdrop === 'grid') {
    const step = size / 12;
    ctx.strokeStyle = 'rgba(15, 143, 166, 0.16)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 12; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(15, 143, 166, 0.34)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  } else if (backdrop === 'night') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 18; i++) {
      const sx = ((i * 73 + 19) % 94) * (size / 100);
      const sy = ((i * 41 + 11) % 72) * (size / 100);
      const r = i % 3 === 0 ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(size * 0.82, size * 0.18, size * 0.055, 0, Math.PI * 2);
    ctx.fill();
  } else if (backdrop === 'ocean') {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, '#e0f2fe');
    grad.addColorStop(0.55, '#bae6fd');
    grad.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.32)';
    ctx.lineWidth = 2.2;
    for (let row = 0; row < 4; row++) {
      const yBase = size * (0.56 + row * 0.1);
      ctx.beginPath();
      for (let x = 0; x <= size; x += 12) {
        const y = yBase + Math.sin(x * 0.045 + row) * 5;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (backdrop === 'market') {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, size, size);
    const stripes = 8;
    const w = size / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#ef5a4c' : '#ffc93c';
      ctx.fillRect(i * w, 0, w + 1, size * 0.11);
    }
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, size * 0.88, size, size * 0.12);
  }
  ctx.restore();
}

/** Paints a playful vector stamp at Logo world (x, y). */
export function paintStamp(ctx: CanvasRenderingContext2D, stamp: StageStamp, size: number, worldHalf: number): void {
  const px = ((stamp.x + worldHalf) / (worldHalf * 2)) * size;
  const py = ((worldHalf - stamp.y) / (worldHalf * 2)) * size;
  const r = Math.max(11, size * 0.038);

  ctx.save();
  ctx.translate(px, py);
  switch (stamp.kind) {
    case 'star': {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const sx = Math.cos(a) * rad;
        const sy = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'heart': {
      ctx.fillStyle = '#ec3f86';
      ctx.beginPath();
      ctx.moveTo(0, r * 0.75);
      ctx.bezierCurveTo(-r * 1.1, r * 0.1, -r * 0.9, -r * 0.8, 0, -r * 0.25);
      ctx.bezierCurveTo(r * 0.9, -r * 0.8, r * 1.1, r * 0.1, 0, r * 0.75);
      ctx.fill();
      break;
    }
    case 'flower': {
      ctx.fillStyle = '#f472b6';
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.36, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tree': {
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-r * 0.18, r * 0.15, r * 0.36, r * 0.65);
      ctx.fillStyle = '#12a36b';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(r * 0.78, r * 0.28);
      ctx.lineTo(-r * 0.78, r * 0.28);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'boat': {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.85);
      ctx.lineTo(r * 0.65, r * 0.2);
      ctx.lineTo(0, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, r * 0.25);
      ctx.lineTo(r * 0.8, r * 0.25);
      ctx.lineTo(r * 0.55, r * 0.72);
      ctx.lineTo(-r * 0.55, r * 0.72);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'rocket': {
      ctx.fillStyle = '#ef5a4c';
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.42, r * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -r * 0.15, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crown': {
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, r * 0.45);
      ctx.lineTo(-r * 0.75, -r * 0.35);
      ctx.lineTo(-r * 0.28, r * 0.05);
      ctx.lineTo(0, -r * 0.6);
      ctx.lineTo(r * 0.28, r * 0.05);
      ctx.lineTo(r * 0.75, -r * 0.35);
      ctx.lineTo(r * 0.75, r * 0.45);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'turtle': {
      ctx.fillStyle = '#12a36b';
      ctx.beginPath();
      ctx.arc(0, -r * 0.65, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b7a4f';
      ctx.beginPath();
      ctx.ellipse(0, 0.05 * r, r * 0.55, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/** Finds the Logo source line number of the drawn segment closest to (worldX, worldY) within tolerance. */
export function nearestSegmentLine(
  events: readonly TurtleEvent[],
  worldX: number,
  worldY: number,
  tolerance = 22,
): number | null {
  let bestLine: number | null = null;
  let bestDist = tolerance;
  for (const e of events) {
    if (e.type === 'clear') {
      bestLine = null;
      bestDist = tolerance;
    } else if (e.type === 'line') {
      const d = pointToSegmentDist(worldX, worldY, e.x1, e.y1, e.x2, e.y2);
      if (d <= bestDist) {
        bestDist = d;
        bestLine = e.line;
      }
    }
  }
  return bestLine;
}
