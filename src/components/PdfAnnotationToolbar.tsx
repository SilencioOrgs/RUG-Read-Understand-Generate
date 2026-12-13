import React from 'react';
import { motion } from 'motion/react';
import {
  AnnotationTool,
  HIGHLIGHTER_SWATCHES,
  PEN_SWATCHES,
  STROKE_SIZE_OPTIONS,
  StrokeSizeOption,
} from '../utils/pdfAnnotations';
import { BUTTON_HOVER_LIFT, BUTTON_TAP_PRESS, SPRING_DISCLOSURE } from '../utils/motionPresets';

interface PdfAnnotationToolbarProps {
  activeTool: AnnotationTool;
  penColor: string;
  highlighterColor: string;
  sizeId: StrokeSizeOption['id'];
  canUndo: boolean;
  canRedo: boolean;
  strokeCount: number;
  inkVisible: boolean;
  pageNumber: number;
  onSelectTool: (tool: AnnotationTool) => void;
  onSelectPenColor: (hex: string) => void;
  onSelectHighlighterColor: (hex: string) => void;
  onSelectSize: (id: StrokeSizeOption['id']) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleInkVisible: () => void;
  onClearPage: () => void;
}

export const PdfAnnotationToolbar: React.FC<PdfAnnotationToolbarProps> = ({
  activeTool,
  penColor,
  highlighterColor,
  sizeId,
  canUndo,
  canRedo,
  strokeCount,
  inkVisible,
  pageNumber,
  onSelectTool,
  onSelectPenColor,
  onSelectHighlighterColor,
  onSelectSize,
  onUndo,
  onRedo,
  onToggleInkVisible,
  onClearPage,
}) => {
  const swatches = activeTool === 'highlighter' ? HIGHLIGHTER_SWATCHES : PEN_SWATCHES;
  const selectedColor = activeTool === 'highlighter' ? highlighterColor : penColor;
  const handleSelectColor =
    activeTool === 'highlighter' ? onSelectHighlighterColor : onSelectPenColor;

  return (
    <motion.section
      key="pdf-annotation-toolbar"
      aria-label="PDF drawing and highlighting tools"
      data-testid="pdf-annotation-toolbar"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={SPRING_DISCLOSURE}
      className="relative z-20 shrink-0 mx-md mt-sm rounded-lg rug-glass-dock p-2 sm:p-2.5 flex flex-col gap-2"
    >
      {/* Row 1: Tool Segmented Controls + History & Visibility Actions */}
      <div className="flex items-center justify-between gap-1.5">
        <div
          role="group"
          aria-label="Markup tool"
          className="inline-flex items-center gap-0.5 p-0.5 rounded-pill bg-surface/80 border border-hairline min-w-0"
        >
          <motion.button
            type="button"
            whileHover={BUTTON_HOVER_LIFT}
            whileTap={BUTTON_TAP_PRESS}
            aria-pressed={activeTool === 'pen'}
            onClick={() => onSelectTool('pen')}
            className={`h-7 px-2 sm:px-2.5 rounded-pill inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTool === 'pen'
                ? 'bg-night text-night-foreground shadow-xs'
                : 'text-ink2 hover:text-ink'
            }`}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
            <span>Pen</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={BUTTON_HOVER_LIFT}
            whileTap={BUTTON_TAP_PRESS}
            aria-pressed={activeTool === 'highlighter'}
            onClick={() => onSelectTool('highlighter')}
            className={`h-7 px-2 sm:px-2.5 rounded-pill inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTool === 'highlighter'
                ? 'bg-night text-night-foreground shadow-xs'
                : 'text-ink2 hover:text-ink'
            }`}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 11-6 6v3h9l3-3" />
              <path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />
            </svg>
            <span>Highlight</span>
          </motion.button>

          <motion.button
            type="button"
            whileHover={BUTTON_HOVER_LIFT}
            whileTap={BUTTON_TAP_PRESS}
            aria-pressed={activeTool === 'eraser'}
            onClick={() => onSelectTool('eraser')}
            className={`h-7 px-2 sm:px-2.5 rounded-pill inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTool === 'eraser'
                ? 'bg-night text-night-foreground shadow-xs'
                : 'text-ink2 hover:text-ink'
            }`}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
              <path d="M22 21H7" />
              <path d="m5 11 9 9" />
            </svg>
            <span>Eraser</span>
          </motion.button>
        </div>

        {/* History, Ink Visibility & Clear Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <motion.button
            type="button"
            whileTap={BUTTON_TAP_PRESS}
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo annotation"
            title="Undo"
            className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-pill inline-flex items-center justify-center bg-card/85 border border-edge/80 text-ink hover:bg-surface disabled:opacity-35 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
            </svg>
          </motion.button>

          <motion.button
            type="button"
            whileTap={BUTTON_TAP_PRESS}
            disabled={!canRedo}
            onClick={onRedo}
            aria-label="Redo annotation"
            title="Redo"
            className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-pill inline-flex items-center justify-center bg-card/85 border border-edge/80 text-ink hover:bg-surface disabled:opacity-35 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 7v6h-6" />
              <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
            </svg>
          </motion.button>

          <motion.button
            type="button"
            whileTap={BUTTON_TAP_PRESS}
            onClick={onToggleInkVisible}
            aria-pressed={!inkVisible}
            aria-label={inkVisible ? 'Hide annotations' : 'Show annotations'}
            title={inkVisible ? 'Hide ink' : 'Show ink'}
            className={`w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-pill inline-flex items-center justify-center border transition-colors cursor-pointer ${
              inkVisible
                ? 'bg-card/85 border-edge/80 text-ink hover:bg-surface'
                : 'bg-orange-pale border-orange text-orange-dark'
            }`}
          >
            {inkVisible ? (
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            ) : (
              <svg
                className="w-3.5 h-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" y1="2" x2="22" y2="22" />
              </svg>
            )}
          </motion.button>

          <motion.button
            type="button"
            whileTap={BUTTON_TAP_PRESS}
            disabled={strokeCount === 0}
            onClick={onClearPage}
            aria-label={`Clear all annotations on page ${pageNumber}`}
            title="Clear page ink"
            className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-pill inline-flex items-center justify-center bg-card/85 border border-edge/80 text-red hover:bg-red-pale/50 disabled:opacity-35 transition-colors cursor-pointer"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
            </svg>
          </motion.button>
        </div>
      </div>

      {/* Row 2: Contextual Color Swatches & Tip Widths (or Eraser Hint) */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-hairline/80">
        {activeTool === 'eraser' ? (
          <div className="w-full flex items-center justify-between gap-2 text-[11px] text-ink2">
            <span>Tap or drag across any stroke to erase</span>
            <span className="font-mono tabular-nums text-ink shrink-0">
              {strokeCount} {strokeCount === 1 ? 'mark' : 'marks'} · p. {pageNumber}
            </span>
          </div>
        ) : (
          <>
            {/* Ink Swatches */}
            <div role="group" aria-label="Ink color" className="flex items-center gap-1.5">
              {swatches.map((swatch) => {
                const active = selectedColor === swatch.hex;
                const displayColor =
                  swatch.hex === '#1a1a1a' ? 'var(--color-ink)' : swatch.hex;
                return (
                  <motion.button
                    key={swatch.id}
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    aria-label={swatch.label}
                    aria-pressed={active}
                    onClick={() => handleSelectColor(swatch.hex)}
                    className={`w-6 h-6 rounded-pill flex items-center justify-center transition-transform cursor-pointer ${
                      active ? 'ring-2 ring-night ring-offset-1 ring-offset-card scale-105' : 'hover:scale-105'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-pill border border-black/15 dark:border-white/20"
                      style={{
                        backgroundColor: displayColor,
                        opacity: activeTool === 'highlighter' ? 0.72 : 1,
                      }}
                    />
                  </motion.button>
                );
              })}
            </div>

            {/* Stroke Size Selector */}
            <div
              role="group"
              aria-label="Stroke thickness"
              className="inline-flex items-center gap-1 p-0.5 rounded-pill bg-surface/80 border border-hairline"
            >
              {STROKE_SIZE_OPTIONS.map((opt, idx) => {
                const active = sizeId === opt.id;
                const dotPx = idx === 0 ? 5 : idx === 1 ? 7.5 : 10.5;
                return (
                  <motion.button
                    key={opt.id}
                    type="button"
                    whileTap={BUTTON_TAP_PRESS}
                    aria-label={`${opt.label} tip`}
                    aria-pressed={active}
                    onClick={() => onSelectSize(opt.id)}
                    className={`w-7 h-6 rounded-pill inline-flex items-center justify-center transition-colors cursor-pointer ${
                      active ? 'bg-night text-night-foreground' : 'text-ink2 hover:text-ink'
                    }`}
                  >
                    <span
                      className="rounded-pill bg-current"
                      style={{ width: dotPx, height: dotPx }}
                    />
                  </motion.button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </motion.section>
  );
};
