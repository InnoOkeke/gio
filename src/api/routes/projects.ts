import { Router } from 'express';
import { z } from 'zod';
import { createProject, getProjectBySlug, toPublic, updateProject } from '../../db/projects.js';
import { serverError, type Lang } from '../../i18n/index.js';
import { requestLang } from '../middleware/lang.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Saving is limited per IP so a script can't fill the database. The limits leave room for a whole class
// behind one school IP: 30 children saving new drawings twice in five minutes still fit.
const createLimit = rateLimit({
  windowMs: 5 * 60_000,
  max: 60,
  message: (req) => serverError(requestLang(req), 'aiRateLimit'),
});
const updateLimit = rateLimit({
  windowMs: 5 * 60_000,
  max: 120,
  message: (req) => serverError(requestLang(req), 'aiRateLimit'),
});

export const MAX_CODE_LENGTH = 20_000;
const titleField = (lang: Lang) =>
  z.string().trim().min(1, serverError(lang, 'projectTitleRequired')).max(80, serverError(lang, 'projectTitleTooLong'));
const codeField = (lang: Lang) => z.string().max(MAX_CODE_LENGTH, serverError(lang, 'projectCodeTooLong'));
const SLUG = /^[a-z0-9]{10}$/;
const EDIT_KEY = /^[0-9a-f-]{36}$/;

const createSchema = (lang: Lang) => z.object({ title: titleField(lang), code: codeField(lang) });
const updateSchema = (lang: Lang) =>
  z
    .object({ title: titleField(lang).optional(), code: codeField(lang).optional() })
    .refine((b) => b.title !== undefined || b.code !== undefined, {
      message: serverError(lang, 'projectUpdateEmpty'),
    });

// POST / — save a new project. The response includes the edit key; only the creator ever sees it.
router.post('/', createLimit, validate(createSchema), (req, res) => {
  const project = createProject(req.body as { title: string; code: string });
  res.status(201).json({ success: true, data: { ...toPublic(project), editKey: project.id } });
});

// GET /:slug — open a shared project.
router.get('/:slug', (req, res) => {
  const slug = req.params['slug']!;
  const project = SLUG.test(slug) ? getProjectBySlug(slug) : undefined;
  if (!project) {
    res.status(404).json({ success: false, error: serverError(requestLang(req), 'projectNotFound') });
    return;
  }
  res.json({ success: true, data: toPublic(project) });
});

// PUT /:slug — save changes. Requires the edit key in the X-Edit-Key header.
router.put('/:slug', updateLimit, validate(updateSchema), (req, res) => {
  const slug = req.params['slug']!;
  const editKey = req.header('x-edit-key') ?? '';
  if (!SLUG.test(slug) || !EDIT_KEY.test(editKey)) {
    res.status(404).json({ success: false, error: serverError(requestLang(req), 'projectNotFound') });
    return;
  }
  const project = updateProject(slug, editKey, req.body as { title?: string; code?: string });
  if (!project) {
    res.status(404).json({ success: false, error: serverError(requestLang(req), 'projectNotFound') });
    return;
  }
  res.json({ success: true, data: toPublic(project) });
});

export default router;
