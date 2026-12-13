import { BookmarkedEquation, ChatMessage, MathStep, PdfDocumentItem } from '../types';
import { getBookmarkTopic } from './bookmarks';
import {
  CheatSheetGroup,
  formatBookmarkPlainEquation,
  groupBookmarksForCheatSheet,
} from './cheatSheet';
import { buildFlashcardDefinition } from './flashcards';

export interface StudyExportSections {
  equations: boolean;
  flashcards: boolean;
  tutorExplanations: boolean;
}

export interface GeneratedFlashcardExportItem {
  id: string;
  title: string;
  topic: string;
  subject: PdfDocumentItem['subject'];
  pdfId: string;
  pdfFileName: string;
  pageNumber: number;
  prompt: string;
  answerEquation: string;
  answerDefinition: string;
  units?: string;
  calcTip?: string;
}

export interface TutorStepExportItem {
  stepNumber: number;
  equation: string;
  conceptNote?: string;
  highlightResult?: string;
}

export interface TutorChatExchangeExportItem {
  question?: string;
  answer: string;
  timestamp?: string;
}

export interface TutorExplanationExportItem {
  exampleId: string;
  pdfId: string;
  pdfFileName: string;
  subject: PdfDocumentItem['subject'];
  figureLabel: string;
  title: string;
  pageNumber: number;
  givens: string[];
  findLabel: string;
  steps: TutorStepExportItem[];
  calcOutput: string;
  chatExchanges: TutorChatExchangeExportItem[];
}

export interface StudyExportPacket {
  scopeLabel: string;
  generatedDate: string;
  equationGroups: CheatSheetGroup[];
  flashcards: GeneratedFlashcardExportItem[];
  tutorExplanations: TutorExplanationExportItem[];
  counts: {
    equations: number;
    flashcards: number;
    derivations: number;
    chatReplies: number;
    textbooks: number;
  };
}

export interface BuildStudyExportPacketInput {
  bookmarks: BookmarkedEquation[];
  loadedPdfs: PdfDocumentItem[];
  chatHistoryByExample: Record<string, ChatMessage[]>;
  filterPdfId?: string;
  generatedDate?: string;
}

/**
 * Formats a worked-example MathStep into a crisp single-line plain-text equation.
 */
export function formatMathStepEquation(step: MathStep): string {
  const lhs = step.lhs?.trim();
  const hasFraction = step.num !== undefined && step.den !== undefined;
  const expr = step.expression?.trim();

  let rhs = '';
  if (hasFraction) {
    rhs = `(${step.num}) / (${step.den})`;
    if (expr) {
      rhs = `${rhs} ${expr}`;
    }
  } else if (expr) {
    rhs = expr;
  }

  if (lhs && rhs) return `${lhs} = ${rhs}`;
  if (rhs) return rhs;
  if (lhs) return lhs;
  return step.highlightResult?.trim() || '';
}

/**
 * Pairs sequential user questions with assistant replies from Tutor Chat history.
 */
export function extractTutorChatExchanges(
  messages: ChatMessage[] | undefined,
): TutorChatExchangeExportItem[] {
  if (!messages || messages.length === 0) return [];
  const exchanges: TutorChatExchangeExportItem[] = [];
  let pendingQuestion: string | undefined;

  for (const msg of messages) {
    const cleanText = msg.text.trim();
    if (!cleanText) continue;

    if (msg.role === 'user') {
      pendingQuestion = cleanText;
    } else if (msg.role === 'assistant') {
      exchanges.push({
        question: pendingQuestion,
        answer: cleanText,
        timestamp: msg.timestamp,
      });
      pendingQuestion = undefined;
    }
  }

  return exchanges;
}

/**
 * Builds a complete, deterministic study export packet containing bookmarked equations,
 * generated flashcards, and tutor explanations (step-by-step derivations + chat Q&A).
 */
export function buildStudyExportPacket({
  bookmarks,
  loadedPdfs,
  chatHistoryByExample,
  filterPdfId = 'all',
  generatedDate,
}: BuildStudyExportPacketInput): StudyExportPacket {
  const effectiveDate =
    generatedDate ||
    new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  const scopedPdfs =
    filterPdfId === 'all'
      ? loadedPdfs
      : loadedPdfs.filter((pdf) => pdf.id === filterPdfId);

  const scopeLabel =
    filterPdfId === 'all'
      ? 'All Loaded Textbooks'
      : scopedPdfs[0]?.fileName ?? 'Selected Textbook';

  const equationGroups = groupBookmarksForCheatSheet(
    bookmarks,
    loadedPdfs,
    'textbook',
    filterPdfId,
  );

  // Flatten bookmarks in group order to generate flashcards aligned with the equations
  const orderedBookmarks = equationGroups.flatMap((group) => group.items);
  const flashcards: GeneratedFlashcardExportItem[] = orderedBookmarks.map((bm) => {
    const topic = getBookmarkTopic(bm);
    return {
      id: bm.id,
      title: bm.title,
      topic,
      subject: bm.subject,
      pdfId: bm.pdfId,
      pdfFileName: bm.pdfFileName,
      pageNumber: bm.pageNumber,
      prompt: `Write the governing equation and physical meaning for ${bm.title} (${topic}).`,
      answerEquation: formatBookmarkPlainEquation(bm),
      answerDefinition: buildFlashcardDefinition(bm),
      units: bm.units,
      calcTip: bm.calcTip,
    };
  });

  // Collect worked-example derivations + any interactive Tutor Chat replies
  const tutorExplanations: TutorExplanationExportItem[] = [];
  let totalChatReplies = 0;

  for (const pdf of scopedPdfs) {
    for (const ex of pdf.examples) {
      const chatExchanges = extractTutorChatExchanges(chatHistoryByExample[ex.id]);
      totalChatReplies += chatExchanges.length;
      const steps: TutorStepExportItem[] = ex.steps.map((step, index) => ({
        stepNumber: index + 1,
        equation: formatMathStepEquation(step),
        conceptNote: step.conceptNote,
        highlightResult: step.highlightResult,
      }));

      tutorExplanations.push({
        exampleId: ex.id,
        pdfId: pdf.id,
        pdfFileName: pdf.fileName,
        subject: pdf.subject,
        figureLabel: ex.figureLabel,
        title: ex.title,
        pageNumber: ex.pageNumber,
        givens: ex.givens,
        findLabel: ex.findLabel.replace(/^Find:\s*/i, '').trim(),
        steps,
        calcOutput: ex.calcOutput,
        chatExchanges,
      });
    }
  }

  return {
    scopeLabel,
    generatedDate: effectiveDate,
    equationGroups,
    flashcards,
    tutorExplanations,
    counts: {
      equations: orderedBookmarks.length,
      flashcards: flashcards.length,
      derivations: tutorExplanations.length,
      chatReplies: totalChatReplies,
      textbooks: scopedPdfs.length,
    },
  };
}

export function countSelectedExportItems(
  packet: StudyExportPacket,
  sections: StudyExportSections,
): number {
  let total = 0;
  if (sections.equations) total += packet.counts.equations;
  if (sections.flashcards) total += packet.counts.flashcards;
  if (sections.tutorExplanations) total += packet.counts.derivations;
  return total;
}

/**
 * Generates a clean, well-structured Markdown summary ready for Obsidian, Notion, GitHub, or VS Code.
 */
export function buildStudyExportMarkdown(
  packet: StudyExportPacket,
  sections: StudyExportSections = {
    equations: true,
    flashcards: true,
    tutorExplanations: true,
  },
): string {
  const lines: string[] = [
    '# RUG — Engineering STEM Study Summary',
    '',
    `- **Scope:** ${packet.scopeLabel}`,
    `- **Generated:** ${packet.generatedDate}`,
    `- **Included:** ${[
      sections.equations ? `${packet.counts.equations} Bookmarked Equations` : null,
      sections.flashcards ? `${packet.counts.flashcards} Generated Flashcards` : null,
      sections.tutorExplanations
        ? `${packet.counts.derivations} Tutor Derivations${
            packet.counts.chatReplies > 0
              ? ` (+${packet.counts.chatReplies} Q&A)`
              : ''
          }`
        : null,
    ]
      .filter(Boolean)
      .join(' · ') || 'No sections selected'}`,
    '',
    '---',
    '',
  ];

  let sectionNumber = 1;

  if (sections.equations) {
    lines.push(`## ${sectionNumber}. Bookmarked Equations`);
    lines.push('');
    sectionNumber += 1;

    if (packet.equationGroups.length === 0) {
      lines.push('_No bookmarked equations found in this scope._');
      lines.push('');
    } else {
      for (const group of packet.equationGroups) {
        lines.push(`### ${group.title}`);
        if (group.subtitle) {
          lines.push(`_${group.subject} · ${group.subtitle}_`);
        }
        lines.push('');
        for (const item of group.items) {
          const eq = formatBookmarkPlainEquation(item);
          lines.push(`- **${item.title}** _(p. ${item.pageNumber})_: \`${eq}\``);
          if (item.units) {
            lines.push(`  - **Units:** ${item.units}`);
          }
          if (item.calcTip) {
            lines.push(`  - **Sci-Calc Tip:** ${item.calcTip}`);
          }
        }
        lines.push('');
      }
    }
  }

  if (sections.flashcards) {
    lines.push(`## ${sectionNumber}. Generated Flashcards`);
    lines.push('');
    sectionNumber += 1;

    if (packet.flashcards.length === 0) {
      lines.push('_No flashcards available — bookmark equations to generate review cards._');
      lines.push('');
    } else {
      packet.flashcards.forEach((card, index) => {
        lines.push(`### Card ${index + 1}: ${card.title}`);
        lines.push(`- **Front (Prompt):** ${card.prompt}`);
        lines.push(`- **Back (Equation):** \`${card.answerEquation}\``);
        lines.push(`- **Definition & Context:** ${card.answerDefinition}`);
        lines.push(`- **Source:** ${card.pdfFileName} (p. ${card.pageNumber})`);
        if (card.calcTip) {
          lines.push(`- **Calculator Hint:** ${card.calcTip}`);
        }
        lines.push('');
      });
    }
  }

  if (sections.tutorExplanations) {
    lines.push(`## ${sectionNumber}. Tutor Explanations & Derivations`);
    lines.push('');

    if (packet.tutorExplanations.length === 0) {
      lines.push('_No worked examples or tutor explanations found in this scope._');
      lines.push('');
    } else {
      for (const item of packet.tutorExplanations) {
        lines.push(`### ${item.title}`);
        lines.push(
          `_${item.subject} · ${item.pdfFileName} (${item.figureLabel}, p. ${item.pageNumber})_`,
        );
        lines.push('');
        if (item.givens.length > 0) {
          lines.push(`- **Given:** ${item.givens.join(', ')}`);
        }
        lines.push(`- **Find:** ${item.findLabel}`);
        lines.push('');
        lines.push('**Step-by-Step Derivation:**');
        lines.push('');
        for (const step of item.steps) {
          const highlight = step.highlightResult ? ` **→ ${step.highlightResult}**` : '';
          lines.push(`${step.stepNumber}. \`${step.equation}\`${highlight}`);
          if (step.conceptNote) {
            lines.push(`   - _Tutor Note:_ ${step.conceptNote}`);
          }
        }
        lines.push('');
        lines.push(`> **Verified Calculator Result:** \`${item.calcOutput}\``);
        lines.push('');

        if (item.chatExchanges.length > 0) {
          lines.push('**Interactive Tutor Q&A:**');
          lines.push('');
          for (const exchange of item.chatExchanges) {
            if (exchange.question) {
              lines.push(`- **Q:** ${exchange.question}`);
            }
            lines.push(`  - **Tutor:** ${exchange.answer}`);
          }
          lines.push('');
        }
      }
    }
  }

  return lines.join('\n').trim() + '\n';
}

/**
 * Generates a filesystem-safe `.md` download filename.
 */
export function buildStudyExportFileName(
  scopeLabel: string,
  date: Date = new Date(),
): string {
  const isoDate = date.toISOString().slice(0, 10);
  const slug = scopeLabel
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  const labelPart = slug || 'Study_Summary';
  return `RUG_${labelPart}_${isoDate}.md`;
}
