import { CEFR_PRESETS, getZoneIcon } from '../data/defaultPack';
import {
  CEFRLevel,
  FlattenedSentence,
  PromptConfig,
  QuestionPack,
  QuestionSet,
  SentenceItem,
  WordItem,
} from '../types';

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function needsSpaceBeforeBlank(before: string): boolean {
  if (!before) return false;
  return !/[(\["'—-]$/.test(before);
}

export function needsSpaceAfterBlank(after: string): boolean {
  if (!after) return false;
  return !/^[.,!?;:'")\]—-]/.test(after);
}

export function flattenSentences(sets: QuestionSet[]): FlattenedSentence[] {
  let num = 1;
  const result: FlattenedSentence[] = [];
  for (const set of sets) {
    for (const s of set.sentences) {
      result.push({
        ...s,
        displayNumber: num++,
        setId: set.id,
        setName: set.name,
        setIcon: set.icon,
        colorIndex: set.colorIndex,
      });
    }
  }
  return result;
}

export function normalizeSetsVisuals(sets: QuestionSet[]): QuestionSet[] {
  let sCounter = 1;
  return sets.map((set, idx) => ({
    ...set,
    id: `set-${idx + 1}`,
    icon: set.icon && set.icon.trim().length > 0 ? set.icon.trim() : getZoneIcon(idx),
    colorIndex: idx % 8,
    sentences: set.sentences.map((s) => ({
      ...s,
      id: `s-${sCounter++}`,
    })),
  }));
}

export function mergeQuestionPacks(current: QuestionPack, incoming: QuestionPack): QuestionPack {
  const combinedSets = normalizeSetsVisuals([
    ...current.sets,
    ...incoming.sets.map((s, idx) => ({
      ...s,
      icon: getZoneIcon(current.sets.length + idx),
      colorIndex: (current.sets.length + idx) % 8,
    })),
  ]);

  const mergedHints = Array.from(
    new Set([...current.grammarHints, ...incoming.grammarHints])
  ).slice(0, 7);

  return {
    packTitle: current.packTitle,
    level: current.level,
    grammarHints: mergedHints.length > 0 ? mergedHints : CEFR_PRESETS[current.level].defaultGrammarHints,
    sets: combinedSets,
  };
}

export function exportPackToJson(pack: QuestionPack): string {
  const cleanPayload = {
    packTitle: pack.packTitle,
    level: pack.level,
    grammarHints: pack.grammarHints,
    sets: pack.sets.map((set) => ({
      name: set.name,
      words: set.words.map((w) => ({ word: w.word, pos: w.pos })),
      sentences: set.sentences.map((s) => ({
        before: s.before,
        after: s.after,
        base: s.base,
        answer: s.answer,
      })),
    })),
  };
  return JSON.stringify(cleanPayload, null, 2);
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

const VALID_LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export function parseAndValidatePack(
  rawText: string
): { ok: true; pack: QuestionPack; warnings: string[] } | { ok: false; error: string } {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'The uploaded file or pasted text is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFences(rawText));
  } catch (err) {
    return {
      ok: false,
      error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'JSON root must be an object containing a "sets" array.' };
  }

  const obj = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  const rawLevel = typeof obj.level === 'string' ? obj.level.toUpperCase().trim() : 'A2';
  const level: CEFRLevel = (VALID_LEVELS as string[]).includes(rawLevel)
    ? (rawLevel as CEFRLevel)
    : 'A2';

  const packTitle =
    typeof obj.packTitle === 'string' && obj.packTitle.trim()
      ? obj.packTitle.trim()
      : `${level} Custom Pack`;

  const grammarHints: string[] = Array.isArray(obj.grammarHints)
    ? obj.grammarHints
        .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
        .map((h) => h.trim())
    : CEFR_PRESETS[level].defaultGrammarHints;

  const rawSets: QuestionSet[] = [];

  // Format A: Recommended nested format { sets: [{ name, words, sentences }] }
  if (Array.isArray(obj.sets)) {
    for (let i = 0; i < obj.sets.length; i++) {
      const entry = obj.sets[i];
      if (!entry || typeof entry !== 'object') {
        return { ok: false, error: `Set #${i + 1} is not a valid object.` };
      }
      const sObj = entry as Record<string, unknown>;
      const name =
        typeof sObj.name === 'string' && sObj.name.trim()
          ? sObj.name.trim()
          : `Set ${i + 1}`;

      if (!Array.isArray(sObj.words) || sObj.words.length === 0) {
        return { ok: false, error: `Set "${name}" must include a non-empty "words" array.` };
      }
      if (!Array.isArray(sObj.sentences) || sObj.sentences.length === 0) {
        return { ok: false, error: `Set "${name}" must include a non-empty "sentences" array.` };
      }

      const words: WordItem[] = [];
      for (const w of sObj.words) {
        if (typeof w === 'string' && w.trim()) {
          words.push({ word: w.trim(), pos: '' });
        } else if (w && typeof w === 'object') {
          const wObj = w as Record<string, unknown>;
          if (typeof wObj.word === 'string' && wObj.word.trim()) {
            words.push({
              word: wObj.word.trim(),
              pos: typeof wObj.pos === 'string' ? wObj.pos.trim() : '',
            });
          }
        }
      }

      if (words.length === 0) {
        return { ok: false, error: `Set "${name}" has no valid word entries.` };
      }

      const wordMapLower = new Map<string, string>();
      words.forEach((w) => wordMapLower.set(w.word.toLowerCase(), w.word));

      const sentences: SentenceItem[] = [];
      for (let j = 0; j < sObj.sentences.length; j++) {
        const rawSent = sObj.sentences[j];
        if (!rawSent || typeof rawSent !== 'object') {
          return { ok: false, error: `Sentence #${j + 1} in "${name}" is not a valid object.` };
        }
        const sentObj = rawSent as Record<string, unknown>;
        const before = typeof sentObj.before === 'string' ? sentObj.before.trim() : '';
        const after = typeof sentObj.after === 'string' ? sentObj.after.trim() : '';
        const baseRaw = typeof sentObj.base === 'string' ? sentObj.base.trim() : '';
        const answer = typeof sentObj.answer === 'string' ? sentObj.answer.trim() : '';

        if (!baseRaw || !answer) {
          return {
            ok: false,
            error: `Sentence #${j + 1} in "${name}" is missing a valid "base" or "answer" field.`,
          };
        }
        if (!before && !after) {
          return {
            ok: false,
            error: `Sentence #${j + 1} in "${name}" must have text in "before" or "after".`,
          };
        }

        let canonicalBase = wordMapLower.get(baseRaw.toLowerCase());
        if (!canonicalBase) {
          canonicalBase = baseRaw;
          wordMapLower.set(baseRaw.toLowerCase(), canonicalBase);
          words.push({ word: canonicalBase, pos: '' });
          warnings.push(`Added missing base word "${canonicalBase}" to "${name}".`);
        }

        sentences.push({
          id: `tmp-${i}-${j}`,
          before,
          after,
          base: canonicalBase,
          answer,
        });
      }

      rawSets.push({
        id: `set-${i + 1}`,
        name,
        icon: getZoneIcon(i),
        colorIndex: i % 8,
        words,
        sentences,
      });
    }
  }
  // Format B: Legacy flat format { zones: [...], sentences: [...] }
  else if (Array.isArray(obj.zones) && Array.isArray(obj.sentences)) {
    const zoneList = obj.zones as Record<string, unknown>[];
    const sentList = obj.sentences as Record<string, unknown>[];

    for (let i = 0; i < zoneList.length; i++) {
      const z = zoneList[i];
      if (!z || typeof z !== 'object') continue;
      const zId = z.id ?? i + 1;
      const name = typeof z.name === 'string' && z.name.trim() ? z.name.trim() : `Zone ${i + 1}`;
      const words: WordItem[] = Array.isArray(z.words)
        ? z.words
            .filter((w): w is Record<string, unknown> => Boolean(w && typeof w === 'object'))
            .map((w) => ({
              word: String(w.word ?? '').trim(),
              pos: String(w.pos ?? '').trim(),
            }))
            .filter((w) => w.word.length > 0)
        : [];

      const zoneSentences: SentenceItem[] = sentList
        .filter((s) => s && typeof s === 'object' && s.zone === zId)
        .map((s, j) => ({
          id: `tmp-${i}-${j}`,
          before: String(s.before ?? '').trim(),
          after: String(s.after ?? '').trim(),
          base: String(s.base ?? '').trim(),
          answer: String(s.answer ?? '').trim(),
        }))
        .filter((s) => s.base && s.answer);

      if (words.length > 0 && zoneSentences.length > 0) {
        rawSets.push({
          id: `set-${i + 1}`,
          name,
          icon: typeof z.icon === 'string' && z.icon.trim() ? z.icon.trim() : getZoneIcon(i),
          colorIndex: i % 8,
          words,
          sentences: zoneSentences,
        });
      }
    }
  } else {
    return {
      ok: false,
      error: 'JSON must contain a "sets" array (or legacy "zones" and "sentences" arrays).',
    };
  }

  if (rawSets.length === 0) {
    return { ok: false, error: 'No valid question sets were found in this JSON pack.' };
  }

  return {
    ok: true,
    pack: {
      packTitle,
      level,
      grammarHints: grammarHints.length > 0 ? grammarHints : CEFR_PRESETS[level].defaultGrammarHints,
      sets: normalizeSetsVisuals(rawSets),
    },
    warnings,
  };
}

export function generateLLMPrompt(config: PromptConfig): string {
  const preset = CEFR_PRESETS[config.level];
  const totalItems = config.numSets * config.wordsPerSet;
  const topicsBlock = config.topics.trim()
    ? `Use these specific topics/themes (one per set): ${config.topics.trim()}.`
    : `Invent ${config.numSets} distinct, engaging, classroom-friendly themes suited to ${config.audience}.`;

  const grammarLine = config.grammarFocus.trim() || preset.defaultGrammarFocus;
  const extraLine = config.extraNotes.trim()
    ? `\n- Additional teacher instructions: ${config.extraNotes.trim()}`
    : '';

  const samplePack = {
    packTitle: `${config.level} ${config.topics.trim() ? config.topics.split(',')[0].trim() : 'Classroom'} Set Pack`,
    level: config.level,
    grammarHints: preset.defaultGrammarHints,
    sets: [
      {
        name: 'Travel & Airports',
        words: [
          { word: 'boarding', pos: 'n' },
          { word: 'check', pos: 'v' },
          { word: 'crowded', pos: 'adj' },
          { word: 'delay', pos: 'v' },
          { word: 'luggage', pos: 'n' },
          { word: 'quickly', pos: 'adv' },
        ].slice(0, Math.min(config.wordsPerSet, 6)),
        sentences: [
          {
            before: 'Heavy fog',
            after: 'our morning flight to Lisbon by two hours.',
            base: 'delay',
            answer: 'delayed',
          },
          {
            before: 'Please walk',
            after: 'to Gate 14 because the doors are closing soon.',
            base: 'quickly',
            answer: 'quickly',
          },
        ],
      },
    ],
  };

  return `You are an experienced EFL curriculum designer creating a classroom vocabulary & grammar gap-fill set pack for an interactive smartboard display.

TASK:
Generate a single valid JSON object containing ${config.numSets} themed question set${config.numSets === 1 ? '' : 's'}, with exactly ${config.wordsPerSet} target words and ${config.wordsPerSet} gap-fill sentences per set (${totalItems} items total).

SPECIFICATIONS:
- CEFR Level: ${preset.label} (${preset.shortDesc})
- Learner Audience: ${config.audience}
- Themes: ${topicsBlock}
- Grammar & Transformation Focus: ${grammarLine}
- Sentence Style: ${preset.sentenceGuidance}
- Part-of-Speech Labels: ${config.includePos ? 'Include concise POS labels ("n", "v", "adj", "adv", "phr v") on every word.' : 'Leave "pos" as an empty string "" or omit it.'}${extraLine}

STRICT JSON RULES:
1. Output ONLY raw, valid JSON (no markdown commentary before or after).
2. Inside every set, the "words" array must have exactly ${config.wordsPerSet} unique base words sorted alphabetically.
3. Inside every set, the "sentences" array must have exactly ${config.wordsPerSet} sentences — using EACH word from that set's "words" array as "base" EXACTLY ONCE (1-to-1 match).
4. Each sentence's "base" field MUST match the exact spelling of its corresponding entry in "words".
5. The "answer" field is the grammatically correct form that fills the blank (either the unchanged base word or a level-appropriate transformation, such as tense, plural, comparative, or word form).
6. Split each sentence cleanly into "before" (text before the blank) and "after" (text after the blank). Do NOT put underscores (___) or extra spaces inside "before" or "after".
7. Ensure every sentence has unmistakable context clues so only one word from that set fits naturally.
8. Include 4–6 short "grammarHints" strings for the classroom toolkit strip.

SAMPLE JSON STRUCTURE (follow this exact schema):
${JSON.stringify(samplePack, null, 2)}`;
}
