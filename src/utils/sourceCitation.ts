import { PdfDocumentItem, PdfPageData, SourceCitationRequest } from '../types';

export interface ResolvedSourcePreview {
  page: PdfPageData;
  pageIndex: number;
  matchedExactPage: boolean;
  highlightSnippet: string;
}

export interface TextSegment {
  text: string;
  highlighted: boolean;
}

export function resolveSourcePagePreview(
  pdf: PdfDocumentItem,
  citation: SourceCitationRequest,
): ResolvedSourcePreview | null {
  if (!pdf.pages || pdf.pages.length === 0) return null;

  const exactIdx = pdf.pages.findIndex((p) => p.pageNumber === citation.pageNumber);
  if (exactIdx >= 0) {
    const page = pdf.pages[exactIdx];
    return {
      page,
      pageIndex: exactIdx,
      matchedExactPage: true,
      highlightSnippet: citation.highlightText?.trim() || page.problemLine || page.excerpt,
    };
  }

  // Nearest page fallback if citation points to a page outside the sample excerpt list
  let bestIdx = 0;
  let bestDist = Math.abs(pdf.pages[0].pageNumber - citation.pageNumber);
  for (let i = 1; i < pdf.pages.length; i += 1) {
    const dist = Math.abs(pdf.pages[i].pageNumber - citation.pageNumber);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }

  const page = pdf.pages[bestIdx];
  return {
    page,
    pageIndex: bestIdx,
    matchedExactPage: false,
    highlightSnippet: citation.highlightText?.trim() || page.problemLine || page.excerpt,
  };
}

export function splitTextByHighlight(fullText: string, needle?: string): TextSegment[] {
  if (!fullText) return [];
  const trimmed = needle?.trim();
  if (!trimmed) return [{ text: fullText, highlighted: false }];

  const lowerFull = fullText.toLowerCase();
  const lowerNeedle = trimmed.toLowerCase();
  const idx = lowerFull.indexOf(lowerNeedle);
  if (idx < 0) return [{ text: fullText, highlighted: false }];

  const segments: TextSegment[] = [];
  if (idx > 0) {
    segments.push({ text: fullText.slice(0, idx), highlighted: false });
  }
  segments.push({ text: fullText.slice(idx, idx + trimmed.length), highlighted: true });
  if (idx + trimmed.length < fullText.length) {
    segments.push({ text: fullText.slice(idx + trimmed.length), highlighted: false });
  }
  return segments;
}
