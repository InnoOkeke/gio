/**
 * Pure offline ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level L, Versions 1–5, Mask 0).
 * Supports URLs up to 106 UTF-8 bytes without any external network call or dependency.
 */

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewords: number;
  byteCapacity: number;
  align: readonly number[];
}

const VERSIONS: readonly VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecCodewords: 7, byteCapacity: 17, align: [] },
  { version: 2, size: 25, dataCodewords: 34, ecCodewords: 10, byteCapacity: 32, align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewords: 15, byteCapacity: 53, align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewords: 20, byteCapacity: 78, align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewords: 26, byteCapacity: 106, align: [6, 30] },
];

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[(GF_LOG[a]! + GF_LOG[b]!) % 255]!;
}

function rsGenerator(degree: number): number[] {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j++) {
      next[j]! ^= poly[j]!;
      next[j + 1]! ^= gfMul(poly[j]!, factor);
    }
    poly = next;
  }
  return poly;
}

function computeEc(data: readonly number[], ecLen: number): number[] {
  const gen = rsGenerator(ecLen);
  const rem = new Array<number>(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ rem[0]!;
    rem.shift();
    rem.push(0);
    for (let j = 0; j < ecLen; j++) {
      rem[j]! ^= gfMul(gen[j + 1]!, factor);
    }
  }
  return rem;
}

function formatBitsEccLM0(): number {
  // ECC L (01) + Mask 0 (000) => 0b01000 = 8
  const data = 0b01000 << 10;
  let rem = data;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) rem ^= 0b10100110111 << (i - 10);
  }
  return (data | rem) ^ 0x5412;
}

/** Encodes a short text/URL string into a boolean square QR matrix (true = dark module). */
export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSIONS.find((v) => bytes.length <= v.byteCapacity) ?? VERSIONS[VERSIONS.length - 1]!;
  const payload = bytes.slice(0, spec.byteCapacity);

  const bits: number[] = [];
  const pushBits = (val: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8); // Versions 1–9 use 8-bit character count
  for (const b of payload) pushBits(b, 8);

  const capBits = spec.dataCodewords * 8;
  pushBits(0, Math.min(4, capBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const dataBytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b]!;
    dataBytes.push(v);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (dataBytes.length < spec.dataCodewords) {
    dataBytes.push(padBytes[padIdx++ % 2]!);
  }

  const allCodewords = [...dataBytes, ...computeEc(dataBytes, spec.ecCodewords)];
  const stream: number[] = [];
  for (const cw of allCodewords) {
    for (let i = 7; i >= 0; i--) stream.push((cw >> i) & 1);
  }

  const n = spec.size;
  const grid: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const reserved: boolean[][] = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        reserved[r]![c] = true;
        if (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) {
          const on = dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4);
          grid[r]![c] = on;
        }
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  if (spec.align.length === 2) {
    const center = spec.align[1]!;
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const r = center + dr;
        const c = center + dc;
        reserved[r]![c] = true;
        grid[r]![c] = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      }
    }
  }

  for (let i = 8; i < n - 8; i++) {
    reserved[6]![i] = true;
    reserved[i]![6] = true;
    grid[6]![i] = i % 2 === 0;
    grid[i]![6] = i % 2 === 0;
  }

  // Reserve format info cells & dark module.
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8]![i] = true;
      reserved[i]![8] = true;
    }
  }
  for (let i = n - 8; i < n; i++) reserved[8]![i] = true;
  for (let i = n - 7; i < n; i++) reserved[i]![8] = true;
  reserved[n - 8]![8] = true;
  grid[n - 8]![8] = true;

  // Zigzag placement + Mask 0: (r + c) % 2 === 0.
  let bitPtr = 0;
  let dirUp = true;
  for (let col = n - 1; col >= 0; col -= 2) {
    if (col === 6) col--;
    for (let i = 0; i < n; i++) {
      const r = dirUp ? n - 1 - i : i;
      for (const c of [col, col - 1]) {
        if (c < 0 || reserved[r]![c]) continue;
        const rawBit = bitPtr < stream.length ? stream[bitPtr++]! : 0;
        const maskBit = (r + c) % 2 === 0 ? 1 : 0;
        grid[r]![c] = (rawBit ^ maskBit) === 1;
      }
    }
    dirUp = !dirUp;
  }

  const fmt = formatBitsEccLM0();
  // Exact standard placement: bits 0..14 from MSB (bit 14 near top-left horizontal 8,0)
  for (let i = 0; i < 15; i++) {
    const bit = ((fmt >> (14 - i)) & 1) === 1;
    if (i < 6) grid[8]![i] = bit;
    else if (i === 6) grid[8]![7] = bit;
    else if (i === 7) grid[8]![8] = bit;
    else if (i === 8) grid[7]![8] = bit;
    else grid[14 - i]![8] = bit;

    if (i < 7) grid[n - 1 - i]![8] = bit;
    else grid[8]![n - 15 + i] = bit;
  }

  return grid;
}
