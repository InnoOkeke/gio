import type { Lang } from '../i18n/types.js';
import type { Concept, Quest, QuestAudience } from './quests.js';

export type StoryBookId = 'lagos-market' | 'football-match' | 'birthday-party' | 'coast-lighthouse';
export type StoryAudience = 'both' | 'coder';

export interface LocalizedPageText {
  title: string;
  narrative: string;
  goal: string;
  hint: string;
}

export interface LocalizedBookText {
  title: string;
  subtitle: string;
}

export interface StoryPage {
  id: string;
  bookId: StoryBookId;
  pageIndex: number;
  audience: StoryAudience;
  concept: Concept;
  target: string;
  allowMirror?: boolean;
  needs: NonNullable<Quest['needs']>;
  text: Record<Lang, LocalizedPageText>;
}

export interface StoryBook {
  id: StoryBookId;
  color: string;
  tint: string;
  text: Record<Lang, LocalizedBookText>;
  pages: readonly StoryPage[];
}

export const STORY_BOOKS: readonly StoryBook[] = [
  {
    id: 'lagos-market',
    color: '#ea580c',
    tint: '#ffedd5',
    text: {
      en: { title: 'Market Day in Lagos', subtitle: 'Bridges, stalls, and woven cloth' },
      pcm: { title: 'Market Day for Lagos', subtitle: 'Bridges, market stalls, and fine cloth' },
      fr: { title: 'Jour de marché à Lagos', subtitle: 'Ponts, étals et jolis tissus' },
      es: { title: 'Día de mercado en Lagos', subtitle: 'Puentes, puestos y telas de colores' },
    },
    pages: [
      {
        id: 'st-lagos-bridge',
        bookId: 'lagos-market',
        pageIndex: 0,
        audience: 'both',
        concept: 'moves',
        target: 'FD 120',
        needs: { maxCommands: 2 },
        text: {
          en: {
            title: 'The canal plank',
            narrative: 'Early morning in Lagos! Auntie Titi waves from across the canal with baskets of sweet mangoes, and Gio needs one strong wooden plank to cross.',
            goal: 'Draw a straight 120-step bridge line forward for Gio.',
            hint: 'FD 120',
          },
          pcm: {
            title: 'Canal bridge plank',
            narrative: 'Early morning don reach Lagos! Auntie Titi dey wave across canal with sweet mango basket, and Gio need strong plank to cross.',
            goal: 'Draw one straight 120-step bridge line go front.',
            hint: 'FD 120',
          },
          fr: {
            title: 'La planche du canal',
            narrative: 'C’est le matin à Lagos ! Tante Titi fait signe de l’autre côté du canal avec des mangues sucrées, et Gio a besoin d’une planche solide pour passer.',
            goal: 'Trace un pont tout droit de 120 pas vers l’avant.',
            hint: 'AV 120',
          },
          es: {
            title: 'La tabla del canal',
            narrative: '¡Es de mañana en Lagos! Tía Titi saluda al otro lado del canal con cestas de mangos dulces, y Gio necesita una tabla firme para cruzar.',
            goal: 'Dibuja un puente recto de 120 pasos hacia adelante.',
            hint: 'AV 120',
          },
        },
      },
      {
        id: 'st-lagos-stall',
        bookId: 'lagos-market',
        pageIndex: 1,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "red\nREPEAT 4 [FD 90 RT 90]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 5 },
        text: {
          en: {
            title: 'Auntie Titi’s stall',
            narrative: 'Busy shoppers fill the market lane! Help Gio frame Auntie Titi’s bright red fruit stall so every basket has sunny shade.',
            goal: 'Draw a red square stall with 90-step sides using Repeat 4.',
            hint: 'SETPENCOLOR "red REPEAT 4 [FD 90 RT 90]',
          },
          pcm: {
            title: 'Auntie Titi stall',
            narrative: 'People plenty well well inside market! Help Gio build Auntie Titi bright red fruit stall so mangoes go get shade.',
            goal: 'Draw red square stall wey side na 90 using Repeat 4.',
            hint: 'SETPENCOLOR "red REPEAT 4 [FD 90 RT 90]',
          },
          fr: {
            title: 'L’étal de Tante Titi',
            narrative: 'Le marché s’anime ! Aide Gio à tracer le bel étal rouge de Tante Titi pour abriter ses paniers au soleil.',
            goal: 'Trace un carré rouge de côté 90 avec Répète 4.',
            hint: 'SETPENCOLOR "red REPETE 4 [AV 90 TD 90]',
          },
          es: {
            title: 'El puesto de Tía Titi',
            narrative: '¡El mercado se llena de alegría! Ayuda a Gio a construir el puesto rojo de Tía Titi para dar sombra a las frutas.',
            goal: 'Dibuja un cuadrado rojo de lado 90 con Repite 4.',
            hint: 'SETPENCOLOR "red REPITE 4 [AV 90 GD 90]',
          },
        },
      },
      {
        id: 'st-lagos-cloth',
        bookId: 'lagos-market',
        pageIndex: 2,
        audience: 'coder',
        concept: 'loops',
        target: 'SETPENCOLOR "orange\nREPEAT 6 [REPEAT 4 [FD 50 RT 90] RT 60]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'NEST'], maxCommands: 8 },
        text: {
          en: {
            title: 'Ankara weave',
            narrative: 'At the fabric stand, bolts of orange patterned cloth shine in the sun. Gio wants to stamp a spinning geometric pattern onto the cloth!',
            goal: 'Spin six 50-step orange squares 60° apart with a nested loop.',
            hint: 'SETPENCOLOR "orange REPEAT 6 [REPEAT 4 [FD 50 RT 90] RT 60]',
          },
          pcm: {
            title: 'Ankara pattern',
            narrative: 'For cloth corner, orange patterned material dey shine for sun. Gio want stamp spinning square design join body!',
            goal: 'Turn six 50-step orange squares 60° round with nested loop.',
            hint: 'SETPENCOLOR "orange REPEAT 6 [REPEAT 4 [FD 50 RT 90] RT 60]',
          },
          fr: {
            title: 'Tissu ankara',
            narrative: 'Sur le stand de tissus, des étoffes orange brillent au soleil. Gio veut imprimer un motif géométrique qui tourne !',
            goal: 'Fais tourner six carrés orange de 50 à 60° avec une boucle imbriquée.',
            hint: 'SETPENCOLOR "orange REPETE 6 [REPETE 4 [AV 50 TD 90] TD 60]',
          },
          es: {
            title: 'Tela ankara',
            narrative: 'En el puesto de telas brillan paños naranjas al sol. ¡Gio quiere estampar un diseño geométrico giratorio!',
            goal: 'Gira seis cuadrados naranjas de 50 cada 60° con un bucle anidado.',
            hint: 'SETPENCOLOR "orange REPITE 6 [REPITE 4 [AV 50 GD 90] GD 60]',
          },
        },
      },
    ],
  },
  {
    id: 'football-match',
    color: '#16a34a',
    tint: '#dcfce7',
    text: {
      en: { title: 'The Big Football Match', subtitle: 'Lines, kick-off, and victory' },
      pcm: { title: 'Big Football Match', subtitle: 'Field lines, kick-off, and winner star' },
      fr: { title: 'Le grand match de foot', subtitle: 'Lignes, coup d’envoi et victoire' },
      es: { title: 'El gran partido de fútbol', subtitle: 'Campo, saque inicial y estrella' },
    },
    pages: [
      {
        id: 'st-match-pitch',
        bookId: 'football-match',
        pageIndex: 0,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "green\nREPEAT 2 [FD 80 RT 90 FD 120 RT 90]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 7 },
        text: {
          en: {
            title: 'Chalk the pitch',
            narrative: 'Saturday match day! Friends arrive in bright jerseys, and the coach asks Gio to mark the edges of the green football pitch.',
            goal: 'Draw a green rectangle pitch (80 by 120) with Repeat 2.',
            hint: 'SETPENCOLOR "green REPEAT 2 [FD 80 RT 90 FD 120 RT 90]',
          },
          pcm: {
            title: 'Mark the pitch',
            narrative: 'Saturday ball match don set! Friends don wear jersey, and coach beg Gio make e mark edges of the green pitch.',
            goal: 'Draw green rectangle field (80 by 120) with Repeat 2.',
            hint: 'SETPENCOLOR "green REPEAT 2 [FD 80 RT 90 FD 120 RT 90]',
          },
          fr: {
            title: 'Tracer le terrain',
            narrative: 'C’est samedi, jour de match ! Les amis arrivent en maillot et l’entraîneur demande à Gio de tracer le terrain vert.',
            goal: 'Trace un rectangle vert (80 sur 120) avec Répète 2.',
            hint: 'SETPENCOLOR "green REPETE 2 [AV 80 TD 90 AV 120 TD 90]',
          },
          es: {
            title: 'Marcar la cancha',
            narrative: '¡Es sábado de partido! Llegan los amigos con sus camisetas y el entrenador pide a Gio marcar la cancha verde.',
            goal: 'Dibuja un rectángulo verde (80 por 120) con Repite 2.',
            hint: 'SETPENCOLOR "green REPITE 2 [AV 80 GD 90 AV 120 GD 90]',
          },
        },
      },
      {
        id: 'st-match-circle',
        bookId: 'football-match',
        pageIndex: 1,
        audience: 'both',
        concept: 'colours',
        target: 'SETPENCOLOR "blue\nCIRCLE 45',
        needs: { uses: ['CIRCLE'], maxCommands: 3 },
        text: {
          en: {
            title: 'Kick-off circle',
            narrative: 'The referee blows the whistle and puts the ball right in the middle. Now Gio needs to paint the blue kick-off ring around it.',
            goal: 'Pick blue and draw a centre circle of radius 45.',
            hint: 'SETPENCOLOR "blue CIRCLE 45',
          },
          pcm: {
            title: 'Kick-off ring',
            narrative: 'Referee blow whistle drop ball for middle. Now Gio need paint blue centre circle round the ball.',
            goal: 'Pick blue then draw centre circle of radius 45.',
            hint: 'SETPENCOLOR "blue CIRCLE 45',
          },
          fr: {
            title: 'Le rond central',
            narrative: 'L’arbitre siffle et pose le ballon au milieu. Gio doit maintenant tracer le cercle bleu de coup d’envoi.',
            goal: 'Choisis bleu et trace un cercle de rayon 45.',
            hint: 'SETPENCOLOR "blue CERCLE 45',
          },
          es: {
            title: 'Círculo central',
            narrative: 'El árbitro pita y coloca el balón en el centro. Ahora Gio debe pintar el círculo azul de saque.',
            goal: 'Elige azul y dibuja un círculo de radio 45.',
            hint: 'SETPENCOLOR "blue CIRCULO 45',
          },
        },
      },
      {
        id: 'st-match-trophy',
        bookId: 'football-match',
        pageIndex: 2,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "yellow\nREPEAT 5 [FD 80 RT 144]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 5 },
        text: {
          en: {
            title: 'Winning star',
            narrative: 'Goal at the final whistle! Everyone cheers as Gio lifts the team trophy topped with a shining golden star.',
            goal: 'Draw a yellow 5-point trophy star by repeating FD 80 and RT 144.',
            hint: 'SETPENCOLOR "yellow REPEAT 5 [FD 80 RT 144]',
          },
          pcm: {
            title: 'Winner star',
            narrative: 'Goal for last minute! Everybody shout as Gio carry team trophy wey get shining gold star on top.',
            goal: 'Draw yellow 5-point trophy star with FD 80 and RT 144.',
            hint: 'SETPENCOLOR "yellow REPEAT 5 [FD 80 RT 144]',
          },
          fr: {
            title: 'L’étoile de la victoire',
            narrative: 'But à la dernière seconde ! Tout le monde applaudit quand Gio soulève le trophée coiffé d’une étoile dorée.',
            goal: 'Trace une étoile jaune à 5 branches en répétant AV 80 et TD 144.',
            hint: 'SETPENCOLOR "yellow REPETE 5 [AV 80 TD 144]',
          },
          es: {
            title: 'Estrella ganadora',
            narrative: '¡Gol en el último minuto! Todos celebran cuando Gio levanta el trofeo con su estrella dorada.',
            goal: 'Dibuja una estrella amarilla de 5 puntas repitiendo AV 80 y GD 144.',
            hint: 'SETPENCOLOR "yellow REPITE 5 [AV 80 GD 144]',
          },
        },
      },
    ],
  },
  {
    id: 'birthday-party',
    color: '#db2777',
    tint: '#fce7f3',
    text: {
      en: { title: 'Gio’s Birthday Party', subtitle: 'Bunting, birthday cake, and flowers' },
      pcm: { title: 'Gio Birthday Party', subtitle: 'Party flags, sweet cake, and flowers' },
      fr: { title: 'L’anniversaire de Gio', subtitle: 'Fanions, gâteau et joli jardin' },
      es: { title: 'El cumpleaños de Gio', subtitle: 'Banderines, pastel y jardín' },
    },
    pages: [
      {
        id: 'st-party-bunting',
        bookId: 'birthday-party',
        pageIndex: 0,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "pink\nREPEAT 3 [FD 80 RT 120]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 5 },
        text: {
          en: {
            title: 'Party bunting',
            narrative: 'Strings are stretched across Gio’s garden for his birthday party! First, hang a bright pink triangle bunting flag.',
            goal: 'Draw a pink triangle of 80-step sides using Repeat 3.',
            hint: 'SETPENCOLOR "pink REPEAT 3 [FD 80 RT 120]',
          },
          pcm: {
            title: 'Party flag',
            narrative: 'Rope don tie round Gio garden for birthday party! First, hang bright pink triangle party flag.',
            goal: 'Draw pink triangle wey side na 80 using Repeat 3.',
            hint: 'SETPENCOLOR "pink REPEAT 3 [FD 80 RT 120]',
          },
          fr: {
            title: 'Fanion de fête',
            narrative: 'Des guirlandes traversent le jardin de Gio pour son anniversaire ! Accroche d’abord un fanion rose en triangle.',
            goal: 'Trace un triangle rose de côté 80 avec Répète 3.',
            hint: 'SETPENCOLOR "pink REPETE 3 [AV 80 TD 120]',
          },
          es: {
            title: 'Banderín de fiesta',
            narrative: '¡Ya colgaron cuerdas en el jardín de Gio para su fiesta! Primero pon un banderín rosa en triángulo.',
            goal: 'Dibuja un triángulo rosa de lado 80 con Repite 3.',
            hint: 'SETPENCOLOR "pink REPITE 3 [AV 80 GD 120]',
          },
        },
      },
      {
        id: 'st-party-cake',
        bookId: 'birthday-party',
        pageIndex: 1,
        audience: 'both',
        concept: 'colours',
        target: 'SETPENCOLOR "yellow\nCIRCLE 55\nFILL',
        needs: { uses: ['CIRCLE'], words: ['FILL'] },
        text: {
          en: {
            title: 'Golden birthday cake',
            narrative: 'Time for dessert! Friends gather around the table waiting for Gio’s warm lemon sponge cake covered in yellow icing.',
            goal: 'Pick yellow, draw a circle of radius 55, and FILL it inside.',
            hint: 'SETPENCOLOR "yellow CIRCLE 55 FILL',
          },
          pcm: {
            title: 'Birthday cake',
            narrative: 'Time don reach for cake! Friends stand round table dey wait Gio sweet yellow birthday cake.',
            goal: 'Pick yellow, draw circle radius 55, then FILL inside.',
            hint: 'SETPENCOLOR "yellow CIRCLE 55 FILL',
          },
          fr: {
            title: 'Gâteau doré',
            narrative: 'C’est l’heure du gâteau ! Les amis entourent la table en attendant le gâteau d’anniversaire tout jaune de Gio.',
            goal: 'Choisis jaune, trace un cercle de rayon 55 et remplis-le avec FILL.',
            hint: 'SETPENCOLOR "yellow CERCLE 55 REMPLIR',
          },
          es: {
            title: 'Pastel dorado',
            narrative: '¡Hora del pastel! Los amigos rodean la mesa esperando el pastel amarillo de cumpleaños de Gio.',
            goal: 'Elige amarillo, dibuja un círculo de radio 55 y rellénalo con FILL.',
            hint: 'SETPENCOLOR "yellow CIRCULO 55 RELLENAR',
          },
        },
      },
      {
        id: 'st-party-garden',
        bookId: 'birthday-party',
        pageIndex: 2,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "purple\nREPEAT 6 [CIRCLE 24 RT 60]',
        allowMirror: true,
        needs: { uses: ['REPEAT', 'CIRCLE'], maxCommands: 5 },
        text: {
          en: {
            title: 'Flower bed surprise',
            narrative: 'Before guests head home, Gio gives every friend a blooming purple flower spun right from turtle circles.',
            goal: 'Spin 6 purple circles of radius 24 turned 60° apart with Repeat 6.',
            hint: 'SETPENCOLOR "purple REPEAT 6 [CIRCLE 24 RT 60]',
          },
          pcm: {
            title: 'Flower gift',
            narrative: 'Before friends go house, Gio give everybody fine purple flower wey turtle draw from circle.',
            goal: 'Spin 6 purple circles radius 24 turn 60° round with Repeat 6.',
            hint: 'SETPENCOLOR "purple REPEAT 6 [CIRCLE 24 RT 60]',
          },
          fr: {
            title: 'Bouquet surprise',
            narrative: 'Avant le départ des invités, Gio offre à chacun une jolie fleur violette dessinée avec des cercles.',
            goal: 'Fais tourner 6 cercles violets de rayon 24 à 60° avec Répète 6.',
            hint: 'SETPENCOLOR "purple REPETE 6 [CERCLE 24 TD 60]',
          },
          es: {
            title: 'Sorpresa de flores',
            narrative: 'Antes de despedirse, Gio regala a cada amigo una flor morada formada con círculos de tortuga.',
            goal: 'Gira 6 círculos morados de radio 24 cada 60° con Repite 6.',
            hint: 'SETPENCOLOR "purple REPITE 6 [CIRCULO 24 GD 60]',
          },
        },
      },
    ],
  },
  {
    id: 'coast-lighthouse',
    color: '#0284c7',
    tint: '#e0f2fe',
    text: {
      en: { title: 'The Coastal Lighthouse', subtitle: 'Harbour tower, IF beam, and stars' },
      pcm: { title: 'Sea Lighthouse', subtitle: 'Tall tower, IF lamp, and night light' },
      fr: { title: 'Le phare de la côte', subtitle: 'Tour bleue, phare IF et rayons' },
      es: { title: 'El faro de la costa', subtitle: 'Torre azul, faro IF y destellos' },
    },
    pages: [
      {
        id: 'st-light-tower',
        bookId: 'coast-lighthouse',
        pageIndex: 0,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "blue\nREPEAT 2 [FD 110 RT 90 FD 40 RT 90]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 7 },
        text: {
          en: {
            title: 'Tall harbour tower',
            narrative: 'Dusk settles over the harbour while little fishing boats head home. Help Gio raise the tall blue lighthouse tower above the rocks.',
            goal: 'Draw a tall blue tower (110 tall, 40 wide) with Repeat 2.',
            hint: 'SETPENCOLOR "blue REPEAT 2 [FD 110 RT 90 FD 40 RT 90]',
          },
          pcm: {
            title: 'Tall harbour tower',
            narrative: 'Evening don reach seaside as small boat dey come house. Help Gio build tall blue lighthouse tower for stone top.',
            goal: 'Draw tall blue tower (110 tall, 40 wide) with Repeat 2.',
            hint: 'SETPENCOLOR "blue REPEAT 2 [FD 110 RT 90 FD 40 RT 90]',
          },
          fr: {
            title: 'La tour du port',
            narrative: 'Le soir tombe sur le port tandis que les barques rentrent. Aide Gio à dresser la grande tour bleue du phare.',
            goal: 'Trace une haute tour bleue (110 de haut, 40 de large) avec Répète 2.',
            hint: 'SETPENCOLOR "blue REPETE 2 [AV 110 TD 90 AV 40 TD 90]',
          },
          es: {
            title: 'La torre del puerto',
            narrative: 'Cae la tarde en el puerto mientras vuelven los barquitos. Ayuda a Gio a levantar la torre azul del faro.',
            goal: 'Dibuja una torre azul alta (110 de alto, 40 de ancho) con Repite 2.',
            hint: 'SETPENCOLOR "blue REPITE 2 [AV 110 GD 90 AV 40 GD 90]',
          },
        },
      },
      {
        id: 'st-light-beam',
        bookId: 'coast-lighthouse',
        pageIndex: 1,
        audience: 'coder',
        concept: 'decisions',
        target: 'MAKE "dark 1\nSETPENCOLOR "yellow\nIF :dark = 1 [CIRCLE 45]',
        needs: { uses: ['MAKE', 'IF', 'CIRCLE'] },
        text: {
          en: {
            title: 'Switch on at dusk',
            narrative: 'Night arrives! The lighthouse lantern must shine ONLY when it gets dark outside. Check the clock with IF before switching it on.',
            goal: 'Set MAKE "dark 1, pick yellow, and use IF :dark = 1 [CIRCLE 45].',
            hint: 'MAKE "dark 1 SETPENCOLOR "yellow IF :dark = 1 [CIRCLE 45]',
          },
          pcm: {
            title: 'On light when dark',
            narrative: 'Night don fall! Lighthouse lamp suppose shine ONLY when outside dark. Check am with IF before light on.',
            goal: 'Set MAKE "dark 1, pick yellow, then use IF :dark = 1 [CIRCLE 45].',
            hint: 'MAKE "dark 1 SETPENCOLOR "yellow IF :dark = 1 [CIRCLE 45]',
          },
          fr: {
            title: 'Allumer à la nuit tombée',
            narrative: 'La nuit arrive ! La lampe du phare ne doit briller que s’il fait sombre. Utilise IF pour vérifier avant d’allumer.',
            goal: 'Mets MAKE "dark 1, choisis jaune et utilise IF :dark = 1 [CIRCLE 45].',
            hint: 'MAKE "dark 1 SETPENCOLOR "yellow IF :dark = 1 [CIRCLE 45]',
          },
          es: {
            title: 'Encender al anochecer',
            narrative: '¡Llega la noche! La lámpara del faro solo debe brillar cuando esté oscuro. Usa IF para encenderla.',
            goal: 'Pon MAKE "dark 1, elige amarillo y usa IF :dark = 1 [CIRCLE 45].',
            hint: 'MAKE "dark 1 SETPENCOLOR "yellow IF :dark = 1 [CIRCLE 45]',
          },
        },
      },
      {
        id: 'st-light-rays',
        bookId: 'coast-lighthouse',
        pageIndex: 2,
        audience: 'both',
        concept: 'loops',
        target: 'SETPENCOLOR "yellow\nREPEAT 8 [FD 65 BK 65 RT 45]',
        allowMirror: true,
        needs: { uses: ['REPEAT'], maxCommands: 6 },
        text: {
          en: {
            title: 'Beacon across the waves',
            narrative: 'Every sailor spots the harbour safely! Sweep eight bright golden beacon rays across the water.',
            goal: 'Sweep 8 yellow rays of 65 steps turned 45° apart with Repeat 8.',
            hint: 'SETPENCOLOR "yellow REPEAT 8 [FD 65 BK 65 RT 45]',
          },
          pcm: {
            title: 'Light across water',
            narrative: 'Every sailor see road enter harbour safe! Shine eight bright yellow light rays across sea.',
            goal: 'Shine 8 yellow rays of 65 steps turn 45° round with Repeat 8.',
            hint: 'SETPENCOLOR "yellow REPEAT 8 [FD 65 BK 65 RT 45]',
          },
          fr: {
            title: 'Rayons sur les vagues',
            narrative: 'Tous les marins retrouvent le port sans danger ! Fais briller huit rayons dorés au-dessus des vagues.',
            goal: 'Trace 8 rayons jaunes de 65 pas à 45° avec Répète 8.',
            hint: 'SETPENCOLOR "yellow REPETE 8 [AV 65 RE 65 TD 45]',
          },
          es: {
            title: 'Destellos sobre las olas',
            narrative: '¡Todos los barcos encuentran el puerto a salvo! Lanza ocho rayos dorados sobre el mar.',
            goal: 'Dibuja 8 rayos amarillos de 65 pasos cada 45° con Repite 8.',
            hint: 'SETPENCOLOR "yellow REPITE 8 [AV 65 RE 65 GD 45]',
          },
        },
      },
    ],
  },
];

export const STORY_PAGES: readonly StoryPage[] = STORY_BOOKS.flatMap((b) => b.pages);

const BOOK_MAP = new Map<StoryBookId, StoryBook>(STORY_BOOKS.map((b) => [b.id, b] as const));
const PAGE_MAP = new Map<string, StoryPage>(STORY_PAGES.map((p) => [p.id, p] as const));

export function storyBookById(id: string): StoryBook | undefined {
  return BOOK_MAP.get(id as StoryBookId);
}

export function storyPageById(id: string): StoryPage | undefined {
  return PAGE_MAP.get(id);
}

export function storyPagesFor(book: StoryBook, mode: QuestAudience): readonly StoryPage[] {
  return mode === 'coder' ? book.pages : book.pages.filter((p) => p.audience === 'both');
}

export function nextStoryPage(pageId: string, mode: QuestAudience): { bookId: StoryBookId; pageIndex: number } | null {
  const page = storyPageById(pageId);
  if (!page) return null;
  const book = storyBookById(page.bookId);
  if (!book) return null;
  const visible = storyPagesFor(book, mode);
  const pos = visible.findIndex((p) => p.id === pageId);
  if (pos >= 0 && pos + 1 < visible.length) {
    return { bookId: book.id, pageIndex: pos + 1 };
  }
  return { bookId: book.id, pageIndex: Math.max(0, pos) };
}

export function toStoryQuest(page: StoryPage, mode: QuestAudience, lang: Lang = 'en'): Quest {
  const t = page.text[lang] ?? page.text.en;
  return {
    id: page.id,
    audience: mode,
    concept: page.concept,
    title: t.title,
    goal: t.goal,
    hint: t.hint,
    target: page.target,
    allowMirror: page.allowMirror,
    needs: page.needs,
  };
}
