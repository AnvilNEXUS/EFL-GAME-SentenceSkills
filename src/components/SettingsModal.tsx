import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  FileJson,
  Layers,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CEFR_PRESETS, getZoneColorVars } from '../data/defaultPack';
import { CEFRLevel, ImportMode, PromptConfig, QuestionPack } from '../types';
import {
  downloadTextFile,
  exportPackToJson,
  generateLLMPrompt,
  parseAndValidatePack,
} from '../utils/packUtils';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pack: QuestionPack;
  onImportPack: (incoming: QuestionPack, mode: ImportMode) => void;
  onUpdatePackMeta: (patch: Partial<Pick<QuestionPack, 'packTitle' | 'level'>>) => void;
  onDeleteSet: (setId: string) => void;
  onRestoreDefault: () => void;
}

const LEVELS: CEFRLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

const TOPIC_SUGGESTIONS = [
  'Travel & Airports, Cafe Culture, Smart Homes, Weekend Plans',
  'School Life, Sports & Fitness, Nature & Weather, Space',
  'Remote Work, Job Interviews, Tech Startups, Team Meetings',
  'Street Food, Music Festivals, City Transport, Cinema',
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  pack,
  onImportPack,
  onUpdatePackMeta,
  onDeleteSet,
  onRestoreDefault,
}) => {
  const [activeSection, setActiveSection] = useState<'prompt' | 'packs'>('prompt');

  // Prompt builder configuration
  const [promptConfig, setPromptConfig] = useState<PromptConfig>({
    numSets: 4,
    wordsPerSet: 6,
    level: pack.level,
    topics: '',
    audience: 'Teens (13-17)',
    grammarFocus: CEFR_PRESETS[pack.level].defaultGrammarFocus,
    includePos: true,
    extraNotes: '',
  });

  const [copied, setCopied] = useState(false);

  // Import / Upload state
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    warnings?: string[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const generatedPrompt = useMemo(
    () => generateLLMPrompt(promptConfig),
    [promptConfig]
  );

  if (!isOpen) return null;

  const totalSentences = pack.sets.reduce((acc, s) => acc + s.sentences.length, 0);

  const handleLevelChange = (newLevel: CEFRLevel) => {
    setPromptConfig((prev) => {
      const wasDefaultGrammar =
        prev.grammarFocus.trim() === '' ||
        prev.grammarFocus === CEFR_PRESETS[prev.level].defaultGrammarFocus;
      return {
        ...prev,
        level: newLevel,
        grammarFocus: wasDefaultGrammar
          ? CEFR_PRESETS[newLevel].defaultGrammarFocus
          : prev.grammarFocus,
      };
    });
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for restricted iframe clipboard permissions
      const textarea = document.createElement('textarea');
      textarea.value = generatedPrompt;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadPrompt = () => {
    const filename = `efl-prompt-${promptConfig.level.toLowerCase()}-${promptConfig.numSets}sets.txt`;
    downloadTextFile(generatedPrompt, filename, 'text/plain;charset=utf-8');
  };

  const processRawJson = (rawText: string) => {
    const result = parseAndValidatePack(rawText);
    if (!result.ok) {
      setStatusMessage({ type: 'error', text: result.error });
      return;
    }
    onImportPack(result.pack, importMode);
    const addedSentences = result.pack.sets.reduce((sum, s) => sum + s.sentences.length, 0);
    setStatusMessage({
      type: 'success',
      text:
        importMode === 'merge'
          ? `Merged ${result.pack.sets.length} set${result.pack.sets.length === 1 ? '' : 's'} (${addedSentences} sentences) into your active pack.`
          : `Replaced active pack with "${result.pack.packTitle}" (${result.pack.sets.length} sets, ${addedSentences} sentences).`,
      warnings: result.warnings.length > 0 ? result.warnings : undefined,
    });
    setPasteText('');
    setShowPasteBox(false);
  };

  const handleFileSelected = (file: File | undefined | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processRawJson(String(reader.result ?? ''));
    };
    reader.onerror = () => {
      setStatusMessage({ type: 'error', text: 'Could not read the selected file.' });
    };
    reader.readAsText(file);
  };

  const handleDownloadPack = () => {
    const json = exportPackToJson(pack);
    const slug = pack.packTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(
      json,
      `efl-set-pack-${slug || pack.level.toLowerCase()}.json`,
      'application/json;charset=utf-8'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[90dvh] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <h2
              id="settings-modal-title"
              className="text-lg font-extrabold tracking-tight text-[var(--text)] whitespace-nowrap"
            >
              Pack Settings & Prompt Builder
            </h2>
            <span className="hidden sm:inline text-xs font-medium text-[var(--text-muted)] truncate">
              {pack.level} · {pack.sets.length} sets · {totalSentences} sentences
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Navigation Bar inside Modal */}
        <div className="px-5 py-2.5 bg-[var(--surface-2)] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
            <button
              type="button"
              onClick={() => setActiveSection('prompt')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                activeSection === 'prompt'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Prompt Builder
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('packs')}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                activeSection === 'packs'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <FileJson className="w-4 h-4" />
              Upload & Download Sets
            </button>
          </div>

          {/* Quick Download JSON button always reachable from modal header strip */}
          <button
            type="button"
            onClick={handleDownloadPack}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download Current Pack (.json)
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5">
          {activeSection === 'prompt' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Configurable Prompt Controls */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                {/* CEFR Level */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-muted)] mb-1.5">
                    English Level (CEFR)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {LEVELS.map((lvl) => {
                      const active = promptConfig.level === lvl;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => handleLevelChange(lvl)}
                          className={`py-2 rounded-lg text-sm font-extrabold border transition-colors ${
                            active
                              ? 'border-[var(--z0)] bg-[var(--z0-bg)] text-[var(--z0)]'
                              : 'border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)]'
                          }`}
                        >
                          {lvl}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                    {CEFR_PRESETS[promptConfig.level].shortDesc}
                  </p>
                </div>

                {/* Number of Sets & Words per Set */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                    <div className="flex items-center justify-between text-xs font-bold text-[var(--text-muted)] mb-2">
                      <label htmlFor="num-sets-range">Number of Sets</label>
                      <span className="font-mono-code tabular-nums text-sm text-[var(--text)]">
                        {promptConfig.numSets}
                      </span>
                    </div>
                    <input
                      id="num-sets-range"
                      type="range"
                      min={1}
                      max={8}
                      value={promptConfig.numSets}
                      onChange={(e) =>
                        setPromptConfig((p) => ({
                          ...p,
                          numSets: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[var(--z0)] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] font-mono-code text-[var(--text-dim)] mt-0.5">
                      <span>1</span>
                      <span>4</span>
                      <span>8</span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                    <span className="block text-xs font-bold text-[var(--text-muted)] mb-2">
                      Words per Set
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {[4, 6, 8].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() =>
                            setPromptConfig((p) => ({ ...p, wordsPerSet: count }))
                          }
                          className={`py-1.5 rounded-lg text-sm font-extrabold font-mono-code border transition-colors ${
                            promptConfig.wordsPerSet === count
                              ? 'border-[var(--z0)] bg-[var(--z0-bg)] text-[var(--z0)]'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                          }`}
                        >
                          {count}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] font-mono-code tabular-nums text-[var(--text-dim)]">
                      {promptConfig.numSets * promptConfig.wordsPerSet} total sentences
                    </p>
                  </div>
                </div>

                {/* Topics / Themes */}
                <div>
                  <label
                    htmlFor="prompt-topics"
                    className="block text-xs font-bold text-[var(--text-muted)] mb-1.5"
                  >
                    Topics / Themes (comma-separated, or leave blank for auto)
                  </label>
                  <input
                    id="prompt-topics"
                    type="text"
                    value={promptConfig.topics}
                    onChange={(e) =>
                      setPromptConfig((p) => ({ ...p, topics: e.target.value }))
                    }
                    placeholder="e.g., Travel, Cafe Culture, Smart Homes, Sports"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-dim)]"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {TOPIC_SUGGESTIONS.map((idea, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setPromptConfig((p) => ({ ...p, topics: idea }))}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
                      >
                        {idea.split(',')[0]} + …
                      </button>
                    ))}
                  </div>
                </div>

                {/* Audience */}
                <div>
                  <label
                    htmlFor="prompt-audience"
                    className="block text-xs font-bold text-[var(--text-muted)] mb-1.5"
                  >
                    Learner Audience
                  </label>
                  <select
                    id="prompt-audience"
                    value={promptConfig.audience}
                    onChange={(e) =>
                      setPromptConfig((p) => ({
                        ...p,
                        audience: e.target.value as PromptConfig['audience'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]"
                  >
                    <option value="Kids (8-12)">Kids (8-12)</option>
                    <option value="Teens (13-17)">Teens (13-17)</option>
                    <option value="Adults / General">Adults / General</option>
                    <option value="Business / Workplace">Business / Workplace</option>
                  </select>
                </div>

                {/* Grammar Focus */}
                <div>
                  <label
                    htmlFor="prompt-grammar"
                    className="block text-xs font-bold text-[var(--text-muted)] mb-1.5"
                  >
                    Grammar & Transformation Focus
                  </label>
                  <input
                    id="prompt-grammar"
                    type="text"
                    value={promptConfig.grammarFocus}
                    onChange={(e) =>
                      setPromptConfig((p) => ({ ...p, grammarFocus: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]"
                  />
                </div>

                {/* Extra Teacher Notes + POS Toggle */}
                <div>
                  <label
                    htmlFor="prompt-notes"
                    className="block text-xs font-bold text-[var(--text-muted)] mb-1.5"
                  >
                    Extra Notes (optional)
                  </label>
                  <input
                    id="prompt-notes"
                    type="text"
                    value={promptConfig.extraNotes}
                    onChange={(e) =>
                      setPromptConfig((p) => ({ ...p, extraNotes: e.target.value }))
                    }
                    placeholder="e.g., British English, light humor, include phrasal verbs"
                    className="w-full px-3 py-2 rounded-lg text-sm bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder:text-[var(--text-dim)]"
                  />
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={promptConfig.includePos}
                    onChange={(e) =>
                      setPromptConfig((p) => ({ ...p, includePos: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[var(--z0)] rounded"
                  />
                  Include part-of-speech labels (n, v, adj, adv)
                </label>
              </div>

              {/* Right Column: Live Prompt & Sample JSON Preview */}
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--text)]">
                      Ready-to-Use Prompt & Sample JSON
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Copy or download this prompt, run it in any AI assistant, then upload the JSON in the next tab.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyPrompt}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-[var(--correct)]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy Prompt
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPrompt}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      Download Prompt (.txt)
                    </button>
                  </div>
                </div>

                <textarea
                  readOnly
                  value={generatedPrompt}
                  aria-label="Generated prompt with sample JSON structure"
                  rows={22}
                  className="w-full rounded-xl p-3.5 font-mono-code text-xs leading-relaxed bg-[var(--bg)] text-[var(--text)] border border-[var(--border)] resize-none select-text"
                />
              </div>
            </div>
          ) : (
            /* Tab 2: Upload, Merge/Replace, Download, and Active Sets Manager */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Upload & Import */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[var(--text)] mb-1">
                    Upload JSON Set Pack
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    Choose whether imported sets should merge alongside your current sets or replace them completely.
                  </p>
                </div>

                {/* Merge vs Replace Mode Selector */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`p-3 rounded-xl text-left border transition-colors ${
                      importMode === 'merge'
                        ? 'border-[var(--z0)] bg-[var(--z0-bg)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div
                      className="text-sm font-extrabold flex items-center gap-1.5"
                      style={{
                        color: importMode === 'merge' ? 'var(--z0)' : 'var(--text)',
                      }}
                    >
                      <Layers className="w-4 h-4" />
                      Merge with current sets
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Keep your existing {pack.sets.length} set{pack.sets.length === 1 ? '' : 's'} and append the new sets.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`p-3 rounded-xl text-left border transition-colors ${
                      importMode === 'replace'
                        ? 'border-[var(--z0)] bg-[var(--z0-bg)]'
                        : 'border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div
                      className="text-sm font-extrabold flex items-center gap-1.5"
                      style={{
                        color: importMode === 'replace' ? 'var(--z0)' : 'var(--text)',
                      }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      Replace current sets
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Swap out all current sets with the uploaded pack.
                    </p>
                  </button>
                </div>

                {/* Dropzone + Explicit Upload Button */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    handleFileSelected(file);
                  }}
                  className={`rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center gap-3 transition-colors ${
                    isDragging
                      ? 'border-[var(--z0)] bg-[var(--z0-bg)]'
                      : 'border-[var(--border-strong)] bg-[var(--surface-2)]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json,.txt"
                    className="hidden"
                    onChange={(e) => {
                      handleFileSelected(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />

                  <Upload className="w-7 h-7 text-[var(--text-muted)]" />
                  <div>
                    <p className="text-sm font-bold text-[var(--text)]">
                      Drop a JSON set pack here, or choose a file
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Accepts standard JSON set packs or legacy zone/sentence packs
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-90 transition-opacity"
                    >
                      <Upload className="w-4 h-4" />
                      Upload JSON Pack ({importMode === 'merge' ? 'Merge' : 'Replace'})
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPasteBox((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-bold border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <ClipboardPaste className="w-4 h-4" />
                      {showPasteBox ? 'Hide Paste Box' : 'Paste JSON'}
                    </button>
                  </div>
                </div>

                {/* Optional Paste JSON Drawer */}
                {showPasteBox && (
                  <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                    <label
                      htmlFor="paste-json-area"
                      className="text-xs font-bold text-[var(--text-muted)]"
                    >
                      Paste JSON output directly (markdown code fences are stripped automatically)
                    </label>
                    <textarea
                      id="paste-json-area"
                      rows={7}
                      value={pasteText}
                      onChange={(e) => setPasteText(e.target.value)}
                      placeholder='{ "packTitle": "...", "level": "B1", "sets": [ ... ] }'
                      className="w-full rounded-lg p-2.5 font-mono-code text-xs bg-[var(--bg)] text-[var(--text)] border border-[var(--border)] select-text"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => processRawJson(pasteText)}
                        disabled={!pasteText.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] disabled:opacity-40 hover:opacity-90 transition-opacity"
                      >
                        Import Pasted JSON ({importMode === 'merge' ? 'Merge' : 'Replace'})
                      </button>
                    </div>
                  </div>
                )}

                {/* Validation Status Feedback (Icon + Text, WCAG accessible) */}
                {statusMessage && (
                  <div
                    role="status"
                    className="p-3.5 rounded-xl border flex items-start gap-2.5 text-sm"
                    style={
                      statusMessage.type === 'success'
                        ? {
                            borderColor: 'var(--correct-border)',
                            backgroundColor: 'var(--correct-bg)',
                            color: 'var(--correct)',
                          }
                        : {
                            borderColor: 'var(--danger)',
                            backgroundColor: 'var(--danger-bg)',
                            color: 'var(--danger)',
                          }
                    }
                  >
                    {statusMessage.type === 'success' ? (
                      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className="font-bold">{statusMessage.text}</p>
                      {statusMessage.warnings && (
                        <ul className="mt-1 list-disc list-inside text-xs opacity-90">
                          {statusMessage.warnings.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column: Download Pack & Active Sets List */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                {/* Export / Download Settings */}
                <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col gap-3">
                  <h3 className="text-sm font-extrabold text-[var(--text)]">
                    Download Set Pack (.json)
                  </h3>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-8">
                      <label
                        htmlFor="pack-title-input"
                        className="block text-[11px] font-bold text-[var(--text-muted)] mb-1"
                      >
                        Pack Title
                      </label>
                      <input
                        id="pack-title-input"
                        type="text"
                        value={pack.packTitle}
                        onChange={(e) =>
                          onUpdatePackMeta({ packTitle: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg text-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]"
                      />
                    </div>
                    <div className="col-span-4">
                      <label
                        htmlFor="pack-level-select"
                        className="block text-[11px] font-bold text-[var(--text-muted)] mb-1"
                      >
                        Level
                      </label>
                      <select
                        id="pack-level-select"
                        value={pack.level}
                        onChange={(e) =>
                          onUpdatePackMeta({ level: e.target.value as CEFRLevel })
                        }
                        className="w-full px-2 py-1.5 rounded-lg text-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--text)]"
                      >
                        {LEVELS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPack}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold bg-[var(--text)] text-[var(--bg)] hover:opacity-90 transition-opacity"
                  >
                    <Download className="w-4 h-4" />
                    Download JSON Set Pack ({pack.sets.length} sets)
                  </button>
                </div>

                {/* Active Sets Inventory */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[var(--text)]">
                      Active Sets ({pack.sets.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreDefault();
                        setStatusMessage({
                          type: 'success',
                          text: 'Restored the built-in A2 Classroom Core Pack (4 sets, 24 sentences).',
                        });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restore Default Pack
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5 max-h-[250px] overflow-y-auto pr-1">
                    {pack.sets.map((set) => {
                      const c = getZoneColorVars(set.colorIndex);
                      return (
                        <div
                          key={set.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="text-sm font-bold shrink-0"
                              style={{ color: c.color }}
                            >
                              {set.icon}
                            </span>
                            <span className="text-sm font-bold text-[var(--text)] truncate">
                              {set.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs font-mono-code tabular-nums text-[var(--text-muted)]">
                              {set.words.length}w · {set.sentences.length}s
                            </span>
                            <button
                              type="button"
                              disabled={pack.sets.length <= 1}
                              onClick={() => onDeleteSet(set.id)}
                              title={
                                pack.sets.length <= 1
                                  ? 'At least one set must remain'
                                  : `Remove ${set.name}`
                              }
                              aria-label={`Remove ${set.name}`}
                              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-bg)] disabled:opacity-25 disabled:pointer-events-none transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
