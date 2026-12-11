import { BookmarkedEquation, PdfDocumentItem, PdfPageData, ReviewerFormula, WorkedExample } from '../types';

export type BookmarkSubjectFilter = 'All' | PdfDocumentItem['subject'];

export function createFormulaBookmarkId(pdfId: string, formulaId: string): string {
  return `${pdfId}::formula::${formulaId}`;
}

export function createExampleBookmarkId(pdfId: string, exampleId: string): string {
  return `${pdfId}::example::${exampleId}`;
}

export function createPageBookmarkId(pdfId: string, pageNumber: number): string {
  return `${pdfId}::page::${pageNumber}`;
}

export function buildBookmarkFromFormula(
  pdf: PdfDocumentItem,
  formula: ReviewerFormula,
  savedAt = Date.now(),
): BookmarkedEquation {
  return {
    id: createFormulaBookmarkId(pdf.id, formula.id),
    pdfId: pdf.id,
    pdfFileName: pdf.fileName,
    subject: pdf.subject,
    subjectColor: pdf.subjectColor,
    topic: pdf.topicTitle,
    title: formula.name,
    lhs: formula.lhs,
    num: formula.num,
    den: formula.den,
    expression: formula.expression,
    units: formula.units,
    calcTip: formula.calcTip,
    pageNumber: formula.pageNumber ?? pdf.pages[0]?.pageNumber ?? 1,
    sourceQuote: formula.sourceQuote,
    savedAt,
  };
}

export function buildBookmarkFromExample(
  pdf: PdfDocumentItem,
  example: WorkedExample,
  savedAt = Date.now(),
): BookmarkedEquation {
  const leadStep = example.steps[0];
  const hasFraction = Boolean(leadStep?.num && leadStep?.den);
  return {
    id: createExampleBookmarkId(pdf.id, example.id),
    pdfId: pdf.id,
    pdfFileName: pdf.fileName,
    subject: pdf.subject,
    subjectColor: pdf.subjectColor,
    topic: pdf.topicTitle,
    title: example.title,
    lhs: leadStep?.lhs,
    num: leadStep?.num,
    den: leadStep?.den,
    expression: hasFraction ? undefined : (leadStep?.expression ?? example.calcExpression),
    calcTip: example.calcExpression,
    pageNumber: example.pageNumber,
    savedAt,
  };
}

export function buildBookmarkFromPdfPage(
  pdf: PdfDocumentItem,
  page: PdfPageData,
  savedAt = Date.now(),
): BookmarkedEquation {
  return {
    id: createPageBookmarkId(pdf.id, page.pageNumber),
    pdfId: pdf.id,
    pdfFileName: pdf.fileName,
    subject: pdf.subject,
    subjectColor: pdf.subjectColor,
    topic: pdf.topicTitle,
    title: `${page.sectionLabel} · ${page.diagramSubtitle}`,
    lhs: page.equationLhs,
    num: page.equationNum,
    den: page.equationDen,
    expression: page.equationInline,
    pageNumber: page.pageNumber,
    sourceQuote: page.problemLine || page.excerpt,
    savedAt,
  };
}

export function isEquationBookmarked(bookmarks: BookmarkedEquation[], id: string): boolean {
  return bookmarks.some((b) => b.id === id);
}

export function toggleEquationBookmark(
  bookmarks: BookmarkedEquation[],
  candidate: BookmarkedEquation,
): { nextBookmarks: BookmarkedEquation[]; added: boolean } {
  const exists = bookmarks.some((b) => b.id === candidate.id);
  if (exists) {
    return {
      nextBookmarks: bookmarks.filter((b) => b.id !== candidate.id),
      added: false,
    };
  }
  return {
    nextBookmarks: [candidate, ...bookmarks],
    added: true,
  };
}

export function filterBookmarksBySubject(
  bookmarks: BookmarkedEquation[],
  subject: BookmarkSubjectFilter,
): BookmarkedEquation[] {
  if (subject === 'All') return bookmarks;
  return bookmarks.filter((b) => b.subject === subject);
}

export function getBookmarkTopic(bookmark: BookmarkedEquation): string {
  const trimmed = bookmark.topic?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : bookmark.subject;
}

export function getBookmarkTopics(bookmarks: BookmarkedEquation[]): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];
  for (const bm of bookmarks) {
    const topic = getBookmarkTopic(bm);
    if (!seen.has(topic)) {
      seen.add(topic);
      topics.push(topic);
    }
  }
  return ['All', ...topics];
}

export function filterBookmarks(
  bookmarks: BookmarkedEquation[],
  options: { query?: string; topic?: string } = {},
): BookmarkedEquation[] {
  const activeTopic = options.topic?.trim() || 'All';
  const rawQuery = options.query?.trim().toLowerCase() ?? '';
  const tokens = rawQuery.length > 0 ? rawQuery.split(/\s+/).filter(Boolean) : [];

  return bookmarks.filter((item) => {
    if (activeTopic !== 'All' && getBookmarkTopic(item) !== activeTopic) {
      return false;
    }

    if (tokens.length === 0) return true;

    const searchableHaystack = [
      item.title,
      item.subject,
      getBookmarkTopic(item),
      item.lhs,
      item.num,
      item.den,
      item.expression,
      item.units,
      item.calcTip,
      item.pdfFileName,
      `p. ${item.pageNumber}`,
      `page ${item.pageNumber}`,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return tokens.every((token) => searchableHaystack.includes(token));
  });
}

export function createInitialBookmarks(pdfs: PdfDocumentItem[]): BookmarkedEquation[] {
  const seeded: BookmarkedEquation[] = [];
  const physicsPdf = pdfs.find((p) => p.id === 'engphys-ch04') ?? pdfs[0];
  if (physicsPdf && physicsPdf.formulas.length > 0) {
    physicsPdf.formulas.slice(0, 2).forEach((f, idx) => {
      seeded.push(buildBookmarkFromFormula(physicsPdf, f, 1733800000000 - idx * 1000));
    });
  }
  const calcPdf = pdfs.find((p) => p.id === 'calc2-ch03');
  if (calcPdf && calcPdf.formulas.length > 0) {
    seeded.push(buildBookmarkFromFormula(calcPdf, calcPdf.formulas[0], 1733800000000 - 2000));
  }
  return seeded;
}
