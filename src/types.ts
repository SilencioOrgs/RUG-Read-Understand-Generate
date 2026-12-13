export type StudyMode = 'words' | 'math';

export type ScreenId =
  | 'splash'
  | 'overview'
  | 'scicalc-guide'
  | 'empty-workspace'
  | 'extraction-complete'
  | 'hub'
  | 'pdf-reader'
  | 'tutor-chat'
  | 'scicalc-coach'
  | 'reviewer'
  | 'test-me'
  | 'settings';

export type CalculatorModel = 'Casio fx-991ES PLUS' | 'Canon F-789SGA' | 'v2 Preview';

export type SimulationType = 'incline' | 'projectile' | 'integral' | 'circuit';

export interface MathStep {
  lhs?: string;
  num?: string;
  den?: string;
  expression?: string;
  highlightResult?: string;
  conceptNote?: string;
}

export interface WorkedExample {
  id: string;
  figureLabel: string;
  simBadge: string;
  simulationType: SimulationType;
  title: string;
  shortDescription: string;
  pageNumber: number;
  givens: string[];
  findLabel: string;
  steps: MathStep[];
  calcExpression: string;
  calcSecondaryExpression?: {
    lhs: string;
    num: string;
    den: string;
  };
  calcKeys: string[];
  calcOutput: string;
  defaultParams: {
    mass: number;
    angle: number;
    friction: number;
    velocity: number;
    upperBound: number;
    resistance: number;
  };
}

export interface PdfPageData {
  pageNumber: number;
  chapterLabel: string;
  sectionLabel: string;
  excerpt: string;
  equationLhs?: string;
  equationNum?: string;
  equationDen?: string;
  equationInline?: string;
  diagramLabel: string;
  diagramSubtitle: string;
  diagramKind: SimulationType;
  problemLine: string;
}

export interface ReviewerFormula {
  id: string;
  name: string;
  lhs: string;
  num?: string;
  den?: string;
  expression?: string;
  calcTip: string;
  units: string;
  pageNumber?: number;
  sourceQuote?: string;
}

export interface QuizQuestion {
  id: string;
  sourceTag: string;
  subject: string;
  prompt: string;
  verifiedStepLabel: string;
  verifiedStepMath: string;
  stepPrompt: string;
  stepOptionA: {
    lhs: string;
    num: string;
    den: string;
  };
  stepOptionB: {
    lhs: string;
    num: string;
    den: string;
  };
  correctStepOption: 'A' | 'B';
  choices: string[];
  correctChoiceIndex: number;
  explanation: string;
  pageNumber?: number;
  sourceQuote?: string;
}

export interface SourceCitationRequest {
  pageNumber: number;
  claimLabel: string;
  highlightText?: string;
  figureLabel?: string;
}

export interface BookmarkedEquation {
  id: string;
  pdfId: string;
  pdfFileName: string;
  subject: PdfDocumentItem['subject'];
  subjectColor: PdfDocumentItem['subjectColor'];
  topic?: string;
  title: string;
  lhs?: string;
  num?: string;
  den?: string;
  expression?: string;
  units?: string;
  calcTip?: string;
  pageNumber: number;
  sourceQuote?: string;
  savedAt: number;
}

export interface PdfDocumentItem {
  id: string;
  fileName: string;
  subject: 'Physics' | 'Calculus' | 'Circuits' | 'Engineering';
  subjectColor: 'green' | 'blue' | 'purple' | 'orange';
  pageCount: number;
  diagramCount: number;
  summary: string;
  chapterTitle: string;
  topicTitle: string;
  examples: WorkedExample[];
  formulas: ReviewerFormula[];
  examTraps: string[];
  unitsCheck: string;
  pages: PdfPageData[];
  quizQuestions: QuizQuestion[];
  isCustomUpload?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachedDiagram?: string;
  timestamp: string;
}

export type LocalAiProvider = 'ollama' | 'openai-compatible' | 'browser-ai';

export interface LocalAiConfig {
  provider: LocalAiProvider;
  endpointUrl: string;
  model: string;
  autoEnrichOnImport: boolean;
}

export interface AppSettings {
  darkMode: boolean;
  calculatorModel: CalculatorModel;
  humanStackedFractions: boolean;
  threeJsSimulations: boolean;
  degRadAngleAlert: boolean;
  autoDetectDiagrams: boolean;
  cacheSizeMb: number;
  localAi: LocalAiConfig;
}

export interface SciCalcTechnique {
  id: string;
  category: 'SHIFT + SOLVE' | 'STAT Regression' | 'Complex / Polar' | 'Integration';
  badgeLabel: string;
  badgeColor: 'green' | 'blue' | 'purple' | 'orange';
  title: string;
  savesLabel: string;
  solveForLabel: string;
  equationLhs?: string;
  equationNum?: string;
  equationDen?: string;
  equationRhs: string;
  lcdInput: string;
  lcdLabel: string;
  lcdOutput: string;
  keySteps: {
    key: string;
    stepNum: number;
    tone?: 'red' | 'yellow' | 'orange' | 'neutral';
    lcdPreview: string;
  }[];
}
