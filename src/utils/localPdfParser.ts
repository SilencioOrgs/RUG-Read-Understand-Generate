import {
  PdfDocumentItem,
  PdfPageData,
  ReviewerFormula,
  SimulationType,
  WorkedExample,
} from '../types';

export interface RawExtractedPage {
  pageNumber: number;
  text: string;
}

export interface DetectedEquation {
  raw: string;
  lhs: string;
  rhs: string;
  num?: string;
  den?: string;
  pageNumber: number;
  units: string;
}

const SUBJECT_KEYWORDS: Record<PdfDocumentItem['subject'], RegExp> = {
  Physics: /\b(force|newton|friction|kinematics|velocity|acceleration|incline|projectile|momentum|torque|energy|mass|gravity|sin\s*θ|cos\s*θ|m\/s)\b/i,
  Calculus: /\b(integral|derivative|limit|differential|antiderivative|riemann|series|convergence|laplace|dx|dy\/dx|∫)\b/i,
  Circuits: /\b(thevenin|norton|kirchhoff|resistor|capacitor|inductor|impedance|voltage|current|ohm|phasor|kvl|kcl|ampere)\b/i,
  Engineering: /\b(stress|strain|beam|moment|thermodynamics|entropy|fluid|reynolds|bernoulli|stat|matrix)\b/i,
};

export function classifySubjectFromText(
  fileName: string,
  combinedText: string,
): {
  subject: PdfDocumentItem['subject'];
  subjectColor: PdfDocumentItem['subjectColor'];
  simulationType: SimulationType;
} {
  const sample = `${fileName}\n${combinedText.slice(0, 6000)}`;
  const counts: Record<PdfDocumentItem['subject'], number> = {
    Physics: 0,
    Calculus: 0,
    Circuits: 0,
    Engineering: 0,
  };

  for (const subject of Object.keys(SUBJECT_KEYWORDS) as PdfDocumentItem['subject'][]) {
    const regex = new RegExp(SUBJECT_KEYWORDS[subject].source, 'gi');
    const matches = sample.match(regex);
    counts[subject] = matches ? matches.length : 0;
  }

  let best: PdfDocumentItem['subject'] = 'Engineering';
  let bestScore = 0;
  for (const subject of ['Physics', 'Calculus', 'Circuits', 'Engineering'] as const) {
    if (counts[subject] > bestScore) {
      bestScore = counts[subject];
      best = subject;
    }
  }

  if (best === 'Physics') {
    const isProjectile = /\b(projectile|trajectory|launch|range|flight\s+time)\b/i.test(sample);
    return {
      subject: 'Physics',
      subjectColor: 'green',
      simulationType: isProjectile ? 'projectile' : 'incline',
    };
  }
  if (best === 'Calculus') {
    return { subject: 'Calculus', subjectColor: 'blue', simulationType: 'integral' };
  }
  if (best === 'Circuits') {
    return { subject: 'Circuits', subjectColor: 'purple', simulationType: 'circuit' };
  }
  return { subject: 'Engineering', subjectColor: 'orange', simulationType: 'incline' };
}

export function inferUnitsFromEquation(lhs: string, rhs: string): string {
  const combined = `${lhs} ${rhs}`;
  if (/\bm\/s\^?2\b/i.test(combined) || /^\s*a\b/.test(lhs)) return 'm/s²';
  if (/\bm\/s\b/i.test(combined) || /^\s*v\b/i.test(lhs)) return 'm/s';
  if (/\b(N|kg·m\/s²)\b/.test(combined) || /^\s*F\b/.test(lhs)) return 'N (kg·m/s²)';
  if (/\b(V|volt)\b/i.test(combined) || /^\s*V(_|\b)/.test(lhs)) return 'V (Volts)';
  if (/\b(Ω|ohm)\b/i.test(combined) || /^\s*R(_|\b)/.test(lhs)) return 'Ω (Ohms)';
  if (/\b(A|amp)\b/i.test(combined) || /^\s*I(_|\b)/.test(lhs)) return 'A (Amperes)';
  if (/\b(J|joule)\b/i.test(combined) || /^\s*(W|E|K|U)\b/.test(lhs)) return 'J (Joules)';
  if (/\b(Pa|N\/m²)\b/i.test(combined) || /^\s*(P|σ|τ)\b/.test(lhs)) return 'Pa (N/m²)';
  if (/\b(rad|deg|°)\b/i.test(combined) || /^\s*(θ|ω)\b/.test(lhs)) return 'deg / rad';
  return 'SI units';
}

export function detectEquationsFromPageText(
  pageNumber: number,
  text: string,
): DetectedEquation[] {
  const results: DetectedEquation[] = [];
  const seen = new Set<string>();

  const candidates = text
    .split(/[\n;]+/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 5 && line.length <= 96 && line.includes('='));

  for (const line of candidates) {
    // Skip URLs or metadata lines
    if (/https?:\/\/|isbn|copyright|page\s+\d/i.test(line)) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0 || eqIndex >= line.length - 1) continue;

    const lhs = line.slice(0, eqIndex).trim();
    const rhs = line.slice(eqIndex + 1).trim();

    // LHS should look like a mathematical symbol/expression (short, not a full sentence)
    if (lhs.length > 26 || lhs.split(' ').length > 4) continue;
    if (!/[a-zA-Zα-ωΑ-Ω∫ΣΔ]/.test(lhs)) continue;
    if (!/[0-9a-zA-Zα-ωΑ-Ω]/.test(rhs)) continue;

    const normalizedKey = `${lhs}=${rhs}`.toLowerCase();
    if (seen.has(normalizedKey)) continue;
    seen.add(normalizedKey);

    let num: string | undefined;
    let den: string | undefined;
    const slashParts = rhs.split('/');
    if (slashParts.length === 2 && slashParts[0].trim().length > 0 && slashParts[1].trim().length > 0) {
      num = slashParts[0].trim().replace(/^\((.+)\)$/, '$1');
      den = slashParts[1].trim().replace(/^\((.+)\)$/, '$1');
    }

    results.push({
      raw: line,
      lhs,
      rhs,
      num,
      den,
      pageNumber,
      units: inferUnitsFromEquation(lhs, rhs),
    });

    if (results.length >= 6) break;
  }

  return results;
}

export function extractHeadingFromPageText(pageText: string, fallbackTitle: string): {
  chapterLabel: string;
  sectionLabel: string;
} {
  const lines = pageText
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 3 && l.length <= 72);

  const chapterMatch = lines.find((l) => /^(chapter|unit|module|part)\s+\d+/i.test(l));
  const sectionMatch = lines.find(
    (l) => l !== chapterMatch && (/^\d+\.\d+/.test(l) || /^[A-Z][A-Za-z0-9\s\-:&()]{4,56}$/.test(l)),
  );

  return {
    chapterLabel: chapterMatch ?? fallbackTitle,
    sectionLabel: sectionMatch ?? lines[0] ?? 'Extracted Page',
  };
}

export function buildStudyDocFromExtractedPages(
  fileName: string,
  rawPages: RawExtractedPage[],
  idOverride?: string,
): PdfDocumentItem {
  const cleanFileName = fileName.trim() || 'Untitled.pdf';
  const baseTitle = cleanFileName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Study Document';
  const docId = idOverride ?? `pdf-${Date.now()}`;

  const combinedText = rawPages.map((p) => p.text).join('\n');
  const { subject, subjectColor, simulationType } = classifySubjectFromText(cleanFileName, combinedText);

  const allEquations: DetectedEquation[] = [];
  const pages: PdfPageData[] = rawPages.map((raw) => {
    const cleaned = raw.text.replace(/\s+/g, ' ').trim();
    const { chapterLabel, sectionLabel } = extractHeadingFromPageText(raw.text, baseTitle);
    const pageEqs = detectEquationsFromPageText(raw.pageNumber, raw.text);
    for (const eq of pageEqs) {
      if (allEquations.length < 18) allEquations.push(eq);
    }
    const leadEq = pageEqs[0];
    const figureMatch = raw.text.match(/\b(Fig(?:ure)?\.?\s*\d+(?:\.\d+)?)/i);
    const excerpt =
      cleaned.length > 0
        ? cleaned.slice(0, 320) + (cleaned.length > 320 ? '…' : '')
        : 'No selectable text detected on this page (may be a scanned image).';

    return {
      pageNumber: raw.pageNumber,
      chapterLabel,
      sectionLabel,
      excerpt,
      equationLhs: leadEq?.lhs,
      equationNum: leadEq?.num,
      equationDen: leadEq?.den,
      equationInline: leadEq && !leadEq.num ? `${leadEq.lhs} = ${leadEq.rhs}` : undefined,
      diagramLabel: figureMatch ? figureMatch[1] : `Page ${raw.pageNumber}`,
      diagramSubtitle: sectionLabel,
      diagramKind: simulationType,
      problemLine:
        raw.text
          .split('\n')
          .map((l) => l.trim())
          .find((l) => /^(example|problem|exercise|find|calculate|determine|solve)\b/i.test(l))
          ?.slice(0, 140) ?? sectionLabel,
    };
  });

  // Deduplicate formulas across pages
  const formulas: ReviewerFormula[] = [];
  const seenFormulaKeys = new Set<string>();
  for (const eq of allEquations) {
    const key = `${eq.lhs}=${eq.rhs}`.toLowerCase();
    if (seenFormulaKeys.has(key)) continue;
    seenFormulaKeys.add(key);

    formulas.push({
      id: `${docId}-f-${formulas.length + 1}`,
      name: `Page ${eq.pageNumber} Relation (${eq.lhs})`,
      lhs: eq.lhs,
      num: eq.num,
      den: eq.den,
      expression: eq.num ? undefined : eq.rhs,
      calcTip: eq.rhs.includes('sin') || eq.rhs.includes('cos') || eq.rhs.includes('tan')
        ? 'Check DEG/RAD mode before entering trig terms.'
        : 'Use a/b fraction key or SHIFT+SOLVE to verify numerically.',
      units: eq.units,
      pageNumber: eq.pageNumber,
      sourceQuote: eq.raw,
    });
    if (formulas.length >= 12) break;
  }

  // Create grounded worked examples from detected equations / problem pages
  const examples: WorkedExample[] = formulas.slice(0, 4).map((formula, idx) => {
    const pageObj = pages.find((p) => p.pageNumber === formula.pageNumber) ?? pages[0];
    const rhsDisplay = formula.num && formula.den ? `(${formula.num}) / (${formula.den})` : formula.expression ?? '';
    return {
      id: `${docId}-ex-${idx + 1}`,
      figureLabel: pageObj?.diagramLabel ?? `p. ${formula.pageNumber ?? 1}`,
      simBadge: `${subject} · p. ${formula.pageNumber ?? 1}`,
      simulationType,
      title: `Extracted Relation ${idx + 1}: ${formula.lhs}`,
      shortDescription: pageObj?.problemLine || pageObj?.excerpt.slice(0, 110) || baseTitle,
      pageNumber: formula.pageNumber ?? 1,
      givens: [`Source: p. ${formula.pageNumber ?? 1}`, `Units: ${formula.units}`],
      findLabel: `Solve ${formula.lhs}`,
      steps: [
        {
          lhs: formula.lhs,
          num: formula.num,
          den: formula.den,
          expression: formula.num ? undefined : formula.expression,
          conceptNote: `Extracted directly from page ${formula.pageNumber ?? 1} of ${cleanFileName}.`,
        },
        {
          expression: formula.calcTip,
          highlightResult: `${formula.lhs} (${formula.units})`,
          conceptNote: 'Connect your Local AI engine in Settings to generate full numerical step-by-step derivations.',
        },
      ],
      calcExpression: `${formula.lhs} = ${rhsDisplay}`,
      calcSecondaryExpression:
        formula.num && formula.den
          ? { lhs: formula.lhs, num: formula.num, den: formula.den }
          : undefined,
      calcKeys: ['a/b', 'SHIFT', 'CALC', '='],
      calcOutput: formula.units,
      defaultParams: {
        mass: 5,
        angle: 30,
        friction: 0.15,
        velocity: 20,
        upperBound: 3,
        resistance: 6,
      },
    };
  });

  // Always ensure at least one study entry exists for an extracted PDF with text so Tutor Chat & Hub work offline
  if (examples.length === 0 && pages.length > 0) {
    const firstPage = pages[0];
    examples.push({
      id: `${docId}-ex-1`,
      figureLabel: `p. ${firstPage.pageNumber}`,
      simBadge: `${subject} · Offline`,
      simulationType,
      title: `${baseTitle} — Page 1 Study Note`,
      shortDescription: firstPage.excerpt.slice(0, 120),
      pageNumber: firstPage.pageNumber,
      givens: [`${pages.length} pages extracted offline`],
      findLabel: 'Ask Local AI Tutor',
      steps: [
        {
          expression: firstPage.sectionLabel,
          conceptNote: firstPage.excerpt,
        },
      ],
      calcExpression: firstPage.sectionLabel,
      calcKeys: ['SHIFT', 'CALC', '='],
      calcOutput: 'Ready',
      defaultParams: {
        mass: 5,
        angle: 30,
        friction: 0.15,
        velocity: 20,
        upperBound: 3,
        resistance: 6,
      },
    });
  }

  const diagramCount = pages.filter((p) => /^Fig/i.test(p.diagramLabel)).length;
  const firstHeading = pages[0]?.chapterLabel || baseTitle;
  const firstTopic = pages[0]?.sectionLabel || `${pages.length} pages indexed locally`;

  return {
    id: docId,
    fileName: cleanFileName,
    subject,
    subjectColor,
    pageCount: rawPages.length,
    diagramCount,
    summary:
      formulas.length > 0
        ? `Extracted ${rawPages.length} pages and ${formulas.length} equation${formulas.length === 1 ? '' : 's'} completely offline using PDF.js.`
        : `Extracted ${rawPages.length} pages offline using PDF.js. Connect a Local AI model in Settings for deeper derivations and quizzes.`,
    chapterTitle: firstHeading,
    topicTitle: firstTopic,
    examples,
    formulas,
    examTraps:
      formulas.length > 0
        ? [
            'Verify SI unit consistency across every substituted variable before calculating.',
            'Confirm DEG vs RAD angle mode on your Casio/Canon calculator before trig entries.',
          ]
        : [],
    unitsCheck:
      formulas.length > 0
        ? `Detected ${formulas.length} equations across ${rawPages.length} pages — run Dimensional Validator to verify unit balance.`
        : 'Open Dimensional Validator after bookmarking equations to verify unit consistency.',
    pages,
    quizQuestions: [],
    isCustomUpload: true,
  };
}

/**
 * Real 100% client-side offline PDF parser using Mozilla PDF.js (pdfjs-dist).
 * Zero network calls, bundled local worker.
 */
export async function extractRawPagesFromPdfBuffer(
  buffer: ArrayBuffer,
  onProgress?: (pct: number, status: string) => void,
  maxPages = 60,
): Promise<{ totalPages: number; pages: RawExtractedPage[] }> {
  onProgress?.(10, 'Loading offline PDF engine...');
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  // Pass a copy so PDF.js worker transfer never detaches the caller's ArrayBuffer
  const dataCopy = new Uint8Array(buffer.slice(0));
  const loadingTask = pdfjs.getDocument({ data: dataCopy });
  const pdfDoc = await loadingTask.promise;

  const totalPages = pdfDoc.numPages;
  const pagesToRead = Math.min(totalPages, maxPages);
  const pages: RawExtractedPage[] = [];

  for (let pageNum = 1; pageNum <= pagesToRead; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();

    // Reconstruct lines using Y-coordinate jumps so equations stay on single lines
    let lastY: number | null = null;
    const chunks: string[] = [];
    for (const item of textContent.items) {
      if (!('str' in item)) continue;
      const str = item.str;
      const transform = Array.isArray(item.transform) ? item.transform : null;
      const y = transform ? Math.round(transform[5]) : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        chunks.push('\n');
      } else if (chunks.length > 0 && !chunks[chunks.length - 1].endsWith('\n')) {
        chunks.push(' ');
      }
      chunks.push(str);
      if (y !== null) lastY = y;
    }

    pages.push({
      pageNumber: pageNum,
      text: chunks.join('').replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim(),
    });

    const pct = 15 + Math.round((pageNum / Math.max(1, pagesToRead)) * 55);
    onProgress?.(pct, `Reading page ${pageNum} of ${pagesToRead} offline...`);
  }

  await pdfDoc.cleanup();
  await loadingTask.destroy();
  return { totalPages, pages };
}
