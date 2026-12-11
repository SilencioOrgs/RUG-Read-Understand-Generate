import React, { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BookmarkedEquation } from '../types';
import { getBookmarkTopic } from '../utils/bookmarks';
import {
  clampVariableValue,
  formatPlotNumber,
  getDefaultVariableValues,
  PlotAccentTone,
  resolveEquationPlotModel,
  sampleEquationCurve,
} from '../utils/equationPlotter';
import { StackedMath } from './StackedMath';

interface EquationPlotterModalProps {
  isOpen: boolean;
  bookmarks: BookmarkedEquation[];
  initialBookmarkId?: string | null;
  stackedFractions: boolean;
  onInspectSource: (bookmark: BookmarkedEquation) => void;
  onBrowseFormulas: () => void;
  onClose: () => void;
}

const ACCENT_CSS_VAR: Record<PlotAccentTone, string> = {
  orange: 'var(--color-orange)',
  green: 'var(--color-green)',
  blue: 'var(--color-blue)',
  purple: 'var(--color-purple)',
};

interface CustomTooltipPayloadItem {
  dataKey?: string;
  name?: string;
  value?: number;
  color?: string;
}

interface CustomPlotTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: number | string;
  xAxisLabel: string;
  xUnit: string;
  yUnit: string;
}

const CustomPlotTooltip: React.FC<CustomPlotTooltipProps> = ({
  active,
  payload,
  label,
  xAxisLabel,
  xUnit,
  yUnit,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const numericX = typeof label === 'number' ? label : Number(label);
  const formattedX = Number.isFinite(numericX) ? formatPlotNumber(numericX, 2) : String(label ?? '');

  return (
    <div className="bg-card border border-edge rounded-md px-2.5 py-2 shadow-md text-left">
      <div className="font-mono text-[10px] text-ink2 tabular-nums mb-1">
        {xAxisLabel}: <span className="font-semibold text-ink">{formattedX}{xUnit}</span>
      </div>
      <div className="flex flex-col gap-0.5">
        {payload.map((entry, idx) => (
          <div key={`${entry.dataKey}-${idx}`} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 font-caption text-[11px] text-ink2">
              <span
                className="w-2 h-2 rounded-pill shrink-0"
                style={{ backgroundColor: entry.color || 'var(--color-orange)' }}
              />
              {entry.name}
            </span>
            <span className="font-mono text-[11px] font-semibold text-ink tabular-nums">
              {typeof entry.value === 'number' ? formatPlotNumber(entry.value, 2) : entry.value}
              {yUnit ? ` ${yUnit}` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EquationPlotterModal: React.FC<EquationPlotterModalProps> = ({
  isOpen,
  bookmarks,
  initialBookmarkId,
  stackedFractions,
  onInspectSource,
  onBrowseFormulas,
  onClose,
}) => {
  const uniqueId = useId().replace(/:/g, '');
  const [selectedBookmarkId, setSelectedBookmarkId] = useState<string | null>(
    initialBookmarkId ?? null,
  );
  const [varsByBookmarkId, setVarsByBookmarkId] = useState<Record<string, Record<string, number>>>(
    {},
  );

  // Sync active bookmark only when modal opens or a new initialBookmarkId is passed
  useEffect(() => {
    if (!isOpen) return;
    if (initialBookmarkId && bookmarks.some((b) => b.id === initialBookmarkId)) {
      setSelectedBookmarkId(initialBookmarkId);
    } else if (bookmarks.length > 0) {
      setSelectedBookmarkId((prev) =>
        prev && bookmarks.some((b) => b.id === prev) ? prev : bookmarks[0].id,
      );
    } else {
      setSelectedBookmarkId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialBookmarkId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const activeBookmark = useMemo(() => {
    if (bookmarks.length === 0) return null;
    if (selectedBookmarkId) {
      const matched = bookmarks.find((b) => b.id === selectedBookmarkId);
      if (matched) return matched;
    }
    return bookmarks[0];
  }, [bookmarks, selectedBookmarkId]);

  const plotModel = useMemo(
    () => (activeBookmark ? resolveEquationPlotModel(activeBookmark) : null),
    [activeBookmark],
  );

  const defaultVars = useMemo(
    () => (plotModel ? getDefaultVariableValues(plotModel) : {}),
    [plotModel],
  );

  const activeVars = useMemo(() => {
    if (!activeBookmark || !plotModel) return {};
    const saved = varsByBookmarkId[activeBookmark.id];
    return saved ? { ...defaultVars, ...saved } : defaultVars;
  }, [activeBookmark, plotModel, varsByBookmarkId, defaultVars]);

  const isModified = useMemo(() => {
    if (!plotModel) return false;
    return plotModel.variables.some(
      (v) => Math.abs((activeVars[v.key] ?? v.defaultValue) - v.defaultValue) > 1e-6,
    );
  }, [plotModel, activeVars]);

  const curveData = useMemo(() => {
    if (!plotModel) return [];
    return sampleEquationCurve(plotModel, activeVars, 49);
  }, [plotModel, activeVars]);

  const metrics = useMemo(
    () => (plotModel ? plotModel.getKeyMetrics(activeVars) : []),
    [plotModel, activeVars],
  );

  const operatingPoint = useMemo(
    () => (plotModel?.getOperatingPoint ? plotModel.getOperatingPoint(activeVars) : null),
    [plotModel, activeVars],
  );

  const referenceMarker = useMemo(
    () => (plotModel?.getReferenceMarker ? plotModel.getReferenceMarker(activeVars) : null),
    [plotModel, activeVars],
  );

  const statusCallout = useMemo(
    () => (plotModel?.getStatusCallout ? plotModel.getStatusCallout(activeVars) : null),
    [plotModel, activeVars],
  );

  const handleVariableChange = (key: string, nextValue: number) => {
    if (!activeBookmark || !plotModel) return;
    const spec = plotModel.variables.find((v) => v.key === key);
    if (!spec) return;
    const clamped = clampVariableValue(spec, nextValue);
    setVarsByBookmarkId((prev) => ({
      ...prev,
      [activeBookmark.id]: {
        ...defaultVars,
        ...(prev[activeBookmark.id] ?? {}),
        [key]: clamped,
      },
    }));
  };

  const handleResetVariables = () => {
    if (!activeBookmark) return;
    setVarsByBookmarkId((prev) => {
      const next = { ...prev };
      delete next[activeBookmark.id];
      return next;
    });
  };

  const primaryStroke = plotModel ? ACCENT_CSS_VAR[plotModel.accent] : 'var(--color-orange)';
  const secondaryStroke =
    plotModel?.accent === 'orange' ? 'var(--color-blue)' : 'var(--color-orange)';
  const gradientId = `rug-plot-fill-${uniqueId}`;

  const subjectBadgeBg =
    activeBookmark?.subjectColor === 'blue'
      ? 'bg-blue-pale'
      : activeBookmark?.subjectColor === 'purple'
        ? 'bg-purple-pale'
        : activeBookmark?.subjectColor === 'orange'
          ? 'bg-orange-pale'
          : 'bg-green-pale';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Interactive Equation Curve Plotter"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 z-50 bg-surface flex flex-col overflow-hidden"
        >
          {/* Ambient Pastel Orbs for Frosted Glass Depth */}
          <div
            className="pointer-events-none absolute -top-12 -right-12 w-52 h-52 rounded-pill bg-orange-pale blur-3xl opacity-45"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute bottom-16 -left-12 w-52 h-52 rounded-pill bg-blue-pale blur-3xl opacity-45"
            aria-hidden="true"
          />

          {/* Frosted Glass Header Bar */}
          <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={onClose}
              aria-label="Close curve plotter"
              className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </motion.button>

            <div className="flex flex-col items-center min-w-0">
              <h2 className="font-title text-section-title text-ink truncate">Curve Plotter</h2>
              <span className="font-caption text-[11px] text-ink2 tabular-nums">
                {bookmarks.length} bookmarked {bookmarks.length === 1 ? 'equation' : 'equations'}
              </span>
            </div>

            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={handleResetVariables}
              disabled={!isModified}
              aria-label="Reset variables to defaults"
              className={`h-8 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center justify-center whitespace-nowrap shrink-0 border transition-colors ${
                isModified
                  ? 'bg-card text-ink border-edge hover:bg-surface cursor-pointer'
                  : 'bg-surface text-muted border-hairline cursor-not-allowed opacity-65'
              }`}
            >
              Reset
            </motion.button>
          </header>

          {/* Main Scrollable Content */}
          {!activeBookmark || !plotModel ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-sm px-lg text-center">
              <div className="w-12 h-12 rounded-lg bg-card border border-hairline flex items-center justify-center text-ink2">
                <svg
                  className="w-6 h-6"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 3v18h18" />
                  <path d="M7 15c2-5 4-7 6-4s4 1 6-6" />
                </svg>
              </div>
              <h3 className="font-title text-section-title text-ink">No bookmarked equations yet</h3>
              <p className="font-caption text-caption text-ink2 max-w-[260px]">
                Bookmark any physics, calculus, or circuits formula from Reviewer or PDF Reader to plot its curve interactively.
              </p>
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseFormulas();
                }}
                className="h-9 px-4 mt-xs text-caption font-semibold rounded-pill bg-night text-night-foreground cursor-pointer"
              >
                Browse Formulas
              </motion.button>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto no-scrollbar">
              <div className="flex flex-col gap-md px-md py-md pb-8">
                {/* Equation Switcher Rail */}
                <div
                  role="tablist"
                  aria-label="Select bookmarked equation to plot"
                  className="flex items-center gap-xs overflow-x-auto no-scrollbar -mx-md px-md scroll-px-md py-0.5 shrink-0"
                >
                {bookmarks.map((bm) => {
                  const isActive = bm.id === activeBookmark.id;
                  return (
                    <motion.button
                      key={bm.id}
                      role="tab"
                      aria-selected={isActive}
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setSelectedBookmarkId(bm.id)}
                      className={`relative z-0 h-8 px-3 text-caption font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        isActive
                          ? 'text-night-foreground'
                          : 'bg-card text-ink2 border border-hairline hover:border-edge'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="plotter-eq-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 bg-night rounded-pill z-0"
                        />
                      )}
                      <span className="relative z-10">{bm.title}</span>
                    </motion.button>
                  );
                })}
              </div>

              {/* Active Equation Formula Header */}
              <section className="rug-glass-card border rounded-lg p-sm flex flex-col gap-xs">
                <div className="flex items-center justify-between gap-xs">
                  <div className="flex items-center gap-xs min-w-0">
                    <span
                      className={`h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 ${subjectBadgeBg} text-ink`}
                    >
                      {getBookmarkTopic(activeBookmark)}
                    </span>
                    <span className="font-caption text-[11px] text-ink2 truncate">
                      {activeBookmark.title}
                    </span>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => onInspectSource(activeBookmark)}
                    aria-label={`Verify ${activeBookmark.title} on page ${activeBookmark.pageNumber}`}
                    className="h-5 px-2 text-[10px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-yellow-pale/85 text-ink border border-yellow/60 hover:bg-yellow-pale cursor-pointer"
                  >
                    Verify · p. {activeBookmark.pageNumber}
                  </motion.button>
                </div>

                <div className="bg-surface rounded-md px-sm py-2 border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                  <StackedMath
                    lhs={activeBookmark.lhs}
                    num={activeBookmark.num}
                    den={activeBookmark.den}
                    expression={activeBookmark.expression}
                    stacked={stackedFractions}
                    className="flex-nowrap whitespace-nowrap !text-[15px]"
                  />
                </div>
              </section>

              {/* Interactive Recharts Canvas Card */}
              <section
                aria-label={plotModel.chartTitle}
                className="rug-glass-card border rounded-lg p-sm flex flex-col gap-xs"
              >
                <div className="flex items-start justify-between gap-xs px-1">
                  <div className="min-w-0">
                    <h3 className="font-meta text-meta font-semibold text-ink truncate">
                      {plotModel.chartTitle}
                    </h3>
                    <p className="font-caption text-[11px] text-ink2 mt-0.5">
                      {plotModel.subtitle}
                    </p>
                  </div>
                </div>

                {/* Compact Legend */}
                <div className="flex flex-wrap items-center gap-sm px-1">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-ink">
                    <span
                      className="w-2.5 h-1 rounded-pill inline-block"
                      style={{ backgroundColor: primaryStroke }}
                    />
                    {plotModel.seriesLabel}
                  </span>
                  {plotModel.secondarySeriesLabel && (
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold text-ink2">
                      <span
                        className="w-2.5 h-1 rounded-pill inline-block"
                        style={{ backgroundColor: secondaryStroke }}
                      />
                      {plotModel.secondarySeriesLabel}
                    </span>
                  )}
                  {referenceMarker && (
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-ink2 ml-auto">
                      <span className="w-2.5 border-t border-dashed border-ink2 inline-block" />
                      {referenceMarker.label}
                    </span>
                  )}
                </div>

                {/* Recharts Responsive Canvas */}
                <div
                  data-testid="recharts-curve-canvas"
                  className="h-[220px] w-full bg-surface/60 rounded-md border border-hairline pt-2 pr-1"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={curveData}
                      margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                    >
                      <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={primaryStroke} stopOpacity={0.28} />
                          <stop offset="95%" stopColor={primaryStroke} stopOpacity={0.02} />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-hairline)"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="x"
                        type="number"
                        domain={['dataMin', 'dataMax']}
                        tickCount={5}
                        tick={{ fill: 'var(--color-ink2)', fontSize: 11 }}
                        axisLine={{ stroke: 'var(--color-edge)' }}
                        tickLine={false}
                        tickFormatter={(val: number) =>
                          `${Number(val.toFixed(1))}${plotModel.xUnit}`
                        }
                      />

                      <YAxis
                        width={46}
                        tick={{ fill: 'var(--color-ink2)', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(val: number) => `${Number(val.toFixed(1))}`}
                      />

                      <Tooltip
                        content={
                          <CustomPlotTooltip
                            xAxisLabel={plotModel.xAxisLabel}
                            xUnit={plotModel.xUnit}
                            yUnit={plotModel.yUnit}
                          />
                        }
                        cursor={{ stroke: 'var(--color-edge)', strokeDasharray: '3 3' }}
                      />

                      <Area
                        type="monotone"
                        dataKey="y"
                        name={plotModel.seriesLabel}
                        stroke={primaryStroke}
                        strokeWidth={2.5}
                        fill={`url(#${gradientId})`}
                        fillOpacity={1}
                        dot={false}
                        isAnimationActive={false}
                        activeDot={{
                          r: 5,
                          fill: primaryStroke,
                          stroke: 'var(--color-card)',
                          strokeWidth: 2,
                        }}
                      />

                      {plotModel.secondarySeriesLabel && (
                        <Line
                          type="monotone"
                          dataKey="y2"
                          name={plotModel.secondarySeriesLabel}
                          stroke={secondaryStroke}
                          strokeWidth={2.2}
                          strokeDasharray="5 4"
                          dot={false}
                          isAnimationActive={false}
                          activeDot={{
                            r: 4.5,
                            fill: secondaryStroke,
                            stroke: 'var(--color-card)',
                            strokeWidth: 2,
                          }}
                        />
                      )}

                      {referenceMarker && referenceMarker.x !== undefined && (
                        <ReferenceLine
                          x={referenceMarker.x}
                          stroke={
                            referenceMarker.tone
                              ? ACCENT_CSS_VAR[referenceMarker.tone]
                              : 'var(--color-orange)'
                          }
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                        />
                      )}

                      {referenceMarker && referenceMarker.y !== undefined && (
                        <ReferenceLine
                          y={referenceMarker.y}
                          stroke={
                            referenceMarker.tone
                              ? ACCENT_CSS_VAR[referenceMarker.tone]
                              : 'var(--color-orange)'
                          }
                          strokeDasharray="4 4"
                          strokeWidth={1.5}
                        />
                      )}

                      {operatingPoint && (
                        <ReferenceDot
                          x={operatingPoint.x}
                          y={operatingPoint.y}
                          r={5.5}
                          fill="var(--color-night)"
                          stroke="var(--color-card)"
                          strokeWidth={2}
                        />
                      )}
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                {/* Axis Footer */}
                <div className="flex items-center justify-between px-1 font-caption text-[10px] text-ink2">
                  <span>
                    X: {plotModel.xAxisLabel}
                    {plotModel.xUnit ? ` (${plotModel.xUnit})` : ''}
                  </span>
                  <span>
                    Y: {plotModel.yAxisLabel}
                    {plotModel.yUnit ? ` (${plotModel.yUnit})` : ''}
                  </span>
                </div>
              </section>

              {/* Live KPI Readouts */}
              <div
                data-testid="plotter-metrics-grid"
                className="grid grid-cols-3 gap-xs"
              >
                {metrics.map((metric) => (
                  <div
                    key={metric.label}
                    className={`rounded-md px-2.5 py-2 border flex flex-col gap-0.5 ${
                      metric.highlight
                        ? 'bg-orange-pale/45 backdrop-blur-sm border-orange/45'
                        : 'rug-glass-card'
                    }`}
                  >
                    <span className="font-caption text-[10px] text-ink2 truncate">
                      {metric.label}
                    </span>
                    <span className="font-mono text-meta font-semibold text-ink tabular-nums truncate">
                      {metric.value}
                    </span>
                  </div>
                ))}
              </div>

              {/* Explicit State Callout (Icon + Text, never hue-only) */}
              {statusCallout && (
                <div
                  data-testid="plotter-status-callout"
                  className={`rounded-md px-sm py-2 border flex items-start gap-2 ${
                    statusCallout.tone === 'warning'
                      ? 'bg-yellow-pale/50 border-yellow/60 text-ink'
                      : statusCallout.tone === 'active'
                        ? 'bg-green-pale/35 border-green/45 text-ink'
                        : 'bg-card border-hairline text-ink'
                  }`}
                >
                  <svg
                    className="w-4 h-4 shrink-0 mt-0.5 text-ink"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    {statusCallout.tone === 'warning' ? (
                      <>
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                      </>
                    ) : (
                      <>
                        <circle cx="12" cy="12" r="9" />
                        <path d="M9 12l2 2 4-4" />
                      </>
                    )}
                  </svg>
                  <div className="min-w-0">
                    <div className="font-caption text-[11px] font-semibold text-ink">
                      {statusCallout.label}
                    </div>
                    <p className="font-caption text-[11px] text-ink2 mt-0.5">
                      {statusCallout.detail}
                    </p>
                  </div>
                </div>
              )}

              {/* Adjustable Variables Control Deck */}
              <section
                aria-label="Adjustable Equation Variables"
                className="rug-glass-card border rounded-lg p-md flex flex-col gap-sm"
              >
                <div className="flex items-center justify-between gap-xs">
                  <h3 className="font-meta text-meta font-semibold text-ink">
                    Adjustable Variables
                  </h3>
                  <span className="font-caption text-[11px] text-ink2">
                    Live curve update
                  </span>
                </div>

                <div className="flex flex-col gap-sm">
                  {plotModel.variables.map((spec) => {
                    const inputId = `plotter-var-${uniqueId}-${spec.key}`;
                    const value = activeVars[spec.key] ?? spec.defaultValue;
                    const formattedVal = formatPlotNumber(value, spec.decimals ?? 1);

                    return (
                      <div key={spec.key} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-xs">
                          <label
                            htmlFor={inputId}
                            className="inline-flex items-center gap-1.5 font-caption text-caption font-medium text-ink"
                          >
                            <span>{spec.label}</span>
                            <span className="h-5 px-1.5 rounded-sm bg-surface border border-hairline font-mono text-[10px] font-semibold text-ink inline-flex items-center">
                              {spec.symbol}
                            </span>
                          </label>
                          <span
                            data-testid={`plotter-val-${spec.key}`}
                            className="font-mono text-meta font-semibold text-ink tabular-nums"
                          >
                            {formattedVal}
                            {spec.unit
                              ? spec.unit === '°' || spec.unit === '%'
                                ? spec.unit
                                : ` ${spec.unit}`
                              : ''}
                          </span>
                        </div>

                        <input
                          id={inputId}
                          type="range"
                          min={spec.min}
                          max={spec.max}
                          step={spec.step}
                          value={value}
                          onChange={(e) => handleVariableChange(spec.key, Number(e.target.value))}
                          aria-label={`${spec.label} (${spec.symbol})`}
                          className="rug-slider w-full cursor-pointer"
                        />

                        <div className="flex items-center justify-between font-mono text-[10px] text-muted tabular-nums">
                          <span>
                            {formatPlotNumber(spec.min, spec.decimals ?? 1)}
                            {spec.unit
                              ? spec.unit === '°' || spec.unit === '%'
                                ? spec.unit
                                : ` ${spec.unit}`
                              : ''}
                          </span>
                          <span>
                            {formatPlotNumber(spec.max, spec.decimals ?? 1)}
                            {spec.unit
                              ? spec.unit === '°' || spec.unit === '%'
                                ? spec.unit
                                : ` ${spec.unit}`
                              : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
