import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { SCICALC_TECHNIQUES } from '../data/libraryData';
import { CalculatorModel, SciCalcTechnique } from '../types';
import { StackedMath } from '../components/StackedMath';
import { ScientificCalculator } from '../components/ScientificCalculator';
import { CalcCoachPreset, SCI_CALC_PRESETS } from '../utils/sciCalcEngine';
import { SPRING_PILL } from '../utils/motionPresets';

interface SciCalcGuideScreenProps {
  calculatorModel: CalculatorModel;
  onChangeCalculatorModel: (model: CalculatorModel) => void;
  onBack: () => void;
  stackedFractions: boolean;
}

type SciCalcTab = 'calculator' | 'tricks';

const FILTER_TABS: ('All Tricks' | SciCalcTechnique['category'])[] = [
  'All Tricks',
  'SHIFT + SOLVE',
  'STAT Regression',
  'Complex / Polar',
  'Integration',
];

export const SciCalcGuideScreen: React.FC<SciCalcGuideScreenProps> = ({
  calculatorModel,
  onChangeCalculatorModel,
  onBack,
  stackedFractions,
}) => {
  const [activeTab, setActiveTab] = useState<SciCalcTab>('calculator');
  const [coachedPreset, setCoachedPreset] = useState<CalcCoachPreset | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const [activeFilter, setActiveFilter] = useState<'All Tricks' | SciCalcTechnique['category']>('All Tricks');
  const [selectedTechId, setSelectedTechId] = useState<string>(SCICALC_TECHNIQUES[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(2);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const selectedTechnique =
    SCICALC_TECHNIQUES.find((t) => t.id === selectedTechId) ?? SCICALC_TECHNIQUES[0];

  const visibleTechniques =
    activeFilter === 'All Tricks'
      ? SCICALC_TECHNIQUES
      : SCICALC_TECHNIQUES.filter((t) => t.category === activeFilter);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStepIndex((prev) => {
        if (prev >= selectedTechnique.keySteps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isPlaying, selectedTechnique.keySteps.length]);

  const handleReplay = () => {
    setActiveStepIndex(0);
    setIsPlaying(true);
  };

  const handleWatchTrick = (tech: SciCalcTechnique) => {
    setSelectedTechId(tech.id);
    setActiveStepIndex(0);
    setIsPlaying(true);
  };

  const handleTryOnCalculator = (tech: SciCalcTechnique) => {
    const matchedPreset =
      SCI_CALC_PRESETS.find((p) => p.id === tech.id) ?? SCI_CALC_PRESETS[0];
    setCoachedPreset({ ...matchedPreset });
    setActiveTab('calculator');
  };

  const toggleModel = () => {
    const next: CalculatorModel =
      calculatorModel.startsWith('Casio') ? 'Canon F-789SGA' : 'Casio fx-991ES PLUS';
    onChangeCalculatorModel(next);
  };

  const shortModelLabel = calculatorModel.startsWith('Casio') ? 'Casio fx-991ES' : calculatorModel;

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute top-16 -right-12 w-52 h-52 rounded-pill bg-purple-pale blur-3xl opacity-50"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-24 -left-12 w-48 h-48 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Frosted Fixed Topbar */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
        <div className="flex items-center gap-sm min-w-0">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface/80 transition-colors cursor-pointer"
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
          <h1 className="font-title text-section-title text-ink truncate">Sci-Calc</h1>
        </div>
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={toggleModel}
          className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
        >
          <span>{shortModelLabel}</span>
        </motion.button>
      </header>

      {/* Frosted Mode Switcher: Live Calculator vs Guided Tricks */}
      <div className="relative z-10 shrink-0 px-md pt-sm pb-xs">
        <div
          role="tablist"
          aria-label="Sci-Calc view mode"
          className="rug-glass-dock p-1 rounded-pill grid grid-cols-2 gap-1"
        >
          {(
            [
              { id: 'calculator', label: 'Live Calculator' },
              { id: 'tricks', label: 'Guided Tricks' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative z-0 h-8 px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap transition-colors cursor-pointer ${
                  active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="scicalc-mode-pill"
                    transition={SPRING_PILL}
                    className="absolute inset-0 bg-night rounded-pill z-0"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main ScrollView */}
      <main
        ref={mainRef}
        className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-sm pb-lg"
      >
        {activeTab === 'calculator' ? (
          <ScientificCalculator
            calculatorModel={calculatorModel}
            onChangeCalculatorModel={onChangeCalculatorModel}
            activePreset={coachedPreset}
            onClearPreset={() => setCoachedPreset(null)}
          />
        ) : (
          <>
            {/* Filter Chips (Zero native scrollbar) */}
            <div
              role="tablist"
              aria-label="Calculator technique filters"
              className="flex items-center gap-xs overflow-x-auto no-scrollbar shrink-0 py-0.5"
            >
              {FILTER_TABS.map((tab) => {
                const active = activeFilter === tab;
                return (
                  <motion.button
                    key={tab}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setActiveFilter(tab);
                      if (tab !== 'All Tricks') {
                        const match = SCICALC_TECHNIQUES.find((t) => t.category === tab);
                        if (match) {
                          setSelectedTechId(match.id);
                          setActiveStepIndex(0);
                        }
                      }
                    }}
                    className={`relative z-0 h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active ? 'text-night-foreground' : 'bg-card text-ink2 border border-edge hover:bg-surface'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="scicalc-filter-pill"
                        transition={SPRING_PILL}
                        className="absolute inset-0 bg-night rounded-pill z-0"
                      />
                    )}
                    <span className="relative z-10">{tab}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Hero Animated Keypress Stage Card */}
            <motion.section
              key={selectedTechnique.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="rug-glass-card border rounded-xl p-md flex flex-col gap-md"
            >
              <div className="flex items-start justify-between gap-sm">
                <h2 className="font-title text-section-title text-ink text-balance">{selectedTechnique.title}</h2>
                <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
                  {selectedTechnique.savesLabel}
                </span>
              </div>

              {/* Stacked-Fraction Engineering Equation Example */}
              <div className="bg-surface rounded-base p-sm border border-hairline flex items-center justify-between gap-sm">
                <span className="font-caption text-caption text-ink2">{selectedTechnique.solveForLabel}</span>
                {selectedTechnique.equationNum && selectedTechnique.equationDen ? (
                  <div className="flex items-center gap-xs">
                    <StackedMath
                      num={selectedTechnique.equationNum}
                      den={selectedTechnique.equationDen}
                      stacked={stackedFractions}
                    />
                    <span className="font-display text-math-display text-ink">=</span>
                    <span className="font-display text-math-display text-ink">{selectedTechnique.equationRhs}</span>
                  </div>
                ) : (
                  <span className="font-display text-math-display text-ink">{selectedTechnique.equationRhs}</span>
                )}
              </div>

              {/* Interactive Animated Calculator Keypad Preview */}
              <div className="bg-calc-shell text-calc-ink border border-calc-border rounded-lg p-md flex flex-col gap-sm font-mono">
                {/* LCD Screen Box */}
                <div className="bg-calc-well rounded-md p-sm flex flex-col gap-xs border border-calc-border">
                  <span className="text-meta text-calc-ink tabular-nums">
                    {selectedTechnique.keySteps[activeStepIndex]?.lcdPreview || selectedTechnique.lcdInput}
                  </span>
                  <div className="flex items-center justify-between">
                    <span className="text-caption text-calc-muted">{selectedTechnique.lcdLabel}</span>
                    <span className="text-section-title text-calc-lcd tabular-nums">{selectedTechnique.lcdOutput}</span>
                  </div>
                </div>

                {/* Visual Animated Keycap Grid with Numbered Tap Rings */}
                <div className="grid grid-cols-4 gap-xs pt-xs">
                  {selectedTechnique.keySteps.map((step, idx) => {
                    const isActive = idx === activeStepIndex;
                    const toneClass =
                      step.tone === 'red'
                        ? 'text-red border-calc-border'
                        : step.tone === 'yellow'
                          ? 'text-yellow border-yellow'
                          : step.tone === 'orange'
                            ? 'text-orange font-bold border-orange'
                            : 'text-calc-ink border-calc-border';

                    return (
                      <motion.button
                        key={step.stepNum}
                        type="button"
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          setIsPlaying(false);
                          setActiveStepIndex(idx);
                        }}
                        className={`relative rounded-sm p-sm flex items-center justify-center text-caption border transition-colors cursor-pointer ${
                          isActive
                            ? 'animate-tap-ring bg-orange text-[#121211] font-bold ring-4 ring-orange/35 border-orange'
                            : `bg-calc-well ${toneClass}`
                        }`}
                      >
                        <span>{step.key}</span>
                        <span
                          className={`absolute -top-1.5 -right-1.5 w-4 h-4 rounded-pill text-[10px] font-bold flex items-center justify-center ${
                            isActive
                              ? 'bg-calc-shell text-calc-ink'
                              : step.tone === 'yellow'
                                ? 'bg-yellow text-[#121211]'
                                : 'bg-[#f4f3ef] text-[#121211]'
                          }`}
                        >
                          {step.stepNum}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Playback + Live Faceplate Launch Controls */}
                <div className="flex items-center justify-between gap-2 pt-xs border-t border-calc-border">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => handleTryOnCalculator(selectedTechnique)}
                    className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 bg-orange text-[#121211] hover:opacity-95 cursor-pointer"
                  >
                    <span>Try on Calculator →</span>
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={handleReplay}
                    className="h-[34px] px-3 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-calc-well text-calc-ink border border-calc-border hover:bg-calc-shell cursor-pointer"
                  >
                    <span>{isPlaying ? 'Playing...' : 'Replay Clicks'}</span>
                  </motion.button>
                </div>
              </div>
            </motion.section>

            {/* More Engineering Calculator Techniques List */}
            <section className="flex flex-col gap-sm">
              {visibleTechniques
                .filter((t) => t.id !== selectedTechnique.id)
                .map((tech) => {
                  const badgeBg =
                    tech.badgeColor === 'blue'
                      ? 'bg-blue-pale'
                      : tech.badgeColor === 'purple'
                        ? 'bg-purple-pale'
                        : tech.badgeColor === 'orange'
                          ? 'bg-orange-pale'
                          : 'bg-green-pale';
                  return (
                    <motion.article
                      key={tech.id}
                      layout
                      className="rug-glass-card border rounded-lg p-md flex items-center justify-between gap-sm"
                    >
                      <div className="flex flex-col gap-xs min-w-0">
                        <span
                          className={`h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${badgeBg} text-ink w-fit`}
                        >
                          {tech.badgeLabel}
                        </span>
                        <h3 className="font-meta text-meta font-semibold text-ink">{tech.title}</h3>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        type="button"
                        onClick={() => handleWatchTrick(tech)}
                        className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
                      >
                        Watch Clicks
                      </motion.button>
                    </motion.article>
                  );
                })}
            </section>
          </>
        )}
      </main>
    </div>
  );
};
