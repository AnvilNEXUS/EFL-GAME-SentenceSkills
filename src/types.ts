export type CEFRLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export type ActivityTab = 'wordbank' | 'sentence' | 'zonematch';

export type ImportMode = 'replace' | 'merge';

export interface WordItem {
  word: string;
  pos: string;
}

export interface SentenceItem {
  id: string;
  before: string;
  after: string;
  base: string;
  answer: string;
}

export interface QuestionSet {
  id: string;
  name: string;
  icon: string;
  colorIndex: number;
  words: WordItem[];
  sentences: SentenceItem[];
}

export interface QuestionPack {
  packTitle: string;
  level: CEFRLevel;
  grammarHints: string[];
  sets: QuestionSet[];
}

export interface FlattenedSentence extends SentenceItem {
  displayNumber: number;
  setId: string;
  setName: string;
  setIcon: string;
  colorIndex: number;
}

export interface PromptConfig {
  numSets: number;
  wordsPerSet: number;
  level: CEFRLevel;
  topics: string;
  audience: 'Kids (8-12)' | 'Teens (13-17)' | 'Adults / General' | 'Business / Workplace';
  grammarFocus: string;
  includePos: boolean;
  extraNotes: string;
}
