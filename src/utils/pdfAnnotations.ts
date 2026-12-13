export type AnnotationTool = 'pen' | 'highlighter' | 'eraser';

export type StrokeKind = 'pen' | 'highlighter';

export interface AnnotationPoint {
  x: number; // Normalized [0..1] across page card width
  y: number; // Normalized [0..1] across page card height
}

export interface AnnotationStroke {
  id: string;
  kind: StrokeKind;
  color: string;
  width: number; // Logical px width at reference 360px page width
  opacity: number;
  points: AnnotationPoint[];
  createdAt: number;
}

export type PageAnnotationMap = Record<string, AnnotationStroke[]>;

export interface AnnotationSwatch {
  id: string;
  label: string;
  hex: string;
}

export interface StrokeSizeOption {
  id: 'fine' | 'medium' | 'bold';
  label: string;
  penWidth: number;
  highlighterWidth: number;
}

export const PEN_SWATCHES: AnnotationSwatch[] = [
  { id: 'vermilion', label: 'Orange ink', hex: '#e96e3a' },
  { id: 'cobalt', label: 'Blue ink', hex: '#3f96f3' },
  { id: 'emerald', label: 'Green ink', hex: '#3aa65e' },
  { id: 'crimson', label: 'Red ink', hex: '#ed6f68' },
  { id: 'graphite', label: 'Graphite ink', hex: '#1a1a1a' },
];

export const HIGHLIGHTER_SWATCHES: AnnotationSwatch[] = [
  { id: 'sun', label: 'Yellow highlighter', hex: '#facc15' },
  { id: 'mint', label: 'Mint highlighter', hex: '#4ade80' },
  { id: 'sky', label: 'Sky highlighter', hex: '#60a5fa' },
  { id: 'coral', label: 'Coral highlighter', hex: '#fb923c' },
  { id: 'lavender', label: 'Lavender highlighter', hex: '#c084fc' },
];

export const STROKE_SIZE_OPTIONS: StrokeSizeOption[] = [
  { id: 'fine', label: 'Fine', penWidth: 2.2, highlighterWidth: 12 },
  { id: 'medium', label: 'Medium', penWidth: 3.6, highlighterWidth: 18 },
  { id: 'bold', label: 'Bold', penWidth: 5.5, highlighterWidth: 26 },
];

export const PDF_ANNOTATIONS_STORAGE_KEY = 'rug_pdf_annotations_v1';

export function createAnnotationPageKey(pdfId: string, pageNumber: number): string {
  return `${pdfId}::p${pageNumber}`;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function normalizePointerPoint(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): AnnotationPoint {
  if (rect.width <= 0 || rect.height <= 0) {
    return { x: 0, y: 0 };
  }
  return {
    x: Number(clamp01((clientX - rect.left) / rect.width).toFixed(4)),
    y: Number(clamp01((clientY - rect.top) / rect.height).toFixed(4)),
  };
}

export function simplifyStrokePoints(
  points: AnnotationPoint[],
  minDistance = 0.004,
): AnnotationPoint[] {
  if (points.length <= 2) return points.slice();
  const result: AnnotationPoint[] = [points[0]];
  const minDistSq = minDistance * minDistance;

  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = result[result.length - 1];
    const curr = points[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    if (dx * dx + dy * dy >= minDistSq) {
      result.push(curr);
    }
  }

  const last = points[points.length - 1];
  const prev = result[result.length - 1];
  if (last.x !== prev.x || last.y !== prev.y) {
    result.push(last);
  }
  return result;
}

/**
 * Generates a smooth quadratic Bezier SVG path string from normalized [0..1] points
 * mapped into a target viewBox (default 1000 x 1000 or measured page pixel dimensions).
 */
export function buildSmoothSvgPath(
  points: AnnotationPoint[],
  viewWidth: number,
  viewHeight: number,
): string {
  if (points.length === 0 || viewWidth <= 0 || viewHeight <= 0) return '';

  const px = (p: AnnotationPoint) => Number((p.x * viewWidth).toFixed(2));
  const py = (p: AnnotationPoint) => Number((p.y * viewHeight).toFixed(2));

  if (points.length === 1) {
    const x = px(points[0]);
    const y = py(points[0]);
    // Tiny segment renders as a clean round dot with strokeLinecap="round"
    return `M ${x} ${y} L ${(x + 0.1).toFixed(2)} ${y}`;
  }

  if (points.length === 2) {
    return `M ${px(points[0])} ${py(points[0])} L ${px(points[1])} ${py(points[1])}`;
  }

  let d = `M ${px(points[0])} ${py(points[0])}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const currX = px(points[i]);
    const currY = py(points[i]);
    const nextX = px(points[i + 1]);
    const nextY = py(points[i + 1]);
    const midX = Number(((currX + nextX) / 2).toFixed(2));
    const midY = Number(((currY + nextY) / 2).toFixed(2));
    d += ` Q ${currX} ${currY} ${midX} ${midY}`;
  }

  const last = points[points.length - 1];
  d += ` L ${px(last)} ${py(last)}`;
  return d;
}

export function distancePointToSegment(
  p: AnnotationPoint,
  a: AnnotationPoint,
  b: AnnotationPoint,
): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
  const projX = a.x + t * abx;
  const projY = a.y + t * aby;
  return Math.hypot(p.x - projX, p.y - projY);
}

/**
 * Returns the ID of the topmost stroke within hit tolerance of a normalized pointer coordinate.
 */
export function findHitStrokeId(
  strokes: AnnotationStroke[],
  point: AnnotationPoint,
  baseTolerance = 0.028,
): string | null {
  for (let i = strokes.length - 1; i >= 0; i -= 1) {
    const stroke = strokes[i];
    const widthBonus = stroke.kind === 'highlighter' ? 0.02 : 0.006;
    const threshold = baseTolerance + widthBonus;

    if (stroke.points.length === 1) {
      const dist = Math.hypot(point.x - stroke.points[0].x, point.y - stroke.points[0].y);
      if (dist <= threshold) return stroke.id;
      continue;
    }

    for (let j = 0; j < stroke.points.length - 1; j += 1) {
      const dist = distancePointToSegment(point, stroke.points[j], stroke.points[j + 1]);
      if (dist <= threshold) return stroke.id;
    }
  }
  return null;
}

export interface PageHistoryStack {
  past: AnnotationStroke[][];
  present: AnnotationStroke[];
  future: AnnotationStroke[][];
}

export function createPageHistory(initial: AnnotationStroke[] = []): PageHistoryStack {
  return {
    past: [],
    present: initial,
    future: [],
  };
}

export function commitPageStrokes(
  history: PageHistoryStack,
  nextPresent: AnnotationStroke[],
  maxUndoDepth = 40,
): PageHistoryStack {
  const nextPast = [...history.past, history.present].slice(-maxUndoDepth);
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

export function undoPageHistory(history: PageHistoryStack): PageHistoryStack {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoPageHistory(history: PageHistoryStack): PageHistoryStack {
  if (history.future.length === 0) return history;
  const next = history.future[0];
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}

export function countAnnotationsForPdf(map: PageAnnotationMap, pdfId: string): number {
  const prefix = `${pdfId}::p`;
  return Object.entries(map).reduce((sum, [key, strokes]) => {
    if (!key.startsWith(prefix) || !Array.isArray(strokes)) return sum;
    return sum + strokes.length;
  }, 0);
}

export function sanitizeStoredAnnotations(raw: unknown): PageAnnotationMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: PageAnnotationMap = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(value)) continue;
    const cleanStrokes = value.filter((item): item is AnnotationStroke => {
      if (!item || typeof item !== 'object') return false;
      const s = item as Partial<AnnotationStroke>;
      return (
        typeof s.id === 'string' &&
        (s.kind === 'pen' || s.kind === 'highlighter') &&
        typeof s.color === 'string' &&
        typeof s.width === 'number' &&
        typeof s.opacity === 'number' &&
        Array.isArray(s.points) &&
        s.points.length > 0
      );
    });
    if (cleanStrokes.length > 0) {
      result[key] = cleanStrokes;
    }
  }
  return result;
}
