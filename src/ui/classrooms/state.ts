import type { Lang } from '../../i18n/types.js';
import type { PublicClassroom, SubmissionRow } from '../../db/classrooms.js';

export const CLASSROOMS_KEY = 'gio.classrooms';
export const CLASS_OPEN_KEY = 'gio.classOpen';

export interface LocalClassrooms {
  v: 1;
  recent: { code: string; name: string }[];
  studentName: string;
  teacherKeys: Record<string, string>;
}

export interface ClassOpenPayload {
  title: string;
  code: string;
  prompt?: string;
}

export function emptyClassrooms(): LocalClassrooms {
  return { v: 1, recent: [], studentName: '', teacherKeys: {} };
}

export function parseClassrooms(raw: string | null): LocalClassrooms {
  if (!raw) return emptyClassrooms();
  try {
    const o = JSON.parse(raw) as Partial<LocalClassrooms>;
    if (o?.v !== 1) return emptyClassrooms();
    const recent = Array.isArray(o.recent)
      ? o.recent
          .filter((x): x is { code: string; name: string } => Boolean(x && typeof x.code === 'string' && typeof x.name === 'string'))
          .slice(0, 8)
      : [];
    const teacherKeys: Record<string, string> = {};
    if (o.teacherKeys && typeof o.teacherKeys === 'object') {
      for (const [k, v] of Object.entries(o.teacherKeys)) {
        if (typeof v === 'string' && /^[A-Z0-9]{6}$/.test(k)) teacherKeys[k] = v;
      }
    }
    return {
      v: 1,
      recent,
      studentName: typeof o.studentName === 'string' ? o.studentName.slice(0, 30) : '',
      teacherKeys,
    };
  } catch {
    return emptyClassrooms();
  }
}

export function rememberClass(
  store: LocalClassrooms,
  code: string,
  name: string,
  teacherKey?: string,
): LocalClassrooms {
  const recent = [{ code, name }, ...store.recent.filter((c) => c.code !== code)].slice(0, 8);
  const teacherKeys = teacherKey ? { ...store.teacherKeys, [code]: teacherKey } : store.teacherKeys;
  return { ...store, recent, teacherKeys };
}

export function setStudentName(store: LocalClassrooms, studentName: string): LocalClassrooms {
  return { ...store, studentName: studentName.slice(0, 30) };
}

export function readClassrooms(): LocalClassrooms {
  try {
    return parseClassrooms(window.localStorage.getItem(CLASSROOMS_KEY));
  } catch {
    return emptyClassrooms();
  }
}

export function writeClassrooms(store: LocalClassrooms): void {
  try {
    window.localStorage.setItem(CLASSROOMS_KEY, JSON.stringify(store));
  } catch {
    // Ignore full/blocked storage cleanly.
  }
}

export type ApiRes<T> = { ok: true; data: T } | { ok: false; error: string };

async function call<T>(url: string, init?: RequestInit): Promise<ApiRes<T>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'offline' };
  }
  try {
    const res = await fetch(url, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
    const json = (await res.json()) as { success?: boolean; data?: T; error?: string };
    if (!res.ok || !json.success || json.data === undefined) {
      return { ok: false, error: typeof json.error === 'string' ? json.error : `Request failed (${res.status})` };
    }
    return { ok: true, data: json.data };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

export const createClassroomApi = (name: string) =>
  call<PublicClassroom & { teacherKey: string }>('/api/classrooms', { method: 'POST', body: JSON.stringify({ name }) });

export const fetchClassroomApi = (code: string) =>
  call<PublicClassroom>(`/api/classrooms/${encodeURIComponent(code.trim().toUpperCase())}`);

export const submitDrawingApi = (code: string, body: { studentName: string; title: string; code: string }) =>
  call<SubmissionRow>(`/api/classrooms/${encodeURIComponent(code)}/submissions`, { method: 'POST', body: JSON.stringify(body) });

export const updateChallengeApi = (code: string, teacherKey: string, body: { title: string; goal: string; starter: string }) =>
  call<PublicClassroom>(`/api/classrooms/${encodeURIComponent(code)}/challenge`, {
    method: 'PUT',
    headers: { 'X-Teacher-Key': teacherKey },
    body: JSON.stringify(body),
  });

export const deleteSubmissionApi = (code: string, teacherKey: string, id: string) =>
  call<{ deleted: boolean }>(`/api/classrooms/${encodeURIComponent(code)}/submissions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'X-Teacher-Key': teacherKey },
  });

export interface ClassCopy {
  eyebrow: string;
  title: string;
  intro: string;
  joinTitle: string;
  codePh: string;
  joinBtn: string;
  createTitle: string;
  namePh: string;
  createBtn: string;
  recentTitle: string;
  teacherBadge: string;
  classCode: string;
  copyCode: string;
  copyLink: string;
  copied: string;
  refresh: string;
  switchClass: string;
  challengeBadge: string;
  openChallenge: string;
  submitTitle: string;
  studentPh: string;
  drawingTitlePh: string;
  codePh2: string;
  submitBtn: string;
  submitted: string;
  dashTitle: string;
  subsLabel: string;
  studentsLabel: string;
  hasChallengeLabel: string;
  yes: string;
  none: string;
  chTitlePh: string;
  chGoalPh: string;
  chStarterPh: string;
  saveChallenge: string;
  clearChallenge: string;
  teacherKeyHint: string;
  unlockTitle: string;
  unlockPh: string;
  unlockBtn: string;
  galleryTitle: string;
  emptyGallery: string;
  byStudent: string;
  openStudio: string;
  removeBtn: string;
  offlineMsg: string;
  footer: string;
}

export const CLASS_COPY: Record<Lang, ClassCopy> = {
  en: {
    eyebrow: 'Classrooms · Zero accounts',
    title: 'Classrooms & teacher dashboard',
    intro: 'Join with a 6-letter class code, share turtle drawings in a private gallery, and set coding challenges.',
    joinTitle: 'Join a classroom',
    codePh: '6-letter code (e.g. K7M2XP)',
    joinBtn: 'Join class',
    createTitle: 'Create a classroom',
    namePh: 'Class name (e.g. Year 4 Turtles)',
    createBtn: 'Create class',
    recentTitle: 'Your recent classes',
    teacherBadge: 'Teacher',
    classCode: 'Class code',
    copyCode: 'Copy code',
    copyLink: 'Copy link',
    copied: 'Copied!',
    refresh: 'Refresh',
    switchClass: 'Switch class',
    challengeBadge: 'Class challenge',
    openChallenge: 'Open challenge in Studio',
    submitTitle: 'Share a drawing to class gallery',
    studentPh: 'First name or nickname',
    drawingTitlePh: 'Drawing name',
    codePh2: 'Logo code (e.g. REPEAT 4 [FD 80 RT 90])',
    submitBtn: 'Submit drawing',
    submitted: 'Shared to the class gallery!',
    dashTitle: 'Teacher dashboard',
    subsLabel: 'Drawings',
    studentsLabel: 'Coders',
    hasChallengeLabel: 'Challenge',
    yes: 'Active',
    none: 'None',
    chTitlePh: 'Challenge title',
    chGoalPh: 'What should the class draw?',
    chStarterPh: 'Optional starter Logo code',
    saveChallenge: 'Save challenge',
    clearChallenge: 'Clear',
    teacherKeyHint: 'Save this teacher key on your device to keep managing this class:',
    unlockTitle: 'Teacher tools',
    unlockPh: 'Paste secret teacher key…',
    unlockBtn: 'Unlock',
    galleryTitle: 'Class gallery',
    emptyGallery: 'No drawings yet — submit the first turtle picture above!',
    byStudent: 'by',
    openStudio: 'Open in Studio',
    removeBtn: 'Remove',
    offlineMsg: 'Classrooms need the internet to sync class codes and gallery drawings.',
    footer: 'Students never create accounts or passwords — just a class code and a first name.',
  },
  pcm: {
    eyebrow: 'Classrooms · No account',
    title: 'Classrooms & teacher dashboard',
    intro: 'Enter with 6-letter class code, post turtle pictures for private gallery, and set class challenge.',
    joinTitle: 'Join classroom',
    codePh: '6-letter code (like K7M2XP)',
    joinBtn: 'Join class',
    createTitle: 'Create classroom',
    namePh: 'Class name (like Primary 4 Turtles)',
    createBtn: 'Create class',
    recentTitle: 'Your recent classes',
    teacherBadge: 'Teacher',
    classCode: 'Class code',
    copyCode: 'Copy code',
    copyLink: 'Copy link',
    copied: 'Copied!',
    refresh: 'Refresh',
    switchClass: 'Change class',
    challengeBadge: 'Class challenge',
    openChallenge: 'Open challenge for Studio',
    submitTitle: 'Send drawing go class gallery',
    studentPh: 'First name or nickname',
    drawingTitlePh: 'Drawing name',
    codePh2: 'Logo code (like REPEAT 4 [FD 80 RT 90])',
    submitBtn: 'Submit drawing',
    submitted: 'Don reach class gallery!',
    dashTitle: 'Teacher dashboard',
    subsLabel: 'Drawings',
    studentsLabel: 'Coders',
    hasChallengeLabel: 'Challenge',
    yes: 'Dey active',
    none: 'None',
    chTitlePh: 'Challenge title',
    chGoalPh: 'Wetin class suppose draw?',
    chStarterPh: 'Starter Logo code (optional)',
    saveChallenge: 'Save challenge',
    clearChallenge: 'Clear',
    teacherKeyHint: 'Keep dis teacher key well make you fit control dis class:',
    unlockTitle: 'Teacher tools',
    unlockPh: 'Paste teacher key…',
    unlockBtn: 'Unlock',
    galleryTitle: 'Class gallery',
    emptyGallery: 'No drawing yet — send first picture for up!',
    byStudent: 'by',
    openStudio: 'Open for Studio',
    removeBtn: 'Commot am',
    offlineMsg: 'Classrooms need internet to sync class codes and gallery drawings.',
    footer: 'Students no need account or password — just class code and nickname.',
  },
  fr: {
    eyebrow: 'Classes · Sans compte',
    title: 'Classes & tableau enseignant',
    intro: 'Rejoins une classe avec un code à 6 caractères, partage tes dessins et relève les défis de la classe.',
    joinTitle: 'Rejoindre une classe',
    codePh: 'Code à 6 lettres (ex. K7M2XP)',
    joinBtn: 'Rejoindre',
    createTitle: 'Créer une classe',
    namePh: 'Nom de la classe (ex. CE2 Tortues)',
    createBtn: 'Créer',
    recentTitle: 'Classes récentes',
    teacherBadge: 'Enseignant',
    classCode: 'Code de la classe',
    copyCode: 'Copier code',
    copyLink: 'Copier lien',
    copied: 'Copié !',
    refresh: 'Actualiser',
    switchClass: 'Changer de classe',
    challengeBadge: 'Défi de la classe',
    openChallenge: 'Ouvrir au studio',
    submitTitle: 'Partager un dessin dans la galerie',
    studentPh: 'Prénom ou surnom',
    drawingTitlePh: 'Nom du dessin',
    codePh2: 'Code Logo (ex. REPEAT 4 [FD 80 RT 90])',
    submitBtn: 'Envoyer',
    submitted: 'Partagé dans la galerie !',
    dashTitle: 'Tableau enseignant',
    subsLabel: 'Dessins',
    studentsLabel: 'Élèves',
    hasChallengeLabel: 'Défi',
    yes: 'Actif',
    none: 'Aucun',
    chTitlePh: 'Titre du défi',
    chGoalPh: 'Que doit dessiner la classe ?',
    chStarterPh: 'Code de départ (optionnel)',
    saveChallenge: 'Enregistrer',
    clearChallenge: 'Effacer',
    teacherKeyHint: 'Garde cette clé enseignant pour gérer la classe :',
    unlockTitle: 'Outils enseignant',
    unlockPh: 'Coller la clé enseignant…',
    unlockBtn: 'Déverrouiller',
    galleryTitle: 'Galerie de la classe',
    emptyGallery: 'Aucun dessin pour l’instant — envoie le premier ci-dessus !',
    byStudent: 'par',
    openStudio: 'Ouvrir au studio',
    removeBtn: 'Retirer',
    offlineMsg: 'Les classes ont besoin d’Internet pour synchroniser la galerie.',
    footer: 'Aucun compte élève requis — uniquement un code de classe et un prénom.',
  },
  es: {
    eyebrow: 'Aulas · Sin cuentas',
    title: 'Aulas y panel docente',
    intro: 'Únete con un código de 6 letras, comparte dibujos en la galería privada y fija retos de clase.',
    joinTitle: 'Unirse a un aula',
    codePh: 'Código de 6 letras (ej. K7M2XP)',
    joinBtn: 'Unirse',
    createTitle: 'Crear un aula',
    namePh: 'Nombre de la clase (ej. 4.º Tortugas)',
    createBtn: 'Crear',
    recentTitle: 'Aulas recientes',
    teacherBadge: 'Docente',
    classCode: 'Código de clase',
    copyCode: 'Copiar código',
    copyLink: 'Copiar enlace',
    copied: '¡Copiado!',
    refresh: 'Actualizar',
    switchClass: 'Cambiar aula',
    challengeBadge: 'Reto de la clase',
    openChallenge: 'Abrir en el estudio',
    submitTitle: 'Enviar dibujo a la galería',
    studentPh: 'Nombre o apodo',
    drawingTitlePh: 'Título del dibujo',
    codePh2: 'Código Logo (ej. REPEAT 4 [FD 80 RT 90])',
    submitBtn: 'Enviar',
    submitted: '¡Compartido en la galería!',
    dashTitle: 'Panel docente',
    subsLabel: 'Dibujos',
    studentsLabel: 'Estudiantes',
    hasChallengeLabel: 'Reto',
    yes: 'Activo',
    none: 'Ninguno',
    chTitlePh: 'Título del reto',
    chGoalPh: '¿Qué debe dibujar la clase?',
    chStarterPh: 'Código inicial opcional',
    saveChallenge: 'Guardar reto',
    clearChallenge: 'Quitar',
    teacherKeyHint: 'Guarda esta clave docente para gestionar esta aula:',
    unlockTitle: 'Herramientas docentes',
    unlockPh: 'Pegar clave docente…',
    unlockBtn: 'Abrir',
    galleryTitle: 'Galería del aula',
    emptyGallery: 'Aún no hay dibujos — ¡envía el primero arriba!',
    byStudent: 'por',
    openStudio: 'Abrir en estudio',
    removeBtn: 'Quitar',
    offlineMsg: 'Las aulas necesitan conexión para sincronizar códigos y galería.',
    footer: 'Los estudiantes no necesitan cuentas ni contraseñas, solo un código.',
  },
};
