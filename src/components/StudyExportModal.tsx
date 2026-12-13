import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookmarkedEquation, ChatMessage, PdfDocumentItem } from '../types';
import {
  StudyExportSections,
  buildStudyExportFileName,
  buildStudyExportMarkdown,
  buildStudyExportPacket,
  countSelectedExportItems,
} from '../utils/studyExport';
import { StackedMath } from './StackedMath';
import { BUTTON_TAP_PRESS, SPRING_PILL } from '../utils/motionPresets';

interface StudyExportModalProps {
  isOpen: boolean;
  bookmarks: BookmarkedEquation[];
  loadedPdfs: PdfDocumentItem[];
  chatHistoryByExample: Record<string, ChatMessage[]>;
  stackedFractions: boolean;
  onToast: (msg: string) => void;
  onClose: () => void;
}

type PreviewMode = 'summary' | 'markdown';

export const StudyExportModal: React.FC<StudyExportModalProps> = ({
  isOpen,
  bookmarks,
  loadedPdfs,
  chatHistoryByExample,
  stackedFractions,
  onToast,
  onClose,
}) => {
  const [selectedPdfId, setSelectedPdfId] = useState<string>('all');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('summary');
  const [sections, setSections] = useState<StudyExportSections>({
    equations: true,
    flashcards: true,
    tutorExplanations: true,
  });
  const [copiedRecently, setCopiedRecently] = useState(false);

  const effectivePdfId =
    selectedPdfId !== 'all' && !loadedPdfs.some((p) => p.id === selectedPdfId)
      ? 'all'
      : selectedPdfId;

  const packet = useMemo(
    () =>
      buildStudyExportPacket({
        bookmarks,
        loadedPdfs,
        chatHistoryByExample,
        filterPdfId: effectivePdfId,
      }),
    [bookmarks, loadedPdfs, chatHistoryByExample, effectivePdfId],
  );

  const markdownOutput = useMemo(
    () => buildStudyExportMarkdown(packet, sections),
    [packet, sections],
  );

  const fileName = useMemo(
    () => buildStudyExportFileName(packet.scopeLabel),
    [packet.scopeLabel],
  );

  const selectedItemCount = useMemo(
    () => countSelectedExportItems(packet, sections),
    [packet, sections],
  );

  const markdownLineCount = useMemo(
    () => markdownOutput.trim().split('\n').length,
    [markdownOutput],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const toggleSection = (key: keyof StudyExportSections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopyMarkdown = async () => {
    if (selectedItemCount === 0) return;
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(markdownOutput);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = markdownOutput;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedRecently(true);
      onToast('Study summary Markdown copied');
      window.setTimeout(() => setCopiedRecently(false), 2000);
    } else {
      onToast('Unable to copy Markdown to clipboard');
    }
  };

  const handleDownloadMarkdown = () => {
    if (selectedItemCount === 0) return;
    try {
      const blob = new Blob([markdownOutput], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onToast(`Downloaded ${fileName}`);
    } catch {
      onToast('Unable to download Markdown file');
    }
  };

  const handlePrintPdf = () => {
    if (selectedItemCount === 0) return;
    if (previewMode !== 'summary') {
      setPreviewMode('summary');
      window.setTimeout(() => window.print(), 80);
    } else {
      window.print();
    }
  };

  let dynamicSectionNum = 1;
  const equationsSectionNum = sections.equations ? dynamicSectionNum++ : 0;
  const flashcardsSectionNum = sections.flashcards ? dynamicSectionNum++ : 0;
  const tutorSectionNum = sections.tutorExplanations ? dynamicSectionNum++ : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="study-export-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Export study summary as Markdown or PDF"
          data-testid="study-export-modal"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', stiffness: 360, damping: 34 }}
          className="rug-print-sheet absolute inset-0 z-50 bg-surface flex flex-col overflow-hidden"
        >
          {/* Ambient Soft Corner Orbs (Screen Only) */}
          <div
            className="print-hide pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-pill bg-green-pale blur-3xl opacity-45"
            aria-hidden="true"
          />
          <div
            className="print-hide pointer-events-none absolute bottom-16 -left-12 w-48 h-48 rounded-pill bg-blue-pale blur-3xl opacity-35"
            aria-hidden="true"
          />

          {/* Top Glass Header (Screen Only) */}
          <header className="print-hide relative z-20 shrink-0 min-h-[60px] px-md py-3 rug-glass-bar border-b flex items-center justify-between gap-2">
            <div className="flex items-center gap-sm min-w-0">
              <motion.button
                whileTap={BUTTON_TAP_PRESS}
                type="button"
                onClick={onClose}
                aria-label="Close study export"
                className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M18 6L6 18M6 6l12 12" />
                </svg>
              </motion.button>
              <div className="flex flex-col min-w-0">
                <h1 className="font-title text-section-title text-ink truncate">
                  Export Study Packet
                </h1>
                <span
                  data-testid="study-export-meta"
                  className="font-caption text-[11px] text-ink2 truncate tabular-nums"
                >
                  {packet.counts.equations} eqs · {packet.counts.flashcards} cards ·{' '}
                  {packet.counts.derivations} notes
                </span>
              </div>
            </div>

            {/* Preview Format Toggle */}
            <div
              role="tablist"
              aria-label="Export preview mode"
              className="inline-flex items-center p-0.5 rounded-pill bg-card border border-hairline shrink-0"
            >
              {(
                [
                  { id: 'summary', label: 'PDF View' },
                  { id: 'markdown', label: 'Markdown' },
                ] as const
              ).map((tab) => {
                const active = previewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setPreviewMode(tab.id)}
                    className={`relative z-0 h-7 px-2.5 rounded-pill text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="study-export-view-pill"
                        transition={SPRING_PILL}
                        className="absolute inset-0 bg-night rounded-pill z-0"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </header>

          {/* Inclusion Toggles & Textbook Scope Strip (Screen Only) */}
          <div className="print-hide relative z-10 shrink-0 px-md py-2.5 bg-surface/95 border-b border-hairline flex flex-col gap-2">
            <div
              role="group"
              aria-label="Sections to include in export"
              className="grid grid-cols-3 gap-1.5"
            >
              {(
                [
                  {
                    key: 'equations' as const,
                    label: 'Equations',
                    count: packet.counts.equations,
                  },
                  {
                    key: 'flashcards' as const,
                    label: 'Flashcards',
                    count: packet.counts.flashcards,
                  },
                  {
                    key: 'tutorExplanations' as const,
                    label: 'Tutor Notes',
                    count: packet.counts.derivations + packet.counts.chatReplies,
                  },
                ] as const
              ).map((item) => {
                const checked = sections[item.key];
                return (
                  <motion.button
                    key={item.key}
                    whileTap={BUTTON_TAP_PRESS}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleSection(item.key)}
                    className={`h-8 px-2 rounded-md border text-[11px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      checked
                        ? 'bg-night text-night-foreground border-night'
                        : 'bg-card text-ink2 border-hairline hover:border-edge'
                    }`}
                  >
                    <span aria-hidden="true" className="text-[10px]">
                      {checked ? '✓' : '+'}
                    </span>
                    <span className="truncate">{item.label}</span>
                    <span
                      className={`text-[10px] tabular-nums ${
                        checked ? 'text-night-foreground/75' : 'text-ink2/75'
                      }`}
                    >
                      {item.count}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {loadedPdfs.length > 1 && (
              <div
                role="tablist"
                aria-label="Filter export by textbook"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5"
              >
                <button
                  role="tab"
                  aria-selected={effectivePdfId === 'all'}
                  type="button"
                  onClick={() => setSelectedPdfId('all')}
                  className={`relative z-0 h-7 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    effectivePdfId === 'all'
                      ? 'text-night-foreground'
                      : 'bg-card text-ink2 border border-hairline hover:border-edge'
                  }`}
                >
                  {effectivePdfId === 'all' && (
                    <motion.span
                      layoutId="study-export-book-pill"
                      transition={SPRING_PILL}
                      className="absolute inset-0 bg-night rounded-pill z-0"
                    />
                  )}
                  <span className="relative z-10">All Textbooks</span>
                </button>
                {loadedPdfs.map((pdf) => {
                  const active = effectivePdfId === pdf.id;
                  return (
                    <button
                      key={pdf.id}
                      role="tab"
                      aria-selected={active}
                      type="button"
                      title={pdf.fileName}
                      onClick={() => setSelectedPdfId(pdf.id)}
                      className={`relative z-0 h-7 px-3 text-[11px] font-semibold rounded-pill inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'text-night-foreground'
                          : 'bg-card text-ink2 border border-hairline hover:border-edge'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="study-export-book-pill"
                          transition={SPRING_PILL}
                          className="absolute inset-0 bg-night rounded-pill z-0"
                        />
                      )}
                      <span className="relative z-10 max-w-[130px] truncate">
                        {pdf.topicTitle || pdf.fileName.replace(/\.pdf$/i, '')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Scrollable Preview Body (also Print-Ready PDF Paper Target) */}
          <main className="rug-print-body relative z-10 flex-1 overflow-y-auto no-scrollbar px-md pt-md pb-6 flex flex-col gap-md">
            {selectedItemCount === 0 ? (
              <div className="my-auto bg-card border border-dashed border-edge rounded-xl p-lg flex flex-col items-center text-center gap-sm">
                <h2 className="font-title text-section-title text-ink">
                  {!sections.equations && !sections.flashcards && !sections.tutorExplanations
                    ? 'Select at least one section'
                    : 'Nothing to export yet'}
                </h2>
                <p className="font-body text-meta text-ink2 max-w-[270px]">
                  {!sections.equations && !sections.flashcards && !sections.tutorExplanations
                    ? 'Enable Equations, Flashcards, or Tutor Notes above to preview and export your study packet.'
                    : 'Import a PDF, bookmark equations, or save tutor notes to build your Markdown or PDF study packet.'}
                </p>
              </div>
            ) : previewMode === 'markdown' ? (
              /* Raw Markdown Live Preview */
              <section
                data-testid="study-export-markdown-preview"
                aria-label="Generated Markdown preview"
                className="shrink-0 bg-card border border-hairline rounded-lg overflow-hidden shadow-xs flex flex-col"
              >
                <div className="px-md py-2.5 bg-surface/80 border-b border-hairline flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-ink truncate">
                    {fileName}
                  </span>
                  <span className="font-mono text-[10px] text-ink2 shrink-0 tabular-nums">
                    {markdownLineCount} lines
                  </span>
                </div>
                <pre className="p-md font-mono text-[11px] leading-relaxed text-ink whitespace-pre-wrap break-words overflow-x-auto select-all">
                  {markdownOutput}
                </pre>
              </section>
            ) : (
              /* Formatted Summary & Printable PDF View */
              <div className="shrink-0 flex flex-col gap-md">
                {/* Editorial Academic Masthead */}
                <div className="rug-print-masthead bg-card border border-hairline rounded-lg px-md py-sm flex items-center justify-between gap-sm shadow-xs">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <div className="flex items-center gap-xs">
                      <span className="font-wordmark text-[13px] tracking-tight text-ink">RUG</span>
                      <span className="text-ink2/40" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-caption text-caption font-semibold text-ink truncate">
                        Complete Study Summary
                      </span>
                    </div>
                    <span className="font-caption text-[11px] text-ink2 truncate">
                      {packet.scopeLabel} · {packet.generatedDate}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-ink2 shrink-0 tabular-nums">
                    {selectedItemCount} items
                  </span>
                </div>

                {/* 1. Bookmarked Equations */}
                {sections.equations && (
                  <section
                    data-testid="export-section-equations"
                    aria-label="Bookmarked Equations"
                    className="rug-print-section bg-card border border-hairline rounded-lg overflow-hidden shadow-xs"
                  >
                    <div className="px-md py-3 bg-surface/65 border-b border-hairline flex items-center justify-between gap-sm">
                      <h2 className="font-title text-meta font-semibold text-ink">
                        {equationsSectionNum}. Bookmarked Equations
                      </h2>
                      <span className="font-mono text-[11px] text-ink2 tabular-nums">
                        {packet.counts.equations} saved
                      </span>
                    </div>

                    {packet.equationGroups.length === 0 ? (
                      <p className="p-md font-body text-meta text-ink2">
                        No bookmarked equations in this scope yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-hairline">
                        {packet.equationGroups.map((group) => (
                          <div key={group.id} className="p-md flex flex-col gap-sm">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-ink2">
                              <span className="font-semibold text-ink truncate">{group.title}</span>
                              <span className="shrink-0">{group.subject}</span>
                            </div>

                            <div className="flex flex-col gap-sm">
                              {group.items.map((item) => (
                                <article
                                  key={item.id}
                                  className="rug-print-item rounded-md border border-hairline bg-surface/55 p-sm flex flex-col gap-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-meta text-meta font-semibold text-ink truncate">
                                      {item.title}
                                    </h3>
                                    <span className="font-mono text-[11px] text-ink2 shrink-0 tabular-nums">
                                      p. {item.pageNumber}
                                    </span>
                                  </div>

                                  <div className="bg-card rounded-sm px-sm py-2 border border-hairline flex items-center justify-center overflow-x-auto no-scrollbar">
                                    <StackedMath
                                      lhs={item.lhs}
                                      num={item.num}
                                      den={item.den}
                                      expression={item.expression}
                                      stacked={stackedFractions}
                                      className="flex-nowrap whitespace-nowrap !text-[15px]"
                                    />
                                  </div>

                                  {(item.units || item.calcTip) && (
                                    <div className="flex flex-col gap-0.5 text-[11px] text-ink2">
                                      {item.units && (
                                        <span>
                                          <strong className="font-semibold text-ink">Units:</strong>{' '}
                                          {item.units}
                                        </span>
                                      )}
                                      {item.calcTip && (
                                        <span>
                                          <strong className="font-semibold text-ink">Sci-Calc:</strong>{' '}
                                          {item.calcTip}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </article>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* 2. Generated Flashcards */}
                {sections.flashcards && (
                  <section
                    data-testid="export-section-flashcards"
                    aria-label="Generated Flashcards"
                    className="rug-print-section bg-card border border-hairline rounded-lg overflow-hidden shadow-xs"
                  >
                    <div className="px-md py-3 bg-surface/65 border-b border-hairline flex items-center justify-between gap-sm">
                      <h2 className="font-title text-meta font-semibold text-ink">
                        {flashcardsSectionNum}. Generated Flashcards
                      </h2>
                      <span className="font-mono text-[11px] text-ink2 tabular-nums">
                        {packet.counts.flashcards} cards
                      </span>
                    </div>

                    {packet.flashcards.length === 0 ? (
                      <p className="p-md font-body text-meta text-ink2">
                        Bookmark equations to generate memorization flashcards.
                      </p>
                    ) : (
                      <div className="divide-y divide-hairline">
                        {packet.flashcards.map((card, index) => (
                          <article
                            key={card.id}
                            className="rug-print-item p-md flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-ink2">
                              <span className="font-semibold text-ink">
                                Card {index + 1} · {card.title}
                              </span>
                              <span className="font-mono shrink-0 tabular-nums">
                                {card.topic} · p. {card.pageNumber}
                              </span>
                            </div>

                            <div className="rounded-md bg-surface/60 border border-hairline p-sm flex flex-col gap-1.5 text-caption">
                              <p className="text-ink">
                                <strong className="font-semibold text-ink2">Front:</strong>{' '}
                                {card.prompt}
                              </p>
                              <div className="pt-1.5 border-t border-hairline flex flex-col gap-1">
                                <p className="font-mono text-[12px] font-semibold text-ink">
                                  <span className="font-meta text-ink2 font-semibold">Back: </span>
                                  {card.answerEquation}
                                </p>
                                <p className="text-[11px] text-ink2 leading-relaxed">
                                  {card.answerDefinition}
                                </p>
                              </div>
                            </div>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {/* 3. Tutor Explanations & Derivations */}
                {sections.tutorExplanations && (
                  <section
                    data-testid="export-section-tutor"
                    aria-label="Tutor Explanations"
                    className="rug-print-section bg-card border border-hairline rounded-lg overflow-hidden shadow-xs"
                  >
                    <div className="px-md py-3 bg-surface/65 border-b border-hairline flex items-center justify-between gap-sm">
                      <h2 className="font-title text-meta font-semibold text-ink">
                        {tutorSectionNum}. Tutor Explanations
                      </h2>
                      <span className="font-mono text-[11px] text-ink2 tabular-nums">
                        {packet.counts.derivations} worked
                        {packet.counts.chatReplies > 0
                          ? ` · ${packet.counts.chatReplies} Q&A`
                          : ''}
                      </span>
                    </div>

                    {packet.tutorExplanations.length === 0 ? (
                      <p className="p-md font-body text-meta text-ink2">
                        No worked examples or tutor discussions in this scope yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-hairline">
                        {packet.tutorExplanations.map((item) => (
                          <article
                            key={item.exampleId}
                            className="rug-print-item p-md flex flex-col gap-sm"
                          >
                            <div className="flex flex-col gap-0.5">
                              <h3 className="font-meta text-meta font-semibold text-ink">
                                {item.title}
                              </h3>
                              <span className="font-caption text-[11px] text-ink2">
                                {item.subject} · {item.pdfFileName} · {item.figureLabel} · p.{' '}
                                {item.pageNumber}
                              </span>
                            </div>

                            <div className="text-[11px] text-ink2 flex flex-col gap-0.5">
                              {item.givens.length > 0 && (
                                <span>
                                  <strong className="font-semibold text-ink">Given:</strong>{' '}
                                  {item.givens.join(', ')}
                                </span>
                              )}
                              <span>
                                <strong className="font-semibold text-ink">Find:</strong>{' '}
                                {item.findLabel}
                              </span>
                            </div>

                            {/* Step-by-Step Worked Derivation */}
                            <ol className="flex flex-col gap-1.5">
                              {item.steps.map((step) => (
                                <li
                                  key={step.stepNumber}
                                  className="rounded-md bg-surface/55 border border-hairline px-sm py-2 flex flex-col gap-1"
                                >
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-mono text-[12px] text-ink font-medium">
                                      {step.stepNumber}. {step.equation}
                                    </span>
                                    {step.highlightResult && (
                                      <span className="font-mono text-[11px] font-semibold text-orange-dark shrink-0">
                                        {step.highlightResult}
                                      </span>
                                    )}
                                  </div>
                                  {step.conceptNote && (
                                    <p className="font-caption text-[11px] text-ink2 leading-relaxed">
                                      {step.conceptNote}
                                    </p>
                                  )}
                                </li>
                              ))}
                            </ol>

                            <div className="text-[11px] text-ink2">
                              <strong className="font-semibold text-ink">Verified Result:</strong>{' '}
                              <span className="font-mono text-ink">{item.calcOutput}</span>
                            </div>

                            {/* Interactive Tutor Chat Q&A Exchanges */}
                            {item.chatExchanges.length > 0 && (
                              <div
                                data-testid={`export-chat-qa-${item.exampleId}`}
                                className="pt-2 border-t border-hairline flex flex-col gap-1.5"
                              >
                                <span className="font-caption text-[11px] font-semibold text-ink">
                                  Interactive Tutor Q&amp;A
                                </span>
                                {item.chatExchanges.map((ex, i) => (
                                  <div
                                    key={i}
                                    className="rounded-md bg-blue-pale/30 border border-blue/25 px-sm py-2 flex flex-col gap-1 text-[11px]"
                                  >
                                    {ex.question && (
                                      <p className="font-semibold text-ink">Q: {ex.question}</p>
                                    )}
                                    <p className="text-ink2 leading-relaxed">
                                      <strong className="font-semibold text-ink">Tutor:</strong>{' '}
                                      {ex.answer}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </main>

          {/* Frosted Glass Bottom Action Bar (Screen Only) */}
          <footer className="print-hide relative z-20 shrink-0 px-md py-3 rug-glass-bar border-t grid grid-cols-3 gap-2">
            <motion.button
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              disabled={selectedItemCount === 0}
              onClick={handleCopyMarkdown}
              aria-label="Copy study summary as Markdown"
              className="h-10 px-2.5 rounded-pill bg-surface border border-edge text-caption font-semibold text-ink inline-flex items-center justify-center gap-1 hover:bg-stone disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{copiedRecently ? '✓ Copied' : 'Copy .md'}</span>
            </motion.button>

            <motion.button
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              disabled={selectedItemCount === 0}
              onClick={handleDownloadMarkdown}
              aria-label="Download study summary as Markdown file"
              className="h-10 px-2.5 rounded-pill bg-card border border-edge text-caption font-semibold text-ink inline-flex items-center justify-center gap-1 hover:bg-surface disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Save .md</span>
            </motion.button>

            <motion.button
              whileTap={BUTTON_TAP_PRESS}
              type="button"
              disabled={selectedItemCount === 0}
              onClick={handlePrintPdf}
              aria-label="Print or save study summary as PDF"
              className="h-10 px-2.5 rounded-pill bg-night text-night-foreground text-caption font-semibold inline-flex items-center justify-center gap-1 hover:bg-night2 disabled:opacity-40 transition-colors shadow-xs cursor-pointer whitespace-nowrap"
            >
              <svg
                className="w-3.5 h-3.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Save PDF</span>
            </motion.button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
