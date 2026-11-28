import { CEFRLevel, QuestionPack } from '../types';

export const ZONE_ICONS = ['●', '▲', '■', '★', '◆', '✚', '⬟', '✦'] as const;

export const CEFR_PRESETS: Record<
  CEFRLevel,
  {
    label: string;
    shortDesc: string;
    defaultGrammarFocus: string;
    defaultGrammarHints: string[];
    sentenceGuidance: string;
  }
> = {
  A1: {
    label: 'A1 Beginner',
    shortDesc: 'High-frequency everyday words, short simple clauses',
    defaultGrammarFocus: 'Present simple (-s), plural nouns (-s/-es), am/is/are + -ing, basic adjectives',
    defaultGrammarHints: ['-s', 'plural -s/-es', 'am/is/are + -ing', 'base form'],
    sentenceGuidance:
      'Keep sentences very short (7–12 words), clear, and concrete using everyday A1 vocabulary. Use gentle, predictable inflections (plural -s, 3rd-person -s, present continuous -ing, or unchanged base words).',
  },
  A2: {
    label: 'A2 Elementary',
    shortDesc: 'Everyday stories, past simple, comparatives & adverbs',
    defaultGrammarFocus: 'Present simple (-s), past simple (-ed / irregular), am/is/are + -ing, plural (-s/-es), comparatives/superlatives (-er/-est)',
    defaultGrammarHints: ['-s', '-ed / irreg', 'am/is/are + -ing', 'plural -s/-es', '-er / -est'],
    sentenceGuidance:
      'Write lively, relatable 10–16 word sentences with clear time markers (yesterday, right now, every morning, than). Mix unchanged words (~40%) with core A2 grammar forms (~60%: past simple, -ing, plurals, -s, -er/-est).',
  },
  B1: {
    label: 'B1 Intermediate',
    shortDesc: 'Connected narratives, perfect tenses, passive & modals',
    defaultGrammarFocus: 'Past continuous, present perfect (have/has + V3), simple passive, gerunds/infinitives, comparative adverbs, word families',
    defaultGrammarHints: ['have/has + V3', 'was/were + -ing', 'be + V3', 'to + V / -ing', 'word forms'],
    sentenceGuidance:
      'Write natural 12–18 word sentences with rich context clues. Include present perfect, past continuous, basic passive voice, and clear context-driven word form changes.',
  },
  B2: {
    label: 'B2 Upper-Int',
    shortDesc: 'Nuanced collocations, conditionals & word formation',
    defaultGrammarFocus: 'Word formation (prefixes/suffixes), past perfect, conditionals, passive structures, precise collocations, phrasal verbs',
    defaultGrammarHints: ['word formation', 'had + V3', 'passive', 'participles', 'collocations'],
    sentenceGuidance:
      'Write engaging 14–22 word sentences featuring authentic collocations, subtle register cues, and challenging morphological or tense transformations (e.g., verb→noun/adjective or complex verb phrases).',
  },
  C1: {
    label: 'C1 Advanced',
    shortDesc: 'Idiomatic precision, academic & nuanced morphology',
    defaultGrammarFocus: 'Advanced word formation, inversion/participle clauses, nuanced collocations, subtle adverbial/adjectival shifts',
    defaultGrammarHints: ['morphology', 'participle clauses', 'perfect passive', 'collocations'],
    sentenceGuidance:
      'Write sophisticated 15–24 word sentences with nuanced context requiring precise lexical choice and advanced grammatical or derivational transformations.',
  },
};

export function getZoneColorVars(colorIndex: number) {
  const idx = ((colorIndex % 8) + 8) % 8;
  return {
    color: `var(--z${idx})`,
    bg: `var(--z${idx}-bg)`,
    border: `var(--z${idx}-border)`,
  };
}

export function getZoneIcon(index: number): string {
  return ZONE_ICONS[((index % ZONE_ICONS.length) + ZONE_ICONS.length) % ZONE_ICONS.length];
}

export const DEFAULT_PACK: QuestionPack = {
  packTitle: 'A2 Classroom Core Pack',
  level: 'A2',
  grammarHints: ['-s', '-ed / irreg', 'am/is/are + -ing', 'plural -s/-es', '-er / -est'],
  sets: [
    {
      id: 'set-1',
      name: 'Gaming & Tech',
      icon: '●',
      colorIndex: 0,
      words: [
        { word: 'battery', pos: 'n' },
        { word: 'choose', pos: 'v' },
        { word: 'controller', pos: 'n' },
        { word: 'crash', pos: 'v' },
        { word: 'slow', pos: 'adj' },
        { word: 'suddenly', pos: 'adv' },
      ],
      sentences: [
        {
          id: 's-1',
          before: 'My laptop screen',
          after: 'froze right before I won the match.',
          base: 'suddenly',
          answer: 'suddenly',
        },
        {
          id: 's-2',
          before: 'Last night, the new game',
          after: 'three times during the boss fight.',
          base: 'crash',
          answer: 'crashed',
        },
        {
          id: 's-3',
          before: 'Maya always',
          after: 'the fastest character when we race online.',
          base: 'choose',
          answer: 'chooses',
        },
        {
          id: 's-4',
          before: 'We need two extra',
          after: 'so everyone can play together.',
          base: 'controller',
          answer: 'controllers',
        },
        {
          id: 's-5',
          before: 'My tablet turned off because its',
          after: 'was at zero percent.',
          base: 'battery',
          answer: 'battery',
        },
        {
          id: 's-6',
          before: 'Our Wi-Fi is much',
          after: 'today than it was yesterday!',
          base: 'slow',
          answer: 'slower',
        },
      ],
    },
    {
      id: 'set-2',
      name: 'School Survival',
      icon: '▲',
      colorIndex: 1,
      words: [
        { word: 'carefully', pos: 'adv' },
        { word: 'difficult', pos: 'adj' },
        { word: 'forget', pos: 'v' },
        { word: 'nervous', pos: 'adj' },
        { word: 'study', pos: 'v' },
        { word: 'textbook', pos: 'n' },
      ],
      sentences: [
        {
          id: 's-7',
          before: 'Leo',
          after: 'his gym shoes at home again this morning.',
          base: 'forget',
          answer: 'forgot',
        },
        {
          id: 's-8',
          before: 'Be quiet! The students in Room 4',
          after: 'for a surprise math test right now.',
          base: 'study',
          answer: 'are studying',
        },
        {
          id: 's-9',
          before: 'Please put all your science',
          after: 'on the top shelf before lunch.',
          base: 'textbook',
          answer: 'textbooks',
        },
        {
          id: 's-10',
          before: 'I felt really',
          after: 'before giving my presentation in front of the class.',
          base: 'nervous',
          answer: 'nervous',
        },
        {
          id: 's-11',
          before: 'The last question on the history quiz was super',
          after: '.',
          base: 'difficult',
          answer: 'difficult',
        },
        {
          id: 's-12',
          before: 'She checked every single answer',
          after: 'before handing in her paper.',
          base: 'carefully',
          answer: 'carefully',
        },
      ],
    },
    {
      id: 'set-3',
      name: 'Kitchen Chaos',
      icon: '■',
      colorIndex: 2,
      words: [
        { word: 'burn', pos: 'v' },
        { word: 'mix', pos: 'v' },
        { word: 'recipe', pos: 'n' },
        { word: 'sandwich', pos: 'n' },
        { word: 'slowly', pos: 'adv' },
        { word: 'spicy', pos: 'adj' },
      ],
      sentences: [
        {
          id: 's-13',
          before: 'My brother',
          after: 'the garlic bread last night because he got distracted by his phone.',
          base: 'burn',
          answer: 'burned',
        },
        {
          id: 's-14',
          before: 'Look! Sam',
          after: 'hot sauce into the chocolate milkshake!',
          base: 'mix',
          answer: 'is mixing',
        },
        {
          id: 's-15',
          before: 'We made six huge cheese',
          after: 'for our movie marathon.',
          base: 'sandwich',
          answer: 'sandwiches',
        },
        {
          id: 's-16',
          before: "Nobody could read Grandma's old",
          after: 'because there was jam on the page.',
          base: 'recipe',
          answer: 'recipe',
        },
        {
          id: 's-17',
          before: 'That red curry was way too',
          after: 'for me, so I drank three glasses of water.',
          base: 'spicy',
          answer: 'spicy',
        },
        {
          id: 's-18',
          before: 'Stir the hot soup',
          after: "so it doesn't splash on the counter.",
          base: 'slowly',
          answer: 'slowly',
        },
      ],
    },
    {
      id: 'set-4',
      name: 'Secret Superpowers',
      icon: '★',
      colorIndex: 3,
      words: [
        { word: 'catch', pos: 'v' },
        { word: 'costume', pos: 'n' },
        { word: 'easily', pos: 'adv' },
        { word: 'invisible', pos: 'adj' },
        { word: 'lift', pos: 'v' },
        { word: 'strong', pos: 'adj' },
      ],
      sentences: [
        {
          id: 's-19',
          before: 'Yesterday, the mysterious hero',
          after: 'a falling meteor with one hand.',
          base: 'catch',
          answer: 'caught',
        },
        {
          id: 's-20',
          before: 'Every morning, Captain Nova',
          after: 'a parked school bus just to warm up.',
          base: 'lift',
          answer: 'lifts',
        },
        {
          id: 's-21',
          before: 'Both twin superheroes keep their neon',
          after: 'hidden under their beds.',
          base: 'costume',
          answer: 'costumes',
        },
        {
          id: 's-22',
          before: 'If I drink this blue potion, I turn completely',
          after: 'for ten minutes.',
          base: 'invisible',
          answer: 'invisible',
        },
        {
          id: 's-23',
          before: 'Everyone knows Maya is the',
          after: 'kid in the whole neighborhood.',
          base: 'strong',
          answer: 'strongest',
        },
        {
          id: 's-24',
          before: 'With her laser vision, she solved the giant metal puzzle',
          after: '.',
          base: 'easily',
          answer: 'easily',
        },
      ],
    },
  ],
};
