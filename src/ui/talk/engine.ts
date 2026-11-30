import { check, localizeSource, type Program, type Stmt } from '../../logo/index.js';
import type { Lang } from '../../i18n/types.js';
import type { GioMood } from '../gio/mood';
import type { AgeMode } from '../mode';

export interface TalkContext {
  code: string;
  mode: AgeMode;
  lang: Lang;
  quest?: { title: string; goal: string; hint: string } | null;
  hintStep: number;
  online: boolean;
}

export type TalkAction =
  | { kind: 'none' }
  | { kind: 'append'; logo: string }
  | { kind: 'replace'; logo: string }
  | { kind: 'run' }
  | { kind: 'clear' }
  | { kind: 'undo' }
  | { kind: 'ask-ai'; prompt: string };

export interface TalkTurn {
  reply: string;
  mood: GioMood;
  action: TalkAction;
  nextHintStep: number;
  followUps: readonly string[];
}

export interface CodeAnalysis {
  empty: boolean;
  valid: boolean;
  errorMessage?: string;
  errorLine?: number;
  hasRepeat: boolean;
  hasNestedRepeat: boolean;
  hasTo: boolean;
  hasIf: boolean;
  hasWhen: boolean;
  hasCircle: boolean;
  hasFill: boolean;
  hasColor: boolean;
  hasPlay: boolean;
  commandCount: number;
}

const FOLD = (s: string) =>
  s
    .replace(/’/g, "'")
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function inspectStmts(stmts: readonly Stmt[], inRepeat: boolean, acc: CodeAnalysis): void {
  for (const s of stmts) {
    acc.commandCount++;
    if (s.kind === 'repeat') {
      acc.hasRepeat = true;
      if (inRepeat) acc.hasNestedRepeat = true;
      inspectStmts(s.body, true, acc);
    } else if (s.kind === 'if') {
      acc.hasIf = true;
      inspectStmts(s.then, inRepeat, acc);
      if (s.otherwise) inspectStmts(s.otherwise, inRepeat, acc);
    } else if (s.kind === 'when') {
      acc.hasWhen = true;
      inspectStmts(s.body, inRepeat, acc);
    } else if (s.kind === 'command') {
      if (s.name === 'CIRCLE' || s.name === 'ARC') acc.hasCircle = true;
      if (s.name === 'FILL') acc.hasFill = true;
      if (s.name === 'SETPENCOLOR' || s.name === 'SETBG') acc.hasColor = true;
      if (s.name === 'PLAY') acc.hasPlay = true;
    }
  }
}

export function analyzeCode(code: string): CodeAnalysis {
  const acc: CodeAnalysis = {
    empty: !code.trim(),
    valid: true,
    hasRepeat: false,
    hasNestedRepeat: false,
    hasTo: false,
    hasIf: false,
    hasWhen: false,
    hasCircle: false,
    hasFill: false,
    hasColor: false,
    hasPlay: false,
    commandCount: 0,
  };
  if (acc.empty) return acc;
  const parsed = check(code);
  if (!parsed.ok) {
    acc.valid = false;
    acc.errorMessage = parsed.problem.message;
    acc.errorLine = parsed.problem.line;
    return acc;
  }
  const prog: Program = parsed.program;
  acc.hasTo = prog.procedures.size > 0;
  for (const proc of prog.procedures.values()) {
    inspectStmts(proc.body, false, acc);
  }
  inspectStmts(prog.main, false, acc);
  return acc;
}

const FOLLOW_UPS: Record<Lang, readonly string[]> = {
  en: ['Draw a star', 'Forward 60', 'Praise my code', "I'm stuck"],
  pcm: ['Draw star', 'Forward 60', 'Check my code', 'Abeg help me'],
  fr: ['Dessine une étoile', 'Avance 60', 'Regarde mon code', 'Aide-moi'],
  es: ['Dibuja una estrella', 'Avanza 60', 'Mira mi código', 'Estoy atascado'],
};

const PRAISE_LINES: Record<
  Lang,
  {
    empty: string;
    bug: (line: number, msg: string) => string;
    nested: string;
    to: string;
    ifCmd: string;
    whenCmd: string;
    repeat: string;
    fill: string;
    circle: string;
    play: string;
    color: string;
    basic: (n: number) => string;
  }
> = {
  en: {
    empty: 'Your canvas is ready! Tell me a shape or move and we will draw it together.',
    bug: (line, msg) => `Let's look at line ${line} together: ${msg}. Want a quick clue?`,
    nested: 'Whoa, a REPEAT inside a REPEAT! Nested loops make awesome patterns fast.',
    to: 'Brilliant! You taught Gio a brand-new command with TO!',
    ifCmd: 'Smart IF decision! Gio can check rules before moving now.',
    whenCmd: 'You built interactive controls with WHEN — that feels like a real game!',
    repeat: 'I love how you used REPEAT there! Loops keep your code short and tidy.',
    fill: 'Cool shape and FILL! Your drawing pops with colour.',
    circle: 'Smooth CIRCLE curves! Try turning slightly and repeating circles for a flower.',
    play: 'Musical turtle! Using PLAY turns your drawing into a song.',
    color: 'Nice colour choice! What shall Gio draw next?',
    basic: (n) => `Nice start with ${n} clean steps! Try adding a colour or a REPEAT loop.`,
  },
  pcm: {
    empty: 'Your board dey ready! Tell me shape or move make we draw am together.',
    bug: (line, msg) => `Make we check line ${line} together: ${msg}. You want clue?`,
    nested: 'Chai, REPEAT inside REPEAT! Nested loop dey draw sweet pattern quick!',
    to: 'Correct! You don teach Gio brand-new command with TO!',
    ifCmd: 'Sharp IF check! Gio sabi decide before e waka now.',
    whenCmd: 'You use WHEN control — dis one don be like real game!',
    repeat: 'I love how you use REPEAT for there! Loop dey keep code short and neat.',
    fill: 'Fine shape and FILL! Colour don shine well well.',
    circle: 'Smooth CIRCLE curve! Turn small-small repeat circle to draw flower.',
    play: 'Music turtle! PLAY turn your picture join song.',
    color: 'Fine colour choice! Wetin Gio go draw next?',
    basic: (n) => `Better start with ${n} steps! Try put colour or REPEAT loop.`,
  },
  fr: {
    empty: 'Ta toile est prête ! Dis-moi une forme ou un mouvement à dessiner ensemble.',
    bug: (line, msg) => `Regardons la ligne ${line} ensemble : ${msg}. Tu veux un indice ?`,
    nested: 'Waouh, une boucle dans une boucle avec REPEAT ! C’est super malin.',
    to: 'Génial ! Tu as appris une toute nouvelle commande à Gio avec TO !',
    ifCmd: 'Belle règle avec IF ! Gio sait maintenant réfléchir avant d’agir.',
    whenCmd: 'Tu as créé des contrôles avec WHEN, comme un vrai jeu vidéo !',
    repeat: 'J’adore comme tu utilises REPEAT ! Les boucles rendent ton code court.',
    fill: 'Super forme avec FILL ! Les couleurs ressortent vraiment bien.',
    circle: 'Jolis cercles ! Essaie d’en répéter en tournant pour faire une fleur.',
    play: 'Tortue musicienne ! PLAY transforme ton dessin en chanson.',
    color: 'Très beau choix de couleur ! Que dessine-t-on ensuite ?',
    basic: (n) => `Bon début avec ${n} commandes ! Essaie une couleur ou une boucle REPEAT.`,
  },
  es: {
    empty: '¡Tu lienzo está listo! Dime una figura o un movimiento y lo dibujamos juntos.',
    bug: (line, msg) => `Miremos juntos la línea ${line}: ${msg}. ¿Quieres una pista?`,
    nested: '¡Guau, un REPEAT dentro de otro REPEAT! Los bucles anidados quedan geniales.',
    to: '¡Genial! ¡Le enseñaste a Gio un comando nuevo con TO!',
    ifCmd: '¡Buena regla con IF! Ahora Gio sabe tomar decisiones.',
    whenCmd: '¡Usaste WHEN para controlar a Gio como en un videojuego!',
    repeat: '¡Me encanta cómo usaste REPEAT! Los bucles hacen tu código más corto.',
    fill: '¡Qué buena figura con FILL! El color se ve vibrante.',
    circle: '¡Círculos muy suaves! Gira un poco y repítelos para hacer una flor.',
    play: '¡Tortuga musical! PLAY convierte tu dibujo en melodía.',
    color: '¡Lindo color! ¿Qué quieres que dibuje Gio ahora?',
    basic: (n) => `¡Buen comienzo con ${n} pasos! Prueba añadir color o un bucle REPEAT.`,
  },
};

export function praiseCode(code: string, lang: Lang = 'en'): string {
  const p = PRAISE_LINES[lang] ?? PRAISE_LINES.en;
  const a = analyzeCode(code);
  if (a.empty) return p.empty;
  if (!a.valid) return p.bug(a.errorLine ?? 1, a.errorMessage ?? '');
  if (a.hasNestedRepeat) return p.nested;
  if (a.hasTo) return p.to;
  if (a.hasIf) return p.ifCmd;
  if (a.hasWhen) return p.whenCmd;
  if (a.hasRepeat) return p.repeat;
  if (a.hasFill) return p.fill;
  if (a.hasCircle) return p.circle;
  if (a.hasPlay) return p.play;
  if (a.hasColor) return p.color;
  return p.basic(a.commandCount);
}

const COLOR_ALIASES: Record<string, string> = {
  red: 'red',
  rouge: 'red',
  rojo: 'red',
  orange: 'orange',
  naranja: 'orange',
  yellow: 'yellow',
  jaune: 'yellow',
  amarillo: 'yellow',
  green: 'green',
  vert: 'green',
  verde: 'green',
  teal: 'teal',
  turquoise: 'teal',
  turquesa: 'teal',
  blue: 'blue',
  bleu: 'blue',
  azul: 'blue',
  purple: 'purple',
  violet: 'purple',
  morado: 'purple',
  pink: 'pink',
  rose: 'pink',
  rosa: 'pink',
  black: 'black',
  noir: 'black',
  negro: 'black',
};

const SHAPES: readonly {
  words: readonly string[];
  logo: string;
  reply: Record<Lang, string>;
}[] = [
  {
    words: ['star', 'etoile', 'estrella'],
    logo: 'REPEAT 5 [FD 80 RT 144]',
    reply: {
      en: 'Here is a 5-point star using REPEAT 5! Look how turning 144 degrees locks each point.',
      pcm: 'See 5-point star with REPEAT 5! Watch how 144 degree turn lock every point.',
      fr: 'Voici une étoile à 5 branches avec REPEAT 5 ! Les 144 degrés ferment bien chaque pointe.',
      es: '¡Aquí tienes una estrella de 5 puntas con REPEAT 5! Girar 144 grados cierra cada punta.',
    },
  },
  {
    words: ['square', 'carre', 'cuadrado', 'box'],
    logo: 'REPEAT 4 [FD 80 RT 90]',
    reply: {
      en: 'A neat square with REPEAT 4! Four equal sides and four 90-degree turns.',
      pcm: 'Neat square with REPEAT 4! Four equal sides and four 90-degree turns.',
      fr: 'Un beau carré avec REPEAT 4 ! Quatre côtés égaux et quatre virages à 90 degrés.',
      es: '¡Un cuadrado limpio con REPEAT 4! Cuatro lados iguales y cuatro giros de 90 grados.',
    },
  },
  {
    words: ['triangle', 'triangulo'],
    logo: 'REPEAT 3 [FD 80 RT 120]',
    reply: {
      en: 'A sharp triangle with REPEAT 3! Turning 120 degrees three times makes a full turn.',
      pcm: 'Sharp triangle with REPEAT 3! Turning 120 degrees three times complete full turn.',
      fr: 'Un joli triangle avec REPEAT 3 ! Tourner trois fois de 120 degrés fait un tour complet.',
      es: '¡Un triángulo perfecto con REPEAT 3! Girar 120 grados tres veces completa la vuelta.',
    },
  },
  {
    words: ['circle', 'cercle', 'circulo', 'ball'],
    logo: 'CIRCLE 50',
    reply: {
      en: 'Drawing a smooth CIRCLE 50! Want to try a flower petal ring next?',
      pcm: 'Drawing smooth CIRCLE 50! You want try flower petals next?',
      fr: 'Je trace un beau cercle de 50 ! On essaie une fleur ensuite ?',
      es: '¡Dibujo un círculo suave de 50! ¿Probamos una flor después?',
    },
  },
  {
    words: ['flower', 'fleur', 'flor'],
    logo: 'REPEAT 6 [CIRCLE 24 RT 60]',
    reply: {
      en: 'A blooming flower using REPEAT 6! Loops turn one circle into six petals.',
      pcm: 'Fine flower with REPEAT 6! Loop turn one circle become six petals.',
      fr: 'Une jolie fleur avec REPEAT 6 ! Une boucle transforme un cercle en six pétales.',
      es: '¡Una flor preciosa con REPEAT 6! Un bucle convierte un círculo en seis pétalos.',
    },
  },
  {
    words: ['house', 'maison', 'casa'],
    logo: 'REPEAT 4 [FD 70 RT 90]\nFD 70\nRT 30\nFD 70\nRT 120\nFD 70',
    reply: {
      en: 'A cosy house with a REPEAT 4 square wall and a triangle roof on top!',
      pcm: 'Fine house with REPEAT 4 square wall and triangle roof on top!',
      fr: 'Une maison douillette avec un mur carré REPEAT 4 et un toit pointu !',
      es: '¡Una casita acogedora con pared cuadrada REPEAT 4 y techo triangular!',
    },
  },
];

function extractNumber(folded: string, fallback: number): number {
  const m = /\b(\d{1,3})\b/.exec(folded);
  if (!m) return fallback;
  const n = Number.parseInt(m[1]!, 10);
  return Math.max(1, Math.min(360, n));
}

export function talkGreeting(ctx: TalkContext): TalkTurn {
  const followUps = FOLLOW_UPS[ctx.lang] ?? FOLLOW_UPS.en;
  if (ctx.quest) {
    const qGreet: Record<Lang, string> = {
      en: `Hi! Let's solve "${ctx.quest.title}" together: ${ctx.quest.goal} Ask me for a clue anytime!`,
      pcm: `Howfar! Make we solve "${ctx.quest.title}" together: ${ctx.quest.goal} Ask me for clue anytime!`,
      fr: `Coucou ! Résolvons « ${ctx.quest.title} » ensemble : ${ctx.quest.goal} Demande un indice quand tu veux !`,
      es: `¡Hola! Resolvamos «${ctx.quest.title}» juntos: ${ctx.quest.goal} ¡Pídeme una pista cuando quieras!`,
    };
    return { reply: qGreet[ctx.lang] ?? qGreet.en, mood: 'happy', action: { kind: 'none' }, nextHintStep: 0, followUps };
  }
  const a = analyzeCode(ctx.code);
  if (!a.empty) {
    return {
      reply: praiseCode(ctx.code, ctx.lang),
      mood: a.valid ? 'happy' : 'curious',
      action: { kind: 'none' },
      nextHintStep: 0,
      followUps,
    };
  }
  const hi: Record<Lang, string> = {
    en: "Hi! I'm Gio. Tell me what you want to draw — a star, a move like forward 60, or ask for a hint!",
    pcm: "Howfar! Na me be Gio. Tell me wetin you wan draw — star, move like forward 60, or ask for clue!",
    fr: 'Salut ! Moi c’est Gio. Dis-moi quoi dessiner — une étoile, avance 60, ou demande un indice !',
    es: '¡Hola! Soy Gio. Dime qué quieres dibujar — una estrella, avanza 60, o pídeme una pista.',
  };
  return { reply: hi[ctx.lang] ?? hi.en, mood: 'idle', action: { kind: 'none' }, nextHintStep: 0, followUps };
}

export function respondToTalk(utterance: string, ctx: TalkContext): TalkTurn {
  const raw = utterance.trim();
  const norm = FOLD(raw);
  const followUps = FOLLOW_UPS[ctx.lang] ?? FOLLOW_UPS.en;
  if (!norm) return talkGreeting(ctx);

  // 1. Tutor-mode spoken hints
  if (/\b(stuck|hint|help|clue|aide|indice|ayuda|pista|atascad|abeg)\b/.test(norm)) {
    if (ctx.quest) {
      const step = Math.min(2, ctx.hintStep);
      const nextStep = Math.min(2, step + 1);
      if (step === 0) {
        const s0: Record<Lang, string> = {
          en: `Step 1 clue: focus on this goal — ${ctx.quest.goal} Want a stronger clue next?`,
          pcm: `Clue 1: check wetin goal talk — ${ctx.quest.goal} You wan hear another clue?`,
          fr: `Indice 1 : relis bien l’objectif — ${ctx.quest.goal} Tu veux un autre indice ?`,
          es: `Pista 1: fíjate en la meta — ${ctx.quest.goal} ¿Quieres otra pista?`,
        };
        return { reply: s0[ctx.lang] ?? s0.en, mood: 'curious', action: { kind: 'none' }, nextHintStep: nextStep, followUps };
      }
      if (step === 1) {
        const s1: Record<Lang, string> = {
          en: 'Step 2 clue: break the drawing into one small move and turn, then see if REPEAT can do it for you. Ask again for the exact hint!',
          pcm: 'Clue 2: break picture enter small move and turn, then check if REPEAT fit run am. Ask again for full clue!',
          fr: 'Indice 2 : découpe le dessin en un petit pas et un virage, puis regarde si REPEAT peut aider. Redemande pour l’indice complet !',
          es: 'Pista 2: divide el dibujo en un paso y un giro, y mira si REPEAT puede ayudar. ¡Pide de nuevo para ver la pista exacta!',
        };
        return { reply: s1[ctx.lang] ?? s1.en, mood: 'curious', action: { kind: 'none' }, nextHintStep: nextStep, followUps };
      }
      const s2: Record<Lang, string> = {
        en: `Here is the exact hint: ${ctx.quest.hint}`,
        pcm: `See the exact clue: ${ctx.quest.hint}`,
        fr: `Voici l’indice exact : ${ctx.quest.hint}`,
        es: `Aquí tienes la pista exacta: ${ctx.quest.hint}`,
      };
      return { reply: s2[ctx.lang] ?? s2.en, mood: 'happy', action: { kind: 'none' }, nextHintStep: 2, followUps };
    }
    const a = analyzeCode(ctx.code);
    if (!a.valid) {
      return {
        reply: PRAISE_LINES[ctx.lang].bug(a.errorLine ?? 1, a.errorMessage ?? ''),
        mood: 'curious',
        action: { kind: 'none' },
        nextHintStep: 0,
        followUps,
      };
    }
    const freeTip: Record<Lang, string> = {
      en: 'Try telling me "Draw a star", "Forward 60", or "Turn right 90" and watch Gio go!',
      pcm: 'Try tell me "Draw star", "Forward 60", or "Right 90" make Gio waka!',
      fr: 'Essaie de me dire « Dessine une étoile », « Avance 60 » ou « Droite 90 » !',
      es: '¡Prueba decirme «Dibuja una estrella», «Avanza 60» o «Derecha 90»!',
    };
    return { reply: freeTip[ctx.lang] ?? freeTip.en, mood: 'happy', action: { kind: 'none' }, nextHintStep: 0, followUps };
  }

  // 2. Specific praise / explain current code
  if (/\b(praise|explain|check|look|how did|bravo|regarde|explique|mira|explica|codigo|code)\b/.test(norm)) {
    return {
      reply: praiseCode(ctx.code, ctx.lang),
      mood: 'cheer',
      action: { kind: 'none' },
      nextHintStep: ctx.hintStep,
      followUps,
    };
  }

  // 3. Studio control commands
  if (/^(run|go|start|lance|lancer|ejecuta|corre|waka)$/.test(norm)) {
    const r: Record<Lang, string> = { en: 'Running your code now!', pcm: 'Dey run your code now!', fr: 'Je lance ton code !', es: '¡Ejecuto tu código!' };
    return { reply: r[ctx.lang] ?? r.en, mood: 'happy', action: { kind: 'run' }, nextHintStep: ctx.hintStep, followUps };
  }
  if (/^(clear|reset|start over|efface|effacer|borra|borrar)$/.test(norm)) {
    const c: Record<Lang, string> = { en: 'Fresh clean stage! What next?', pcm: 'Board don clean! Wetin next?', fr: 'Tout est effacé ! On dessine quoi ?', es: '¡Lienzo limpio! ¿Qué dibujamos?' };
    return { reply: c[ctx.lang] ?? c.en, mood: 'idle', action: { kind: 'clear' }, nextHintStep: 0, followUps };
  }
  if (/^(undo|annule|annuler|deshacer)$/.test(norm)) {
    const u: Record<Lang, string> = { en: 'Stepped back one change!', pcm: 'Don go back one step!', fr: 'J’ai annulé la dernière action !', es: '¡Deshice el último cambio!' };
    return { reply: u[ctx.lang] ?? u.en, mood: 'idle', action: { kind: 'undo' }, nextHintStep: ctx.hintStep, followUps };
  }

  // 4. Spoken moves, turns, and colours
  if (/\b(forward|fd|ahead|walk|avance|avancer|avanza)\b/.test(norm)) {
    const n = extractNumber(norm, 60);
    const logo = localizeSource(`FD ${n}`, ctx.lang);
    const rep: Record<Lang, string> = {
      en: `Moving forward ${n} steps! Try turning next.`,
      pcm: `Dey waka go front ${n} steps! Turn small next.`,
      fr: `J’avance de ${n} pas ! Et si on tournait ensuite ?`,
      es: `¡Avanzo ${n} pasos! ¿Giramos después?`,
    };
    return { reply: rep[ctx.lang] ?? rep.en, mood: 'happy', action: { kind: 'append', logo }, nextHintStep: ctx.hintStep, followUps };
  }
  if (/\b(back|bk|backward|recule|reculer|retrocede)\b/.test(norm)) {
    const n = extractNumber(norm, 40);
    const logo = localizeSource(`BK ${n}`, ctx.lang);
    const rep: Record<Lang, string> = {
      en: `Stepping back ${n} steps!`,
      pcm: `Dey go back ${n} steps!`,
      fr: `Je recule de ${n} pas !`,
      es: `¡Retrocedo ${n} pasos!`,
    };
    return { reply: rep[ctx.lang] ?? rep.en, mood: 'happy', action: { kind: 'append', logo }, nextHintStep: ctx.hintStep, followUps };
  }
  if (/\b(right|rt|droite|derecha)\b/.test(norm)) {
    const n = extractNumber(norm, 90);
    const logo = localizeSource(`RT ${n}`, ctx.lang);
    const rep: Record<Lang, string> = {
      en: `Turning right ${n} degrees! Now let's move forward.`,
      pcm: `Dey turn right ${n} degrees! Now make we waka front.`,
      fr: `Je tourne à droite de ${n} degrés ! On avance maintenant ?`,
      es: `¡Giro ${n} grados a la derecha! ¿Avanzamos ahora?`,
    };
    return { reply: rep[ctx.lang] ?? rep.en, mood: 'happy', action: { kind: 'append', logo }, nextHintStep: ctx.hintStep, followUps };
  }
  if (/\b(left|lt|gauche|izquierda)\b/.test(norm)) {
    const n = extractNumber(norm, 90);
    const logo = localizeSource(`LT ${n}`, ctx.lang);
    const rep: Record<Lang, string> = {
      en: `Turning left ${n} degrees! Ready for the next move.`,
      pcm: `Dey turn left ${n} degrees! Ready for next step.`,
      fr: `Je tourne à gauche de ${n} degrés ! Prêt pour la suite.`,
      es: `¡Giro ${n} grados a la izquierda! Listo para seguir.`,
    };
    return { reply: rep[ctx.lang] ?? rep.en, mood: 'happy', action: { kind: 'append', logo }, nextHintStep: ctx.hintStep, followUps };
  }

  for (const word of norm.split(' ')) {
    const c = COLOR_ALIASES[word];
    if (c) {
      const logo = localizeSource(`SETPENCOLOR "${c}`, ctx.lang);
      const rep: Record<Lang, string> = {
        en: `Switched my pen to ${c}! What shall we draw with it?`,
        pcm: `Don change pen colour reach ${c}! Wetin we go draw with am?`,
        fr: `Crayon changé en ${word} ! On dessine quoi avec ?`,
        es: `¡Cambié el lápiz a ${word}! ¿Qué dibujamos ahora?`,
      };
      return { reply: rep[ctx.lang] ?? rep.en, mood: 'happy', action: { kind: 'append', logo }, nextHintStep: ctx.hintStep, followUps };
    }
  }

  // 5. Built-in shapes
  for (const shape of SHAPES) {
    if (shape.words.some((w) => norm.includes(w))) {
      const logo = localizeSource(shape.logo, ctx.lang);
      return {
        reply: shape.reply[ctx.lang] ?? shape.reply.en,
        mood: 'cheer',
        action: { kind: 'replace', logo },
        nextHintStep: ctx.hintStep,
        followUps,
      };
    }
  }

  // 6. Open-ended drawing request -> Ask Gio AI when online
  if (ctx.online && norm.split(' ').length >= 2) {
    const handoff: Record<Lang, string> = {
      en: `Cool idea! Let me ask my turtle helper to draw "${raw}" for you.`,
      pcm: `Fine idea! Make I ask turtle helper draw "${raw}" for you.`,
      fr: `Super idée ! Je demande à l’assistant de dessiner « ${raw} ».`,
      es: `¡Qué buena idea! Le pido al ayudante que dibuje «${raw}».`,
    };
    return {
      reply: handoff[ctx.lang] ?? handoff.en,
      mood: 'thinking',
      action: { kind: 'ask-ai', prompt: raw },
      nextHintStep: ctx.hintStep,
      followUps,
    };
  }

  const fallback: Record<Lang, string> = {
    en: 'I heard you! Right now offline, try saying "Draw a star", "Forward 60", "Red", or "Praise my code".',
    pcm: 'I hear you! For offline now, try talk "Draw star", "Forward 60", "Red", or "Check my code".',
    fr: 'Je t’ai entendu ! Hors ligne, essaie « Dessine une étoile », « Avance 60 », « Rouge » ou « Regarde mon code ».',
    es: '¡Te escucho! Sin conexión, prueba «Dibuja una estrella», «Avanza 60», «Rojo» o «Mira mi código».',
  };
  return {
    reply: fallback[ctx.lang] ?? fallback.en,
    mood: 'curious',
    action: { kind: 'none' },
    nextHintStep: ctx.hintStep,
    followUps,
  };
}
