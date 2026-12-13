import React, { useEffect, useRef, useState } from 'react';
import {
  AnnotationPoint,
  AnnotationStroke,
  AnnotationTool,
  buildSmoothSvgPath,
  normalizePointerPoint,
  simplifyStrokePoints,
} from '../utils/pdfAnnotations';

interface PdfAnnotationOverlayProps {
  strokes: AnnotationStroke[];
  isMarkupMode: boolean;
  inkVisible: boolean;
  activeTool: AnnotationTool;
  activeColor: string;
  activeWidth: number;
  onCommitStroke: (stroke: AnnotationStroke) => void;
  onEraseAtPoint: (point: AnnotationPoint) => void;
}

export const PdfAnnotationOverlay: React.FC<PdfAnnotationOverlayProps> = ({
  strokes,
  isMarkupMode,
  inkVisible,
  activeTool,
  activeColor,
  activeWidth,
  onCommitStroke,
  onEraseAtPoint,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ width: 360, height: 560 });
  const [draftPoints, setDraftPoints] = useState<AnnotationPoint[] | null>(null);
  const [eraserCursor, setEraserCursor] = useState<AnnotationPoint | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const draftPointsRef = useRef<AnnotationPoint[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reset in-flight draft if markup mode closes or tool switches
  useEffect(() => {
    if (!isMarkupMode) {
      activePointerIdRef.current = null;
      draftPointsRef.current = [];
      setDraftPoints(null);
      setEraserCursor(null);
    }
  }, [isMarkupMode, activeTool]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLDivElement>): AnnotationPoint | null => {
    const el = containerRef.current;
    if (!el) return null;
    return normalizePointerPoint(e.clientX, e.clientY, el.getBoundingClientRect());
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMarkupMode) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const pt = getNormalizedPoint(e);
    if (!pt) return;

    e.preventDefault();
    e.stopPropagation();

    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if synthetic pointer event cannot be captured
    }

    if (activeTool === 'eraser') {
      setEraserCursor(pt);
      onEraseAtPoint(pt);
      return;
    }

    draftPointsRef.current = [pt];
    setDraftPoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMarkupMode || activePointerIdRef.current !== e.pointerId) return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    e.preventDefault();

    if (activeTool === 'eraser') {
      setEraserCursor(pt);
      onEraseAtPoint(pt);
      return;
    }

    const prev = draftPointsRef.current[draftPointsRef.current.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.0025) {
      return;
    }
    const next = [...draftPointsRef.current, pt];
    draftPointsRef.current = next;
    setDraftPoints(next);
  };

  const finishPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (activeTool === 'eraser') {
      setEraserCursor(null);
      return;
    }

    const rawPoints = draftPointsRef.current;
    draftPointsRef.current = [];
    setDraftPoints(null);

    if (rawPoints.length === 0) return;
    const cleaned = simplifyStrokePoints(rawPoints, 0.003);
    const kind = activeTool === 'highlighter' ? 'highlighter' : 'pen';
    const newStroke: AnnotationStroke = {
      id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      color: activeColor,
      width: activeWidth,
      opacity: kind === 'highlighter' ? 0.44 : 0.96,
      points: cleaned,
      createdAt: Date.now(),
    };
    onCommitStroke(newStroke);
  };

  const widthScale = size.width / 360;
  const resolveStrokeColor = (hex: string) => (hex === '#1a1a1a' ? 'var(--color-ink)' : hex);

  const highlighterStrokes = strokes.filter((s) => s.kind === 'highlighter');
  const penStrokes = strokes.filter((s) => s.kind === 'pen');

  const draftPath =
    draftPoints && draftPoints.length > 0
      ? buildSmoothSvgPath(draftPoints, size.width, size.height)
      : '';

  const cursorClass = !isMarkupMode
    ? 'pointer-events-none'
    : activeTool === 'eraser'
      ? 'pointer-events-auto cursor-cell touch-none select-none'
      : 'pointer-events-auto cursor-crosshair touch-none select-none';

  return (
    <div
      ref={containerRef}
      data-testid="pdf-annotation-overlay"
      data-markup-active={isMarkupMode ? 'true' : 'false'}
      data-stroke-count={strokes.length}
      data-ink-visible={inkVisible ? 'true' : 'false'}
      aria-label={isMarkupMode ? 'PDF markup drawing surface' : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      className={`absolute inset-0 z-20 rounded-[inherit] overflow-hidden transition-shadow duration-200 ${cursorClass} ${
        isMarkupMode ? 'ring-2 ring-orange/45 ring-inset' : ''
      }`}
    >
      {inkVisible && (
        <svg
          width={size.width}
          height={size.height}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="w-full h-full block pointer-events-none"
          aria-hidden="true"
        >
          {/* Translucent Highlighter Layer (sits below pen ink) */}
          <g className="mix-blend-multiply dark:mix-blend-normal dark:opacity-65">
            {highlighterStrokes.map((stroke) => (
              <path
                key={stroke.id}
                d={buildSmoothSvgPath(stroke.points, size.width, size.height)}
                fill="none"
                stroke={stroke.color}
                strokeWidth={stroke.width * widthScale}
                strokeOpacity={stroke.opacity}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activeTool === 'highlighter' && draftPath && (
              <path
                d={draftPath}
                fill="none"
                stroke={activeColor}
                strokeWidth={activeWidth * widthScale}
                strokeOpacity={0.44}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Crisp Pen Ink Layer */}
          <g>
            {penStrokes.map((stroke) => (
              <path
                key={stroke.id}
                d={buildSmoothSvgPath(stroke.points, size.width, size.height)}
                fill="none"
                stroke={resolveStrokeColor(stroke.color)}
                strokeWidth={stroke.width * widthScale}
                strokeOpacity={stroke.opacity}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activeTool === 'pen' && draftPath && (
              <path
                d={draftPath}
                fill="none"
                stroke={resolveStrokeColor(activeColor)}
                strokeWidth={activeWidth * widthScale}
                strokeOpacity={0.96}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>

          {/* Live Eraser Reticle */}
          {isMarkupMode && activeTool === 'eraser' && eraserCursor && (
            <circle
              cx={eraserCursor.x * size.width}
              cy={eraserCursor.y * size.height}
              r={14}
              fill="var(--color-red-pale)"
              fillOpacity={0.35}
              stroke="var(--color-red)"
              strokeWidth={1.5}
              strokeDasharray="3 2"
            />
          )}
        </svg>
      )}
    </div>
  );
};
