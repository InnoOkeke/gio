import type { Concept, Quest } from './quests.js';

export type MathUnitId =
  | 'angles'
  | 'shapes'
  | 'symmetry'
  | 'multiplication'
  | 'fractions'
  | 'coordinates';

export type CurriculumId = 'ng' | 'uk' | 'us';

export interface MathChallenge extends Quest {
  unitId: MathUnitId;
  mathAudience: 'both' | 'coder';
  formula: string;
  solution: string;
}

export interface MathUnit {
  id: MathUnitId;
  color: string;
  concept: Concept;
  curricula: Readonly<Record<CurriculumId, string>>;
  challenges: readonly MathChallenge[];
}

export const MATH_UNITS: readonly MathUnit[] = [
  {
    id: 'angles',
    color: '#2b9bf4',
    concept: 'moves',
    curricula: {
      ng: 'NG Primary 3–5 · Angles & Turns',
      uk: 'UK KS1–KS2 · Angles as Turns',
      us: 'US CCSS 4.MD.C.5',
    },
    challenges: [
      {
        id: 'm-angle-right',
        unitId: 'angles',
        mathAudience: 'both',
        audience: 'little',
        concept: 'moves',
        formula: '90°',
        title: 'Right-angle corner',
        goal: 'Walk 100 steps, make one quarter turn right (90°), then walk 100 steps again.',
        hint: 'Forward 100, Right 90, Forward 100.',
        target: 'FD 100 RT 90 FD 100',
        solution: 'FD 100 RT 90 FD 100',
        allowMirror: true,
      },
      {
        id: 'm-angle-tri',
        unitId: 'angles',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '360° ÷ 3 = 120°',
        title: 'Full turn in 3 steps',
        goal: 'An equilateral triangle makes one full 360° turn across 3 corners. Use REPEAT 3 with 120° turns.',
        hint: 'REPEAT 3 [FD 110 RT 120]',
        target: 'REPEAT 3 [FD 110 RT 120]',
        solution: 'REPEAT 3 [FD 110 RT 120]',
        allowMirror: true,
        needs: { uses: ['REPEAT'] },
      },
      {
        id: 'm-angle-hex',
        unitId: 'angles',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'loops',
        formula: '360° ÷ 6 = 60°',
        title: 'Hexagon 60° turns',
        goal: 'Share 360° equally among 6 corners to draw a regular hexagon with sides of 70.',
        hint: 'REPEAT 6 [FD 70 RT 60]',
        target: 'REPEAT 6 [FD 70 RT 60]',
        solution: 'REPEAT 6 [FD 70 RT 60]',
        allowMirror: true,
        needs: { uses: ['REPEAT'] },
      },
    ],
  },
  {
    id: 'shapes',
    color: '#12a36b',
    concept: 'moves',
    curricula: {
      ng: 'NG Primary 2–5 · Plane Shapes',
      uk: 'UK KS1–KS2 · 2D Shapes & Perimeter',
      us: 'US CCSS 2.G.A.1 / 3.MD.D.8',
    },
    challenges: [
      {
        id: 'm-shape-rect',
        unitId: 'shapes',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '2 × (120 + 60)',
        title: 'Long and short sides',
        goal: 'Draw a rectangle with long sides of 120 and short sides of 60.',
        hint: 'REPEAT 2 [FD 120 RT 90 FD 60 RT 90]',
        target: 'REPEAT 2 [FD 120 RT 90 FD 60 RT 90]',
        solution: 'REPEAT 2 [FD 120 RT 90 FD 60 RT 90]',
        allowMirror: true,
      },
      {
        id: 'm-shape-pent',
        unitId: 'shapes',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '5 × 72° = 360°',
        title: 'Five-sided pentagon',
        goal: 'Draw a 5-sided pentagon with sides of 80 using a Repeat 5 block.',
        hint: 'REPEAT 5 [FD 80 RT 72]',
        target: 'REPEAT 5 [FD 80 RT 72]',
        solution: 'REPEAT 5 [FD 80 RT 72]',
        allowMirror: true,
        needs: { uses: ['REPEAT'] },
      },
      {
        id: 'm-shape-oct',
        unitId: 'shapes',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'loops',
        formula: '8 × 45° = 360°',
        title: 'Eight-sided octagon',
        goal: 'Draw an 8-sided stop-sign octagon with sides of 55.',
        hint: '360 ÷ 8 = 45. REPEAT 8 [FD 55 RT 45]',
        target: 'REPEAT 8 [FD 55 RT 45]',
        solution: 'REPEAT 8 [FD 55 RT 45]',
        allowMirror: true,
        needs: { uses: ['REPEAT'] },
      },
    ],
  },
  {
    id: 'symmetry',
    color: '#ec3f86',
    concept: 'loops',
    curricula: {
      ng: 'NG Primary 4–6 · Symmetry',
      uk: 'UK KS2 Year 4 · Symmetry',
      us: 'US CCSS 4.G.A.3',
    },
    challenges: [
      {
        id: 'm-sym-wings',
        unitId: 'symmetry',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: 'RT 90 ↔ LT 90',
        title: 'Mirror wings',
        goal: 'Draw two matching square wings along a centre mirror line: turn Right 90 for the first, Left 90 for the second.',
        hint: 'REPEAT 4 [FD 70 RT 90] REPEAT 4 [FD 70 LT 90]',
        target: 'REPEAT 4 [FD 70 RT 90] REPEAT 4 [FD 70 LT 90]',
        solution: 'REPEAT 4 [FD 70 RT 90] REPEAT 4 [FD 70 LT 90]',
        allowMirror: true,
      },
      {
        id: 'm-sym-pinwheel',
        unitId: 'symmetry',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '4 × 90° = 360°',
        title: 'Four-way pinwheel',
        goal: 'Put a Repeat 4 square inside another Repeat 4 to make rotational symmetry.',
        hint: 'REPEAT 4 [REPEAT 4 [FD 60 RT 90] RT 90]',
        target: 'REPEAT 4 [REPEAT 4 [FD 60 RT 90] RT 90]',
        solution: 'REPEAT 4 [REPEAT 4 [FD 60 RT 90] RT 90]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'] },
      },
      {
        id: 'm-sym-rosette',
        unitId: 'symmetry',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'loops',
        formula: '6 × 60° = 360°',
        title: 'Six-petal rosette',
        goal: 'Spin 6 triangles around the centre by turning 60° after each triangle.',
        hint: 'REPEAT 6 [REPEAT 3 [FD 80 RT 120] RT 60]',
        target: 'REPEAT 6 [REPEAT 3 [FD 80 RT 120] RT 60]',
        solution: 'REPEAT 6 [REPEAT 3 [FD 80 RT 120] RT 60]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'] },
      },
    ],
  },
  {
    id: 'multiplication',
    color: '#7a4cf0',
    concept: 'loops',
    curricula: {
      ng: 'NG Primary 3–5 · Multiplication',
      uk: 'UK KS1–KS2 · Times Tables',
      us: 'US CCSS 3.OA.A.1',
    },
    challenges: [
      {
        id: 'm-mult-3x4',
        unitId: 'multiplication',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '3 × 4 = 12',
        title: 'Three times four sides',
        goal: 'Draw 3 squares turned 120° apart: 3 groups of 4 sides make 12 lines.',
        hint: 'REPEAT 3 [REPEAT 4 [FD 60 RT 90] RT 120]',
        target: 'REPEAT 3 [REPEAT 4 [FD 60 RT 90] RT 120]',
        solution: 'REPEAT 3 [REPEAT 4 [FD 60 RT 90] RT 120]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'] },
      },
      {
        id: 'm-mult-4x3',
        unitId: 'multiplication',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '4 × 3 = 12',
        title: 'Four times three sides',
        goal: 'Now swap the groups: draw 4 triangles turned 90° apart (also 12 lines!).',
        hint: 'REPEAT 4 [REPEAT 3 [FD 75 RT 120] RT 90]',
        target: 'REPEAT 4 [REPEAT 3 [FD 75 RT 120] RT 90]',
        solution: 'REPEAT 4 [REPEAT 3 [FD 75 RT 120] RT 90]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'] },
      },
      {
        id: 'm-mult-6x4',
        unitId: 'multiplication',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'loops',
        formula: '6 × 4 = 24',
        title: 'Six times four wheel',
        goal: 'Nest 6 squares turned 60° apart so 6 × 4 = 24 sides fill the wheel.',
        hint: 'REPEAT 6 [REPEAT 4 [FD 55 RT 90] RT 60]',
        target: 'REPEAT 6 [REPEAT 4 [FD 55 RT 90] RT 60]',
        solution: 'REPEAT 6 [REPEAT 4 [FD 55 RT 90] RT 60]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'] },
      },
    ],
  },
  {
    id: 'fractions',
    color: '#f97316',
    concept: 'moves',
    curricula: {
      ng: 'NG Primary 3–6 · Fractions',
      uk: 'UK KS1–KS2 · Fractions & Turns',
      us: 'US CCSS 3.NF.A.1',
    },
    challenges: [
      {
        id: 'm-frac-quarters',
        unitId: 'fractions',
        mathAudience: 'both',
        audience: 'little',
        concept: 'loops',
        formula: '1/4 of 360° = 90°',
        title: 'Quarter pie',
        goal: 'Draw a circle of radius 80, then slice it into 4 equal quarters using 90° turns.',
        hint: 'CIRCLE 80 REPEAT 4 [FD 80 BK 80 RT 90]',
        target: 'CIRCLE 80 REPEAT 4 [FD 80 BK 80 RT 90]',
        solution: 'CIRCLE 80 REPEAT 4 [FD 80 BK 80 RT 90]',
        allowMirror: true,
        needs: { uses: ['CIRCLE', 'REPEAT'] },
      },
      {
        id: 'm-frac-half',
        unitId: 'fractions',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'moves',
        formula: '1/2 of 360° = 180°',
        title: 'Half circle arc',
        goal: 'Draw half a circle of radius 80 (180° out of 360°) with ARC.',
        hint: 'ARC 180 80',
        target: 'ARC 180 80',
        solution: 'ARC 180 80',
        allowMirror: true,
      },
      {
        id: 'm-frac-thirds',
        unitId: 'fractions',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'loops',
        formula: '1/3 of 360° = 120°',
        title: 'Thirds pie',
        goal: 'Draw a circle of radius 80 and slice it into 3 equal thirds using 120° spokes.',
        hint: 'CIRCLE 80 REPEAT 3 [FD 80 BK 80 RT 120]',
        target: 'CIRCLE 80 REPEAT 3 [FD 80 BK 80 RT 120]',
        solution: 'CIRCLE 80 REPEAT 3 [FD 80 BK 80 RT 120]',
        allowMirror: true,
        needs: { uses: ['CIRCLE', 'REPEAT'] },
      },
    ],
  },
  {
    id: 'coordinates',
    color: '#0f8fa6',
    concept: 'variables',
    curricula: {
      ng: 'NG Primary 5–6 · Coordinates',
      uk: 'UK KS2 Year 4–6 · Position & Direction',
      us: 'US CCSS 5.G.A.1',
    },
    challenges: [
      {
        id: 'm-coord-diag',
        unitId: 'coordinates',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'variables',
        formula: '(0, 0) → (100, 100)',
        title: 'Step to (100, 100)',
        goal: 'Move directly from the origin (0, 0) to x = 100, y = 100 using SETXY.',
        hint: 'SETXY 100 100',
        target: 'SETXY 100 100',
        solution: 'SETXY 100 100',
        needs: { words: ['SETXY'] },
      },
      {
        id: 'm-coord-tri',
        unitId: 'coordinates',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'variables',
        formula: '(0,0) → (100,0) → (0,100)',
        title: 'Coordinate triangle',
        goal: 'Plot a triangle by visiting (100, 0), then (0, 100), then HOME (0, 0) with SETXY.',
        hint: 'SETXY 100 0 SETXY 0 100 HOME',
        target: 'SETXY 100 0 SETXY 0 100 HOME',
        solution: 'SETXY 100 0 SETXY 0 100 HOME',
        needs: { words: ['SETXY'] },
      },
      {
        id: 'm-coord-quad',
        unitId: 'coordinates',
        mathAudience: 'coder',
        audience: 'coder',
        concept: 'variables',
        formula: '(-60,-60) ↔ (60,60)',
        title: 'Four-quadrant box',
        goal: 'Lift the pen to (-60, -60), then draw a box visiting (60, -60), (60, 60), (-60, 60), and (-60, -60).',
        hint: 'PU SETXY -60 -60 PD SETXY 60 -60 SETXY 60 60 SETXY -60 60 SETXY -60 -60',
        target: 'PU SETXY -60 -60 PD SETXY 60 -60 SETXY 60 60 SETXY -60 60 SETXY -60 -60',
        solution: 'PU SETXY -60 -60 PD SETXY 60 -60 SETXY 60 60 SETXY -60 60 SETXY -60 -60',
        allowMirror: true,
        needs: { words: ['SETXY'] },
      },
    ],
  },
];

export const MATH_CHALLENGES: readonly MathChallenge[] = MATH_UNITS.flatMap((u) => u.challenges);

const CHALLENGE_MAP = new Map<string, MathChallenge>(MATH_CHALLENGES.map((c) => [c.id, c] as const));
const UNIT_MAP = new Map<MathUnitId, MathUnit>(MATH_UNITS.map((u) => [u.id, u] as const));

export function mathChallengeById(id: string): MathChallenge | undefined {
  return CHALLENGE_MAP.get(id);
}

export function mathUnitById(id: MathUnitId): MathUnit | undefined {
  return UNIT_MAP.get(id);
}

export function mathChallengesFor(unit: MathUnit, mode: 'little' | 'coder'): readonly MathChallenge[] {
  return mode === 'little' ? unit.challenges.filter((c) => c.mathAudience === 'both') : unit.challenges;
}

export function toStudioQuest(challenge: MathChallenge, mode: 'little' | 'coder'): Quest {
  return {
    ...challenge,
    audience: mode,
  };
}
