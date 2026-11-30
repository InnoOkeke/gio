import type { Concept } from './quests.js';

export type SongId =
  | 'repeat-square'
  | 'rainbow-steps'
  | 'twinkle-star'
  | 'echo-chorus'
  | 'tempo-march'
  | 'spin-canon';

export interface CodingSong {
  id: SongId;
  audience: 'both' | 'coder';
  concept: Concept;
  code: string;
}

export const SONG_NOTES = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C5', 'R'] as const;
export type SongNote = (typeof SONG_NOTES)[number];
const NOTE_SET = new Set<string>(SONG_NOTES);

export type DanceShape = 'none' | 'square' | 'star' | 'spin';

export const CODING_SONGS: readonly CodingSong[] = [
  {
    id: 'repeat-square',
    audience: 'both',
    concept: 'loops',
    code: 'REPEAT 4 [FD 80 RT 90 PLAY [C E G]]',
  },
  {
    id: 'rainbow-steps',
    audience: 'both',
    concept: 'colours',
    code: [
      'SETPENCOLOR "red',
      'FD 25',
      'PLAY [C D]',
      'SETPENCOLOR "orange',
      'RT 90 FD 25 LT 90',
      'PLAY [E F]',
      'SETPENCOLOR "green',
      'FD 25',
      'PLAY [G A]',
      'SETPENCOLOR "blue',
      'RT 90 FD 25 LT 90',
      'PLAY [B C5]',
    ].join('\n'),
  },
  {
    id: 'twinkle-star',
    audience: 'both',
    concept: 'loops',
    code: ['SETPENCOLOR "orange', 'REPEAT 5 [FD 110 RT 144 PLAY [G G A G]]'].join('\n'),
  },
  {
    id: 'echo-chorus',
    audience: 'coder',
    concept: 'functions',
    code: [
      'TO CHORUS',
      '  PLAY [C E G C5]',
      '  CIRCLE 45',
      'END',
      'SETPENCOLOR "purple',
      'CHORUS',
      'RT 90 FD 70',
      'SETPENCOLOR "blue',
      'CHORUS',
    ].join('\n'),
  },
  {
    id: 'tempo-march',
    audience: 'coder',
    concept: 'loops',
    code: [
      'SETTEMPO 130',
      'REPEAT 2 [',
      '  REPEAT 4 [FD 45 RT 90 PLAY [C E G C5]]',
      '  RT 45',
      ']',
    ].join('\n'),
  },
  {
    id: 'spin-canon',
    audience: 'coder',
    concept: 'loops',
    code: ['SETTEMPO 120', 'REPEAT 6 [CIRCLE 55 RT 60 PLAY [C E G B]]'].join('\n'),
  },
];

export function songsFor(mode: 'little' | 'coder'): readonly CodingSong[] {
  return mode === 'little' ? CODING_SONGS.filter((s) => s.audience === 'both') : CODING_SONGS;
}

/**
 * Builds a valid Logo program that plays a loop of notes alongside an optional turtle dance.
 * Both `blocksOnly = true` and `false` keep commands compatible with the corresponding editor.
 */
export function composeSong(
  notes: readonly string[],
  repeats: number,
  dance: DanceShape,
  blocksOnly: boolean,
): string {
  const cleaned = notes
    .map((n) => n.trim().toUpperCase())
    .filter((n) => NOTE_SET.has(n))
    .slice(0, 16);
  const safeNotes = cleaned.length > 0 ? cleaned : ['C', 'E', 'G'];
  const count = Math.max(1, Math.min(12, Math.round(Number.isFinite(repeats) ? repeats : 4)));
  const playLine = `PLAY [${safeNotes.join(' ')}]`;
  void blocksOnly;

  switch (dance) {
    case 'none':
      return `REPEAT ${count} [${playLine}]`;
    case 'square':
      return `REPEAT ${count} [FD 60 RT 90 ${playLine}]`;
    case 'star':
      return `REPEAT ${count} [FD 90 RT 144 ${playLine}]`;
    case 'spin':
      return `REPEAT ${count} [CIRCLE 40 FD 20 RT 60 ${playLine}]`;
  }
}
