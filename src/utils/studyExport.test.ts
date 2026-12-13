import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PDF_LIBRARY } from '../data/libraryData';
import { createInitialBookmarks } from './bookmarks';
import {
  buildStudyExportFileName,
  buildStudyExportMarkdown,
  buildStudyExportPacket,
  countSelectedExportItems,
  extractTutorChatExchanges,
  formatMathStepEquation,
} from './studyExport';

test('formatMathStepEquation handles stacked fractions, inline expressions, and highlights', () => {
  assert.equal(
    formatMathStepEquation({ lhs: 'a', num: 'mg sin θ − f_k', den: 'm' }),
    'a = (mg sin θ − f_k) / (m)',
  );
  assert.equal(
    formatMathStepEquation({ lhs: 'f_k', expression: 'μ_k mg cos θ' }),
    'f_k = μ_k mg cos θ',
  );
  assert.equal(
    formatMathStepEquation({ highlightResult: 'a = 3.63 m/s²' }),
    'a = 3.63 m/s²',
  );
});

test('extractTutorChatExchanges pairs user questions with assistant explanations', () => {
  const exchanges = extractTutorChatExchanges([
    { id: 'u1', role: 'user', text: 'Why does mass cancel out?', timestamp: '10:01 AM' },
    {
      id: 'a1',
      role: 'assistant',
      text: 'Both gravity and kinetic friction scale linearly with m, so m divides out.',
      timestamp: '10:01 AM',
    },
    { id: 'a2', role: 'assistant', text: 'Always check DEG mode too.', timestamp: '10:02 AM' },
  ]);

  assert.equal(exchanges.length, 2);
  assert.equal(exchanges[0].question, 'Why does mass cancel out?');
  assert.match(exchanges[0].answer, /scale linearly with m/);
  assert.equal(exchanges[1].question, undefined);
  assert.equal(exchanges[1].answer, 'Always check DEG mode too.');
});

test('buildStudyExportPacket assembles equations, flashcards, derivations, and tutor Q&A', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const firstExampleId = INITIAL_PDF_LIBRARY[0].examples[0].id;

  const packet = buildStudyExportPacket({
    bookmarks,
    loadedPdfs: INITIAL_PDF_LIBRARY,
    chatHistoryByExample: {
      [firstExampleId]: [
        { id: 'u1', role: 'user', text: 'Explain Step 2', timestamp: '09:15 AM' },
        {
          id: 'a1',
          role: 'assistant',
          text: 'Substitute f_k = μ_k mg cos θ into the net force equation.',
          timestamp: '09:15 AM',
        },
      ],
    },
    generatedDate: 'Dec 13, 2026',
  });

  assert.equal(packet.counts.equations, bookmarks.length);
  assert.equal(packet.counts.flashcards, bookmarks.length);
  assert.ok(packet.counts.derivations >= 2);
  assert.equal(packet.counts.chatReplies, 1);
  assert.equal(packet.counts.textbooks, INITIAL_PDF_LIBRARY.length);

  const totalAll = countSelectedExportItems(packet, {
    equations: true,
    flashcards: true,
    tutorExplanations: true,
  });
  const totalNone = countSelectedExportItems(packet, {
    equations: false,
    flashcards: false,
    tutorExplanations: false,
  });
  assert.ok(totalAll > 0);
  assert.equal(totalNone, 0);
});

test('buildStudyExportMarkdown produces structured Markdown respecting section toggles', () => {
  const bookmarks = createInitialBookmarks(INITIAL_PDF_LIBRARY);
  const firstExampleId = INITIAL_PDF_LIBRARY[0].examples[0].id;

  const packet = buildStudyExportPacket({
    bookmarks,
    loadedPdfs: INITIAL_PDF_LIBRARY,
    chatHistoryByExample: {
      [firstExampleId]: [
        { id: 'u1', role: 'user', text: 'Why cos θ?', timestamp: '09:20 AM' },
        { id: 'a1', role: 'assistant', text: 'Normal force is perpendicular to the incline.', timestamp: '09:20 AM' },
      ],
    },
    filterPdfId: INITIAL_PDF_LIBRARY[0].id,
    generatedDate: 'Dec 13, 2026',
  });

  const fullMd = buildStudyExportMarkdown(packet, {
    equations: true,
    flashcards: true,
    tutorExplanations: true,
  });

  assert.match(fullMd, /^# RUG — Engineering STEM Study Summary/);
  assert.match(fullMd, /## 1\. Bookmarked Equations/);
  assert.match(fullMd, /## 2\. Generated Flashcards/);
  assert.match(fullMd, /## 3\. Tutor Explanations & Derivations/);
  assert.match(fullMd, /Interactive Tutor Q&A/);
  assert.match(fullMd, /Why cos θ\?/);
  assert.match(fullMd, /Normal force is perpendicular to the incline\./);
  assert.doesNotMatch(fullMd, /Find:\s*Find:/i);

  const flashcardsOnlyMd = buildStudyExportMarkdown(packet, {
    equations: false,
    flashcards: true,
    tutorExplanations: false,
  });
  assert.doesNotMatch(flashcardsOnlyMd, /Bookmarked Equations/);
  assert.match(flashcardsOnlyMd, /## 1\. Generated Flashcards/);
  assert.doesNotMatch(flashcardsOnlyMd, /Tutor Explanations/);
});

test('buildStudyExportFileName produces clean dated .md filenames', () => {
  const date = new Date('2026-12-13T12:00:00Z');
  assert.equal(
    buildStudyExportFileName('EngPhys_Ch04_Dynamics.pdf', date),
    'RUG_EngPhys_Ch04_Dynamics_2026-12-13.md',
  );
  assert.equal(
    buildStudyExportFileName('All Loaded Textbooks', date),
    'RUG_All_Loaded_Textbooks_2026-12-13.md',
  );
});
