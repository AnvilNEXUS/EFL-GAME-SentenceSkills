import React from 'react';
import { getZoneColorVars } from '../data/defaultPack';
import { QuestionSet, WordItem } from '../types';

export interface MixedWordEntry {
  word: WordItem;
  setId: string;
  colorIndex: number;
}

interface WordBankViewProps {
  sets: QuestionSet[];
  grammarHints: string[];
  showPos: boolean;
  mixMode: boolean;
  mixedOrder: MixedWordEntry[];
  usedWordKeys: Set<string>;
  onToggleUsed: (key: string) => void;
}

export const WordBankView: React.FC<WordBankViewProps> = ({
  sets,
  grammarHints,
  showPos,
  mixMode,
  mixedOrder,
  usedWordKeys,
  onToggleUsed,
}) => {
  const isScrollableZones = sets.length > 4;
  const isScrollableMix = mixedOrder.length > 24;

  const zoneGridColsClass =
    sets.length === 1
      ? 'grid-cols-1 max-w-4xl mx-auto w-full'
      : sets.length === 2
        ? 'grid-cols-1 md:grid-cols-2'
        : sets.length <= 4
          ? 'grid-cols-1 md:grid-cols-2 md:grid-rows-2'
          : 'grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 auto-rows-[minmax(255px,1fr)]';

  const getInnerWordsColsClass = (wordCount: number) => {
    if (wordCount <= 4) return 'grid-cols-2';
    if (wordCount <= 6) return 'grid-cols-2 sm:grid-cols-3';
    return 'grid-cols-2 sm:grid-cols-4';
  };

  return (
    <section className="flex flex-1 min-h-0 flex-col w-full" aria-label="Word Bank">
      <div
        className={`flex-1 min-h-0 p-3 sm:p-3.5 pb-2 grid gap-3 ${
          mixMode
            ? `grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 ${
                isScrollableMix
                  ? 'overflow-y-auto auto-rows-[minmax(108px,1fr)]'
                  : 'lg:grid-rows-4'
              }`
            : `${zoneGridColsClass} ${isScrollableZones ? 'overflow-y-auto' : ''}`
        }`}
      >
        {!mixMode
          ? sets.map((set) => {
              const colors = getZoneColorVars(set.colorIndex);
              return (
                <div
                  key={set.id}
                  className="flex flex-col gap-2.5 min-h-0 rounded-[14px] p-3 bg-[var(--surface)] shadow-[var(--shadow)]"
                  style={{ border: `2px solid ${colors.border}` }}
                >
                  <div
                    className="flex items-center justify-between gap-2 px-0.5 font-extrabold tracking-tight leading-none"
                    style={{
                      color: colors.color,
                      fontSize: 'clamp(0.95rem, 1.4vw, 1.3rem)',
                    }}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span aria-hidden="true">{set.icon}</span>
                      <span className="truncate">{set.name}</span>
                    </span>
                    <span className="text-xs font-semibold opacity-70 tabular-nums shrink-0">
                      {set.words.length} words
                    </span>
                  </div>

                  <div
                    className={`flex-1 min-h-0 grid gap-2 ${getInnerWordsColsClass(set.words.length)}`}
                  >
                    {set.words.map((item) => {
                      const key = `${set.id}::${item.word}`;
                      const isUsed = usedWordKeys.has(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => onToggleUsed(key)}
                          aria-pressed={isUsed}
                          className={`relative flex items-center justify-center rounded-[11px] px-2.5 py-2 text-center font-extrabold leading-tight tracking-[-0.015em] border-[1.5px] transition-all duration-150 select-none ${
                            isUsed
                              ? 'opacity-25 line-through decoration-[3px] bg-[var(--surface-2)] border-[var(--border)]'
                              : 'bg-[var(--surface-2)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:-translate-y-0.5 active:scale-[0.98]'
                          }`}
                          style={{
                            fontSize:
                              sets.length > 4 || set.words.length > 6
                                ? 'clamp(1.2rem, 2.15vw, 2.25rem)'
                                : 'clamp(1.45rem, 2.85vw, 2.95rem)',
                            color: 'var(--text)',
                          }}
                        >
                          <span className="break-words">{item.word}</span>
                          {showPos && item.pos && (
                            <span className="absolute top-1.5 right-2 text-[clamp(0.65rem,0.85vw,0.8rem)] font-bold lowercase text-[var(--text-muted)] bg-[var(--bg)] px-1.5 py-0.5 rounded-md leading-none opacity-90 pointer-events-none">
                              {item.pos}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          : mixedOrder.map((entry, idx) => {
              const colors = getZoneColorVars(entry.colorIndex);
              const key = `${entry.setId}::${entry.word.word}`;
              const isUsed = usedWordKeys.has(key);
              return (
                <button
                  key={`${key}-${idx}`}
                  type="button"
                  onClick={() => onToggleUsed(key)}
                  aria-pressed={isUsed}
                  className={`relative flex items-center justify-center rounded-[12px] px-3 py-2 text-center font-extrabold leading-tight tracking-[-0.015em] shadow-[var(--shadow)] transition-all duration-150 select-none ${
                    isUsed
                      ? 'opacity-25 line-through decoration-[3px] bg-[var(--surface-2)]'
                      : 'bg-[var(--surface-2)] hover:bg-[var(--surface-hover)] hover:-translate-y-0.5 active:scale-[0.98]'
                  }`}
                  style={{
                    border: `2px solid ${colors.border}`,
                    fontSize: 'clamp(1.25rem, 2.35vw, 2.5rem)',
                    color: 'var(--text)',
                  }}
                >
                  <span className="break-words">{entry.word.word}</span>
                  {showPos && entry.word.pos && (
                    <span className="absolute top-1.5 right-2 text-[clamp(0.65rem,0.85vw,0.8rem)] font-bold lowercase text-[var(--text-muted)] bg-[var(--bg)] px-1.5 py-0.5 rounded-md leading-none opacity-90 pointer-events-none">
                      {entry.word.pos}
                    </span>
                  )}
                </button>
              );
            })}
      </div>

      {/* Ultra-slim bottom grammar toolkit strip */}
      {grammarHints.length > 0 && (
        <footer className="h-11 min-h-11 flex items-center justify-center gap-3 sm:gap-5 px-4 bg-[var(--surface)] border-t border-[var(--border)] overflow-x-auto whitespace-nowrap">
          {grammarHints.map((hint, idx) => (
            <React.Fragment key={`${hint}-${idx}`}>
              {idx > 0 && (
                <span className="text-[var(--text-dim)] font-normal select-none" aria-hidden="true">
                  ·
                </span>
              )}
              <span
                className="font-bold text-[var(--text)]"
                style={{ fontSize: 'clamp(0.88rem, 1.35vw, 1.2rem)' }}
              >
                {hint}
              </span>
            </React.Fragment>
          ))}
        </footer>
      )}
    </section>
  );
};
