import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation } from '../types';
import { getBookmarkTopic } from '../utils/bookmarks';
import {
  areDimensionsEqual,
  CUSTOM_CHECK_PRESETS,
  DimensionalDomain,
  DimensionalValidationResult,
  DimensionVector,
  OVERRIDE_UNIT_PRESETS,
  validateAllBookmarks,
  validateBookmarkDimensions,
  validateEquationDimensions,
} from '../utils/dimensionalAnalysis';
import { StackedMath } from './StackedMath';

interface DimensionalValidatorModalProps {
  isOpen: boolean;
  bookmarks: BookmarkedEquation[];
  initialBookmarkId?: string | null;
  stackedFractions: boolean;
  onInspectSource: (bookmark: BookmarkedEquation) => void;
  onBrowseFormulas: () => void;
  onClose: () => void;
}

type ValidatorTab = 'bookmarks' | 'custom';

const DOMAIN_OPTIONS: DimensionalDomain[] = [
  'Physics',
  'Circuits',
  'Thermodynamics',
  'Calculus',
];

export const DimensionalValidatorModal: React.FC<DimensionalValidatorModalProps> = ({
  isOpen,
  bookmarks,
  initialBookmarkId,
  stackedFractions,
  onInspectSource,
  onBrowseFormulas,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<ValidatorTab>('bookmarks');
  const [selectedId, setSelectedId] = useState<string>(() => initialBookmarkId ?? bookmarks[0]?.id ?? '');
  const [overridesByBookmark, setOverridesByBookmark] = useState<
    Record<string, Record<string, DimensionVector>>
  >({});

  // Custom sandbox equation state
  const [customLhs, setCustomLhs] = useState(CUSTOM_CHECK_PRESETS[0].lhs);
  const [customRhs, setCustomRhs] = useState(CUSTOM_CHECK_PRESETS[0].rhs);
  const [customUnits, setCustomUnits] = useState(CUSTOM_CHECK_PRESETS[0].units);
  const [customDomain, setCustomDomain] = useState<DimensionalDomain>(CUSTOM_CHECK_PRESETS[0].domain);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(bookmarks.length > 0 ? 'bookmarks' : 'custom');
    if (initialBookmarkId && bookmarks.some((b) => b.id === initialBookmarkId)) {
      setSelectedId(initialBookmarkId);
    } else if (bookmarks.length > 0 && !bookmarks.some((b) => b.id === selectedId)) {
      setSelectedId(bookmarks[0].id);
    }
  }, [isOpen, initialBookmarkId, bookmarks, selectedId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeBookmark = useMemo(
    () => bookmarks.find((b) => b.id === selectedId) ?? bookmarks[0] ?? null,
    [bookmarks, selectedId],
  );

  // Batch audit across all bookmarks (incorporating any active user unit stress-tests)
  const batchAudit = useMemo(() => {
    const base = validateAllBookmarks(bookmarks);
    const resultsById: Record<string, DimensionalValidationResult> = { ...base.resultsById };
    let consistent = 0;
    let mismatched = 0;

    for (const bm of bookmarks) {
      const bmOverrides = overridesByBookmark[bm.id];
      const res =
        bmOverrides && Object.keys(bmOverrides).length > 0
          ? validateBookmarkDimensions(bm, bmOverrides)
          : resultsById[bm.id];
      resultsById[bm.id] = res;
      if (res.status === 'consistent') consistent++;
      else mismatched++;
    }

    return {
      total: bookmarks.length,
      consistent,
      mismatched,
      resultsById,
    };
  }, [bookmarks, overridesByBookmark]);

  const activeBookmarkOverrides = activeBookmark
    ? overridesByBookmark[activeBookmark.id] ?? {}
    : {};
  const hasActiveOverrides = Object.keys(activeBookmarkOverrides).length > 0;

  const activeBookmarkResult = activeBookmark
    ? batchAudit.resultsById[activeBookmark.id] ?? validateBookmarkDimensions(activeBookmark)
    : null;

  const customResult = useMemo(
    () =>
      validateEquationDimensions({
        lhs: customLhs,
        rhs: customRhs,
        units: customUnits,
        domain: customDomain,
      }),
    [customLhs, customRhs, customUnits, customDomain],
  );

  const displayedResult = activeTab === 'bookmarks' ? activeBookmarkResult : customResult;

  const handleOverrideSymbol = (symbol: string, presetId: string) => {
    if (!activeBookmark) return;
    if (presetId === '__default__') {
      setOverridesByBookmark((prev) => {
        const nextForBm = { ...(prev[activeBookmark.id] ?? {}) };
        delete nextForBm[symbol];
        return { ...prev, [activeBookmark.id]: nextForBm };
      });
      return;
    }
    const found = OVERRIDE_UNIT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setOverridesByBookmark((prev) => ({
      ...prev,
      [activeBookmark.id]: {
        ...(prev[activeBookmark.id] ?? {}),
        [symbol]: found.dimension,
      },
    }));
  };

  const handleResetOverrides = () => {
    if (!activeBookmark) return;
    setOverridesByBookmark((prev) => {
      const next = { ...prev };
      delete next[activeBookmark.id];
      return next;
    });
  };

  const applyCustomPreset = (presetId: string) => {
    const preset = CUSTOM_CHECK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCustomLhs(preset.lhs);
    setCustomRhs(preset.rhs);
    setCustomUnits(preset.units);
    setCustomDomain(preset.domain);
  };

  const isConsistent = displayedResult?.status === 'consistent';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="dimensional-validator-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Automated dimensional analysis validator"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="absolute inset-0 z-50 bg-surface flex flex-col overflow-hidden"
        >
          {/* Ambient Pastel Orbs for Lightweight Glass Depth */}
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-52 h-52 rounded-pill bg-green-pale blur-3xl opacity-45"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-16 -left-14 w-52 h-52 rounded-pill bg-blue-pale blur-3xl opacity-45"
            aria-hidden="true"
          />

          {/* Top App Bar */}
          <header className="relative z-20 shrink-0 min-h-[60px] px-md py-3 rug-glass-bar flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm min-w-0">
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={onClose}
                aria-label="Close dimensional validator"
                className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface/80 transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
              <div className="flex flex-col min-w-0">
                <h1 className="font-title text-section-title text-ink truncate">
                  Dimensional Validator
                </h1>
                <span className="font-caption text-[11px] text-ink2 truncate tabular-nums">
                  {batchAudit.total === 0
                    ? 'SI unit consistency engine'
                    : batchAudit.mismatched === 0
                      ? `${batchAudit.consistent}/${batchAudit.total} bookmarks SI consistent`
                      : `${batchAudit.mismatched} unit mismatch${batchAudit.mismatched === 1 ? '' : 'es'} detected`}
                </span>
              </div>
            </div>

            {activeTab === 'bookmarks' && hasActiveOverrides && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                type="button"
                onClick={handleResetOverrides}
                aria-label="Reset unit overrides"
                className="h-8 px-3 rounded-pill rug-glass-card border border-edge/80 text-caption font-semibold text-ink hover:bg-stone/50 transition-colors shrink-0 cursor-pointer"
              >
                Reset Units
              </motion.button>
            )}
          </header>

          {/* Main Scrollable Content */}
          <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-8 flex flex-col gap-md">
            {/* Mode Switcher: Bookmarked Audit vs Custom Check */}
            <div
              role="tablist"
              aria-label="Validator mode"
              className="rug-glass-dock rounded-pill p-1 grid grid-cols-2 gap-1 shrink-0"
            >
              {(
                [
                  { id: 'bookmarks', label: `Bookmarked (${bookmarks.length})` },
                  { id: 'custom', label: 'Custom Check' },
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
                    className={`relative z-0 h-8 rounded-pill text-caption font-semibold transition-colors cursor-pointer ${
                      active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="dim-validator-tab-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 bg-night rounded-pill z-0"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Bookmarks Mode */}
            {activeTab === 'bookmarks' ? (
              bookmarks.length === 0 || !activeBookmark ? (
                <section className="my-auto rug-glass-card rounded-xl p-lg flex flex-col items-center text-center gap-md">
                  <div className="flex flex-col gap-xs">
                    <h2 className="font-title text-card-title text-ink">No bookmarked equations</h2>
                    <p className="font-body text-meta text-ink2">
                      Bookmark equations from any textbook Reviewer or PDF page to run automated SI unit checks, or switch to Custom Check to test any formula.
                    </p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => {
                      onClose();
                      onBrowseFormulas();
                    }}
                    className="h-10 px-5 rounded-pill bg-night text-night-foreground text-meta font-semibold cursor-pointer"
                  >
                    Browse Formula Reviewer
                  </motion.button>
                </section>
              ) : (
                <>
                  {/* Horizontal Equation Selector Strip */}
                  <div
                    role="tablist"
                    aria-label="Select bookmarked equation to validate"
                    className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5 -mx-md px-md shrink-0"
                  >
                    {bookmarks.map((bm) => {
                      const active = bm.id === activeBookmark.id;
                      const bmRes = batchAudit.resultsById[bm.id];
                      const bmOk = bmRes?.status === 'consistent';
                      return (
                        <motion.button
                          key={bm.id}
                          role="tab"
                          aria-selected={active}
                          whileTap={{ scale: 0.95 }}
                          type="button"
                          onClick={() => setSelectedId(bm.id)}
                          className={`h-8 px-3 rounded-pill text-caption font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                            active
                              ? 'bg-night text-night-foreground'
                              : 'rug-glass-card text-ink2 hover:text-ink border border-edge/70'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-pill shrink-0 ${
                              bmOk ? 'bg-green' : 'bg-red'
                            }`}
                            aria-hidden="true"
                          />
                          <span>{bm.title}</span>
                        </motion.button>
                      );
                    })}
                  </div>

                  {/* Active Equation Preview Card */}
                  <section className="rug-glass-card rounded-lg p-md flex flex-col gap-sm">
                    <div className="flex items-center justify-between gap-xs flex-wrap">
                      <div className="flex items-center gap-xs min-w-0">
                        <span className="h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap bg-blue-pale text-ink">
                          {getBookmarkTopic(activeBookmark)}
                        </span>
                        <span
                          data-testid="validator-status-pill"
                          className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap ${
                            isConsistent
                              ? 'bg-green-pale text-ink'
                              : 'bg-red-pale text-ink'
                          }`}
                        >
                          <span>{isConsistent ? '✓ Consistent SI' : '! Unit Mismatch'}</span>
                        </span>
                      </div>

                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => onInspectSource(activeBookmark)}
                        aria-label={`Verify ${activeBookmark.title} on page ${activeBookmark.pageNumber}`}
                        className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale cursor-pointer"
                      >
                        Verify · p. {activeBookmark.pageNumber}
                      </motion.button>
                    </div>

                    <div className="bg-surface/90 rounded-base px-md py-sm border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                      <StackedMath
                        lhs={activeBookmark.lhs}
                        num={activeBookmark.num}
                        den={activeBookmark.den}
                        expression={activeBookmark.expression}
                        stacked={stackedFractions}
                        className="flex-nowrap whitespace-nowrap !text-[16px]"
                      />
                    </div>
                  </section>
                </>
              )
            ) : (
              /* Custom Equation Check Mode */
              <section className="rug-glass-card rounded-lg p-md flex flex-col gap-sm">
                <div className="flex items-center justify-between gap-xs">
                  <h2 className="font-title text-section-title text-ink">Test Any Equation</h2>
                  <span
                    data-testid="validator-status-pill"
                    className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap ${
                      isConsistent ? 'bg-green-pale text-ink' : 'bg-red-pale text-ink'
                    }`}
                  >
                    {isConsistent ? '✓ Consistent SI' : '! Unit Mismatch'}
                  </span>
                </div>

                {/* Quick Example & Error Presets */}
                <div className="flex items-center gap-xs overflow-x-auto no-scrollbar py-0.5">
                  {CUSTOM_CHECK_PRESETS.map((preset) => (
                    <motion.button
                      key={preset.id}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => applyCustomPreset(preset.id)}
                      className={`h-7 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        preset.expectValid
                          ? 'bg-green-pale/65 border-green/35 text-ink hover:bg-green-pale'
                          : 'bg-red-pale/65 border-red/35 text-ink hover:bg-red-pale'
                      }`}
                    >
                      <span>{preset.label}</span>
                    </motion.button>
                  ))}
                </div>

                {/* LHS = RHS Inputs */}
                <div className="grid grid-cols-[minmax(0,0.85fr)_auto_minmax(0,1.6fr)] items-end gap-xs pt-xs">
                  <label className="flex flex-col gap-1">
                    <span className="font-caption text-[11px] font-semibold text-ink2">LHS</span>
                    <input
                      type="text"
                      value={customLhs}
                      onChange={(e) => setCustomLhs(e.target.value)}
                      placeholder="F"
                      aria-label="Custom equation left-hand side"
                      className="h-9 px-2.5 rounded-md bg-surface border border-edge font-mono text-caption text-ink focus:border-orange focus:outline-none"
                    />
                  </label>
                  <span className="h-9 inline-flex items-center justify-center font-mono text-body font-bold text-ink2">
                    =
                  </span>
                  <label className="flex flex-col gap-1">
                    <span className="font-caption text-[11px] font-semibold text-ink2">RHS Expression</span>
                    <input
                      type="text"
                      value={customRhs}
                      onChange={(e) => setCustomRhs(e.target.value)}
                      placeholder="m * a"
                      aria-label="Custom equation right-hand side"
                      className="h-9 px-2.5 rounded-md bg-surface border border-edge font-mono text-caption text-ink focus:border-orange focus:outline-none"
                    />
                  </label>
                </div>

                {/* Declared Units & Domain */}
                <div className="grid grid-cols-2 gap-xs">
                  <label className="flex flex-col gap-1">
                    <span className="font-caption text-[11px] font-semibold text-ink2">
                      Declared Units (Optional)
                    </span>
                    <input
                      type="text"
                      value={customUnits}
                      onChange={(e) => setCustomUnits(e.target.value)}
                      placeholder="Newtons (N)"
                      aria-label="Custom declared units"
                      className="h-9 px-2.5 rounded-md bg-surface border border-edge text-caption text-ink focus:border-orange focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-caption text-[11px] font-semibold text-ink2">Domain</span>
                    <select
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value as DimensionalDomain)}
                      aria-label="Equation subject domain"
                      className="h-9 px-2 rounded-md bg-surface border border-edge text-caption text-ink focus:border-orange focus:outline-none cursor-pointer"
                    >
                      {DOMAIN_OPTIONS.map((dom) => (
                        <option key={dom} value={dom}>
                          {dom}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </section>
            )}

            {/* Shared Dimensional Balance Results */}
            {displayedResult && (
              <>
                {/* LHS vs RHS Dimensional Balance Comparison */}
                <section
                  aria-label="Dimensional balance comparison"
                  className="rug-glass-card rounded-lg p-md flex flex-col gap-sm"
                >
                  <div className="flex items-center justify-between gap-xs">
                    <h2 className="font-title text-section-title text-ink whitespace-nowrap">
                      SI Dimensional Balance
                    </h2>
                    <span className="font-mono text-[10px] text-ink2 whitespace-nowrap shrink-0">
                      [M·L·T·I·Θ·N]
                    </span>
                  </div>

                  <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-xs">
                    <div className="rug-glass-card-subtle rounded-md p-sm flex flex-col gap-0.5 min-w-0">
                      <span className="font-caption text-[10px] font-semibold tracking-wide text-ink2 truncate">
                        <span className="uppercase">LHS</span> ·{' '}
                        <span className="font-mono">{displayedResult.lhsRaw || '—'}</span>
                      </span>
                      <span
                        data-testid="validator-lhs-dim"
                        className="font-mono text-meta font-bold text-ink truncate"
                      >
                        {displayedResult.lhsFormula}
                      </span>
                      <span className="font-caption text-[11px] text-ink2 truncate">
                        {displayedResult.lhsSiUnits}
                      </span>
                    </div>

                    <div className="flex items-center justify-center">
                      <span
                        className={`w-7 h-7 rounded-pill font-mono text-meta font-bold inline-flex items-center justify-center ${
                          isConsistent
                            ? 'bg-green-pale text-ink'
                            : 'bg-red-pale text-ink'
                        }`}
                        aria-label={isConsistent ? 'Equals' : 'Does not equal'}
                      >
                        {isConsistent ? '=' : '≠'}
                      </span>
                    </div>

                    <div className="rug-glass-card-subtle rounded-md p-sm flex flex-col gap-0.5 min-w-0">
                      <span className="font-caption text-[10px] font-semibold uppercase tracking-wide text-ink2 truncate">
                        RHS Derived
                      </span>
                      <span
                        data-testid="validator-rhs-dim"
                        className="font-mono text-meta font-bold text-ink truncate"
                      >
                        {displayedResult.rhsFormula}
                      </span>
                      <span className="font-caption text-[11px] text-ink2 truncate">
                        {displayedResult.rhsSiUnits}
                      </span>
                    </div>
                  </div>

                  {/* Verdict Callout */}
                  <div
                    role="status"
                    className={`rounded-md px-sm py-xs border text-caption leading-relaxed flex items-start gap-2 ${
                      isConsistent
                        ? 'bg-green-pale/45 border-green/40 text-ink'
                        : 'bg-red-pale/55 border-red/50 text-ink'
                    }`}
                  >
                    <span className="font-bold shrink-0 mt-0.5" aria-hidden="true">
                      {isConsistent ? '✓' : '!'}
                    </span>
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="font-medium">{displayedResult.summary}</span>
                      {!isConsistent && displayedResult.issues.length > 1 && (
                        <ul className="list-disc pl-4 flex flex-col gap-0.5 text-[11px] text-ink2">
                          {displayedResult.issues.slice(1).map((issue, i) => (
                            <li key={i}>{issue}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </section>

                {/* Interactive Variable Unit Inspector (Bookmarks Mode) */}
                {displayedResult.symbols.length > 0 && (
                  <section
                    aria-label="Variable unit inspector"
                    className="rug-glass-card rounded-lg p-md flex flex-col gap-sm"
                  >
                    <div className="flex items-center justify-between gap-xs">
                      <div className="flex flex-col">
                        <h2 className="font-title text-section-title text-ink">
                          Symbol Unit Breakdown
                        </h2>
                        <span className="font-caption text-[11px] text-ink2">
                          {activeTab === 'bookmarks'
                            ? 'Swap any variable unit to test error detection'
                            : 'Auto-resolved SI base dimensions'}
                        </span>
                      </div>
                      <span className="h-5 px-2 text-[10px] font-semibold rounded-pill bg-surface border border-hairline text-ink2 inline-flex items-center tabular-nums">
                        {displayedResult.symbols.length} vars
                      </span>
                    </div>

                    <div className="flex flex-col gap-xs">
                      {displayedResult.symbols.map((sym) => {
                        const matchedPreset = OVERRIDE_UNIT_PRESETS.find((p) =>
                          areDimensionsEqual(p.dimension, sym.dimension),
                        );
                        const selectValue = sym.isOverridden
                          ? matchedPreset?.id ?? '__default__'
                          : '__default__';

                        return (
                          <div
                            key={sym.symbol}
                            className={`rug-glass-card-subtle rounded-md px-sm py-xs flex items-center justify-between gap-sm ${
                              sym.isOverridden ? '!border-orange/70' : ''
                            }`}
                          >
                            <div className="flex items-center gap-sm min-w-0">
                              <span className="min-w-[34px] h-7 px-1.5 rounded-sm bg-surface border border-hairline font-mono text-caption font-bold text-ink inline-flex items-center justify-center shrink-0">
                                {sym.symbol}
                              </span>
                              <div className="flex flex-col min-w-0">
                                <span className="font-meta text-caption font-semibold text-ink truncate">
                                  {sym.name}
                                </span>
                                <span className="font-mono text-[10px] text-ink2 truncate">
                                  {sym.dimFormula} · {sym.unitLabel}
                                </span>
                              </div>
                            </div>

                            {activeTab === 'bookmarks' ? (
                              <select
                                aria-label={`Test unit for ${sym.symbol}`}
                                value={selectValue}
                                onChange={(e) => handleOverrideSymbol(sym.symbol, e.target.value)}
                                className="h-7 max-w-[118px] px-2 rounded-pill bg-surface border border-edge font-mono text-[11px] text-ink focus:border-orange focus:outline-none shrink-0 cursor-pointer"
                              >
                                <option value="__default__">Default (SI)</option>
                                {OVERRIDE_UNIT_PRESETS.map((preset) => (
                                  <option key={preset.id} value={preset.id}>
                                    {preset.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="h-6 px-2 rounded-pill bg-surface border border-hairline font-mono text-[11px] text-ink2 inline-flex items-center shrink-0">
                                {sym.dimFormula}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Automated Step-by-Step Dimensional Proof Trace */}
                <section
                  aria-label="Automated dimensional check steps"
                  className="rug-glass-card rounded-lg p-md flex flex-col gap-sm"
                >
                  <h2 className="font-title text-section-title text-ink">
                    Automated Validation Trace
                  </h2>
                  <ol className="flex flex-col gap-xs">
                    {displayedResult.steps.map((step, idx) => (
                      <li
                        key={step.id}
                        className="rug-glass-card-subtle rounded-md px-sm py-xs flex items-start gap-sm"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-pill text-[10px] font-bold inline-flex items-center justify-center shrink-0 ${
                            step.passed
                              ? 'bg-green-pale text-ink'
                              : 'bg-red-pale text-ink'
                          }`}
                          aria-label={step.passed ? 'Passed' : 'Failed'}
                        >
                          {step.passed ? '✓' : '!'}
                        </span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-meta text-caption font-semibold text-ink">
                            {idx + 1}. {step.label}
                          </span>
                          <span className="font-mono text-[11px] text-ink2 break-words">
                            {step.detail}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              </>
            )}
          </main>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
