import { PdfDocumentItem, SciCalcTechnique } from '../types';

export const SCICALC_TECHNIQUES: SciCalcTechnique[] = [
  {
    id: 'shift-solve',
    category: 'SHIFT + SOLVE',
    badgeLabel: 'Saves 3 mins',
    badgeColor: 'green',
    title: '1. Instant Unknown Solver (SHIFT + SOLVE)',
    savesLabel: 'Saves 3 mins',
    solveForLabel: 'Solve for x:',
    equationLhs: '12.5',
    equationNum: '12.5',
    equationDen: 'x + 2',
    equationRhs: '3.4',
    lcdInput: '12.5 ÷ (X + 2) = 3.4',
    lcdLabel: 'SOLVE RESULT',
    lcdOutput: 'X = 1.67647',
    keySteps: [
      { key: 'ALPHA', stepNum: 1, tone: 'red', lcdPreview: '12.5 ÷ (' },
      { key: ')', stepNum: 2, tone: 'neutral', lcdPreview: '12.5 ÷ (X + 2) = 3.4' },
      { key: 'SHIFT', stepNum: 3, tone: 'yellow', lcdPreview: 'Solve for X?' },
      { key: 'SOLVE', stepNum: 4, tone: 'orange', lcdPreview: 'X = 1.67647' },
    ],
  },
  {
    id: 'stat-regression',
    category: 'STAT Regression',
    badgeLabel: 'Lab Data',
    badgeColor: 'blue',
    title: '2. Linear Regression (MODE → 3 → 2)',
    savesLabel: 'Saves 4 mins',
    solveForLabel: 'Fit y = A + Bx:',
    equationRhs: 'R² = 0.998',
    lcdInput: 'MODE → 3 → 2 (A + BX)',
    lcdLabel: 'SLOPE B',
    lcdOutput: 'B = 2.450',
    keySteps: [
      { key: 'MODE', stepNum: 1, tone: 'neutral', lcdPreview: '1:COMP  3:STAT' },
      { key: '3', stepNum: 2, tone: 'neutral', lcdPreview: '2: A + BX' },
      { key: 'SHIFT', stepNum: 3, tone: 'yellow', lcdPreview: 'STAT MENU' },
      { key: 'Reg', stepNum: 4, tone: 'orange', lcdPreview: 'B = 2.450' },
    ],
  },
  {
    id: 'complex-polar',
    category: 'Complex / Polar',
    badgeLabel: 'Phasors',
    badgeColor: 'purple',
    title: '3. Rectangular to Polar (SHIFT → +)',
    savesLabel: 'Saves 2 mins',
    solveForLabel: 'Convert Z:',
    equationRhs: '3 + 4i → r∠θ',
    lcdInput: 'Pol(3, 4)',
    lcdLabel: 'PHASOR',
    lcdOutput: 'r=5, θ=53.13°',
    keySteps: [
      { key: 'SHIFT', stepNum: 1, tone: 'yellow', lcdPreview: 'SHIFT' },
      { key: '+', stepNum: 2, tone: 'neutral', lcdPreview: 'Pol(' },
      { key: '3,4', stepNum: 3, tone: 'neutral', lcdPreview: 'Pol(3, 4)' },
      { key: '=', stepNum: 4, tone: 'orange', lcdPreview: 'r=5, θ=53.13°' },
    ],
  },
  {
    id: 'integration',
    category: 'Integration',
    badgeLabel: 'Definite ∫',
    badgeColor: 'orange',
    title: '4. Definite Integral Check (∫dx)',
    savesLabel: 'Instant Check',
    solveForLabel: 'Evaluate:',
    equationRhs: '∫₋₁³ (2x + 3 − x²) dx',
    lcdInput: '∫(2X + 3 − X², -1, 3)',
    lcdLabel: 'AREA',
    lcdOutput: '10.6667',
    keySteps: [
      { key: '∫dx', stepNum: 1, tone: 'neutral', lcdPreview: '∫( □ )' },
      { key: 'ALPHA', stepNum: 2, tone: 'red', lcdPreview: '∫(2X+3-X²)' },
      { key: '-1,3', stepNum: 3, tone: 'neutral', lcdPreview: '∫(2X+3-X², -1, 3)' },
      { key: '=', stepNum: 4, tone: 'orange', lcdPreview: '10.6667' },
    ],
  },
];

function inferSubjectFromFileName(fileName: string): {
  subject: PdfDocumentItem['subject'];
  subjectColor: PdfDocumentItem['subjectColor'];
} {
  const lower = fileName.toLowerCase();
  if (lower.includes('calc') || lower.includes('int') || lower.includes('math')) {
    return { subject: 'Calculus', subjectColor: 'blue' };
  }
  if (lower.includes('circuit') || lower.includes('ee') || lower.includes('volt')) {
    return { subject: 'Circuits', subjectColor: 'purple' };
  }
  if (lower.includes('phys') || lower.includes('mech') || lower.includes('thermo')) {
    return { subject: 'Physics', subjectColor: 'green' };
  }
  return { subject: 'Engineering', subjectColor: 'orange' };
}

/**
 * Creates a clean, unpopulated PDF document entry for a locally chosen file.
 * No synthetic/mock equations, diagrams, or worked examples are generated;
 * parsed content will populate once the backend extraction service is connected.
 */
export function createEmptyPdfFromLocalFile(fileName: string): PdfDocumentItem {
  const trimmed = fileName.trim() || 'Untitled.pdf';
  const cleanName = trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`;
  const baseTitle = cleanName.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Uploaded PDF';
  const { subject, subjectColor } = inferSubjectFromFileName(cleanName);
  const uniqueSuffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    id: `local-${uniqueSuffix}`,
    fileName: cleanName,
    subject,
    subjectColor,
    pageCount: 0,
    diagramCount: 0,
    summary: 'Uploaded locally. Connect the backend extraction pipeline to index pages, equations, diagrams, and worked examples.',
    chapterTitle: baseTitle,
    topicTitle: subject,
    examples: [],
    formulas: [],
    examTraps: [],
    unitsCheck: '',
    pages: [],
    quizQuestions: [],
    isCustomUpload: true,
  };
}
