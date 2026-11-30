import type { GameKey } from './primitives.js';
import type { Concept, Quest, QuestAudience } from './quests.js';

export type SeasonId = 'spooky' | 'festive' | 'eid' | 'independence' | 'spring' | 'summer';
export type SeasonalAudience = 'both' | 'coder';

export interface SeasonWindow {
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
}

export interface SeasonDef {
  id: SeasonId;
  color: string;
  tint: string;
  dates: string;
  windows: readonly SeasonWindow[];
}

export interface SeasonalChallenge {
  id: string;
  season: SeasonId;
  audience: SeasonalAudience;
  concept: Concept;
  title: string;
  goal: string;
  hint: string;
  target: string;
  presses?: GameKey[];
  allowMirror?: boolean;
  needs: NonNullable<Quest['needs']>;
}

export const SEASONS: readonly SeasonDef[] = [
  {
    id: 'spooky',
    color: '#7c3aed',
    tint: '#f3e8ff',
    dates: 'Oct 10 – Nov 7',
    windows: [{ startMonth: 10, startDay: 10, endMonth: 11, endDay: 7 }],
  },
  {
    id: 'festive',
    color: '#dc2626',
    tint: '#fee2e2',
    dates: 'Dec 1 – Jan 7',
    windows: [
      { startMonth: 12, startDay: 1, endMonth: 12, endDay: 31 },
      { startMonth: 1, startDay: 1, endMonth: 1, endDay: 7 },
    ],
  },
  {
    id: 'eid',
    color: '#0d9488',
    tint: '#ccfbf1',
    dates: 'Mar–Apr & Jun',
    windows: [
      { startMonth: 3, startDay: 1, endMonth: 4, endDay: 30 },
      { startMonth: 6, startDay: 1, endMonth: 6, endDay: 20 },
    ],
  },
  {
    id: 'independence',
    color: '#0b7a4f',
    tint: '#e1f7ec',
    dates: 'Jul 1–10 & Sep 20–Oct 5',
    windows: [
      { startMonth: 7, startDay: 1, endMonth: 7, endDay: 10 },
      { startMonth: 9, startDay: 20, endMonth: 10, endDay: 5 },
    ],
  },
  {
    id: 'spring',
    color: '#ec4899',
    tint: '#fce7f3',
    dates: 'May 1 – May 31',
    windows: [{ startMonth: 5, startDay: 1, endMonth: 5, endDay: 31 }],
  },
  {
    id: 'summer',
    color: '#f59e0b',
    tint: '#fef3c7',
    dates: 'Jul 11 – Aug 31',
    windows: [{ startMonth: 7, startDay: 11, endMonth: 8, endDay: 31 }],
  },
];

export const SEASONAL_CHALLENGES: readonly SeasonalChallenge[] = [
  // Spooky Season
  {
    id: 's-spooky-pumpkin',
    season: 'spooky',
    audience: 'both',
    concept: 'colours',
    title: 'Glowing pumpkin',
    goal: 'Pick orange, draw a circle of radius 50, then fill it inside.',
    hint: 'SETPENCOLOR "orange\nCIRCLE 50\nFILL',
    target: 'SETPENCOLOR "orange\nCIRCLE 50\nFILL',
    needs: { uses: ['CIRCLE'], words: ['FILL'] },
  },
  {
    id: 's-spooky-house',
    season: 'spooky',
    audience: 'both',
    concept: 'loops',
    title: 'Haunted house',
    goal: 'Draw a purple square wall of 70 with Repeat 4, then add a pointed roof on top.',
    hint: 'SETPENCOLOR "purple\nREPEAT 4 [FD 70 RT 90]\nFD 70\nRT 30\nFD 70\nRT 120\nFD 70',
    target: 'SETPENCOLOR "purple\nREPEAT 4 [FD 70 RT 90]\nFD 70\nRT 30\nFD 70\nRT 120\nFD 70',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 9 },
  },
  {
    id: 's-spooky-ghost',
    season: 'spooky',
    audience: 'coder',
    concept: 'events',
    title: 'Ghost catcher',
    goal: 'Move forward 30 on Up, turn right 90 on Right, and puff a circle of 15 on Space.',
    hint: 'SETPENCOLOR "purple\nWHEN "up [FD 30]\nWHEN "right [RT 90]\nWHEN "space [CIRCLE 15]',
    target: 'SETPENCOLOR "purple\nWHEN "up [FD 30]\nWHEN "right [RT 90]\nWHEN "space [CIRCLE 15]',
    presses: ['UP', 'SPACE', 'RIGHT', 'UP', 'SPACE'],
    needs: { uses: ['WHEN', 'CIRCLE'] },
  },

  // Festive Winter
  {
    id: 's-festive-tree',
    season: 'festive',
    audience: 'both',
    concept: 'loops',
    title: 'Evergreen triangle',
    goal: 'Draw a green triangle tree with 80-step sides using Repeat 3.',
    hint: 'SETPENCOLOR "green\nREPEAT 3 [FD 80 RT 120]',
    target: 'SETPENCOLOR "green\nREPEAT 3 [FD 80 RT 120]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 5 },
  },
  {
    id: 's-festive-star',
    season: 'festive',
    audience: 'both',
    concept: 'loops',
    title: 'Treetop star',
    goal: 'Draw a yellow 5-point star by repeating FD 75 and RT 144 five times.',
    hint: 'SETPENCOLOR "yellow\nREPEAT 5 [FD 75 RT 144]',
    target: 'SETPENCOLOR "yellow\nREPEAT 5 [FD 75 RT 144]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 5 },
  },
  {
    id: 's-festive-flake',
    season: 'festive',
    audience: 'coder',
    concept: 'loops',
    title: 'Six-branch snowflake',
    goal: 'Repeat 6 times in blue: go out 60, back 60, and turn 60°.',
    hint: 'SETPENCOLOR "blue\nREPEAT 6 [FD 60 BK 60 RT 60]',
    target: 'SETPENCOLOR "blue\nREPEAT 6 [FD 60 BK 60 RT 60]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 6 },
  },

  // Eid Lanterns
  {
    id: 's-eid-lantern',
    season: 'eid',
    audience: 'both',
    concept: 'loops',
    title: 'Warm lantern',
    goal: 'Draw a yellow 6-sided hexagon lantern with sides of 45 using Repeat 6.',
    hint: 'SETPENCOLOR "yellow\nREPEAT 6 [FD 45 RT 60]',
    target: 'SETPENCOLOR "yellow\nREPEAT 6 [FD 45 RT 60]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 5 },
  },
  {
    id: 's-eid-star',
    season: 'eid',
    audience: 'both',
    concept: 'loops',
    title: 'Eight-point star',
    goal: 'Draw a teal 8-point star with Repeat 8, FD 65, and RT 135.',
    hint: 'SETPENCOLOR "teal\nREPEAT 8 [FD 65 RT 135]',
    target: 'SETPENCOLOR "teal\nREPEAT 8 [FD 65 RT 135]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 5 },
  },
  {
    id: 's-eid-pattern',
    season: 'eid',
    audience: 'coder',
    concept: 'loops',
    title: 'Mosaic rosette',
    goal: 'Spin four 45-step green squares 90° apart with a loop inside a loop.',
    hint: 'SETPENCOLOR "green\nREPEAT 4 [REPEAT 4 [FD 45 RT 90] RT 90]',
    target: 'SETPENCOLOR "green\nREPEAT 4 [REPEAT 4 [FD 45 RT 90] RT 90]',
    allowMirror: true,
    needs: { uses: ['REPEAT', 'NEST'], maxCommands: 8 },
  },

  // Independence Day
  {
    id: 's-ind-flag',
    season: 'independence',
    audience: 'both',
    concept: 'loops',
    title: 'Celebration banner',
    goal: 'Draw a wide green rectangle banner (60 high, 100 wide) with Repeat 2.',
    hint: 'SETPENCOLOR "green\nREPEAT 2 [FD 60 RT 90 FD 100 RT 90]',
    target: 'SETPENCOLOR "green\nREPEAT 2 [FD 60 RT 90 FD 100 RT 90]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 7 },
  },
  {
    id: 's-ind-firework',
    season: 'independence',
    audience: 'both',
    concept: 'loops',
    title: 'Sky firework',
    goal: 'Burst 8 red rays of 60 steps: forward 60, back 60, turn 45°.',
    hint: 'SETPENCOLOR "red\nREPEAT 8 [FD 60 BK 60 RT 45]',
    target: 'SETPENCOLOR "red\nREPEAT 8 [FD 60 BK 60 RT 45]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 6 },
  },
  {
    id: 's-ind-parade',
    season: 'independence',
    audience: 'coder',
    concept: 'loops',
    title: 'Parade pinwheel',
    goal: 'Spin six 55-step green triangles around the centre with a nested loop.',
    hint: 'SETPENCOLOR "green\nREPEAT 6 [REPEAT 3 [FD 55 RT 120] RT 60]',
    target: 'SETPENCOLOR "green\nREPEAT 6 [REPEAT 3 [FD 55 RT 120] RT 60]',
    allowMirror: true,
    needs: { uses: ['REPEAT', 'NEST'], maxCommands: 8 },
  },

  // Spring Blooms
  {
    id: 's-spring-flower',
    season: 'spring',
    audience: 'both',
    concept: 'loops',
    title: 'Flower ring',
    goal: 'Spin six pink circles of radius 25 turned 60° apart using Repeat 6.',
    hint: 'SETPENCOLOR "pink\nREPEAT 6 [CIRCLE 25 RT 60]',
    target: 'SETPENCOLOR "pink\nREPEAT 6 [CIRCLE 25 RT 60]',
    allowMirror: true,
    needs: { uses: ['REPEAT', 'CIRCLE'], maxCommands: 5 },
  },
  {
    id: 's-spring-kite',
    season: 'spring',
    audience: 'both',
    concept: 'loops',
    title: 'Spring kite',
    goal: 'Draw a blue diamond kite of 70-step sides (60° and 120° turns) with Repeat 2.',
    hint: 'SETPENCOLOR "blue\nREPEAT 2 [FD 70 RT 60 FD 70 RT 120]',
    target: 'SETPENCOLOR "blue\nREPEAT 2 [FD 70 RT 60 FD 70 RT 120]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 7 },
  },
  {
    id: 's-spring-garden',
    season: 'spring',
    audience: 'coder',
    concept: 'loops',
    title: 'Blossom mandala',
    goal: 'Spin five 40-step pink squares 72° apart with a nested loop.',
    hint: 'SETPENCOLOR "pink\nREPEAT 5 [REPEAT 4 [FD 40 RT 90] RT 72]',
    target: 'SETPENCOLOR "pink\nREPEAT 5 [REPEAT 4 [FD 40 RT 90] RT 72]',
    allowMirror: true,
    needs: { uses: ['REPEAT', 'NEST'], maxCommands: 8 },
  },

  // Sunny Summer
  {
    id: 's-summer-sun',
    season: 'summer',
    audience: 'both',
    concept: 'loops',
    title: 'Twelve sunbeams',
    goal: 'Send out 12 yellow rays of 55 steps, backing up and turning 30° each time.',
    hint: 'SETPENCOLOR "yellow\nREPEAT 12 [FD 55 BK 55 RT 30]',
    target: 'SETPENCOLOR "yellow\nREPEAT 12 [FD 55 BK 55 RT 30]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 6 },
  },
  {
    id: 's-summer-waves',
    season: 'summer',
    audience: 'both',
    concept: 'loops',
    title: 'Ocean waves',
    goal: 'Draw a blue zig-zag wave with Repeat 4: FD 35, RT 60, FD 35, LT 60.',
    hint: 'SETPENCOLOR "blue\nREPEAT 4 [FD 35 RT 60 FD 35 LT 60]',
    target: 'SETPENCOLOR "blue\nREPEAT 4 [FD 35 RT 60 FD 35 LT 60]',
    allowMirror: true,
    needs: { uses: ['REPEAT'], maxCommands: 7 },
  },
  {
    id: 's-summer-starfish',
    season: 'summer',
    audience: 'coder',
    concept: 'loops',
    title: 'Beach starfish',
    goal: 'Spin eight 45-step orange triangles 45° apart with a nested loop.',
    hint: 'SETPENCOLOR "orange\nREPEAT 8 [REPEAT 3 [FD 45 RT 120] RT 45]',
    target: 'SETPENCOLOR "orange\nREPEAT 8 [REPEAT 3 [FD 45 RT 120] RT 45]',
    allowMirror: true,
    needs: { uses: ['REPEAT', 'NEST'], maxCommands: 8 },
  },
];

const SEASON_IDS: readonly SeasonId[] = ['spooky', 'festive', 'eid', 'independence', 'spring', 'summer'];

export function isSeasonId(v: unknown): v is SeasonId {
  return typeof v === 'string' && (SEASON_IDS as readonly string[]).includes(v);
}

function inWindow(month: number, day: number, w: SeasonWindow): boolean {
  const afterStart = month > w.startMonth || (month === w.startMonth && day >= w.startDay);
  const beforeEnd = month < w.endMonth || (month === w.endMonth && day <= w.endDay);
  return afterStart && beforeEnd;
}

export function activeSeason(date: Date = new Date()): SeasonId | null {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  for (const s of SEASONS) {
    if (s.windows.some((w) => inWindow(month, day, w))) return s.id;
  }
  return null;
}

export function orderedSeasons(date: Date = new Date()): readonly SeasonDef[] {
  const live = activeSeason(date);
  if (!live) return SEASONS;
  const first = SEASONS.find((s) => s.id === live);
  if (!first) return SEASONS;
  return [first, ...SEASONS.filter((s) => s.id !== live)];
}

export function seasonById(id: string): SeasonDef | undefined {
  return SEASONS.find((s) => s.id === id);
}

export function seasonalChallengeById(id: string): SeasonalChallenge | undefined {
  return SEASONAL_CHALLENGES.find((c) => c.id === id);
}

export function seasonalChallengesFor(season: SeasonId, mode: QuestAudience): readonly SeasonalChallenge[] {
  return SEASONAL_CHALLENGES.filter(
    (c) => c.season === season && (mode === 'coder' || c.audience === 'both'),
  );
}

export function seasonOfChallenge(id: string): SeasonId | null {
  const found = seasonalChallengeById(id);
  if (found) return found.season;
  if (id.startsWith('s-spooky-')) return 'spooky';
  if (id.startsWith('s-festive-')) return 'festive';
  if (id.startsWith('s-eid-')) return 'eid';
  if (id.startsWith('s-ind-')) return 'independence';
  if (id.startsWith('s-spring-')) return 'spring';
  if (id.startsWith('s-summer-')) return 'summer';
  return null;
}

export function toSeasonalQuest(c: SeasonalChallenge, mode: QuestAudience): Quest {
  return {
    id: c.id,
    audience: mode,
    concept: c.concept,
    title: c.title,
    goal: c.goal,
    hint: c.hint,
    target: c.target,
    allowMirror: c.allowMirror,
    presses: c.presses,
    needs: c.needs,
  };
}
