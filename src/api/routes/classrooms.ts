import { Router } from 'express';
import { z } from 'zod';
import { isBlocked } from '../../ai/blocklist.js';
import {
  addSubmission,
  createClassroom,
  deleteSubmission,
  getClassroomByCode,
  normalizeClassCode,
  updateChallenge,
} from '../../db/classrooms.js';
import { serverError, type Lang } from '../../i18n/index.js';
import { requestLang } from '../middleware/lang.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const CLASS_CODE = /^[A-Z0-9]{6}$/;
const UUID = /^[0-9a-f-]{36}$/;

const writeLimit = rateLimit({
  windowMs: 60_000,
  max: 30,
  message: (req) => serverError(requestLang(req), 'serverError'),
});

// A class gallery shows children's nicknames and drawings to anyone with the code, so guessing codes is rate limited too.
const readLimit = rateLimit({
  windowMs: 60_000,
  max: 60,
  message: (req) => serverError(requestLang(req), 'serverError'),
});

/** The comments in Logo code (text after a semicolon): the only free text classmates can read in a shared program. */
function codeComments(code: string): string {
  return code
    .split(/\r?\n/)
    .map((line) => (line.includes(';') ? line.slice(line.indexOf(';') + 1) : ''))
    .filter(Boolean)
    .join('\n');
}

const createSchema = () =>
  z.object({
    name: z.string().trim().min(1, 'Give the class a name').max(60, 'Class names can be up to 60 characters'),
  });

const submitSchema = (lang: Lang) =>
  z.object({
    studentName: z.string().trim().min(1, 'Add a first name or nickname').max(30, 'Nickname can be up to 30 characters'),
    title: z.string().trim().min(1, serverError(lang, 'projectTitleRequired')).max(80, serverError(lang, 'projectTitleTooLong')),
    code: z.string().trim().min(1, serverError(lang, 'aiCodeRequired')).max(20_000, serverError(lang, 'projectCodeTooLong')),
  });

const challengeSchema = () =>
  z.object({
    title: z.string().trim().max(80),
    goal: z.string().trim().max(240),
    starter: z.string().max(4_000),
  });

router.post('/', writeLimit, validate(createSchema), (req, res) => {
  const { name } = req.body as { name: string };
  if (isBlocked(name, requestLang(req))) {
    res.status(400).json({ success: false, error: 'Please pick a friendly classroom name' });
    return;
  }
  const created = createClassroom(name);
  res.status(201).json({ success: true, data: { ...created.classroom, teacherKey: created.teacherKey } });
});

router.get('/:code', readLimit, (req, res) => {
  const code = normalizeClassCode(req.params['code'] ?? '');
  const classroom = CLASS_CODE.test(code) ? getClassroomByCode(code) : undefined;
  if (!classroom) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  res.json({ success: true, data: classroom });
});

router.post('/:code/submissions', writeLimit, validate(submitSchema), (req, res) => {
  const code = normalizeClassCode(req.params['code'] ?? '');
  if (!CLASS_CODE.test(code)) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  const body = req.body as { studentName: string; title: string; code: string };
  const lang = requestLang(req);
  if (isBlocked(body.studentName, lang) || isBlocked(body.title, lang) || isBlocked(codeComments(body.code), lang)) {
    res.status(400).json({ success: false, error: 'Please use a school-friendly name and title' });
    return;
  }
  const submission = addSubmission(code, body);
  if (!submission) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  res.status(201).json({ success: true, data: submission });
});

router.put('/:code/challenge', writeLimit, validate(challengeSchema), (req, res) => {
  const code = normalizeClassCode(req.params['code'] ?? '');
  const teacherKey = req.header('x-teacher-key') ?? '';
  if (!CLASS_CODE.test(code) || !UUID.test(teacherKey)) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  const body = req.body as { title: string; goal: string; starter: string };
  const lang = requestLang(req);
  if ((body.title && isBlocked(body.title, lang)) || (body.goal && isBlocked(body.goal, lang)) || isBlocked(codeComments(body.starter), lang)) {
    res.status(400).json({ success: false, error: 'Please use school-friendly wording' });
    return;
  }
  const updated = updateChallenge(code, teacherKey, body);
  if (!updated) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  res.json({ success: true, data: updated });
});

router.delete('/:code/submissions/:id', writeLimit, (req, res) => {
  const code = normalizeClassCode(req.params['code'] ?? '');
  const submissionId = req.params['id'] ?? '';
  const teacherKey = req.header('x-teacher-key') ?? '';
  if (!CLASS_CODE.test(code) || !UUID.test(teacherKey) || !UUID.test(submissionId)) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  if (!deleteSubmission(code, teacherKey, submissionId)) {
    res.status(404).json({ success: false, error: 'Classroom not found' });
    return;
  }
  res.json({ success: true, data: { deleted: true } });
});

export default router;
