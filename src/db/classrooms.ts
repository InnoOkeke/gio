import { randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { db } from './client.js';

export interface ClassroomRow {
  id: string;
  code: string;
  name: string;
  challenge_title: string;
  challenge_goal: string;
  challenge_starter: string;
  created_at: string;
  updated_at: string;
}

export interface SubmissionRow {
  id: string;
  class_code: string;
  student_name: string;
  title: string;
  code: string;
  created_at: string;
}

export interface PublicClassroom {
  code: string;
  name: string;
  challenge: { title: string; goal: string; starter: string } | null;
  submissions: SubmissionRow[];
  studentCount: number;
  created_at: string;
  updated_at: string;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function newCode(): string {
  const bytes = randomBytes(6);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]!).join('');
}

function sameKey(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function normalizeClassCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

function toPublic(row: ClassroomRow, submissions: SubmissionRow[]): PublicClassroom {
  const hasChallenge = Boolean(row.challenge_title || row.challenge_goal || row.challenge_starter);
  const studentNames = new Set(submissions.map((s) => s.student_name.trim().toLowerCase()).filter(Boolean));
  return {
    code: row.code,
    name: row.name,
    challenge: hasChallenge
      ? { title: row.challenge_title, goal: row.challenge_goal, starter: row.challenge_starter }
      : null,
    submissions,
    studentCount: studentNames.size,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function readSubmissions(code: string): SubmissionRow[] {
  return db
    .prepare('SELECT * FROM classroom_submissions WHERE class_code = ? ORDER BY created_at DESC LIMIT 100')
    .all(code) as SubmissionRow[];
}

export function createClassroom(name: string): { classroom: PublicClassroom; teacherKey: string } {
  const id = randomUUID();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT INTO classrooms (id, code, name, challenge_title, challenge_goal, challenge_starter, created_at, updated_at)
     VALUES (@id, @code, @name, '', '', '', @created_at, @updated_at)`,
  );

  for (let attempt = 0; attempt < 8; attempt++) {
    const code = newCode();
    const row: ClassroomRow = {
      id,
      code,
      name,
      challenge_title: '',
      challenge_goal: '',
      challenge_starter: '',
      created_at: now,
      updated_at: now,
    };
    try {
      stmt.run(row);
      return { classroom: toPublic(row, []), teacherKey: id };
    } catch (err) {
      if (attempt === 7) throw err;
    }
  }
  throw new Error('Could not allocate classroom code');
}

export function getClassroomByCode(rawCode: string): PublicClassroom | undefined {
  const code = normalizeClassCode(rawCode);
  if (code.length !== 6) return undefined;
  const row = db.prepare('SELECT * FROM classrooms WHERE code = ?').get(code) as ClassroomRow | undefined;
  if (!row) return undefined;
  return toPublic(row, readSubmissions(code));
}

export function addSubmission(
  rawCode: string,
  input: { studentName: string; title: string; code: string },
): SubmissionRow | undefined {
  const code = normalizeClassCode(rawCode);
  const exists = db.prepare('SELECT code FROM classrooms WHERE code = ?').get(code) as { code: string } | undefined;
  if (!exists) return undefined;
  const row: SubmissionRow = {
    id: randomUUID(),
    class_code: code,
    student_name: input.studentName,
    title: input.title,
    code: input.code,
    created_at: new Date().toISOString(),
  };
  db.prepare(
    `INSERT INTO classroom_submissions (id, class_code, student_name, title, code, created_at)
     VALUES (@id, @class_code, @student_name, @title, @code, @created_at)`,
  ).run(row);
  return row;
}

export function updateChallenge(
  rawCode: string,
  teacherKey: string,
  input: { title: string; goal: string; starter: string },
): PublicClassroom | undefined {
  const code = normalizeClassCode(rawCode);
  const existing = db.prepare('SELECT * FROM classrooms WHERE code = ?').get(code) as ClassroomRow | undefined;
  if (!existing || !sameKey(existing.id, teacherKey)) return undefined;
  const updated: ClassroomRow = {
    ...existing,
    challenge_title: input.title,
    challenge_goal: input.goal,
    challenge_starter: input.starter,
    updated_at: new Date().toISOString(),
  };
  db.prepare(
    `UPDATE classrooms
     SET challenge_title = @challenge_title, challenge_goal = @challenge_goal, challenge_starter = @challenge_starter, updated_at = @updated_at
     WHERE id = @id`,
  ).run(updated);
  return toPublic(updated, readSubmissions(code));
}

export function deleteSubmission(rawCode: string, teacherKey: string, submissionId: string): boolean {
  const code = normalizeClassCode(rawCode);
  const existing = db.prepare('SELECT * FROM classrooms WHERE code = ?').get(code) as ClassroomRow | undefined;
  if (!existing || !sameKey(existing.id, teacherKey)) return false;
  const res = db
    .prepare('DELETE FROM classroom_submissions WHERE id = ? AND class_code = ?')
    .run(submissionId, code);
  return res.changes > 0;
}
