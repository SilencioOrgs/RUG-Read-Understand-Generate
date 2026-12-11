import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation, ChatMessage, PdfDocumentItem, SourceCitationRequest, StudyMode, WorkedExample } from '../types';
import { SimulationStage } from '../components/SimulationStage';
import { StackedMath } from '../components/StackedMath';
import { computeLiveSimulationMetrics } from '../utils/stemMath';
import { buildBookmarkFromExample, createExampleBookmarkId, isEquationBookmarked } from '../utils/bookmarks';

interface TutorChatScreenProps {
  pdf: PdfDocumentItem;
  example: WorkedExample;
  studyMode: StudyMode;
  threeJsEnabled: boolean;
  darkMode: boolean;
  stackedFractions: boolean;
  attachedDiagramLabel: string | null;
  chatMessages: ChatMessage[];
  bookmarks: BookmarkedEquation[];
  onToggleBookmark: (item: BookmarkedEquation) => void;
  onSendMessage: (text: string, liveParams: Record<string, number | string>) => Promise<void>;
  isSending: boolean;
  chatError: string | null;
  onBack: () => void;
  onOpenCropReader: () => void;
  onOpenSciCalcCoach: () => void;
  onInspectSource: (citation: SourceCitationRequest) => void;
}

const QUICK_PROMPTS_BY_SIM: Record<WorkedExample['simulationType'], string[]> = {
  incline: ['Why does mass cancel out?', 'Explain Step 2', 'Casio keystrokes?'],
  projectile: ['How do I find flight time?', 'Explain Step 2', 'Casio keystrokes?'],
  integral: ['Explain the bounds & area', 'Explain Step 2', 'Casio keystrokes?'],
  circuit: ['How do I find R_th?', 'Explain Step 2', 'Casio keystrokes?'],
};

export const TutorChatScreen: React.FC<TutorChatScreenProps> = ({
  pdf,
  example,
  studyMode,
  threeJsEnabled,
  darkMode,
  stackedFractions,
  attachedDiagramLabel,
  chatMessages,
  bookmarks,
  onToggleBookmark,
  onSendMessage,
  isSending,
  chatError,
  onBack,
  onOpenCropReader,
  onOpenSciCalcCoach,
  onInspectSource,
}) => {
  const exampleBookmarkId = createExampleBookmarkId(pdf.id, example.id);
  const isExampleSaved = isEquationBookmarked(bookmarks, exampleBookmarkId);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [revealedSteps, setRevealedSteps] = useState(example.steps.length);
  const [inputValue, setInputValue] = useState('');

  const [angle, setAngle] = useState(example.defaultParams.angle);
  const [friction, setFriction] = useState(example.defaultParams.friction);
  const [mass, setMass] = useState(example.defaultParams.mass);
  const [velocity, setVelocity] = useState(example.defaultParams.velocity);
  const [upperBound, setUpperBound] = useState(example.defaultParams.upperBound);
  const [resistance, setResistance] = useState(example.defaultParams.resistance);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const liveComputation = useMemo(
    () =>
      computeLiveSimulationMetrics(example.simulationType, {
        angle,
        friction,
        mass,
        velocity,
        upperBound,
        resistance,
      }),
    [angle, friction, mass, velocity, upperBound, resistance, example.simulationType],
  );

  useEffect(() => {
    if (chatScrollRef.current && (chatMessages.length > 0 || isSending)) {
      chatScrollRef.current.scrollTo({
        top: chatScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [chatMessages.length, isSending]);

  const dispatchPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || isSending) return;
    setInputValue('');
    await onSendMessage(trimmed, {
      angle,
      friction,
      mass,
      velocity,
      upperBound,
      resistance,
      liveResult: liveComputation.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatchPrompt(inputValue);
  };

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute top-40 -right-12 w-52 h-52 rounded-pill bg-purple-pale blur-3xl opacity-50"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-32 -left-12 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Collapsible Top Split-Screen Simulation Stage */}
      <section className="relative z-20 shrink-0 bg-card border-b border-edge px-md py-sm flex flex-col gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <div className="flex items-center gap-xs min-w-0">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="w-9 h-9 rounded-pill bg-card border border-edge flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </motion.button>
            <span className="font-meta text-meta font-semibold text-ink truncate">
              {example.title.split(':')[0]}
            </span>
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
              {threeJsEnabled ? '3D + GSAP Sim' : '2D Schematic'}
            </span>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => setIsCollapsed((c) => !c)}
            className="h-[30px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
          >
            <span>{isCollapsed ? 'Expand ▼' : 'Collapse ▲'}</span>
          </motion.button>
        </div>

        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              key="sim-stage-body"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="bg-surface rounded-base border border-hairline p-sm flex flex-col gap-sm">
                <SimulationStage
                  type={example.simulationType}
                  enabled3D={threeJsEnabled}
                  darkMode={darkMode}
                  angle={angle}
                  friction={friction}
                  mass={mass}
                  velocity={velocity}
                  upperBound={upperBound}
                  resistance={resistance}
                  isPlaying={isPlaying}
                  resetSignal={resetSignal}
                />

                {/* Interactive Parameter Sliders + Play Controls */}
                {example.simulationType === 'incline' && (
                  <div className="grid grid-cols-2 gap-sm pt-xs border-t border-hairline">
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Angle θ</span>
                        <span className="font-mono text-ink">{angle}°</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={60}
                        step={1}
                        value={angle}
                        onChange={(e) => setAngle(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Friction μ_k</span>
                        <span className="font-mono text-ink">{friction.toFixed(2)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.5}
                        step={0.01}
                        value={friction}
                        onChange={(e) => setFriction(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                  </div>
                )}

                {example.simulationType === 'projectile' && (
                  <div className="grid grid-cols-2 gap-sm pt-xs border-t border-hairline">
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Angle θ</span>
                        <span className="font-mono text-ink">{angle}°</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={70}
                        step={1}
                        value={angle}
                        onChange={(e) => setAngle(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Speed v₀</span>
                        <span className="font-mono text-ink">{velocity} m/s</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={40}
                        step={1}
                        value={velocity}
                        onChange={(e) => setVelocity(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                  </div>
                )}

                {example.simulationType === 'integral' && (
                  <div className="grid grid-cols-1 gap-sm pt-xs border-t border-hairline">
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Upper Bound b</span>
                        <span className="font-mono text-ink">x = {upperBound}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={4}
                        step={0.5}
                        value={upperBound}
                        onChange={(e) => setUpperBound(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                  </div>
                )}

                {example.simulationType === 'circuit' && (
                  <div className="grid grid-cols-1 gap-sm pt-xs border-t border-hairline">
                    <label className="flex flex-col gap-xs cursor-pointer">
                      <div className="flex justify-between font-caption text-caption text-ink2 tabular-nums">
                        <span>Resistor R₁</span>
                        <span className="font-mono text-ink">{resistance} Ω</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={20}
                        step={1}
                        value={resistance}
                        onChange={(e) => setResistance(Number(e.target.value))}
                        className="rug-slider w-full"
                      />
                    </label>
                  </div>
                )}

                <div className="flex items-center justify-between gap-sm pt-xs border-t border-hairline">
                  <div className="flex items-center gap-xs min-w-0">
                    <span className="font-caption text-caption text-ink2 truncate">{liveComputation.label}:</span>
                    <span className="font-mono text-caption font-semibold text-ink tabular-nums shrink-0">
                      {liveComputation.value}
                    </span>
                  </div>
                  <div className="flex items-center gap-xs shrink-0">
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="h-7 px-2.5 text-[11px] font-semibold rounded-pill bg-card border border-edge text-ink hover:bg-stone transition-colors cursor-pointer"
                    >
                      {isPlaying ? 'Pause' : 'Play'}
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      onClick={() => {
                        setAngle(example.defaultParams.angle);
                        setFriction(example.defaultParams.friction);
                        setMass(example.defaultParams.mass);
                        setVelocity(example.defaultParams.velocity);
                        setUpperBound(example.defaultParams.upperBound);
                        setResistance(example.defaultParams.resistance);
                        setResetSignal((s) => s + 1);
                      }}
                      className="h-7 px-2.5 text-[11px] font-semibold rounded-pill bg-card border border-edge text-ink hover:bg-stone transition-colors cursor-pointer"
                    >
                      Reset
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Scrollable Chat Stream */}
      <main
        ref={chatScrollRef}
        className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-md pb-6"
      >
        {/* Detected Vector Diagram Card */}
        <article className="bg-card/85 backdrop-blur-xl border border-card ring-1 ring-line rounded-lg p-md flex items-center justify-between gap-sm">
          <div className="flex items-center gap-sm min-w-0">
            <div className="w-12 h-12 rounded-md bg-surface border border-hairline flex items-center justify-center shrink-0">
              <svg className="w-8 h-8" viewBox="0 0 40 40" fill="none" aria-hidden="true">
                <path d="M6 32L34 32L34 12Z" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinejoin="round" />
                <rect
                  x="18"
                  y="15"
                  width="8"
                  height="6"
                  transform="rotate(-28 18 15)"
                  fill="var(--color-blue-pale)"
                  stroke="var(--color-blue)"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-meta text-meta font-semibold text-ink text-balance truncate">
                {attachedDiagramLabel || `${example.figureLabel} Free-Body Diagram (p. ${example.pageNumber})`}
              </p>
              <p className="font-caption text-caption text-ink2 truncate">Cropped from {pdf.fileName}</p>
            </div>
          </div>
          <motion.button
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={onOpenCropReader}
            className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
          >
            Crop
          </motion.button>
        </article>

        {/* Tutor Solution Card */}
        <article className="bg-card border border-hairline rounded-lg p-md flex flex-col gap-md">
          {/* Block 1: Given & Target + Source Page Verification Pill */}
          <div className="flex items-start justify-between gap-xs">
            <div className="flex flex-wrap items-center gap-xs font-mono text-caption text-ink">
              {example.givens.map((g) => (
                <span
                  key={g}
                  className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-surface border border-hairline"
                >
                  {g}
                </span>
              ))}
              <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink">
                {example.findLabel}
              </span>
            </div>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() =>
                onInspectSource({
                  pageNumber: example.pageNumber,
                  claimLabel: example.title,
                  figureLabel: example.figureLabel,
                })
              }
              className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
              aria-label={`Verify solution source on page ${example.pageNumber}`}
            >
              <span>Verify · p. {example.pageNumber}</span>
            </motion.button>
          </div>

          {/* Block 2: Human-Paper Stacked Fraction Solution or Conceptual Note */}
          {studyMode === 'words' ? (
            <div className="bg-surface rounded-base p-md flex flex-col gap-sm">
              <span className="font-caption text-caption font-semibold text-ink2">
                Conceptual Breakdown (Pure Words Mode)
              </span>
              {example.steps.slice(0, revealedSteps).map((step, i) => (
                <motion.p
                  key={i}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-body text-body text-ink"
                >
                  <strong className="font-semibold">Step {i + 1}:</strong>{' '}
                  {step.conceptNote || step.expression || `${step.num} / ${step.den}`}
                </motion.p>
              ))}
            </div>
          ) : (
            <div className="bg-surface rounded-base p-md flex flex-col gap-md">
              {example.steps.slice(0, revealedSteps).map((step, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <StackedMath
                    lhs={i === 0 ? step.lhs : ' '}
                    num={step.num}
                    den={step.den}
                    expression={step.expression}
                    stacked={stackedFractions}
                    highlightResult={step.highlightResult}
                  />
                </motion.div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-xs">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={() => {
                setRevealedSteps((prev) => (prev < example.steps.length ? prev + 1 : 1));
              }}
              className="h-[36px] px-4 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
            >
              {revealedSteps < example.steps.length ? 'Reveal Next Step' : 'Step Through Again'}
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              onClick={onOpenSciCalcCoach}
              className="h-[36px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink hover:opacity-90 transition-opacity cursor-pointer"
            >
              Sci-Calc Guide
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              aria-pressed={isExampleSaved}
              onClick={() => onToggleBookmark(buildBookmarkFromExample(pdf, example))}
              className={`h-[36px] px-3 text-caption font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                isExampleSaved
                  ? 'bg-orange-pale border-orange text-orange-dark'
                  : 'bg-card border-edge text-ink hover:bg-surface'
              }`}
            >
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill={isExampleSaved ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
              <span>{isExampleSaved ? 'Saved' : 'Save Eq.'}</span>
            </motion.button>
          </div>
        </article>

        {/* Live Follow-Up Conversation Messages */}
        <AnimatePresence initial={false}>
          {chatMessages.map((msg) => (
            <motion.article
              key={msg.id}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`rounded-lg p-md flex flex-col gap-xs ${
                msg.role === 'user'
                  ? 'bg-night text-night-foreground ml-lg'
                  : 'bg-card border border-hairline mr-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-sm">
                <span
                  className={`font-caption text-[11px] font-semibold ${
                    msg.role === 'user' ? 'text-orange-pale' : 'text-ink2'
                  }`}
                >
                  {msg.role === 'user' ? 'You' : 'RUG Tutor'}
                </span>
                <span
                  className={`font-mono text-[10px] ${
                    msg.role === 'user' ? 'text-tertiary' : 'text-muted'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
              <p className="font-body text-body whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              {msg.role === 'assistant' && (
                <div className="pt-xs mt-xs border-t border-hairline flex items-center justify-between gap-xs">
                  <span className="font-caption text-[11px] text-ink2 truncate">
                    Cited from {pdf.fileName}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() =>
                      onInspectSource({
                        pageNumber: example.pageNumber,
                        claimLabel: `Tutor Answer · ${example.title}`,
                        figureLabel: example.figureLabel,
                      })
                    }
                    className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 bg-yellow-pale/80 text-ink border border-yellow/60 hover:bg-yellow-pale transition-colors cursor-pointer"
                  >
                    <span>Preview p. {example.pageNumber} ↗</span>
                  </motion.button>
                </div>
              )}
            </motion.article>
          ))}
        </AnimatePresence>

        {isSending && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-hairline rounded-lg p-md mr-sm flex items-center gap-sm"
          >
            <span className="flex items-center gap-1" aria-hidden="true">
              <span className="w-1.5 h-1.5 rounded-pill bg-orange animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-pill bg-orange animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-pill bg-orange animate-bounce [animation-delay:240ms]" />
            </span>
            <span className="font-meta text-meta text-ink2">Working through {example.figureLabel}...</span>
          </motion.div>
        )}

        {chatError && (
          <div className="bg-red-pale/45 border border-red/40 rounded-lg p-md text-meta text-ink">
            {chatError}
          </div>
        )}
      </main>

      {/* Pinned Bottom Quick-Prompts + Chat Input Bar */}
      <footer className="relative z-30 shrink-0 px-md pb-4 pt-xs bg-gradient-to-t from-surface via-surface/95 to-transparent flex flex-col gap-xs">
        {/* 1-Tap Quick-Prompt Chips (Zero native scrollbar) */}
        <div className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5">
          {QUICK_PROMPTS_BY_SIM[example.simulationType].map((q) => (
            <motion.button
              key={q}
              whileTap={{ scale: 0.95 }}
              type="button"
              disabled={isSending}
              onClick={() => dispatchPrompt(q)}
              className="h-7 px-3 text-[11px] font-semibold rounded-pill bg-card/90 text-ink2 border border-hairline hover:border-edge hover:text-ink whitespace-nowrap shrink-0 disabled:opacity-50 transition-colors cursor-pointer"
            >
              {q}
            </motion.button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-sm p-xs pl-md bg-card/95 backdrop-blur-xl border border-edge focus-within:border-orange focus-within:ring-2 focus-within:ring-orange/20 rounded-pill shadow-sm transition-all"
        >
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about Step 2 or circle diagram..."
            aria-label="Ask RUG Tutor"
            className="no-focus-ring flex-1 bg-transparent border-0 focus:ring-0 focus:outline-none font-meta text-meta text-ink placeholder:text-ink2 min-w-0"
          />
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="submit"
            disabled={isSending || !inputValue.trim()}
            aria-label="Send message"
            className="w-9 h-9 inline-flex items-center justify-center rounded-pill bg-night text-night-foreground shrink-0 disabled:opacity-50 hover:bg-night2 transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </motion.button>
        </form>
      </footer>
    </div>
  );
};
