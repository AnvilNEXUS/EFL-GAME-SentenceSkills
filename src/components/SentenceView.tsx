import React from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { getZoneColorVars } from '../data/defaultPack';
import { FlattenedSentence, QuestionSet } from '../types';
import { needsSpaceAfterBlank, needsSpaceBeforeBlank, pad2 } from '../utils/packUtils';

interface SentenceViewProps {
  sets: QuestionSet[];
  sentences: FlattenedSentence[];
  order: number[];
  currentIndex: number;
  revealed: boolean;
  showBank: boolean;
  timerPct: number;
  timerPulse: boolean;
  onToggleReveal: () => void;
  onNavigate: (delta: number) => void;
  onJumpToSet: (setId: string) => void;
}

export const SentenceView: React.FC<SentenceViewProps> = ({
  sets,
  sentences,
  order,
  currentIndex,
  revealed,
  showBank,
  timerPct,
  timerPulse,
  onToggleReveal,
  onNavigate,
  onJumpToSet,
}) => {
  if (sentences.length === 0) {
    return (
      <section className="flex flex-1 items-center justify-center p-8 text-[var(--text-muted)]">
        No sentences loaded. Open Settings to import or restore a pack.
      </section>
    );
  }

  const safeOrderIdx = order[currentIndex] ?? 0;
  const sentence = sentences[safeOrderIdx] ?? sentences[0];
  const activeSet = sets.find((s) => s.id === sentence.setId) ?? sets[0];
  const colors = getZoneColorVars(sentence.colorIndex);

  const totalTextLen =
    sentence.before.length + sentence.answer.length + sentence.after.length;
  const sentenceFontSize =
    totalTextLen > 115
      ? 'clamp(1.65rem, 3.3vw, 3.25rem)'
      : totalTextLen > 85
        ? 'clamp(1.9rem, 3.9vw, 3.85rem)'
        : 'clamp(2.15rem, 4.5vw, 4.4rem)';

  const changed = sentence.base.toLowerCase() !== sentence.answer.toLowerCase();
  const spaceBefore = needsSpaceBeforeBlank(sentence.before);
  const spaceAfter = needsSpaceAfterBlank(sentence.after);

  return (
    <section
      className="relative flex flex-1 min-h-0 flex-col w-full"
      aria-label="Sentence View"
    >
      {/* Countdown Timer Bar */}
      <div
        className={`absolute top-0 left-0 w-full h-[5px] z-10 overflow-hidden ${
          timerPulse ? 'animate-timer-pulse' : ''
        }`}
      >
        <div
          className="h-full transition-[width] duration-75 linear"
          style={{ width: `${timerPct}%`, backgroundColor: colors.color }}
        />
      </div>

      {/* Main Centered Projection Stage */}
      <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-14 sm:px-20 lg:px-28 py-6 text-center overflow-y-auto">
        {/* Edge Previous / Next Buttons */}
        <button
          type="button"
          onClick={() => onNavigate(-1)}
          aria-label="Previous sentence"
          className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-12 sm:w-16 h-24 sm:h-40 rounded-2xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] transition-colors"
        >
          <ChevronLeft className="w-8 h-8 sm:w-11 sm:h-11" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate(1)}
          aria-label="Next sentence"
          className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-12 sm:w-16 h-24 sm:h-40 rounded-2xl flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface)] hover:text-[var(--text)] transition-colors"
        >
          <ChevronRight className="w-8 h-8 sm:w-11 sm:h-11" strokeWidth={2} />
        </button>

        {/* Meta Row: Set title + number + Zone Jump controls */}
        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mb-6 sm:mb-9">
          <div className="flex items-center gap-2.5 text-[clamp(0.95rem,1.45vw,1.3rem)] font-bold">
            <span style={{ color: colors.color }}>{sentence.setIcon}</span>
            <span style={{ color: colors.color }}>{sentence.setName}</span>
            <span className="text-[var(--text-dim)]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-code tabular-nums text-[var(--text-muted)]">
              {pad2(sentence.displayNumber)} / {pad2(sentences.length)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {sets.map((s) => {
              const sc = getZoneColorVars(s.colorIndex);
              const isCurrent = s.id === activeSet.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onJumpToSet(s.id)}
                  title={`Jump to ${s.name}`}
                  aria-label={`Jump to ${s.name}`}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold border transition-transform duration-150 hover:scale-105"
                  style={
                    isCurrent
                      ? {
                          color: sc.color,
                          borderColor: sc.color,
                          backgroundColor: sc.bg,
                        }
                      : {
                          color: 'var(--text-muted)',
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--surface)',
                        }
                  }
                >
                  {s.icon}
                </button>
              );
            })}
          </div>
        </div>

        {/* Giant Projected Sentence with Properly Sized Inline Filled Blank */}
        <div
          className="max-w-[96%] font-bold leading-[1.4] tracking-[-0.015em] text-[var(--text)] [text-wrap:balance]"
          style={{ fontSize: sentenceFontSize }}
        >
          {sentence.before && (
            <span>
              {sentence.before}
              {spaceBefore ? ' ' : ''}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleReveal}
            aria-label={revealed ? `Answer: ${sentence.answer}. Click to hide.` : 'Click to reveal answer'}
            className="blank-inline cursor-pointer rounded-t-[10px] rounded-b-[4px] mx-1 px-[0.38em] py-[0.04em] border-b-[5px]"
            style={
              revealed
                ? {
                    minWidth: 'clamp(120px, 12vw, 220px)',
                    color: colors.color,
                    borderBottomColor: colors.color,
                    backgroundColor: colors.bg,
                  }
                : {
                    minWidth: 'clamp(150px, 16vw, 290px)',
                    color: 'transparent',
                    borderBottomColor: 'var(--text-muted)',
                    backgroundColor: 'var(--surface)',
                  }
            }
          >
            {revealed ? sentence.answer : '\u00A0'}
          </button>

          {sentence.after && (
            <span>
              {spaceAfter ? ' ' : ''}
              {sentence.after}
            </span>
          )}
        </div>

        {/* Fixed-height Action & Grammar Transformation Slot (zero layout shift) */}
        <div className="min-h-[52px] mt-6 sm:mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onToggleReveal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition-colors whitespace-nowrap"
          >
            {revealed ? (
              <>
                <EyeOff className="w-4 h-4" />
                Hide Answer
              </>
            ) : (
              <>
                <Eye className="w-4 h-4" />
                Reveal Answer
              </>
            )}
          </button>

          {revealed && changed && (
            <div
              className="flex items-center gap-2 text-[clamp(1rem,1.55vw,1.35rem)] font-semibold text-[var(--text-muted)]"
              aria-live="polite"
            >
              <span>{sentence.base}</span>
              <span aria-hidden="true" style={{ color: colors.color }}>
                →
              </span>
              <strong className="font-extrabold text-[var(--text)]">
                {sentence.answer}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Word Bank Bar for the Active Zone */}
      {showBank && activeSet && (
        <div className="px-4 py-3 bg-[var(--surface)] border-t border-[var(--border)] flex items-center justify-center flex-wrap gap-2.5 sm:gap-3.5">
          {activeSet.words.map((w) => {
            const isMatchedBase =
              revealed && w.word.toLowerCase() === sentence.base.toLowerCase();
            return (
              <span
                key={w.word}
                className="px-3.5 sm:px-5 py-2 rounded-[11px] font-extrabold leading-none transition-colors duration-150"
                style={
                  isMatchedBase
                    ? {
                        fontSize: 'clamp(1.15rem, 2vw, 1.85rem)',
                        backgroundColor: colors.bg,
                        color: colors.color,
                        border: `2px solid ${colors.color}`,
                      }
                    : {
                        fontSize: 'clamp(1.15rem, 2vw, 1.85rem)',
                        backgroundColor: 'var(--surface-2)',
                        color: 'var(--text)',
                        border: '1.5px solid var(--border)',
                      }
                }
              >
                {w.word}
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
};
