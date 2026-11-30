import { getLocale, type Lang } from '../i18n/index.js';
import { BLOCK_COMMANDS_HELP, check, start, toBlocks } from '../logo/index.js';
import { chat, type ChatMessage } from './bedrock.js';
import { isBlocked } from './blocklist.js';
import { CANVAS_HALF, type AssistantStyle } from './logo-assistant.js';

export interface PhotoChallengeAiResult {
  title: string;
  goal: string;
  hints: [string, string, string];
  target: string;
  color: string;
  source: 'vision';
}

export interface ParsedVisionPayload {
  safe: boolean;
  title?: string;
  goal?: string;
  hints?: string[];
  target?: string;
  color?: string;
}

export interface PhotoChallengeRequest {
  imageDataUrl: string;
  label?: string;
  style: AssistantStyle;
  lang?: Lang;
}

const TARGET_SAFE_BOUND = CANVAS_HALF - 40;

export function isVisionConfigured(): boolean {
  return Boolean(process.env['BEDROCK_VISION_MODEL_ID']?.trim());
}

/** Parses the JSON payload returned by a vision model; returns null on malformed output (fail-closed). */
export function parseVisionResponse(raw: string): ParsedVisionPayload | null {
  const trimmed = raw.trim();
  const fenced = /^\s*```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/i.exec(trimmed);
  const candidate = (fenced ? fenced[1]! : trimmed).trim();
  const jsonStart = candidate.indexOf('{');
  const jsonEnd = candidate.lastIndexOf('}');
  if (jsonStart === -1 || jsonEnd <= jsonStart) return null;
  try {
    const parsed = JSON.parse(candidate.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>;
    if (typeof parsed['safe'] !== 'boolean') return null;
    if (!parsed['safe']) return { safe: false };
    const hints = Array.isArray(parsed['hints'])
      ? parsed['hints'].filter((h): h is string => typeof h === 'string' && h.trim().length > 0).map((h) => h.trim())
      : undefined;
    return {
      safe: true,
      title: typeof parsed['title'] === 'string' ? parsed['title'].trim() : undefined,
      goal: typeof parsed['goal'] === 'string' ? parsed['goal'].trim() : undefined,
      hints,
      target: typeof parsed['target'] === 'string' ? parsed['target'].trim() : undefined,
      color: typeof parsed['color'] === 'string' ? parsed['color'].trim() : undefined,
    };
  } catch {
    return null;
  }
}

/** Verifies that a Logo target runs cleanly, draws at least one line, fits the canvas, and matches the age dialect. */
export function validatePhotoTarget(code: string, style: AssistantStyle): string | null {
  const checked = check(code);
  if (!checked.ok) {
    return `line ${checked.problem.line}: ${checked.problem.message}`;
  }
  if (style === 'blocks') {
    const blocks = toBlocks(checked.program);
    if (!blocks.ok) {
      return `not valid for Little Turtles blocks: ${blocks.reason}`;
    }
  }
  const res = start(code);
  if (!res.ok) {
    return `line ${res.problem.line}: ${res.problem.message}`;
  }
  const off = (x: number, y: number) => Math.abs(x) > TARGET_SAFE_BOUND || Math.abs(y) > TARGET_SAFE_BOUND;
  const outside = res.result.events.find((e) => off(e.state.x, e.state.y) || (e.type === 'dot' && off(e.x, e.y)));
  if (outside) {
    const [x, y] = outside.type === 'dot' && off(outside.x, outside.y) ? [outside.x, outside.y] : [outside.state.x, outside.state.y];
    return `goes outside safe bounds (-${TARGET_SAFE_BOUND}..${TARGET_SAFE_BOUND}) to (${Math.round(x)}, ${Math.round(y)})`;
  }
  if (!res.result.events.some((e) => e.type === 'line')) {
    return 'target program must draw at least one line';
  }
  return null;
}

function buildVisionSystemPrompt(style: AssistantStyle, lang: Lang): string {
  const simple = style === 'blocks';
  const dialect = simple
    ? [
        'For "target", write ONLY these beginner Logo commands with plain whole numbers (no TO, MAKE, IF, SETXY, or maths):',
        ...BLOCK_COMMANDS_HELP.map((h) => `- ${h}`),
        'Keep "target" short (at most 14 commands).',
      ]
    : [
        'For "target", write clean Logo using FD, BK, RT, LT, PU, PD, SETPENCOLOR, REPEAT, CIRCLE, or FILL.',
        'Prefer REPEAT loops and clean geometric shapes so a child can recreate the outline.',
      ];
  return [
    'You are the turtle art coach in GIO, a kids coding app.',
    'A child snapped a real-life photo and wants to turn the main object into a turtle drawing challenge.',
    'First check kid safety: if the photo shows anything unsafe, scary, adult, violent, a recognizable close-up face/personal document, or nothing drawable, reply ONLY with {"safe":false}.',
    'Otherwise reply ONLY with strict JSON (no markdown fences) matching:',
    '{"safe":true,"title":"short 2-4 word title","goal":"1 kid-friendly sentence asking what to draw","hints":["hint 1","hint 2","hint 3"],"color":"one color name like red, green, blue, yellow, orange, purple, pink, brown, teal, or black","target":"Logo program"}',
    ...dialect,
    `Keep all coordinates of the drawing inside -${TARGET_SAFE_BOUND} to ${TARGET_SAFE_BOUND} starting from (0, 0) facing up.`,
    ...(lang !== 'en' ? [`Write title, goal, and hints in ${getLocale(lang).ai.name} (${getLocale(lang).ai.instruction}). Keep Logo command keywords in uppercase Logo.`] : []),
  ].join('\n');
}

export async function generatePhotoChallenge(
  req: PhotoChallengeRequest,
): Promise<{ safe: false } | ({ safe: true } & PhotoChallengeAiResult)> {
  const visionModel = process.env['BEDROCK_VISION_MODEL_ID']?.trim();
  if (!visionModel) {
    throw Object.assign(new Error('Vision model is not configured on this server. Using on-device photo mode.'), {
      status: 501,
      code: 'vision_unconfigured',
    });
  }
  const lang = req.lang ?? 'en';
  const labelNote = req.label?.trim() ? `The child wrote this hint about the photo: "${req.label.trim()}".` : 'Turn the main object in the photo into a turtle challenge.';
  const messages: ChatMessage[] = [
    { role: 'system', content: buildVisionSystemPrompt(req.style, lang) },
    {
      role: 'user',
      content: [
        { type: 'text', text: labelNote },
        { type: 'image_url', image_url: { url: req.imageDataUrl } },
      ],
    },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await chat(messages, { maxTokens: 900, temperature: 0.3, model: visionModel });
    const parsed = parseVisionResponse(raw);
    if (!parsed || !parsed.safe) return { safe: false };
    const title = parsed.title?.slice(0, 80) || 'Photo shape';
    const goal = parsed.goal?.slice(0, 220) || 'Can you draw this real-life shape with the turtle?';
    const target = parsed.target ?? '';
    const color = parsed.color?.toLowerCase().replace(/[^a-z]/g, '') || 'blue';
    const rawHints = parsed.hints ?? [];
    const hints: [string, string, string] = [
      rawHints[0] ?? 'Start with the biggest shape first.',
      rawHints[1] ?? 'Use REPEAT for sides that match.',
      rawHints[2] ?? 'Check your turn angles so the shape closes.',
    ];

    if (isBlocked([title, goal, ...hints].join('\n'), lang)) {
      return { safe: false };
    }

    const problem = validatePhotoTarget(target, req.style);
    if (!problem) {
      return { safe: true, title, goal, hints, target, color, source: 'vision' };
    }
    if (attempt === 0) {
      messages.push({ role: 'assistant', content: raw });
      messages.push({
        role: 'user',
        content: `Fix the "target" Logo code in your JSON. It failed validation: ${problem}. Reply with valid JSON only.`,
      });
    } else {
      throw new Error(`Vision model could not produce valid Logo: ${problem}`);
    }
  }
  return { safe: false };
}
