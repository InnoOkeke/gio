import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { isBlocked } from '../../ai/blocklist.js';
import { explainLogo, generateLogo } from '../../ai/logo-assistant.js';
import { moderate } from '../../ai/moderation.js';
import { generatePhotoChallenge, isVisionConfigured } from '../../ai/photo-challenge.js';
import { assertHintable, hintLogo } from '../../ai/tutor.js';
import { giveBackDailySlot, takeDailySlot } from '../../db/ai-usage.js';
import { db } from '../../db/client.js';
import { serverError, type Lang } from '../../i18n/index.js';
import { requestLang } from '../middleware/lang.js';
import { dailyCap, rateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';
import { MAX_CODE_LENGTH } from './projects.js';

const router = Router();

const style = z.enum(['code', 'blocks']).default('code');
const langField = z.enum(['en', 'pcm', 'fr', 'es']).optional();

const logoSchema = (lang: Lang) =>
  z.object({
    prompt: z.string().trim().min(1, serverError(lang, 'aiPromptRequired')).max(500, serverError(lang, 'aiPromptTooLong')),
    code: z.string().max(MAX_CODE_LENGTH).optional(),
    style,
    lang: langField,
  });

const explainSchema = (lang: Lang) =>
  z.object({
    code: z.string().trim().min(1, serverError(lang, 'aiCodeRequired')).max(MAX_CODE_LENGTH),
    style,
    lang: langField,
  });

// Level 3 (the fix) can be requested directly, without levels 1 and 2. This is deliberate: the site has no accounts or per-child state,
// so the server cannot know which hints a child has seen. A proof token would need a secret shared by every server instance and would
// stop nothing, because /api/ai/logo already writes a whole program for any request. The ladder is a teaching nudge in the UI, and cost
// is capped by the rate limiter and the daily cap.
const hintSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  code: z.string().max(MAX_CODE_LENGTH),
  style,
  questId: z.string().max(40).optional(),
  lang: langField,
});

const photoSchema = () =>
  z.object({
    image: z
      .string()
      .min(30)
      .max(90_000)
      .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/),
    label: z.string().trim().max(80).optional(),
    style,
    lang: langField,
  });

// One shared budget per child for every AI request, so the endpoints can't be used to run up costs.
const limiter = rateLimit({
  windowMs: 5 * 60_000,
  max: 30,
  message: (req) => serverError(requestLang(req), 'aiRateLimit'),
});

/** AI_DAILY_LIMIT: AI requests per UTC day for the whole site. Must be a positive whole number. */
function dailyLimit(): number {
  const raw = process.env['AI_DAILY_LIMIT']?.trim();
  if (!raw) throw new Error('AI_DAILY_LIMIT is not set. Add it to .env (see .env.example) or the process environment.');
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new Error(`AI_DAILY_LIMIT must be a positive whole number, got "${raw}".`);
  return n;
}

const siteCap = dailyCap({
  max: dailyLimit(),
  take: (day, max) => takeDailySlot(db, day, max),
  message: (req) => serverError(requestLang(req), 'aiDailyCap'),
});

/** What a child typed or wrote in this request: the prompt and any code (code can hold comments and words). */
function childText(body: { prompt?: string; code?: string }): string {
  return [body.prompt, body.code].filter(Boolean).join('\n');
}

/**
 * What the local blocklist reads. The prompt is read in full. Code is read only in its comments (text after a semicolon),
 * because names a child picks for variables and procedures, such as `ass` or `meth`, are not messages to anyone.
 * The moderation check below still reads all of the code.
 */
function blocklistText(body: { prompt?: string; code?: string }): string {
  const comments = (body.code ?? '')
    .split(/\r?\n/)
    .map((line) => (line.includes(';') ? line.slice(line.indexOf(';') + 1) : ''))
    .filter(Boolean);
  return [body.prompt, ...comments].filter(Boolean).join('\n');
}

/** Step 1, free: the local blocklist turns away obvious bad words before anything else happens. */
function blocklist(req: Request, res: Response, next: NextFunction): void {
  const lang = requestLang(req);
  if (isBlocked(blocklistText(req.body as { prompt?: string; code?: string }), lang)) {
    res.status(422).json({ success: false, error: serverError(lang, 'aiRedirect'), code: 'redirect' });
    return;
  }
  next();
}

/**
 * Step 2: a Qwen moderation check before any code is generated or explained.
 * Fail-closed: if the check cannot give a clear answer, nothing is generated (see ai/moderation.ts).
 */
async function moderation(req: Request, res: Response, next: NextFunction): Promise<void> {
  // The daily cap was counted just before this check. A refused or failed check gives that request back.
  const refund = () => giveBackDailySlot(db, new Date().toISOString().slice(0, 10));
  const lang = requestLang(req);
  try {
    const verdict = await moderate(childText(req.body as { prompt?: string; code?: string }));
    if (verdict === 'unsafe') {
      refund();
      res.status(422).json({ success: false, error: serverError(lang, 'aiRedirect'), code: 'redirect' });
      return;
    }
    next();
  } catch (err) {
    refund();
    console.error('[ai/moderation] check failed, refusing the request (fail-closed):', err);
    res.status(503).json({ success: false, error: serverError(lang, 'aiRetry') });
  }
}

function fail(req: Request, res: Response, label: string, err: unknown): void {
  const status = (err as { status?: number }).status === 400 ? 400 : 502;
  if (status === 502) console.error(`[ai/${label}] error:`, err);
  res.status(status).json({
    success: false,
    error: err instanceof Error ? err.message : serverError(requestLang(req), 'aiUnavailable'),
  });
}

/** Part of validation: an unknown or wrong-age quest, an empty free-mode request or a solved quest is a 400 before anything is counted or sent. */
function hintCheck(req: Request, res: Response, next: NextFunction): void {
  try {
    const body = req.body as z.infer<typeof hintSchema>;
    assertHintable({ ...body, lang: requestLang(req) });
    next();
  } catch (err) {
    fail(req, res, 'hint', err);
  }
}

router.post('/logo', limiter, validate(logoSchema), blocklist, siteCap, moderation, async (req, res) => {
  try {
    const body = req.body as { prompt: string; code?: string; style: 'code' | 'blocks'; lang?: Lang };
    const code = await generateLogo({ ...body, lang: requestLang(req) });
    res.json({ success: true, data: { code } });
  } catch (err) {
    fail(req, res, 'logo', err);
  }
});

router.post('/explain', limiter, validate(explainSchema), blocklist, siteCap, moderation, async (req, res) => {
  try {
    const body = req.body as { code: string; style: 'code' | 'blocks'; lang?: Lang };
    const text = await explainLogo({ ...body, lang: requestLang(req) });
    res.json({ success: true, data: { text } });
  } catch (err) {
    fail(req, res, 'explain', err);
  }
});

router.post('/hint', limiter, validate(hintSchema), hintCheck, blocklist, siteCap, moderation, async (req, res) => {
  try {
    const body = req.body as z.infer<typeof hintSchema>;
    const hint = await hintLogo({ ...body, lang: requestLang(req) });
    res.json({ success: true, data: hint });
  } catch (err) {
    fail(req, res, 'hint', err);
  }
});

function requireVision(req: Request, res: Response, next: NextFunction): void {
  if (!isVisionConfigured()) {
    res.status(501).json({
      success: false,
      code: 'vision_unconfigured',
      error: 'Vision model is not configured on this server. Using on-device photo mode.',
    });
    return;
  }
  next();
}

function photoBlocklist(req: Request, res: Response, next: NextFunction): void {
  const lang = requestLang(req);
  const label = (req.body as { label?: string }).label;
  if (label && isBlocked(label, lang)) {
    res.status(422).json({ success: false, error: serverError(lang, 'aiRedirect'), code: 'redirect' });
    return;
  }
  next();
}

router.post('/photo', limiter, validate(photoSchema), requireVision, photoBlocklist, siteCap, async (req, res) => {
  const lang = requestLang(req);
  try {
    const body = req.body as { image: string; label?: string; style: 'code' | 'blocks'; lang?: Lang };
    const result = await generatePhotoChallenge({
      imageDataUrl: body.image,
      label: body.label,
      style: body.style,
      lang,
    });
    if (!result.safe) {
      giveBackDailySlot(db, new Date().toISOString().slice(0, 10));
      res.status(422).json({ success: false, error: serverError(lang, 'aiRedirect'), code: 'redirect' });
      return;
    }
    res.json({ success: true, data: result });
  } catch (err) {
    fail(req, res, 'photo', err);
  }
});

export default router;
