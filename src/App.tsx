import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minimize2, Moon, Settings, Sun, Timer } from 'lucide-react';
import { DEFAULT_PACK, getZoneColorVars } from './data/defaultPack';
import { ActivityTab, ImportMode, QuestionPack } from './types';
import {
  flattenSentences,
  mergeQuestionPacks,
  normalizeSetsVisuals,
  shuffleArray,
} from './utils/packUtils';
import { MixedWordEntry, WordBankView } from './components/WordBankView';
import { SentenceView } from './components/SentenceView';
import { ZoneMatchView } from './components/ZoneMatchView';
import { SettingsModal } from './components/SettingsModal';

const STORAGE_PACK_KEY = 'efl_classroom_pack_v1';
const STORAGE_THEME_KEY = 'efl_classroom_theme_v1';
const TIMER_DURATION_MS = 20000;

function loadInitialPack(): QuestionPack {
  try {
    const saved = localStorage.getItem(STORAGE_PACK_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as QuestionPack;
      if (parsed && Array.isArray(parsed.sets) && parsed.sets.length > 0) {
        return {
          ...parsed,
          sets: normalizeSetsVisuals(parsed.sets),
        };
      }
    }
  } catch {
    // Fallback to default pack
  }
  return DEFAULT_PACK;
}

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  return 'dark';
}

export default function App() {
  const [pack, setPack] = useState<QuestionPack>(loadInitialPack);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [activeTab, setActiveTab] = useState<ActivityTab>('wordbank');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Activity 1: Word Bank state
  const [wbShowPos, setWbShowPos] = useState(true);
  const [wbMixMode, setWbMixMode] = useState(false);
  const [wbUsedWords, setWbUsedWords] = useState<Set<string>>(() => new Set());
  const [wbMixedOrder, setWbMixedOrder] = useState<MixedWordEntry[]>([]);

  // Derived flattened sentences for Activity 2
  const flattenedSentences = useMemo(() => flattenSentences(pack.sets), [pack.sets]);

  // Activity 2: Sentence View state
  const [svOrder, setSvOrder] = useState<number[]>(() =>
    flattenedSentences.map((_, i) => i)
  );
  const [svIndex, setSvIndex] = useState(0);
  const [svRevealed, setSvRevealed] = useState(false);
  const [svShowBank, setSvShowBank] = useState(true);
  const [svShuffled, setSvShuffled] = useState(false);

  // Timer state for Activity 2
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerPct, setTimerPct] = useState(0);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(20);
  const [timerPulse, setTimerPulse] = useState(false);
  const timerRafRef = useRef<number | null>(null);
  const timerStartRef = useRef<number>(0);

  // Activity 3: Zone Match state
  const [zmSetId, setZmSetId] = useState<string>(() => pack.sets[0]?.id ?? 'set-1');
  const [zmSelectedWord, setZmSelectedWord] = useState<string | null>(null);
  const [zmSolvedBySet, setZmSolvedBySet] = useState<Record<string, Set<string>>>({});

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Persist pack changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PACK_KEY, JSON.stringify(pack));
    } catch {
      // ignore
    }
  }, [pack]);

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Re-sync derived state when pack changes
  const resetActivityPointersForPack = useCallback((nextPack: QuestionPack) => {
    const flat = flattenSentences(nextPack.sets);
    setSvOrder(flat.map((_, i) => i));
    setSvIndex(0);
    setSvRevealed(false);
    setSvShuffled(false);
    setWbUsedWords(new Set());
    setWbMixedOrder(
      shuffleArray(
        nextPack.sets.flatMap((set) =>
          set.words.map((word) => ({
            word,
            setId: set.id,
            colorIndex: set.colorIndex,
          }))
        )
      )
    );
    setZmSetId((prev) =>
      nextPack.sets.some((s) => s.id === prev) ? prev : (nextPack.sets[0]?.id ?? 'set-1')
    );
    setZmSelectedWord(null);
    setZmSolvedBySet({});
  }, []);

  // Timer helpers
  const stopSentenceTimer = useCallback(() => {
    if (timerRafRef.current !== null) {
      cancelAnimationFrame(timerRafRef.current);
      timerRafRef.current = null;
    }
    setTimerRunning(false);
    setTimerPct(0);
    setTimerSecondsLeft(20);
    setTimerPulse(false);
  }, []);

  const toggleSentenceTimer = useCallback(() => {
    if (timerRunning) {
      stopSentenceTimer();
      return;
    }
    stopSentenceTimer();
    setTimerRunning(true);
    setTimerPulse(false);
    setTimerPct(100);
    setTimerSecondsLeft(20);
    timerStartRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - timerStartRef.current;
      const remaining = Math.max(0, TIMER_DURATION_MS - elapsed);
      const pct = (remaining / TIMER_DURATION_MS) * 100;
      setTimerPct(pct);
      setTimerSecondsLeft(Math.ceil(remaining / 1000));

      if (remaining > 0) {
        timerRafRef.current = requestAnimationFrame(tick);
      } else {
        timerRafRef.current = null;
        setTimerRunning(false);
        setTimerPct(0);
        setTimerSecondsLeft(0);
        setTimerPulse(true);
      }
    };

    timerRafRef.current = requestAnimationFrame(tick);
  }, [timerRunning, stopSentenceTimer]);

  useEffect(() => {
    return () => {
      if (timerRafRef.current !== null) {
        cancelAnimationFrame(timerRafRef.current);
      }
    };
  }, []);

  // Sentence View navigation
  const navigateSentence = useCallback(
    (delta: number) => {
      if (flattenedSentences.length === 0) return;
      setSvIndex((prev) => (prev + delta + flattenedSentences.length) % flattenedSentences.length);
      setSvRevealed(false);
      stopSentenceTimer();
    },
    [flattenedSentences.length, stopSentenceTimer]
  );

  // Keyboard shortcuts (safely disabled while Settings modal is open or typing)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (activeTab === 'sentence') {
        if (e.code === 'ArrowRight') {
          e.preventDefault();
          navigateSentence(1);
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          navigateSentence(-1);
        } else if (e.code === 'Space') {
          e.preventDefault();
          setSvRevealed((r) => !r);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, settingsOpen, navigateSentence]);

  const handleTabSwitch = (nextTab: ActivityTab) => {
    setActiveTab(nextTab);
    if (nextTab !== 'sentence') {
      stopSentenceTimer();
    }
  };

  const handleToggleMixMode = () => {
    setWbMixMode((prev) => {
      const next = !prev;
      if (next) {
        const allEntries: MixedWordEntry[] = pack.sets.flatMap((set) =>
          set.words.map((word) => ({
            word,
            setId: set.id,
            colorIndex: set.colorIndex,
          }))
        );
        setWbMixedOrder(shuffleArray(allEntries));
      }
      return next;
    });
  };

  const handleToggleUsedWord = (key: string) => {
    setWbUsedWords((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleToggleShuffle = () => {
    stopSentenceTimer();
    setSvShuffled((prev) => {
      const next = !prev;
      const baseIndices = flattenedSentences.map((_, i) => i);
      setSvOrder(next ? shuffleArray(baseIndices) : baseIndices);
      setSvIndex(0);
      setSvRevealed(false);
      return next;
    });
  };

  const handleJumpToSet = (setId: string) => {
    const targetIdx = svOrder.findIndex(
      (idx) => flattenedSentences[idx]?.setId === setId
    );
    if (targetIdx !== -1) {
      setSvIndex(targetIdx);
      setSvRevealed(false);
      stopSentenceTimer();
    }
  };

  // Zone Match active set + sentence number offset
  const activeZmSet = useMemo(
    () => pack.sets.find((s) => s.id === zmSetId) ?? pack.sets[0],
    [pack.sets, zmSetId]
  );

  const activeZmOffset = useMemo(() => {
    if (!activeZmSet) return 0;
    let offset = 0;
    for (const s of pack.sets) {
      if (s.id === activeZmSet.id) break;
      offset += s.sentences.length;
    }
    return offset;
  }, [pack.sets, activeZmSet]);

  const activeZmSolvedSet = useMemo(
    () => (activeZmSet ? zmSolvedBySet[activeZmSet.id] ?? new Set<string>() : new Set<string>()),
    [activeZmSet, zmSolvedBySet]
  );

  const handleZmSolve = (sentenceId: string) => {
    if (!activeZmSet) return;
    setZmSolvedBySet((prev) => {
      const nextSet = new Set(prev[activeZmSet.id] ?? []);
      nextSet.add(sentenceId);
      return { ...prev, [activeZmSet.id]: nextSet };
    });
  };

  const handleZmToggle = (sentenceId: string) => {
    if (!activeZmSet) return;
    setZmSolvedBySet((prev) => {
      const nextSet = new Set(prev[activeZmSet.id] ?? []);
      if (nextSet.has(sentenceId)) nextSet.delete(sentenceId);
      else nextSet.add(sentenceId);
      return { ...prev, [activeZmSet.id]: nextSet };
    });
  };

  const handleZmRevealAll = () => {
    if (!activeZmSet) return;
    setZmSolvedBySet((prev) => ({
      ...prev,
      [activeZmSet.id]: new Set(activeZmSet.sentences.map((s) => s.id)),
    }));
    setZmSelectedWord(null);
  };

  const handleZmReset = () => {
    if (!activeZmSet) return;
    setZmSolvedBySet((prev) => ({
      ...prev,
      [activeZmSet.id]: new Set(),
    }));
    setZmSelectedWord(null);
  };

  // Pack Settings handlers
  const handleImportPack = (incoming: QuestionPack, mode: ImportMode) => {
    stopSentenceTimer();
    const nextPack =
      mode === 'merge' ? mergeQuestionPacks(pack, incoming) : incoming;
    setPack(nextPack);
    resetActivityPointersForPack(nextPack);
  };

  const handleUpdatePackMeta = (
    patch: Partial<Pick<QuestionPack, 'packTitle' | 'level'>>
  ) => {
    setPack((prev) => ({ ...prev, ...patch }));
  };

  const handleDeleteSet = (setId: string) => {
    if (pack.sets.length <= 1) return;
    stopSentenceTimer();
    const remaining = normalizeSetsVisuals(
      pack.sets.filter((s) => s.id !== setId)
    );
    const nextPack: QuestionPack = { ...pack, sets: remaining };
    setPack(nextPack);
    resetActivityPointersForPack(nextPack);
  };

  const handleRestoreDefault = () => {
    stopSentenceTimer();
    setPack(DEFAULT_PACK);
    resetActivityPointersForPack(DEFAULT_PACK);
  };

  const toggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    } catch {
      // Ignore if blocked by iframe sandbox
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-[var(--bg)] text-[var(--text)] select-none">
      {/* ULTRA-SLIM TOP NAVIGATION BAR */}
      <header className="h-[54px] min-h-[54px] px-3 sm:px-4 flex items-center justify-between gap-2.5 bg-[var(--surface)] border-b border-[var(--border)] z-20">
        {/* Activity Mode Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto" aria-label="Activity Modes">
          {(
            [
              { id: 'wordbank', label: '1. Word Bank' },
              { id: 'sentence', label: '2. Sentence View' },
              { id: 'zonematch', label: '3. Zone Match' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabSwitch(tab.id)}
                className={`px-3 sm:px-3.5 py-1.5 rounded-[9px] text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[var(--text)] text-[var(--bg)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Mode micro-controls + Settings Gear + Theme + Fullscreen */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mode-specific micro controls */}
          <div className="flex items-center gap-1.5">
            {activeTab === 'wordbank' && (
              <>
                <button
                  type="button"
                  onClick={() => setWbShowPos((v) => !v)}
                  className={`h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border whitespace-nowrap transition-colors ${
                    wbShowPos
                      ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  POS
                </button>
                <button
                  type="button"
                  onClick={handleToggleMixMode}
                  className={`h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border whitespace-nowrap transition-colors ${
                    wbMixMode
                      ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  Mix
                </button>
                <button
                  type="button"
                  onClick={() => setWbUsedWords(new Set())}
                  className="h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] whitespace-nowrap transition-colors"
                >
                  Reset
                </button>
              </>
            )}

            {activeTab === 'sentence' && (
              <>
                <button
                  type="button"
                  onClick={() => setSvShowBank((v) => !v)}
                  className={`h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border whitespace-nowrap transition-colors ${
                    svShowBank
                      ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  Bank
                </button>
                <button
                  type="button"
                  onClick={toggleSentenceTimer}
                  title={timerRunning ? 'Stop 20s timer' : 'Start 20s countdown'}
                  className={`h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold font-mono-code tabular-nums border inline-flex items-center gap-1 whitespace-nowrap transition-colors ${
                    timerRunning
                      ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" />
                  {timerRunning ? `${timerSecondsLeft}s` : '20s'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleShuffle}
                  className={`h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border whitespace-nowrap transition-colors ${
                    svShuffled
                      ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                      : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  Shuffle
                </button>
              </>
            )}

            {activeTab === 'zonematch' && (
              <>
                <div className="flex items-center gap-1 max-w-[200px] sm:max-w-[300px] overflow-x-auto">
                  {pack.sets.map((s) => {
                    const sc = getZoneColorVars(s.colorIndex);
                    const isActive = activeZmSet?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setZmSetId(s.id);
                          setZmSelectedWord(null);
                        }}
                        title={s.name}
                        aria-label={`Select set: ${s.name}`}
                        className="w-8.5 h-8.5 rounded-lg border text-sm font-bold flex items-center justify-center shrink-0 transition-colors"
                        style={
                          isActive
                            ? {
                                color: sc.color,
                                borderColor: sc.border,
                                backgroundColor: sc.bg,
                              }
                            : {
                                color: 'var(--text-muted)',
                                borderColor: 'var(--border)',
                                backgroundColor: 'var(--surface-2)',
                              }
                        }
                      >
                        {s.icon}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleZmRevealAll}
                  className="h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] whitespace-nowrap transition-colors"
                >
                  Reveal
                </button>
                <button
                  type="button"
                  onClick={handleZmReset}
                  className="h-8.5 px-2.5 sm:px-3 rounded-lg text-xs sm:text-[13px] font-bold border bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] whitespace-nowrap transition-colors"
                >
                  Reset
                </button>
              </>
            )}
          </div>

          <div className="w-px h-5 bg-[var(--border)] mx-0.5" aria-hidden="true" />

          {/* Settings Gear Button */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Pack Settings & Prompt Builder"
            aria-label="Open Pack Settings and Prompt Builder"
            className={`w-8.5 h-8.5 rounded-lg border flex items-center justify-center transition-colors ${
              settingsOpen
                ? 'bg-[var(--z0-bg)] text-[var(--z0)] border-[var(--z0-border)]'
                : 'bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle Light and Dark Mode"
            className="w-8.5 h-8.5 rounded-lg border bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] flex items-center justify-center transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          {/* Fullscreen Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            aria-label="Toggle Fullscreen"
            className="w-8.5 h-8.5 rounded-lg border bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] flex items-center justify-center transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN STAGE */}
      <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'wordbank' && (
          <WordBankView
            sets={pack.sets}
            grammarHints={pack.grammarHints}
            showPos={wbShowPos}
            mixMode={wbMixMode}
            mixedOrder={wbMixedOrder}
            usedWordKeys={wbUsedWords}
            onToggleUsed={handleToggleUsedWord}
          />
        )}

        {activeTab === 'sentence' && (
          <SentenceView
            sets={pack.sets}
            sentences={flattenedSentences}
            order={svOrder}
            currentIndex={svIndex}
            revealed={svRevealed}
            showBank={svShowBank}
            timerPct={timerPct}
            timerPulse={timerPulse}
            onToggleReveal={() => setSvRevealed((r) => !r)}
            onNavigate={navigateSentence}
            onJumpToSet={handleJumpToSet}
          />
        )}

        {activeTab === 'zonematch' && (
          <ZoneMatchView
            activeSet={activeZmSet}
            sentenceOffset={activeZmOffset}
            selectedWord={zmSelectedWord}
            solvedIds={activeZmSolvedSet}
            onSelectWord={setZmSelectedWord}
            onSolveSentence={handleZmSolve}
            onToggleSentence={handleZmToggle}
          />
        )}
      </main>

      {/* SETTINGS MODAL */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        pack={pack}
        onImportPack={handleImportPack}
        onUpdatePackMeta={handleUpdatePackMeta}
        onDeleteSet={handleDeleteSet}
        onRestoreDefault={handleRestoreDefault}
      />
    </div>
  );
}
