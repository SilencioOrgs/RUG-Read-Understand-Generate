import { BookmarkedEquation, PdfDocumentItem } from '../types';
import { getBookmarkTopic } from './bookmarks';

export type CheatSheetGroupBy = 'textbook' | 'subject';

export interface CheatSheetGroup {
  id: string;
  title: string;
  subtitle: string;
  subject: PdfDocumentItem['subject'];
  subjectColor: PdfDocumentItem['subjectColor'];
  count: number;
  items: BookmarkedEquation[];
}

export interface CheatSheetStats {
  totalEquations: number;
  textbookCount: number;
  subjectCount: number;
}

export interface CheatSheetExportOptions {
  includeUnits?: boolean;
  includeTips?: boolean;
  generatedDate?: string;
}

/**
 * Formats a bookmarked equation into a clean, single-line plain-text equation
 * suitable for clipboard copy, Markdown notes, or quick-scan references.
 */
export function formatBookmarkPlainEquation(bookmark: BookmarkedEquation): string {
  const lhs = bookmark.lhs?.trim();
  const hasFraction = bookmark.num !== undefined && bookmark.den !== undefined;
  const expr = bookmark.expression?.trim();

  let rhs = '';
  if (hasFraction) {
    rhs = `(${bookmark.num}) / (${bookmark.den})`;
    if (expr) {
      rhs = `${rhs} ${expr}`;
    }
  } else if (expr) {
    rhs = expr;
  }

  if (lhs && rhs) return `${lhs} = ${rhs}`;
  if (rhs) return rhs;
  if (lhs) return lhs;
  return bookmark.title;
}

/**
 * Filters bookmarks to those belonging to currently loaded textbooks (when loadedPdfs is non-empty),
 * then groups them either by textbook or by subject, sorting equations by page number ascending.
 */
export function groupBookmarksForCheatSheet(
  bookmarks: BookmarkedEquation[],
  loadedPdfs: PdfDocumentItem[],
  groupBy: CheatSheetGroupBy = 'textbook',
  filterPdfId: string = 'all',
): CheatSheetGroup[] {
  const loadedById = new Map<string, PdfDocumentItem>();
  loadedPdfs.forEach((pdf) => loadedById.set(pdf.id, pdf));

  const eligible = bookmarks.filter((bm) => {
    if (loadedPdfs.length > 0 && !loadedById.has(bm.pdfId)) {
      return false;
    }
    if (filterPdfId !== 'all' && bm.pdfId !== filterPdfId) {
      return false;
    }
    return true;
  });

  if (eligible.length === 0) return [];

  const groupsMap = new Map<string, CheatSheetGroup>();

  for (const bm of eligible) {
    const matchedPdf = loadedById.get(bm.pdfId);
    const key = groupBy === 'textbook' ? bm.pdfId : bm.subject;

    let group = groupsMap.get(key);
    if (!group) {
      if (groupBy === 'textbook') {
        const chapterMeta = matchedPdf
          ? `${matchedPdf.chapterTitle} · ${matchedPdf.topicTitle}`
          : getBookmarkTopic(bm);
        group = {
          id: key,
          title: matchedPdf?.fileName ?? bm.pdfFileName,
          subtitle: chapterMeta,
          subject: matchedPdf?.subject ?? bm.subject,
          subjectColor: matchedPdf?.subjectColor ?? bm.subjectColor,
          count: 0,
          items: [],
        };
      } else {
        group = {
          id: key,
          title: bm.subject,
          subtitle: '',
          subject: bm.subject,
          subjectColor: bm.subjectColor,
          count: 0,
          items: [],
        };
      }
      groupsMap.set(key, group);
    }

    group.items.push(bm);
    group.count = group.items.length;
  }

  const groups = Array.from(groupsMap.values());

  // Sort items within each group by textbook page order, then alphabetically by title
  for (const group of groups) {
    group.items.sort((a, b) => {
      if (a.pageNumber !== b.pageNumber) return a.pageNumber - b.pageNumber;
      return a.title.localeCompare(b.title);
    });

    if (groupBy === 'subject') {
      const uniqueTopics = Array.from(new Set(group.items.map((item) => getBookmarkTopic(item))));
      const uniqueBooks = new Set(group.items.map((item) => item.pdfId)).size;
      const bookWord = uniqueBooks === 1 ? 'textbook' : 'textbooks';
      group.subtitle = `${uniqueTopics.join(' · ')} (${uniqueBooks} ${bookWord})`;
    }
  }

  // Order textbook groups to match the user's loaded PDF library order
  if (groupBy === 'textbook') {
    const orderMap = new Map<string, number>();
    loadedPdfs.forEach((pdf, idx) => orderMap.set(pdf.id, idx));
    groups.sort((a, b) => {
      const orderA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const orderB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.title.localeCompare(b.title);
    });
  } else {
    groups.sort((a, b) => b.count - a.count || a.title.localeCompare(b.title));
  }

  return groups;
}

/**
 * Returns loaded textbooks that currently have at least one bookmarked equation,
 * paired with their bookmark counts for filter chips.
 */
export function getLoadedTextbookFilters(
  bookmarks: BookmarkedEquation[],
  loadedPdfs: PdfDocumentItem[],
): { id: string; label: string; fileName: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const bm of bookmarks) {
    counts.set(bm.pdfId, (counts.get(bm.pdfId) ?? 0) + 1);
  }

  return loadedPdfs
    .filter((pdf) => (counts.get(pdf.id) ?? 0) > 0)
    .map((pdf) => ({
      id: pdf.id,
      label: pdf.topicTitle || pdf.fileName.replace(/\.pdf$/i, ''),
      fileName: pdf.fileName,
      count: counts.get(pdf.id) ?? 0,
    }));
}

/**
 * Computes summary counters across cheat sheet groups.
 */
export function getCheatSheetStats(groups: CheatSheetGroup[]): CheatSheetStats {
  const textbookIds = new Set<string>();
  const subjects = new Set<string>();
  let totalEquations = 0;

  for (const group of groups) {
    for (const item of group.items) {
      totalEquations += 1;
      textbookIds.add(item.pdfId);
      subjects.add(item.subject);
    }
  }

  return {
    totalEquations,
    textbookCount: textbookIds.size,
    subjectCount: subjects.size,
  };
}

/**
 * Builds a clean, plain-text / Markdown formula cheat sheet for clipboard copying.
 */
export function buildCheatSheetSummaryText(
  groups: CheatSheetGroup[],
  options: CheatSheetExportOptions = {},
): string {
  const { includeUnits = true, includeTips = true, generatedDate } = options;
  const stats = getCheatSheetStats(groups);
  const lines: string[] = [
    '# RUG — Engineering STEM Formula Cheat Sheet',
    `Summary: ${stats.totalEquations} ${stats.totalEquations === 1 ? 'equation' : 'equations'} across ${stats.textbookCount} ${stats.textbookCount === 1 ? 'textbook' : 'textbooks'}${generatedDate ? ` (${generatedDate})` : ''}`,
    '',
  ];

  for (const group of groups) {
    lines.push(`## ${group.title}`);
    if (group.subtitle) {
      lines.push(`_${group.subtitle}_`);
    }
    lines.push('');

    for (const item of group.items) {
      const equation = formatBookmarkPlainEquation(item);
      lines.push(`- **${item.title}** (p. ${item.pageNumber}): \`${equation}\``);
      if (includeUnits && item.units) {
        lines.push(`  - Units: ${item.units}`);
      }
      if (includeTips && item.calcTip) {
        lines.push(`  - Sci-Calc Tip: ${item.calcTip}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}
