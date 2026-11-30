import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { PublicClassroom, SubmissionRow } from '../../db/classrooms.js';
import { execute } from '../../logo/index.js';
import { Wordmark } from '../components/GioMark';
import { LanguageButton } from '../components/LanguageButton';
import { PrintIcon, CheckIcon, ShareIcon, TrashIcon, UsersIcon } from '../components/icons';
import { encodeQrMatrix } from '../classrooms/qr';
import type { Lang } from '../../i18n/types.js';

const EXTRA_CLASS_COPY: Record<Lang, { bigQr: string; smallQr: string; showcase: string }> = {
  en: { bigQr: 'Big QR', smallQr: 'Small QR', showcase: 'Showcase' },
  pcm: { bigQr: 'Big QR', smallQr: 'Small QR', showcase: 'Showcase' },
  fr: { bigQr: 'Grand QR', smallQr: 'Petit QR', showcase: 'Expo classe' },
  es: { bigQr: 'QR grande', smallQr: 'QR chico', showcase: 'Muestra' },
};
import {
  CLASS_COPY,
  CLASS_OPEN_KEY,
  createClassroomApi,
  deleteSubmissionApi,
  fetchClassroomApi,
  readClassrooms,
  rememberClass,
  setStudentName,
  submitDrawingApi,
  updateChallengeApi,
  writeClassrooms,
  type LocalClassrooms,
} from '../classrooms/state';
import { useLang, useT } from '../lang';

function readDraftForClass(): { title: string; code: string } {
  try {
    const raw = window.localStorage.getItem('gio.draft');
    if (!raw) return { title: '', code: '' };
    const d = JSON.parse(raw) as { title?: unknown; code?: unknown };
    return {
      title: typeof d.title === 'string' ? d.title : '',
      code: typeof d.code === 'string' ? d.code : '',
    };
  } catch {
    return { title: '', code: '' };
  }
}

function QrCodeSvg({ value, big }: { value: string; big: boolean }) {
  const matrix = useMemo(() => encodeQrMatrix(value), [value]);
  const n = matrix.length;
  return (
    <svg
      viewBox={`-2 -2 ${n + 4} ${n + 4}`}
      width={big ? 220 : 108}
      height={big ? 220 : 108}
      className="rounded-[12px] border border-line bg-white shrink-0"
      aria-hidden="true"
    >
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((on, c) => (on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#17261f" /> : null)),
      )}
    </svg>
  );
}

/** Miniature vector preview of a submitted Logo program using SVG Y-flipped coordinates. */
function DrawingThumb({ code }: { code: string }) {
  const art = useMemo(() => {
    const res = execute(code);
    if (!res.ok) return { bg: '#ffffff', lines: [], dots: [] };
    let bg = '#ffffff';
    const lines: { x1: number; y1: number; x2: number; y2: number; color: string; size: number }[] = [];
    const dots: { x: number; y: number; r: number; color: string }[] = [];
    for (const e of res.result.events) {
      if (e.type === 'clear') {
        lines.length = 0;
        dots.length = 0;
      } else if (e.type === 'background') {
        bg = e.color;
      } else if (e.type === 'line') {
        lines.push({ x1: e.x1, y1: -e.y1, x2: e.x2, y2: -e.y2, color: e.color, size: e.size });
      } else if (e.type === 'dot') {
        dots.push({ x: e.x, y: -e.y, r: e.r, color: e.color });
      }
    }
    return { bg, lines, dots };
  }, [code]);

  return (
    <svg viewBox="-160 -160 320 320" width="100%" className="aspect-square rounded-[16px] border border-line block" style={{ background: art.bg }} aria-hidden="true">
      {art.lines.map((l, i) => (
        <line key={i} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} stroke={l.color} strokeWidth={Math.max(2, l.size)} strokeLinecap="round" />
      ))}
      {art.dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={Math.max(2, d.r)} fill={d.color} />
      ))}
    </svg>
  );
}

/**
 * Classrooms: account-free class codes, active teacher challenges, private student gallery,
 * and teacher dashboard stored in SQLite (`classrooms` & `classroom_submissions`) with recent
 * codes/teacher keys remembered locally in `gio.classrooms`.
 */
export default function Classrooms() {
  const t = useT();
  const { lang } = useLang();
  const copy = CLASS_COPY[lang] ?? CLASS_COPY.en;
  const extraCopy = EXTRA_CLASS_COPY[lang] ?? EXTRA_CLASS_COPY.en;
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [localStore, setLocalStore] = useState<LocalClassrooms>(() => readClassrooms());
  const [classroom, setClassroom] = useState<PublicClassroom | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);

  const [joinCode, setJoinCode] = useState(() => (params.get('code') ?? '').toUpperCase());
  const [newName, setNewName] = useState('');

  const draft = useMemo(() => readDraftForClass(), []);
  const [student, setStudent] = useState(() => localStore.studentName);
  const [drawTitle, setDrawTitle] = useState(() => draft.title);
  const [drawCode, setDrawCode] = useState(() => draft.code);

  const [unlockInput, setUnlockInput] = useState('');
  const [chTitle, setChTitle] = useState('');
  const [chGoal, setChGoal] = useState('');
  const [chStarter, setChStarter] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [bigQr, setBigQr] = useState(false);

  const teacherKey = classroom ? localStore.teacherKeys[classroom.code] : undefined;

  const persistLocal = (next: LocalClassrooms) => {
    setLocalStore(next);
    writeClassrooms(next);
  };

  const syncChallengeFields = (c: PublicClassroom) => {
    setChTitle(c.challenge?.title ?? '');
    setChGoal(c.challenge?.goal ?? '');
    setChStarter(c.challenge?.starter ?? '');
  };

  const openClassroom = async (rawCode: string) => {
    const clean = rawCode.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    if (clean.length !== 6) return;
    setBusy(true);
    setStatus(null);
    const res = await fetchClassroomApi(clean);
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: 'error', text: res.error === 'offline' ? copy.offlineMsg : res.error });
      return;
    }
    setClassroom(res.data);
    syncChallengeFields(res.data);
    persistLocal(rememberClass(localStore, res.data.code, res.data.name));
    setParams({ code: res.data.code }, { replace: true });
  };

  useEffect(() => {
    const initial = (params.get('code') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (initial.length === 6) {
      void openClassroom(initial);
    }
    // Only auto-open query code once on mount.
  }, []);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || busy) return;
    setBusy(true);
    setStatus(null);
    const res = await createClassroomApi(newName.trim());
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: 'error', text: res.error === 'offline' ? copy.offlineMsg : res.error });
      return;
    }
    const { teacherKey: key, ...pub } = res.data;
    setNewName('');
    setClassroom(pub);
    syncChallengeFields(pub);
    persistLocal(rememberClass(localStore, pub.code, pub.name, key));
    setParams({ code: pub.code }, { replace: true });
  };

  const onSubmitDrawing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classroom || busy) return;
    setBusy(true);
    setStatus(null);
    const res = await submitDrawingApi(classroom.code, {
      studentName: student.trim(),
      title: drawTitle.trim(),
      code: drawCode,
    });
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: 'error', text: res.error === 'offline' ? copy.offlineMsg : res.error });
      return;
    }
    persistLocal(setStudentName(localStore, student.trim()));
    const fresh = await fetchClassroomApi(classroom.code);
    if (fresh.ok) setClassroom(fresh.data);
    else setClassroom({ ...classroom, submissions: [res.data, ...classroom.submissions] });
    setStatus({ kind: 'ok', text: copy.submitted });
  };

  const onSaveChallenge = async (clear = false) => {
    if (!classroom || !teacherKey || busy) return;
    setBusy(true);
    setStatus(null);
    const payload = clear
      ? { title: '', goal: '', starter: '' }
      : { title: chTitle.trim(), goal: chGoal.trim(), starter: chStarter };
    const res = await updateChallengeApi(classroom.code, teacherKey, payload);
    setBusy(false);
    if (!res.ok) {
      setStatus({ kind: 'error', text: res.error === 'offline' ? copy.offlineMsg : res.error });
      return;
    }
    setClassroom(res.data);
    syncChallengeFields(res.data);
  };

  const onRemoveSubmission = async (sub: SubmissionRow) => {
    if (!classroom || !teacherKey || busy) return;
    setBusy(true);
    const res = await deleteSubmissionApi(classroom.code, teacherKey, sub.id);
    setBusy(false);
    if (res.ok) {
      const fresh = await fetchClassroomApi(classroom.code);
      if (fresh.ok) setClassroom(fresh.data);
    }
  };

  const openInStudio = (title: string, code: string, prompt?: string) => {
    try {
      window.sessionStorage.setItem(CLASS_OPEN_KEY, JSON.stringify({ title, code, prompt }));
    } catch {
      // Fall through directly to Studio even if sessionStorage is unavailable.
    }
    navigate('/');
  };

  const copyText = async (tag: string, value: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedKey(tag);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <div className="safe-page h-full overflow-y-auto flex items-start justify-center [--page-pad:12px] sm:[--page-pad:24px]">
      <main className="w-full max-w-[1360px] min-w-0 flex flex-col gap-5 break-words">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Wordmark />
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <LanguageButton className="btn btn-quiet min-h-[48px]" />
            <Link to="/" className="btn btn-primary min-h-[48px] max-sm:flex-1">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </div>

        <section className="panel p-5 sm:p-8 flex flex-col gap-4" aria-labelledby="classrooms-title">
          <div className="flex items-start gap-3 min-w-0">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[16px] bg-[#e0f2fe] text-[#0369a1]" aria-hidden="true">
              <UsersIcon size={26} />
            </span>
            <div className="min-w-0 flex flex-col gap-1">
              <span className="eyebrow">{copy.eyebrow}</span>
              <h1 id="classrooms-title" className="m-0 text-[28px] sm:text-[32px] font-black leading-tight text-ink">
                {copy.title}
              </h1>
              <p className="m-0 text-[16px] font-semibold text-ink-2">{copy.intro}</p>
            </div>
          </div>

          {status && (
            <p className={`m-0 rounded-[16px] px-4 py-3 text-[15px] font-bold ${status.kind === 'error' ? 'bg-[#fee2e2] text-[#991b1b]' : 'bg-[#e1f7ec] text-[#08603e]'}`}>
              {status.text}
            </p>
          )}
        </section>

        {!classroom ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void openClassroom(joinCode);
                }}
                className="panel p-5 sm:p-6 flex flex-col gap-3"
              >
                <h2 className="m-0 text-[21px] font-black text-ink">{copy.joinTitle}</h2>
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                  placeholder={copy.codePh}
                  aria-label={copy.codePh}
                  maxLength={6}
                  className="min-h-[48px] rounded-full border border-line bg-white px-4 font-mono text-[18px] font-black tracking-widest text-ink uppercase outline-none focus:border-[#12a36b]"
                />
                <button type="submit" disabled={busy || joinCode.length !== 6} className="btn btn-primary min-h-[48px]">
                  {copy.joinBtn}
                </button>
              </form>

              <form onSubmit={(e) => void onCreate(e)} className="panel p-5 sm:p-6 flex flex-col gap-3">
                <h2 className="m-0 text-[21px] font-black text-ink">{copy.createTitle}</h2>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={copy.namePh}
                  aria-label={copy.namePh}
                  maxLength={60}
                  className="min-h-[48px] rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
                />
                <button type="submit" disabled={busy || !newName.trim()} className="btn btn-quiet min-h-[48px]">
                  {copy.createBtn}
                </button>
              </form>
            </div>

            {localStore.recent.length > 0 && (
              <section className="panel p-5 flex flex-col gap-3">
                <h2 className="m-0 text-[18px] font-black text-ink">{copy.recentTitle}</h2>
                <div className="flex flex-wrap gap-2">
                  {localStore.recent.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className="btn btn-quiet min-h-[48px]"
                      onClick={() => void openClassroom(c.code)}
                    >
                      <span className="font-mono font-black">{c.code}</span>
                      <span>{c.name}</span>
                      {localStore.teacherKeys[c.code] && (
                        <span className="rounded-full bg-[#fff4cc] px-2 py-0.5 text-[14px] font-black text-[#5a3b00]">
                          {copy.teacherBadge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <section className="panel p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 min-w-0">
                <QrCodeSvg
                  value={
                    typeof window === 'undefined'
                      ? `https://giogame.fun/classrooms?code=${classroom.code}`
                      : `${window.location.origin}/classrooms?code=${classroom.code}`
                  }
                  big={bigQr}
                />
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="eyebrow">{copy.classCode}</span>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="m-0 text-[24px] font-black text-ink">{classroom.name}</h2>
                    <span className="rounded-full bg-[#e0f2fe] px-4 py-1 font-mono text-[18px] font-black tracking-widest text-[#0369a1]">
                      {classroom.code}
                    </span>
                  </div>
                </div>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-pressed={bigQr}
                  className="btn btn-quiet min-h-[48px]"
                  onClick={() => setBigQr((v) => !v)}
                >
                  {bigQr ? extraCopy.smallQr : extraCopy.bigQr}
                </button>
                <button type="button" className="btn btn-quiet min-h-[48px]" onClick={() => window.print()}>
                  <PrintIcon size={18} />
                  <span>{extraCopy.showcase}</span>
                </button>
                <button type="button" className="btn btn-quiet min-h-[48px]" onClick={() => void copyText('code', classroom.code)}>
                  {copiedKey === 'code' ? copy.copied : copy.copyCode}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet min-h-[48px]"
                  onClick={() => void copyText('link', `${window.location.origin}/classrooms?code=${classroom.code}`)}
                >
                  <ShareIcon size={18} /> {copiedKey === 'link' ? copy.copied : copy.copyLink}
                </button>
                <button type="button" className="btn btn-quiet min-h-[48px]" onClick={() => void openClassroom(classroom.code)}>
                  {copy.refresh}
                </button>
                <button
                  type="button"
                  className="btn btn-quiet min-h-[48px]"
                  onClick={() => {
                    setClassroom(null);
                    setParams({}, { replace: true });
                  }}
                >
                  {copy.switchClass}
                </button>
              </div>
            </section>

            {classroom.challenge && (
              <section className="panel p-5 sm:p-6 bg-[#fff4cc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="eyebrow text-[#5a3b00]">{copy.challengeBadge}</span>
                  <h3 className="m-0 text-[20px] font-black text-ink">{classroom.challenge.title || copy.challengeBadge}</h3>
                  {classroom.challenge.goal && <p className="m-0 text-[16px] font-bold text-ink-2">{classroom.challenge.goal}</p>}
                </div>
                <button
                  type="button"
                  className="btn btn-primary min-h-[48px] shrink-0 max-sm:w-full"
                  onClick={() =>
                    openInStudio(
                      classroom.challenge?.title || classroom.name,
                      classroom.challenge?.starter || '',
                      classroom.challenge?.goal || undefined,
                    )
                  }
                >
                  {copy.openChallenge}
                </button>
              </section>
            )}

            <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
              <form onSubmit={(e) => void onSubmitDrawing(e)} className="panel p-5 sm:p-6 flex flex-col gap-3 min-w-0">
                <h3 className="m-0 text-[20px] font-black text-ink">{copy.submitTitle}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={student}
                    onChange={(e) => setStudent(e.target.value)}
                    placeholder={copy.studentPh}
                    aria-label={copy.studentPh}
                    maxLength={30}
                    className="min-h-[48px] min-w-0 rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
                  />
                  <input
                    type="text"
                    value={drawTitle}
                    onChange={(e) => setDrawTitle(e.target.value)}
                    placeholder={copy.drawingTitlePh}
                    aria-label={copy.drawingTitlePh}
                    maxLength={80}
                    className="min-h-[48px] min-w-0 rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
                  />
                </div>
                <textarea
                  value={drawCode}
                  onChange={(e) => setDrawCode(e.target.value)}
                  placeholder={copy.codePh2}
                  aria-label={copy.codePh2}
                  rows={3}
                  className="min-w-0 rounded-[18px] border border-line bg-white p-3.5 font-mono text-[15px] font-bold text-ink outline-none focus:border-[#12a36b]"
                />
                <button
                  type="submit"
                  disabled={busy || !student.trim() || !drawTitle.trim() || !drawCode.trim()}
                  className="btn btn-primary min-h-[48px]"
                >
                  <CheckIcon size={18} /> {copy.submitBtn}
                </button>
              </form>

              {teacherKey ? (
                <section className="panel p-5 sm:p-6 flex flex-col gap-3 min-w-0">
                  <h3 className="m-0 text-[20px] font-black text-ink">{copy.dashTitle}</h3>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-[16px] bg-paper-3 p-3 flex flex-col">
                      <span className="text-[22px] font-black tabular-nums text-ink">{classroom.submissions.length}</span>
                      <span className="text-[14px] font-bold text-ink-2">{copy.subsLabel}</span>
                    </div>
                    <div className="rounded-[16px] bg-paper-3 p-3 flex flex-col">
                      <span className="text-[22px] font-black tabular-nums text-ink">{classroom.studentCount}</span>
                      <span className="text-[14px] font-bold text-ink-2">{copy.studentsLabel}</span>
                    </div>
                    <div className="rounded-[16px] bg-paper-3 p-3 flex flex-col">
                      <span className="text-[18px] font-black text-ink">{classroom.challenge ? copy.yes : copy.none}</span>
                      <span className="text-[14px] font-bold text-ink-2">{copy.hasChallengeLabel}</span>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={chTitle}
                    onChange={(e) => setChTitle(e.target.value)}
                    placeholder={copy.chTitlePh}
                    aria-label={copy.chTitlePh}
                    maxLength={80}
                    className="min-h-[48px] rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
                  />
                  <input
                    type="text"
                    value={chGoal}
                    onChange={(e) => setChGoal(e.target.value)}
                    placeholder={copy.chGoalPh}
                    aria-label={copy.chGoalPh}
                    maxLength={240}
                    className="min-h-[48px] rounded-full border border-line bg-white px-4 text-[16px] font-bold text-ink outline-none focus:border-[#12a36b]"
                  />
                  <textarea
                    value={chStarter}
                    onChange={(e) => setChStarter(e.target.value)}
                    placeholder={copy.chStarterPh}
                    aria-label={copy.chStarterPh}
                    rows={2}
                    className="rounded-[18px] border border-line bg-white p-3 font-mono text-[14px] font-bold text-ink outline-none focus:border-[#12a36b]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {[
                      { label: t('mode.mathland'), title: 'Triangle Angles', goal: 'Draw an equilateral triangle turning 120 degrees.', starter: 'REPEAT 3 [FD 100 RT 120]' },
                      { label: t('mode.stories'), title: 'Market Bridge', goal: 'Draw a wide sturdy bridge across the stream.', starter: 'SETPENCOLOR "orange\nRT 90 FD 120' },
                      { label: t('mode.seasonal'), title: 'Festive Star', goal: 'Draw a 5-point festive star in bright yellow.', starter: 'SETPENCOLOR "yellow\nREPEAT 5 [FD 110 RT 144]' },
                    ].map((preset) => (
                      <button
                        key={preset.title}
                        type="button"
                        className="btn btn-ghost min-h-[48px]"
                        onClick={() => {
                          setChTitle(preset.title);
                          setChGoal(preset.goal);
                          setChStarter(preset.starter);
                        }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} className="btn btn-primary min-h-[48px] flex-1" onClick={() => void onSaveChallenge(false)}>
                      {copy.saveChallenge}
                    </button>
                    {classroom.challenge && (
                      <button type="button" disabled={busy} className="btn btn-quiet min-h-[48px]" onClick={() => void onSaveChallenge(true)}>
                        {copy.clearChallenge}
                      </button>
                    )}
                  </div>
                  <p className="m-0 text-[14px] font-semibold text-ink-3">
                    {copy.teacherKeyHint} <code className="select-all font-mono font-bold text-ink">{teacherKey}</code>
                  </p>
                </section>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!unlockInput.trim()) return;
                    persistLocal(rememberClass(localStore, classroom.code, classroom.name, unlockInput.trim()));
                    setUnlockInput('');
                  }}
                  className="panel p-5 sm:p-6 flex flex-col gap-3 min-w-0"
                >
                  <h3 className="m-0 text-[20px] font-black text-ink">{copy.unlockTitle}</h3>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={unlockInput}
                      onChange={(e) => setUnlockInput(e.target.value)}
                      placeholder={copy.unlockPh}
                      aria-label={copy.unlockPh}
                      className="min-h-[48px] min-w-0 flex-1 rounded-full border border-line bg-white px-4 font-mono text-[15px] font-bold text-ink outline-none focus:border-[#12a36b]"
                    />
                    <button type="submit" className="btn btn-quiet min-h-[48px]">
                      {copy.unlockBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <section className="flex flex-col gap-3">
              <h3 className="m-0 text-[22px] font-black text-ink">{copy.galleryTitle}</h3>
              {classroom.submissions.length === 0 ? (
                <p className="panel m-0 p-6 text-[16px] font-semibold text-ink-2">{copy.emptyGallery}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {classroom.submissions.map((sub) => (
                    <article key={sub.id} className="panel p-4 flex flex-col gap-3 min-w-0">
                      <DrawingThumb code={sub.code} />
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-[18px] font-black text-ink truncate">{sub.title}</span>
                        <span className="text-[14px] font-bold text-ink-2">
                          {copy.byStudent} {sub.student_name}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-quiet min-h-[48px] flex-1"
                          onClick={() => openInStudio(sub.title, sub.code)}
                        >
                          {copy.openStudio}
                        </button>
                        {teacherKey && (
                          <button
                            type="button"
                            className="btn btn-quiet min-h-[48px]"
                            aria-label={`${copy.removeBtn} ${sub.title}`}
                            onClick={() => void onRemoveSubmission(sub)}
                          >
                            <TrashIcon size={18} />
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-3 px-1 pb-6 text-[14px] font-semibold text-ink-3">
          <span>{copy.footer}</span>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/mathland" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.mathland')}
            </Link>
            <Link to="/stories" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.stories')}
            </Link>
            <Link to="/seasonal" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.seasonal')}
            </Link>
            <Link to="/parents" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('mode.parents')}
            </Link>
            <Link to="/privacy" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('studio.privacy')}
            </Link>
            <Link to="/" className="inline-flex min-h-[48px] items-center px-2 underline underline-offset-4 font-extrabold text-ink-2">
              {t('btn.backToDrawing')}
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
