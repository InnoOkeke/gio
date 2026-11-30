import type { Lang } from '../../i18n/types.js';
import { check, execute, toBlocks } from '../../logo/index.js';

export type PhotoMode = 'little' | 'coder';
export type PhotoSubjectId = 'house' | 'flower' | 'flag' | 'tree' | 'boat' | 'sun' | 'star';
export type PhotoSource = 'offline-match' | 'offline-trace' | 'vision';

export interface PhotoChallenge {
  id: string;
  title: string;
  goal: string;
  hints: [string, string, string];
  target: string;
  color: string;
  source: PhotoSource;
  exactCheck: boolean;
  subject?: PhotoSubjectId;
}

export interface PhotoSample {
  id: Exclude<PhotoSubjectId, 'star'>;
  color: string;
}

export const PHOTO_SAMPLES: readonly PhotoSample[] = [
  { id: 'house', color: 'red' },
  { id: 'flower', color: 'pink' },
  { id: 'flag', color: 'green' },
  { id: 'boat', color: 'blue' },
  { id: 'tree', color: 'green' },
  { id: 'sun', color: 'yellow' },
];

interface SubjectCopy {
  title: string;
  goal: string;
  hints: [string, string, string];
}

const SUBJECT_COPY: Record<Lang, Record<PhotoSubjectId, SubjectCopy>> = {
  en: {
    house: {
      title: 'House',
      goal: 'Can you draw this house with a square base and triangle roof?',
      hints: [
        'Start with the square wall using REPEAT 4 [FD 80 RT 90].',
        'Move up to the top corner of the square before drawing the roof.',
        'Turn 30 degrees right and draw the sloped roof sides.',
      ],
    },
    flower: {
      title: 'Flower',
      goal: 'Can you draw a flower with six petals and a green stem?',
      hints: [
        'Use REPEAT 6 to go all the way around in 60-degree steps.',
        'For each petal: step out with FD 28, draw CIRCLE 22, and step back.',
        'Switch to green and draw the stem straight down.',
      ],
    },
    flag: {
      title: 'Flag',
      goal: 'Can you draw a tall flagpole and its rectangle banner?',
      hints: [
        'Lift the pen to step down first, then draw a tall pole with FD 160.',
        'Change pen colour at the top of the pole.',
        'Use RT 90 turns to draw the rectangle flag across and back.',
      ],
    },
    tree: {
      title: 'Tree',
      goal: 'Can you draw a tree trunk and a leafy triangle top?',
      hints: [
        'Draw a vertical trunk first using FD 65.',
        'Move left by 45 steps before starting the triangle canopy.',
        'Use REPEAT 3 [FD 90 RT 120] to close the green top.',
      ],
    },
    boat: {
      title: 'Sailboat',
      goal: 'Can you draw this sailboat with a hull and tall sail?',
      hints: [
        'Draw the wide rectangular boat hull along the bottom first.',
        'Lift the pen (PU) to jump to the middle of the deck for the sail.',
        'Draw a tall vertical mast, then slope down to form the sail triangle.',
      ],
    },
    sun: {
      title: 'Bright Sun',
      goal: 'Can you draw a round sun with eight shining rays?',
      hints: [
        'Start with CIRCLE 45 right in the middle of the stage.',
        'Use REPEAT 8 with RT 45 turns to place rays evenly around the circle.',
        'Use PU FD 58 PD FD 28 PU BK 86 PD for each ray.',
      ],
    },
    star: {
      title: 'Five-Point Star',
      goal: 'Can you draw a crisp five-pointed star?',
      hints: [
        'Every point on a 5-star turns 144 degrees.',
        'Put FD 130 RT 144 inside REPEAT 5.',
        'Pick your bright pen colour before the loop starts.',
      ],
    },
  },
  pcm: {
    house: {
      title: 'House',
      goal: 'You fit draw dis house with square body and triangle roof?',
      hints: [
        'Start with square wall: REPEAT 4 [FD 80 RT 90].',
        'Walk go up to the top corner before you start roof.',
        'Turn RT 30 then draw the two slant sides of roof.',
      ],
    },
    flower: {
      title: 'Flower',
      goal: 'You fit draw flower with six petals and green stick?',
      hints: [
        'Use REPEAT 6 with RT 60 make e turn round.',
        'Inside each turn: FD 28, CIRCLE 22, then BK 28.',
        'Change colour to green draw straight stem go down.',
      ],
    },
    flag: {
      title: 'Flag',
      goal: 'You fit draw tall flagpole and rectangle cloth?',
      hints: [
        'Lift pen (PU) go down small, then draw pole with FD 160.',
        'Change pen colour when you reach top of pole.',
        'Turn RT 90 draw the rectangle flag go front and back.',
      ],
    },
    tree: {
      title: 'Tree',
      goal: 'You fit draw tree stick and triangle leaf top?',
      hints: [
        'Draw straight brown or orange trunk first with FD 65.',
        'Step left 45 before you start the green triangle.',
        'Use REPEAT 3 [FD 90 RT 120] take close the leaf top.',
      ],
    },
    boat: {
      title: 'Boat',
      goal: 'You fit draw dis boat with body and sharp sail?',
      hints: [
        'Draw the flat boat body for bottom first.',
        'Use PU jump reach middle of boat before sail.',
        'Go straight up for mast then slant come down close triangle.',
      ],
    },
    sun: {
      title: 'Sun',
      goal: 'You fit draw round sun with eight shining rays?',
      hints: [
        'First draw CIRCLE 45 right for center.',
        'Use REPEAT 8 and RT 45 space the eight rays.',
        'Try PU FD 58 PD FD 28 PU BK 86 PD for each ray.',
      ],
    },
    star: {
      title: 'Star',
      goal: 'You fit draw five-corner shining star?',
      hints: [
        'Each sharp point of 5-star dey turn 144 degrees.',
        'Put FD 130 RT 144 inside REPEAT 5.',
        'Choose bright pen colour before the loop start.',
      ],
    },
  },
  fr: {
    house: {
      title: 'Maison',
      goal: 'Peux-tu dessiner cette maison avec un carre et un toit en triangle ?',
      hints: [
        'Commence par le mur carre avec REPEAT 4 [FD 80 RT 90].',
        'Monte au coin superieur avant de tracer le toit.',
        'Tourne de 30 degres a droite pour tracer les pentes du toit.',
      ],
    },
    flower: {
      title: 'Fleur',
      goal: 'Peux-tu dessiner une fleur a six petales et sa tige verte ?',
      hints: [
        'Utilise REPEAT 6 avec des rotations de 60 degres.',
        'Pour chaque petale : FD 28, CIRCLE 22, puis BK 28.',
        'Passe au vert et trace la tige vers le bas.',
      ],
    },
    flag: {
      title: 'Drapeau',
      goal: 'Peux-tu dessiner ce grand mat et son drapeau rectangulaire ?',
      hints: [
        'Leve le stylo pour descendre puis trace le mat avec FD 160.',
        'Change la couleur du stylo en haut du mat.',
        'Utilise RT 90 pour former le rectangle du drapeau.',
      ],
    },
    tree: {
      title: 'Arbre',
      goal: 'Peux-tu dessiner un tronc et un feuillage en triangle ?',
      hints: [
        'Trace d abord le tronc vertical avec FD 65.',
        'Decale-toi de 45 pas a gauche avant le feuillage.',
        'Utilise REPEAT 3 [FD 90 RT 120] pour fermer le triangle vert.',
      ],
    },
    boat: {
      title: 'Voilier',
      goal: 'Peux-tu dessiner ce voilier avec sa coque et sa voile ?',
      hints: [
        'Commence par tracer la coque rectangulaire en bas.',
        'Leve le stylo (PU) pour rejoindre le milieu du pont.',
        'Trace le mat vertical puis descends en diagonale pour fermer la voile.',
      ],
    },
    sun: {
      title: 'Soleil',
      goal: 'Peux-tu dessiner un soleil rond avec huit rayons ?',
      hints: [
        'Trace d abord CIRCLE 45 au centre.',
        'Utilise REPEAT 8 avec RT 45 pour repartir les rayons.',
        'Essaye PU FD 58 PD FD 28 PU BK 86 PD pour chaque rayon.',
      ],
    },
    star: {
      title: 'Etoile',
      goal: 'Peux-tu dessiner une etoile a cinq branches ?',
      hints: [
        'Chaque pointe d etoile tourne de 144 degres.',
        'Place FD 130 RT 144 dans REPEAT 5.',
        'Choisis ta couleur vive avant la boucle.',
      ],
    },
  },
  es: {
    house: {
      title: 'Casa',
      goal: 'Puedes dibujar esta casa con base cuadrada y techo triangular?',
      hints: [
        'Empieza con la pared cuadrada usando REPEAT 4 [FD 80 RT 90].',
        'Sube a la esquina superior antes de dibujar el techo.',
        'Gira 30 grados a la derecha para trazar el techo.',
      ],
    },
    flower: {
      title: 'Flor',
      goal: 'Puedes dibujar una flor de seis petalos y tallo verde?',
      hints: [
        'Usa REPEAT 6 con giros de 60 grados.',
        'Para cada petalo: FD 28, CIRCLE 22 y luego BK 28.',
        'Cambia a color verde y dibuja el tallo hacia abajo.',
      ],
    },
    flag: {
      title: 'Bandera',
      goal: 'Puedes dibujar un mastil alto y su bandera rectangular?',
      hints: [
        'Levanta el lapiz para bajar primero y traza el mastil con FD 160.',
        'Cambia el color del lapiz arriba del mastil.',
        'Usa giros RT 90 para formar el rectangulo de la bandera.',
      ],
    },
    tree: {
      title: 'Arbol',
      goal: 'Puedes dibujar el tronco de un arbol y su copa triangular?',
      hints: [
        'Dibuja primero el tronco vertical con FD 65.',
        'Mueve 45 pasos a la izquierda antes de empezar la copa.',
        'Usa REPEAT 3 [FD 90 RT 120] para cerrar la copa verde.',
      ],
    },
    boat: {
      title: 'Velero',
      goal: 'Puedes dibujar este velero con casco y vela alta?',
      hints: [
        'Dibuja primero el casco rectangular abajo.',
        'Levanta el lapiz (PU) para ir al centro de la cubierta.',
        'Traza el mastil vertical y baja en diagonal para cerrar la vela.',
      ],
    },
    sun: {
      title: 'Sol Brillante',
      goal: 'Puedes dibujar un sol redondo con ocho rayos?',
      hints: [
        'Empieza con CIRCLE 45 en el centro del lienzo.',
        'Usa REPEAT 8 con RT 45 para repartir los ocho rayos.',
        'Usa PU FD 58 PD FD 28 PU BK 86 PD en cada rayo.',
      ],
    },
    star: {
      title: 'Estrella',
      goal: 'Puedes dibujar una estrella de cinco puntas?',
      hints: [
        'Cada punta de la estrella gira 144 grados.',
        'Pon FD 130 RT 144 dentro de REPEAT 5.',
        'Elige un color brillante antes del bucle.',
      ],
    },
  },
};

const TRACE_COPY: Record<Lang, { title: string; goal: string; hints: [string, string, string] }> = {
  en: {
    title: 'Photo outline',
    goal: 'Can you trace this shape outline from your photo with the turtle?',
    hints: [
      'Start by stepping around the biggest outer edge of the guide.',
      'Group matching straight corners into clean turns.',
      'Close back to where your outline began, or ask AI Vision if configured.',
    ],
  },
  pcm: {
    title: 'Photo outline',
    goal: 'You fit trace dis shape outline wey come from your photo?',
    hints: [
      'Start trace the big outside line of the guide.',
      'Turn sharp at each corner make e follow the line.',
      'Join the end back to where you start.',
    ],
  },
  fr: {
    title: 'Contour photo',
    goal: 'Peux-tu tracer ce contour tire de ta photo avec la tortue ?',
    hints: [
      'Commence par suivre le grand bord exterieur du modele.',
      'Enchaine des virages nets a chaque angle.',
      'Reviens fermer le contour la ou tu as commence.',
    ],
  },
  es: {
    title: 'Contorno foto',
    goal: 'Puedes trazar este contorno de tu foto con la tortuga?',
    hints: [
      'Empieza siguiendo el borde exterior de la guia.',
      'Haz giros claros en cada esquina.',
      'Cierra la figura volviendo al punto inicial.',
    ],
  },
};

const PALETTE: readonly { name: string; r: number; g: number; b: number }[] = [
  { name: 'red', r: 224, g: 56, b: 56 },
  { name: 'orange', r: 242, g: 128, b: 36 },
  { name: 'yellow', r: 245, g: 204, b: 44 },
  { name: 'green', r: 34, g: 162, b: 92 },
  { name: 'teal', r: 24, g: 158, b: 168 },
  { name: 'blue', r: 44, g: 122, b: 236 },
  { name: 'purple', r: 132, g: 76, b: 228 },
  { name: 'pink', r: 232, g: 74, b: 146 },
  { name: 'brown', r: 136, g: 82, b: 48 },
  { name: 'black', r: 36, g: 40, b: 48 },
];

function blockSafeColor(color: string, mode: PhotoMode): string {
  const clean = color.toLowerCase();
  if (mode === 'little' && clean === 'brown') return 'orange';
  return PALETTE.some((p) => p.name === clean) ? clean : 'blue';
}

export function closestLogoColor(r: number, g: number, b: number): string {
  let best = 'black';
  let bestDist = Infinity;
  for (const c of PALETTE) {
    const dr = r - c.r;
    const dg = g - c.g;
    const db = b - c.b;
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      best = c.name;
    }
  }
  return best;
}

function targetForSubject(subject: PhotoSubjectId, color: string, mode: PhotoMode): string {
  const c = blockSafeColor(color, mode);
  switch (subject) {
    case 'house':
      return [
        'PU BK 60 LT 90 FD 40 RT 90 PD',
        `SETPENCOLOR "${c}`,
        'REPEAT 4 [FD 80 RT 90]',
        'FD 80 RT 30',
        'FD 80 RT 120 FD 80',
      ].join('\n');
    case 'flower':
      return [
        `SETPENCOLOR "${c}`,
        'REPEAT 6 [FD 28 CIRCLE 22 BK 28 RT 60]',
        'SETPENCOLOR "green',
        'PU BK 50 PD BK 70',
      ].join('\n');
    case 'flag':
      return [
        'PU BK 80 LT 90 FD 50 RT 90 PD',
        'SETPENCOLOR "black',
        'FD 160',
        `SETPENCOLOR "${c}`,
        'RT 90 FD 100 RT 90 FD 55 RT 90 FD 100',
      ].join('\n');
    case 'tree':
      return [
        'PU BK 95 PD',
        `SETPENCOLOR "${mode === 'little' ? 'orange' : 'brown'}`,
        'FD 65',
        `SETPENCOLOR "${c === 'orange' || c === 'brown' ? 'green' : c}`,
        'LT 90 FD 45 RT 120',
        'REPEAT 3 [FD 90 RT 120]',
      ].join('\n');
    case 'boat':
      return [
        'PU LT 90 FD 60 RT 90 BK 20 PD',
        `SETPENCOLOR "${mode === 'little' ? 'orange' : 'brown'}`,
        'RT 90 FD 120 RT 90 FD 35 RT 90 FD 120 RT 90 FD 35',
        'PU RT 90 FD 55 LT 90 FD 40 PD',
        `SETPENCOLOR "${c}`,
        'FD 90 RT 135 FD 64 RT 135 FD 45',
      ].join('\n');
    case 'sun':
      return [
        `SETPENCOLOR "${c}`,
        'CIRCLE 45',
        'REPEAT 8 [PU FD 58 PD FD 28 PU BK 86 PD RT 45]',
      ].join('\n');
    case 'star':
      return [
        'PU LT 90 FD 65 RT 180 PD',
        `SETPENCOLOR "${c}`,
        'REPEAT 5 [FD 130 RT 144]',
      ].join('\n');
  }
}

export function buildPresetChallenge(
  subject: PhotoSubjectId,
  opts: { color?: string; mode: PhotoMode; lang: Lang },
): PhotoChallenge {
  const defaultColor = PHOTO_SAMPLES.find((s) => s.id === subject)?.color ?? 'purple';
  const color = blockSafeColor(opts.color ?? defaultColor, opts.mode);
  const copy = (SUBJECT_COPY[opts.lang] ?? SUBJECT_COPY.en)[subject];
  return {
    id: `ph-${subject}`,
    title: copy.title,
    goal: copy.goal,
    hints: copy.hints,
    target: targetForSubject(subject, color, opts.mode),
    color,
    source: 'offline-match',
    exactCheck: true,
    subject,
  };
}

const KEYWORDS: readonly { subject: PhotoSubjectId; terms: readonly string[] }[] = [
  { subject: 'house', terms: ['house', 'home', 'hut', 'building', 'roof', 'maison', 'casa'] },
  { subject: 'flower', terms: ['flower', 'rose', 'petal', 'plant', 'garden', 'fleur', 'flor'] },
  { subject: 'flag', terms: ['flag', 'banner', 'sign', 'poster', 'drapeau', 'bandera'] },
  { subject: 'tree', terms: ['tree', 'leaf', 'leaves', 'bush', 'palm', 'arbre', 'arbol', 'árbol'] },
  { subject: 'boat', terms: ['boat', 'ship', 'sail', 'canoe', 'bateau', 'barco', 'velero'] },
  { subject: 'sun', terms: ['sun', 'ball', 'circle', 'clock', 'wheel', 'orange', 'soleil', 'sol'] },
  { subject: 'star', terms: ['star', 'etoile', 'étoile', 'estrella'] },
];

export function matchSubjectFromLabel(label: string): PhotoSubjectId | null {
  const normalized = label.toLowerCase().trim();
  if (!normalized) return null;
  for (const entry of KEYWORDS) {
    if (entry.terms.some((term) => normalized.includes(term))) {
      return entry.subject;
    }
  }
  return null;
}

interface ImageStats {
  mask: Uint8Array;
  width: number;
  height: number;
  fgCount: number;
  cx: number;
  cy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  topWidthRatio: number;
  bottomWidthRatio: number;
  fillRatio: number;
  dominantColor: string;
}

function measureForeground(pixels: Uint8ClampedArray, width: number, height: number): ImageStats {
  const borderSamples: [number, number, number][] = [];
  for (let x = 0; x < width; x++) {
    for (const y of [0, height - 1]) {
      const i = (y * width + x) * 4;
      borderSamples.push([pixels[i] ?? 255, pixels[i + 1] ?? 255, pixels[i + 2] ?? 255]);
    }
  }
  for (let y = 1; y < height - 1; y++) {
    for (const x of [0, width - 1]) {
      const i = (y * width + x) * 4;
      borderSamples.push([pixels[i] ?? 255, pixels[i + 1] ?? 255, pixels[i + 2] ?? 255]);
    }
  }
  const nBorder = Math.max(1, borderSamples.length);
  const bgR = borderSamples.reduce((s, p) => s + p[0], 0) / nBorder;
  const bgG = borderSamples.reduce((s, p) => s + p[1], 0) / nBorder;
  const bgB = borderSamples.reduce((s, p) => s + p[2], 0) / nBorder;

  const mask = new Uint8Array(width * height);
  let fgCount = 0;
  let sumX = 0;
  let sumY = 0;
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;

  // Weighted RGB accumulation favoring saturated pixels so painted objects stand out over grey shadows.
  let colWeight = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = pixels[idx] ?? 0;
      const g = pixels[idx + 1] ?? 0;
      const b = pixels[idx + 2] ?? 0;
      const a = pixels[idx + 3] ?? 255;
      const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
      if (a > 64 && dist > 38) {
        mask[y * width + x] = 1;
        fgCount++;
        sumX += x;
        sumY += y;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const sat = maxC - minC;
        const w = 1 + sat / 32;
        colWeight += w;
        sumR += r * w;
        sumG += g * w;
        sumB += b * w;
      }
    }
  }

  if (fgCount < Math.max(8, (width * height) * 0.01)) {
    return {
      mask,
      width,
      height,
      fgCount: 0,
      cx: width / 2,
      cy: height / 2,
      minX: 0,
      maxX: width - 1,
      minY: 0,
      maxY: height - 1,
      topWidthRatio: 1,
      bottomWidthRatio: 1,
      fillRatio: 0.5,
      dominantColor: 'blue',
    };
  }

  const boxW = Math.max(1, maxX - minX + 1);
  const boxH = Math.max(1, maxY - minY + 1);
  const topBand = minY + Math.floor(boxH * 0.25);
  const bottomBand = maxY - Math.floor(boxH * 0.25);
  let topCount = 0;
  let bottomCount = 0;
  let topRows = 0;
  let bottomRows = 0;
  for (let y = minY; y <= maxY; y++) {
    let rowFg = 0;
    for (let x = minX; x <= maxX; x++) {
      if (mask[y * width + x]) rowFg++;
    }
    if (y <= topBand) {
      topCount += rowFg;
      topRows++;
    }
    if (y >= bottomBand) {
      bottomCount += rowFg;
      bottomRows++;
    }
  }

  const dominantColor = closestLogoColor(sumR / colWeight, sumG / colWeight, sumB / colWeight);
  return {
    mask,
    width,
    height,
    fgCount,
    cx: sumX / fgCount,
    cy: sumY / fgCount,
    minX,
    maxX,
    minY,
    maxY,
    topWidthRatio: topRows ? topCount / (topRows * boxW) : 1,
    bottomWidthRatio: bottomRows ? bottomCount / (bottomRows * boxW) : 1,
    fillRatio: fgCount / (boxW * boxH),
    dominantColor,
  };
}

function classifyFromStats(s: ImageStats): PhotoSubjectId {
  if (s.fgCount === 0) return 'house';
  const boxW = Math.max(1, s.maxX - s.minX + 1);
  const boxH = Math.max(1, s.maxY - s.minY + 1);
  const aspect = boxW / boxH;

  if (s.dominantColor === 'green' && s.bottomWidthRatio < 0.48) return 'tree';
  if ((s.dominantColor === 'pink' || s.dominantColor === 'purple') && s.fillRatio > 0.45 && s.fillRatio < 0.85) return 'flower';
  if (s.dominantColor === 'yellow' && aspect > 0.72 && aspect < 1.38) return 'sun';
  if (aspect >= 1.35) return s.topWidthRatio < s.bottomWidthRatio * 0.8 ? 'boat' : 'flag';
  if (s.topWidthRatio < s.bottomWidthRatio * 0.65) return 'house';
  if (s.fillRatio >= 0.62 && s.fillRatio <= 0.86 && aspect > 0.78 && aspect < 1.28) return 'sun';
  if (s.fillRatio < 0.5) return 'star';
  return 'house';
}

export function analyzeImageData(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  opts: { label?: string; mode: PhotoMode; lang: Lang },
): PhotoChallenge {
  const stats = measureForeground(pixels, width, height);
  const fromLabel = opts.label ? matchSubjectFromLabel(opts.label) : null;
  const subject = fromLabel ?? classifyFromStats(stats);
  return buildPresetChallenge(subject, {
    color: stats.fgCount > 0 ? stats.dominantColor : undefined,
    mode: opts.mode,
    lang: opts.lang,
  });
}

function rdpSimplify(pts: readonly [number, number][], epsilon: number): [number, number][] {
  if (pts.length <= 3) return pts.map(([x, y]) => [x, y]);
  const [x1, y1] = pts[0]!;
  const [x2, y2] = pts[pts.length - 1]!;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  let maxDist = 0;
  let idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i]!;
    const dist = Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / len;
    if (dist > maxDist) {
      maxDist = dist;
      idx = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(pts.slice(0, idx + 1), epsilon);
    const right = rdpSimplify(pts.slice(idx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [
    [x1, y1],
    [x2, y2],
  ];
}

function relativeBlockCommands(poly: readonly [number, number][], color: string): string {
  const cmds: string[] = [`SETPENCOLOR "${blockSafeColor(color, 'little')}`];
  let x = 0;
  let y = 0;
  let heading = 0;
  const closed = [...poly, poly[0]!];
  for (let i = 0; i < closed.length; i++) {
    const [nx, ny] = closed[i]!;
    const dx = nx - x;
    const dy = ny - y;
    const dist = Math.round(Math.hypot(dx, dy));
    if (dist < 10) continue;
    const targetHeading = ((Math.round((Math.atan2(dx, dy) * 180) / Math.PI) % 360) + 360) % 360;
    const delta = ((targetHeading - heading + 540) % 360) - 180;
    if (delta > 0) cmds.push(`RT ${delta}`);
    else if (delta < 0) cmds.push(`LT ${Math.abs(delta)}`);
    heading = targetHeading;
    if (i === 0) cmds.push('PU', `FD ${dist}`, 'PD');
    else cmds.push(`FD ${dist}`);
    x += Math.round(Math.sin((heading * Math.PI) / 180) * dist);
    y += Math.round(Math.cos((heading * Math.PI) / 180) * dist);
  }
  return cmds.join('\n');
}

/** Converts a photo foreground silhouette into a closed Logo outline fitting inside [-120, 120]. */
export function traceOutlineLogo(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  color: string,
  mode: PhotoMode,
): string {
  const fallback = `SETPENCOLOR "${blockSafeColor(color, mode)}\nPU BK 45 LT 90 FD 45 RT 90 PD\nREPEAT 4 [FD 90 RT 90]`;
  const stats = measureForeground(pixels, width, height);
  if (stats.fgCount === 0) return fallback;

  const rays = 20;
  const rawPts: [number, number][] = [];
  const maxR = Math.hypot(width, height);
  for (let k = 0; k < rays; k++) {
    const theta = (k / rays) * Math.PI * 2;
    const dx = Math.cos(theta);
    const dy = Math.sin(theta);
    let hitX = stats.cx;
    let hitY = stats.cy;
    for (let step = 2; step < maxR; step += 1.5) {
      const px = Math.round(stats.cx + dx * step);
      const py = Math.round(stats.cy + dy * step);
      if (px < 0 || px >= width || py < 0 || py >= height) break;
      if (stats.mask[py * width + px]) {
        hitX = px;
        hitY = py;
      }
    }
    rawPts.push([hitX - stats.cx, -(hitY - stats.cy)]);
  }

  const maxExtent = rawPts.reduce((m, [x, y]) => Math.max(m, Math.abs(x), Math.abs(y)), 1);
  if (maxExtent < 4) return fallback;
  const scale = 115 / maxExtent;
  const normalized: [number, number][] = rawPts.map(([x, y]) => [Math.round(x * scale), Math.round(y * scale)]);
  const simplified = rdpSimplify(normalized, 14);
  const poly = simplified.length >= 3 ? simplified : normalized.slice(0, 8);

  if (mode === 'little') {
    const blocksLogo = relativeBlockCommands(poly, color);
    const checked = check(blocksLogo);
    if (checked.ok && toBlocks(checked.program).ok) {
      const exec = execute(blocksLogo);
      if (exec.ok && exec.result.events.some((e) => e.type === 'line')) return blocksLogo;
    }
    return fallback;
  }

  const lines = [`SETPENCOLOR "${blockSafeColor(color, mode)}`, `PU SETXY ${poly[0]![0]} ${poly[0]![1]} PD`];
  for (let i = 1; i < poly.length; i++) {
    lines.push(`SETXY ${poly[i]![0]} ${poly[i]![1]}`);
  }
  lines.push(`SETXY ${poly[0]![0]} ${poly[0]![1]}`);
  const code = lines.join('\n');
  const exec = execute(code);
  return exec.ok && exec.result.events.some((e) => e.type === 'line') ? code : fallback;
}

export function buildTracedChallenge(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  opts: { label?: string; mode: PhotoMode; lang: Lang },
): PhotoChallenge {
  const stats = measureForeground(pixels, width, height);
  const color = blockSafeColor(stats.fgCount > 0 ? stats.dominantColor : 'blue', opts.mode);
  const copy = TRACE_COPY[opts.lang] ?? TRACE_COPY.en;
  const title = opts.label?.trim() ? opts.label.trim().slice(0, 50) : copy.title;
  return {
    id: `ph-trace-${Date.now().toString(36)}`,
    title,
    goal: copy.goal,
    hints: copy.hints,
    target: traceOutlineLogo(pixels, width, height, color, opts.mode),
    color,
    source: 'offline-trace',
    exactCheck: false,
  };
}
