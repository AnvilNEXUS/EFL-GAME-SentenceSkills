import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { getZoneColorVars } from '../data/defaultPack';
import { QuestionSet } from '../types';
import { needsSpaceAfterBlank, needsSpaceBeforeBlank, pad2 } from '../utils/packUtils';

interface ZoneMatchViewProps {
  activeSet: QuestionSet | undefined;
  sentenceOffset: number;
  selectedWord: string | null;
  solvedIds: Set<string>;
  onSelectWord: (word: string | null) => void;
  onSolveSentence: (sentenceId: string) => void;
  onToggleSentence: (sentenceId: string) => void;
}

export const ZoneMatchView: React.FC<ZoneMatchViewProps> = ({
  activeSet,
  sentenceOffset,
  selectedWord,
  solvedIds,
  onSelectWord,
  onSolveSentence,
  onToggleSentence,
}) => {
  const [shakingId, setShakingId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  if (!activeSet) {
    return (
      <section className="flex flex-1 items-center justify-center p-8 text-[var(--text-muted)]">
        No set selected. Open Settings to import or restore a pack.
      </section>
    );
  }

  const colors = getZoneColorVars(activeSet.colorIndex);
  const matchedBases = new Set(
    activeSet.sentences
      .filter((s) => solvedIds.has(s.id))
      .map((s) => s.base.toLowerCase())
  );

  const solvedCount = activeSet.sentences.filter((s) => solvedIds.has(s.id)).length;
  const allSolved = solvedCount === activeSet.sentences.length && activeSet.sentences.length > 0;

  const stripColsClass =
    activeSet.words.length <= 4
      ? 'grid-cols-2 sm:grid-cols-4'
      : activeSet.words.length <= 6
        ? 'grid-cols-3 lg:grid-cols-6'
        : 'grid-cols-2 sm:grid-cols-4';

  const triggerShake = (sentenceId: string) => {
    setShakingId(null);
    requestAnimationFrame(() => {
      setShakingId(sentenceId);
      setFeedbackMsg('Not a match for that blank — check context and try another.');
    });
    window.setTimeout(() => {
      setShakingId((prev) => (prev === sentenceId ? null : prev));
    }, 380);
  };

  const handleBlankClick = (sentenceId: string, baseWord: string, isSolved: boolean) => {
    if (selectedWord) {
      if (isSolved) return;
      if (selectedWord.toLowerCase() === baseWord.toLowerCase()) {
        onSolveSentence(sentenceId);
        onSelectWord(null);
        setFeedbackMsg(null);
      } else {
        triggerShake(sentenceId);
      }
    } else {
      onToggleSentence(sentenceId);
      setFeedbackMsg(null);
    }
  };

  return (
    <section className="flex flex-1 min-h-0 flex-col w-full" aria-label="Zone Match">
      {/* Compact Set Header + Live Guidance Strip */}
      <div className="px-4 py-2 bg-[var(--surface)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2.5 font-bold">
          <span style={{ color: colors.color }}>{activeSet.icon}</span>
          <span style={{ color: colors.color }}>{activeSet.name}</span>
          <span className="text-[var(--text-dim)]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-code tabular-nums text-[var(--text-muted)]">
            {solvedCount} / {activeSet.sentences.length} matched
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm font-medium">
          {allSolved ? (
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--correct)]">
              <CheckCircle2 className="w-4 h-4" />
              Set complete
            </span>
          ) : selectedWord ? (
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-muted)]">
                Placing{' '}
                <strong className="font-bold" style={{ color: colors.color }}>
                  “{selectedWord}”
                </strong>{' '}
                — click a blank
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectWord(null);
                  setFeedbackMsg(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          ) : feedbackMsg ? (
            <span className="text-[var(--danger)] font-semibold" role="status">
              {feedbackMsg}
            </span>
          ) : (
            <span className="text-[var(--text-muted)]">
              Pick a word to match, or click any blank directly to reveal
            </span>
          )}
        </div>
      </div>

      {/* Top Word Bank Strip */}
      <div
        className={`px-4 py-2.5 bg-[var(--surface)] border-b border-[var(--border)] grid gap-2.5 ${stripColsClass}`}
      >
        {activeSet.words.map((item) => {
          const isMatched = matchedBases.has(item.word.toLowerCase());
          const isSelected =
            selectedWord !== null &&
            selectedWord.toLowerCase() === item.word.toLowerCase() &&
            !isMatched;

          return (
            <button
              key={item.word}
              type="button"
              disabled={isMatched}
              onClick={() => {
                if (isMatched) return;
                setFeedbackMsg(null);
                onSelectWord(isSelected ? null : item.word);
              }}
              className={`flex items-center justify-center rounded-[11px] px-2.5 py-2 font-extrabold leading-tight transition-all duration-150 select-none ${
                isMatched
                  ? 'opacity-25 line-through cursor-default bg-[var(--surface-2)] border-2 border-transparent'
                  : isSelected
                    ? '-translate-y-0.5'
                    : 'bg-[var(--surface-2)] border-2 border-[var(--border)] hover:bg-[var(--surface-hover)] hover:-translate-y-0.5'
              }`}
              style={{
                fontSize: 'clamp(1.15rem, 2.05vw, 1.95rem)',
                ...(isSelected
                  ? {
                      border: `2px solid ${colors.color}`,
                      boxShadow: `0 0 0 2px ${colors.bg}`,
                      backgroundColor: colors.bg,
                      color: colors.color,
                    }
                  : { color: 'var(--text)' }),
              }}
            >
              {item.word}
            </button>
          );
        })}
      </div>

      {/* Stacked Sentences with Properly Sized Inline Blanks */}
      <div
        className={`flex-1 min-h-0 px-3.5 sm:px-6 lg:px-8 py-2.5 flex flex-col gap-2 ${
          activeSet.sentences.length > 6 ? 'overflow-y-auto' : 'justify-evenly'
        }`}
      >
        {activeSet.sentences.map((s, idx) => {
          const isSolved = solvedIds.has(s.id);
          const isShaking = shakingId === s.id;
          const displayNum = sentenceOffset + idx + 1;
          const spaceBefore = needsSpaceBeforeBlank(s.before);
          const spaceAfter = needsSpaceAfterBlank(s.after);
          const isArmedTarget = Boolean(selectedWord) && !isSolved;

          return (
            <div
              key={s.id}
              className={`${
                activeSet.sentences.length <= 6 ? 'flex-1' : 'min-h-[68px]'
              } flex items-center gap-3.5 px-4 py-2 rounded-[12px] bg-[var(--surface)] border-[1.5px] border-[var(--border)] font-semibold leading-[1.32]`}
              style={{
                fontSize:
                  activeSet.sentences.length > 6
                    ? 'clamp(1.05rem, 1.75vw, 1.65rem)'
                    : 'clamp(1.18rem, 2.05vw, 2rem)',
              }}
            >
              <span
                className="font-extrabold font-mono-code tabular-nums min-w-[2.4ch] shrink-0"
                style={{ color: colors.color }}
              >
                {pad2(displayNum)}.
              </span>

              <div className="flex-1 text-[var(--text)]">
                {s.before && (
                  <span>
                    {s.before}
                    {spaceBefore ? ' ' : ''}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleBlankClick(s.id, s.base, isSolved)}
                  aria-label={
                    isSolved
                      ? `Solved: ${s.answer}`
                      : selectedWord
                        ? `Place ${selectedWord} in sentence ${displayNum}`
                        : `Reveal blank for sentence ${displayNum}`
                  }
                  className={`blank-inline cursor-pointer rounded-t-[8px] rounded-b-[3px] mx-1 px-[0.38em] py-[0.03em] border-b-[3.5px] ${
                    isShaking ? 'animate-gentle-shake' : ''
                  }`}
                  style={
                    isShaking
                      ? {
                          minWidth: 'clamp(115px, 11vw, 195px)',
                          color: 'transparent',
                          borderBottomColor: 'var(--danger)',
                          backgroundColor: 'var(--danger-bg)',
                        }
                      : isSolved
                        ? {
                            minWidth: 'clamp(100px, 9.5vw, 165px)',
                            color: 'var(--correct)',
                            borderBottomColor: 'var(--correct)',
                            backgroundColor: 'var(--correct-bg)',
                          }
                        : isArmedTarget
                          ? {
                              minWidth: 'clamp(120px, 11.5vw, 200px)',
                              color: 'transparent',
                              borderBottomColor: colors.color,
                              backgroundColor: colors.bg,
                              outline: `1.5px dashed ${colors.border}`,
                            }
                          : {
                              minWidth: 'clamp(120px, 11.5vw, 200px)',
                              color: 'transparent',
                              borderBottomColor: 'var(--text-muted)',
                              backgroundColor: 'var(--surface-2)',
                            }
                  }
                >
                  {isSolved ? s.answer : '\u00A0'}
                </button>

                {s.after && (
                  <span>
                    {spaceAfter ? ' ' : ''}
                    {s.after}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
