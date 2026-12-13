import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  INITIAL_PDF_LIBRARY,
  MOCK_IMPORT_CATALOG,
  createMockPdfFromLocalFile,
} from './data/libraryData';
import {
  AppSettings,
  BookmarkedEquation,
  ChatMessage,
  PdfDocumentItem,
  PdfPageData,
  ScreenId,
  SourceCitationRequest,
  StudyMode,
} from './types';
import { generateMockTutorReply } from './utils/stemMath';
import { createInitialBookmarks, toggleEquationBookmark } from './utils/bookmarks';
import { applyThemeToElement, resolveDarkModeFlag } from './utils/theme';
import { SPRING_SCREEN } from './utils/motionPresets';
import { SplashScreen } from './screens/SplashScreen';
import { OverviewScreen } from './screens/OverviewScreen';
import { SciCalcGuideScreen } from './screens/SciCalcGuideScreen';
import { EmptyWorkspaceScreen } from './screens/EmptyWorkspaceScreen';
import { ExtractionCompleteScreen } from './screens/ExtractionCompleteScreen';
import { ExtractedHubScreen } from './screens/ExtractedHubScreen';
import { PdfReaderScreen } from './screens/PdfReaderScreen';
import { TutorChatScreen } from './screens/TutorChatScreen';
import { SciCalcCoachScreen } from './screens/SciCalcCoachScreen';
import { ReviewerScreen } from './screens/ReviewerScreen';
import { TestMeScreen } from './screens/TestMeScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  ClearCacheModal,
  FloatingToast,
  ImportPdfModal,
  ImportSourceSheet,
  LibrarySwitcherModal,
  TestMeSummaryModal,
} from './components/Modals';
import { SourcePagePreviewSheet } from './components/SourcePagePreviewSheet';
import { BookmarkFlashcardModal } from './components/BookmarkFlashcardModal';
import { FormulaCheatSheetModal } from './components/FormulaCheatSheetModal';
import { EquationPlotterModal } from './components/EquationPlotterModal';
import { DimensionalValidatorModal } from './components/DimensionalValidatorModal';
import { StudyExportModal } from './components/StudyExportModal';

type NavDirection = 'push' | 'pop' | 'tab' | 'fade';

const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  calculatorModel: 'Casio fx-991ES PLUS',
  humanStackedFractions: true,
  threeJsSimulations: true,
  degRadAngleAlert: true,
  autoDetectDiagrams: true,
  cacheSizeMb: 24,
};

function loadStoredPdfs(): PdfDocumentItem[] {
  try {
    const raw = localStorage.getItem('rug_pdfs_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_PDF_LIBRARY;
}

function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem('rug_settings_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        darkMode: resolveDarkModeFlag(parsed?.darkMode, DEFAULT_SETTINGS.darkMode),
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

function loadStoredMode(): StudyMode {
  try {
    const raw = localStorage.getItem('rug_study_mode_v1');
    if (raw === 'words' || raw === 'math') return raw;
  } catch {
    // ignore
  }
  return 'math';
}

function loadStoredBookmarks(): BookmarkedEquation[] {
  try {
    const raw = localStorage.getItem('rug_bookmarks_v1');
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item: BookmarkedEquation) => {
          if (item.topic) return item;
          const matchedPdf = INITIAL_PDF_LIBRARY.find((p) => p.id === item.pdfId);
          return matchedPdf ? { ...item, topic: matchedPdf.topicTitle } : item;
        });
      }
    }
  } catch {
    // ignore
  }
  return createInitialBookmarks(INITIAL_PDF_LIBRARY);
}

function loadStoredChatHistory(): Record<string, ChatMessage[]> {
  try {
    const raw = localStorage.getItem('rug_tutor_chat_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, ChatMessage[]>;
      }
    }
  } catch {
    // ignore
  }
  return {};
}

function getInitialScreen(): ScreenId {
  if (typeof window === 'undefined') return 'splash';
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('screen') as ScreenId | null;
  const validScreens: ScreenId[] = [
    'splash',
    'overview',
    'scicalc-guide',
    'empty-workspace',
    'extraction-complete',
    'hub',
    'pdf-reader',
    'tutor-chat',
    'scicalc-coach',
    'reviewer',
    'test-me',
    'settings',
  ];
  if (requested && validScreens.includes(requested)) return requested;
  if (params.get('autostart') === '1') return 'overview';
  return 'splash';
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(getInitialScreen);
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('overview');
  const [navDirection, setNavDirection] = useState<NavDirection>('fade');

  const [studyMode, setStudyMode] = useState<StudyMode>(loadStoredMode);
  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [pdfs, setPdfs] = useState<PdfDocumentItem[]>(loadStoredPdfs);
  const [bookmarks, setBookmarks] = useState<BookmarkedEquation[]>(loadStoredBookmarks);
  const [activePdfId, setActivePdfId] = useState<string>(() => loadStoredPdfs()[0]?.id ?? 'engphys-ch04');
  const [selectedExampleId, setSelectedExampleId] = useState<string>('ex-4-2');

  // Modals & Toasts
  const [importSourceOpen, setImportSourceOpen] = useState(false);
  const [libraryModalOpen, setLibraryModalOpen] = useState(false);
  const [clearCacheOpen, setClearCacheOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<SourceCitationRequest | null>(null);
  const [citationPdfId, setCitationPdfId] = useState<string | null>(null);
  const [flashcardDeck, setFlashcardDeck] = useState<{
    items: BookmarkedEquation[];
    label?: string;
  } | null>(null);
  const [cheatSheetOpen, setCheatSheetOpen] = useState(false);
  const [studyExportOpen, setStudyExportOpen] = useState(false);
  const [plotterOpen, setPlotterOpen] = useState(false);
  const [plotterBookmarkId, setPlotterBookmarkId] = useState<string | null>(null);
  const [validatorOpen, setValidatorOpen] = useState(false);
  const [validatorBookmarkId, setValidatorBookmarkId] = useState<string | null>(null);
  const [readerTarget, setReaderTarget] = useState<{
    pageNumber: number;
    highlightText?: string;
  } | null>(null);

  // Import Parsing Modal State (Screen 05)
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('Thermodynamics_Lec02.pdf');
  const [importPageCount, setImportPageCount] = useState(32);
  const [importSubject, setImportSubject] = useState('Physics');
  const [importProgress, setImportProgress] = useState(0);
  const [importStatus, setImportStatus] = useState('Indexing Worked Examples...');
  const [importError, setImportError] = useState<string | null>(null);
  const pendingExtractedPdfRef = useRef<PdfDocumentItem | null>(null);
  const parseTimersRef = useRef<number[]>([]);

  // Tutor Chat State (per example)
  const [attachedDiagramLabel, setAttachedDiagramLabel] = useState<string | null>(null);
  const [chatHistoryByExample, setChatHistoryByExample] =
    useState<Record<string, ChatMessage[]>>(loadStoredChatHistory);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Test Me Summary State
  const [quizSummary, setQuizSummary] = useState<{
    correctCount: number;
    totalCount: number;
    stepsVerified: number;
    totalSteps: number;
    firstMissedIndex: number | null;
  } | null>(null);
  const [reviewMissedIdx, setReviewMissedIdx] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('rug_pdfs_v2', JSON.stringify(pdfs));
    } catch {
      // ignore quota
    }
  }, [pdfs]);

  useEffect(() => {
    try {
      localStorage.setItem('rug_settings_v1', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    applyThemeToElement(document.documentElement, settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem('rug_study_mode_v1', studyMode);
    } catch {
      // ignore
    }
  }, [studyMode]);

  useEffect(() => {
    try {
      localStorage.setItem('rug_bookmarks_v1', JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem('rug_tutor_chat_v1', JSON.stringify(chatHistoryByExample));
    } catch {
      // ignore
    }
  }, [chatHistoryByExample]);

  useEffect(() => {
    return () => {
      parseTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const handleToggleBookmark = useCallback(
    (candidate: BookmarkedEquation) => {
      setBookmarks((prev) => {
        const { nextBookmarks, added } = toggleEquationBookmark(prev, candidate);
        showToast(added ? 'Bookmarked to Study Hub' : 'Removed from bookmarks');
        return nextBookmarks;
      });
    },
    [showToast],
  );

  const handleInspectActiveSource = useCallback((citation: SourceCitationRequest) => {
    setCitationPdfId(null);
    setActiveCitation(citation);
  }, []);

  const handleInspectBookmarkSource = useCallback((bookmark: BookmarkedEquation) => {
    setCitationPdfId(bookmark.pdfId);
    setActiveCitation({
      pageNumber: bookmark.pageNumber,
      claimLabel: bookmark.title,
      highlightText: bookmark.sourceQuote,
    });
  }, []);

  const activePdf = useMemo(
    () => pdfs.find((p) => p.id === activePdfId) ?? pdfs[0] ?? null,
    [pdfs, activePdfId],
  );

  const sourcePreviewPdf = useMemo(() => {
    if (citationPdfId) {
      return pdfs.find((p) => p.id === citationPdfId) ?? activePdf;
    }
    return activePdf;
  }, [citationPdfId, pdfs, activePdf]);

  const activeExample = useMemo(() => {
    if (!activePdf || activePdf.examples.length === 0) return null;
    return activePdf.examples.find((e) => e.id === selectedExampleId) ?? activePdf.examples[0];
  }, [activePdf, selectedExampleId]);

  const navigateTo = useCallback(
    (next: ScreenId, direction: NavDirection = 'push') => {
      setPreviousScreen(screen);
      setNavDirection(direction);
      setScreen(next);
    },
    [screen],
  );

  const clearParseTimers = () => {
    parseTimersRef.current.forEach((t) => window.clearTimeout(t));
    parseTimersRef.current = [];
  };

  const startMockParsingWorkflow = useCallback((candidate: PdfDocumentItem) => {
    clearParseTimers();
    setImportSourceOpen(false);
    setImportFileName(candidate.fileName);
    setImportPageCount(candidate.pageCount);
    setImportSubject(candidate.subject);
    setImportProgress(18);
    setImportStatus('Parsing text & stacked equations...');
    setImportError(null);
    pendingExtractedPdfRef.current = candidate;
    setImportOpen(true);

    const t1 = window.setTimeout(() => {
      setImportProgress(44);
      setImportStatus('Detecting vector diagrams...');
    }, 320);

    const t2 = window.setTimeout(() => {
      setImportProgress(78);
      setImportStatus('Indexing Worked Examples...');
    }, 680);

    const t3 = window.setTimeout(() => {
      setImportProgress(100);
      setImportStatus('Ready to study!');
    }, 1020);

    parseTimersRef.current = [t1, t2, t3];
  }, []);

  const handleContinueFromOverview = () => {
    if (pdfs.length === 0) {
      navigateTo('empty-workspace', 'push');
    } else {
      navigateTo('hub', 'push');
    }
  };

  const runSampleImportFlow = () => {
    startMockParsingWorkflow(MOCK_IMPORT_CATALOG[0]);
  };

  const openImportSourceSheet = () => {
    setImportSourceOpen(true);
  };

  const triggerLocalPdfPicker = () => {
    setImportSourceOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const synthesized = createMockPdfFromLocalFile(file.name, file.size);
    startMockParsingWorkflow(synthesized);
  };

  const handleCancelImport = () => {
    clearParseTimers();
    setImportOpen(false);
  };

  const handleOpenExtracted = () => {
    const extracted = pendingExtractedPdfRef.current;
    clearParseTimers();
    setImportOpen(false);
    if (!extracted) return;

    setPdfs((prev) => {
      const exists = prev.some((p) => p.id === extracted.id);
      return exists ? prev : [extracted, ...prev];
    });
    setActivePdfId(extracted.id);
    if (extracted.examples[0]) {
      setSelectedExampleId(extracted.examples[0].id);
    }
    navigateTo('extraction-complete', 'push');
  };

  const handleDeletePdf = (id: string) => {
    setPdfs((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (id === activePdfId && next.length > 0) {
        setActivePdfId(next[0].id);
        if (next[0].examples[0]) setSelectedExampleId(next[0].examples[0].id);
      }
      if (next.length === 0) {
        setLibraryModalOpen(false);
        navigateTo('empty-workspace', 'fade');
      }
      return next;
    });
    showToast('Removed PDF from Study Shelf');
  };

  const handleSendChatMessage = async (
    text: string,
    liveParams: Record<string, number | string>,
  ) => {
    if (!activePdf || !activeExample) return;
    const key = activeExample.id;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp,
    };

    setChatHistoryByExample((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []), userMsg],
    }));
    setIsSendingChat(true);
    setChatError(null);

    await new Promise((resolve) => window.setTimeout(resolve, 480));

    const replyText = generateMockTutorReply(text, {
      studyMode,
      pdfFileName: activePdf.fileName,
      example: activeExample,
      attachedDiagram:
        attachedDiagramLabel || `${activeExample.figureLabel} (p. ${activeExample.pageNumber})`,
      params: {
        mass: Number(liveParams.mass ?? activeExample.defaultParams.mass),
        angle: Number(liveParams.angle ?? activeExample.defaultParams.angle),
        friction: Number(liveParams.friction ?? activeExample.defaultParams.friction),
        velocity: Number(liveParams.velocity ?? activeExample.defaultParams.velocity),
        upperBound: Number(liveParams.upperBound ?? activeExample.defaultParams.upperBound),
        resistance: Number(liveParams.resistance ?? activeExample.defaultParams.resistance),
      },
    });

    const botMsg: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      text: replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatHistoryByExample((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []), botMsg],
    }));
    setIsSendingChat(false);
  };

  const handleAskAboutDiagram = (diagramLabel: string, page: PdfPageData) => {
    setAttachedDiagramLabel(`${diagramLabel} ${page.diagramSubtitle} (p. ${page.pageNumber})`);
    const matchingExample =
      activePdf?.examples.find((ex) => ex.pageNumber === page.pageNumber) ?? activePdf?.examples[0];
    if (matchingExample) {
      setSelectedExampleId(matchingExample.id);
    }
    showToast(`${diagramLabel} attached to Tutor Chat`);
    navigateTo('tutor-chat', 'push');
  };

  const totalExamplesCount = useMemo(
    () =>
      pdfs.reduce((acc, item) => acc + (item.id === 'engphys-ch04' ? 12 : item.examples.length), 0),
    [pdfs],
  );

  const screenMotionProps = useMemo(() => {
    if (navDirection === 'push') {
      return {
        initial: { opacity: 0, x: 24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -16 },
      };
    }
    if (navDirection === 'pop') {
      return {
        initial: { opacity: 0, x: -24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: 16 },
      };
    }
    return {
      initial: { opacity: 0, scale: 0.985 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.99 },
    };
  }, [navDirection]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="rug-app-backdrop h-[100dvh] w-full overflow-hidden bg-[#e7e5df] dark:bg-[#090908] text-ink font-body antialiased flex items-center justify-center sm:p-4 transition-colors duration-200">
        {/* Hidden Local PDF File Input (Frontend-Only Mock Synthesizer) */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileSelected}
          className="hidden"
        />

        {/* Mobile-First React Native App Shell */}
        <div className="rug-app-shell relative w-full h-full sm:max-w-[430px] sm:h-[min(864px,calc(100dvh-32px))] sm:rounded-[32px] sm:border sm:border-edge sm:shadow-xl bg-surface overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={screen}
              initial={screenMotionProps.initial}
              animate={screenMotionProps.animate}
              exit={screenMotionProps.exit}
              transition={SPRING_SCREEN}
              className={`h-full w-full ${cheatSheetOpen || studyExportOpen ? 'print-hide' : ''}`}
            >
              {screen === 'splash' && (
                <SplashScreen onContinue={() => navigateTo('overview', 'fade')} />
              )}

              {screen === 'overview' && (
                <OverviewScreen
                  studyMode={studyMode}
                  onSelectStudyMode={setStudyMode}
                  onOpenSciCalcGuide={() => navigateTo('scicalc-guide', 'push')}
                  onContinueWithPdf={handleContinueFromOverview}
                  onExploreSample={runSampleImportFlow}
                />
              )}

              {screen === 'scicalc-guide' && (
                <SciCalcGuideScreen
                  calculatorModel={settings.calculatorModel}
                  onChangeCalculatorModel={(model) =>
                    setSettings((s) => ({ ...s, calculatorModel: model }))
                  }
                  onBack={() =>
                    navigateTo(
                      previousScreen === 'scicalc-guide' ? 'overview' : previousScreen,
                      'pop',
                    )
                  }
                  stackedFractions={settings.humanStackedFractions}
                />
              )}

              {screen === 'empty-workspace' && (
                <EmptyWorkspaceScreen
                  onImportPdf={openImportSourceSheet}
                  onLoadSample={runSampleImportFlow}
                  onBackToOverview={() => navigateTo('overview', 'pop')}
                />
              )}

              {screen === 'extraction-complete' && activePdf && (
                <ExtractionCompleteScreen
                  pdf={activePdf}
                  onBack={() => navigateTo('hub', 'pop')}
                  onContinueToChat={() => navigateTo('tutor-chat', 'push')}
                  onViewHub={() => navigateTo('hub', 'push')}
                />
              )}

              {screen === 'hub' && activePdf && (
                <ExtractedHubScreen
                  activePdf={activePdf}
                  selectedExampleId={selectedExampleId}
                  bookmarks={bookmarks}
                  stackedFractions={settings.humanStackedFractions}
                  onSelectExample={setSelectedExampleId}
                  onOpenSettings={() => navigateTo('settings', 'push')}
                  onOpenLibrarySwitcher={() => setLibraryModalOpen(true)}
                  onImportPdf={openImportSourceSheet}
                  onOpenPdfReader={() => {
                    setReaderTarget(null);
                    navigateTo('pdf-reader', 'push');
                  }}
                  onInspectSource={handleInspectActiveSource}
                  onRemoveBookmark={handleToggleBookmark}
                  onInspectBookmarkSource={handleInspectBookmarkSource}
                  onStartFlashcards={(items, label) => setFlashcardDeck({ items, label })}
                  onOpenCheatSheet={() => setCheatSheetOpen(true)}
                  onOpenStudyExport={() => setStudyExportOpen(true)}
                  onOpenPlotter={(bm) => {
                    setPlotterBookmarkId(bm?.id ?? null);
                    setPlotterOpen(true);
                  }}
                  onOpenValidator={(bm) => {
                    setValidatorBookmarkId(bm?.id ?? null);
                    setValidatorOpen(true);
                  }}
                  onOpenChat={(ex) => {
                    setSelectedExampleId(ex.id);
                    navigateTo('tutor-chat', 'push');
                  }}
                  onOpenReviewer={() => navigateTo('reviewer', 'push')}
                  onOpenTestMe={() => {
                    setReviewMissedIdx(null);
                    navigateTo('test-me', 'push');
                  }}
                  onNavigateTab={(tab) => {
                    if (tab === 'test-me') setReviewMissedIdx(null);
                    navigateTo(tab, 'tab');
                  }}
                />
              )}

              {screen === 'pdf-reader' && activePdf && (
                <PdfReaderScreen
                  pdf={activePdf}
                  autoDetectDiagrams={settings.autoDetectDiagrams}
                  stackedFractions={settings.humanStackedFractions}
                  bookmarks={bookmarks}
                  onToggleBookmark={handleToggleBookmark}
                  initialPageNumber={readerTarget?.pageNumber ?? null}
                  highlightText={readerTarget?.highlightText ?? null}
                  onBack={() =>
                    navigateTo(
                      previousScreen === 'pdf-reader' ? 'hub' : previousScreen,
                      'pop',
                    )
                  }
                  onAskTutorAboutDiagram={handleAskAboutDiagram}
                />
              )}

              {screen === 'tutor-chat' && activePdf && activeExample && (
                <TutorChatScreen
                  key={activeExample.id}
                  pdf={activePdf}
                  example={activeExample}
                  studyMode={studyMode}
                  threeJsEnabled={settings.threeJsSimulations}
                  darkMode={settings.darkMode}
                  stackedFractions={settings.humanStackedFractions}
                  attachedDiagramLabel={attachedDiagramLabel}
                  chatMessages={chatHistoryByExample[activeExample.id] ?? []}
                  bookmarks={bookmarks}
                  onToggleBookmark={handleToggleBookmark}
                  onSendMessage={handleSendChatMessage}
                  isSending={isSendingChat}
                  chatError={chatError}
                  onBack={() => navigateTo('hub', 'pop')}
                  onOpenCropReader={() => {
                    setReaderTarget({ pageNumber: activeExample.pageNumber });
                    navigateTo('pdf-reader', 'push');
                  }}
                  onOpenSciCalcCoach={() => navigateTo('scicalc-coach', 'push')}
                  onInspectSource={handleInspectActiveSource}
                />
              )}

              {screen === 'scicalc-coach' && activeExample && (
                <SciCalcCoachScreen
                  example={activeExample}
                  calculatorModel={settings.calculatorModel}
                  onChangeModel={(model) => setSettings((s) => ({ ...s, calculatorModel: model }))}
                  degRadAlert={settings.degRadAngleAlert}
                  stackedFractions={settings.humanStackedFractions}
                  onBackToChat={() => navigateTo('tutor-chat', 'pop')}
                />
              )}

              {screen === 'reviewer' && activePdf && (
                <ReviewerScreen
                  pdf={activePdf}
                  stackedFractions={settings.humanStackedFractions}
                  bookmarks={bookmarks}
                  onToggleBookmark={handleToggleBookmark}
                  onBack={() => navigateTo('hub', 'pop')}
                  onQuizMe={() => {
                    setReviewMissedIdx(null);
                    navigateTo('test-me', 'push');
                  }}
                  onOpenSciCalcGuide={() => navigateTo('scicalc-guide', 'push')}
                  onInspectSource={handleInspectActiveSource}
                  onOpenCheatSheet={() => setCheatSheetOpen(true)}
                />
              )}

              {screen === 'test-me' && activePdf && (
                <TestMeScreen
                  key={`${activePdf.id}-${reviewMissedIdx ?? 'start'}`}
                  pdf={activePdf}
                  stackedFractions={settings.humanStackedFractions}
                  onBack={() => navigateTo('hub', 'pop')}
                  onOpenReviewer={() => navigateTo('reviewer', 'push')}
                  onInspectSource={handleInspectActiveSource}
                  reviewQuestionIndex={reviewMissedIdx}
                  onFinishSession={(result) => setQuizSummary(result)}
                />
              )}

              {screen === 'settings' && (
                <SettingsScreen
                  settings={settings}
                  pdfCount={pdfs.length}
                  totalExamplesCount={totalExamplesCount}
                  onBack={() =>
                    navigateTo(pdfs.length > 0 ? 'hub' : 'empty-workspace', 'pop')
                  }
                  onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
                  onOpenLibrarySwitcher={() => setLibraryModalOpen(true)}
                  onOpenStudyExport={() => setStudyExportOpen(true)}
                  onRequestClearCache={() => setClearCacheOpen(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Bounded Overlays, Bottom Sheets & Floating Toast (Inside Mobile Shell) */}
          <ImportSourceSheet
            isOpen={importSourceOpen}
            catalog={MOCK_IMPORT_CATALOG}
            importedIds={pdfs.map((p) => p.id)}
            onPickMockPdf={startMockParsingWorkflow}
            onPickLocalFile={triggerLocalPdfPicker}
            onClose={() => setImportSourceOpen(false)}
          />

          <ImportPdfModal
            isOpen={importOpen}
            fileName={importFileName}
            pageCount={importPageCount}
            subjectLabel={importSubject}
            progress={importProgress}
            statusMessage={importStatus}
            errorMessage={importError}
            onCancel={handleCancelImport}
            onOpenWhenReady={handleOpenExtracted}
          />

          <LibrarySwitcherModal
            isOpen={libraryModalOpen}
            pdfs={pdfs}
            activePdfId={activePdf?.id ?? ''}
            onSelectPdf={(id) => {
              setActivePdfId(id);
              const found = pdfs.find((p) => p.id === id);
              if (found?.examples[0]) setSelectedExampleId(found.examples[0].id);
              setLibraryModalOpen(false);
              navigateTo('hub', 'fade');
            }}
            onDeletePdf={handleDeletePdf}
            onImportAnother={() => {
              setLibraryModalOpen(false);
              openImportSourceSheet();
            }}
            onClose={() => setLibraryModalOpen(false)}
          />

          <TestMeSummaryModal
            isOpen={Boolean(quizSummary)}
            correctCount={quizSummary?.correctCount ?? 0}
            totalCount={quizSummary?.totalCount ?? 0}
            stepsVerified={quizSummary?.stepsVerified ?? 0}
            totalSteps={quizSummary?.totalSteps ?? 0}
            hasMissed={
              quizSummary?.firstMissedIndex !== null && quizSummary?.firstMissedIndex !== undefined
            }
            onReviewMissed={() => {
              const missed = quizSummary?.firstMissedIndex ?? 0;
              setQuizSummary(null);
              setReviewMissedIdx(missed);
              navigateTo('test-me', 'fade');
            }}
            onBackToHub={() => {
              setQuizSummary(null);
              setReviewMissedIdx(null);
              navigateTo('hub', 'pop');
            }}
          />

          <ClearCacheModal
            isOpen={clearCacheOpen}
            cacheSizeMb={settings.cacheSizeMb}
            onCancel={() => setClearCacheOpen(false)}
            onConfirmClear={() => {
              setSettings((s) => ({ ...s, cacheSizeMb: 0 }));
              setClearCacheOpen(false);
              showToast('Simulation cache cleared');
            }}
          />

          <BookmarkFlashcardModal
            isOpen={Boolean(flashcardDeck)}
            bookmarks={flashcardDeck?.items ?? []}
            deckLabel={flashcardDeck?.label}
            stackedFractions={settings.humanStackedFractions}
            onInspectSource={handleInspectBookmarkSource}
            onClose={() => setFlashcardDeck(null)}
          />

          <FormulaCheatSheetModal
            isOpen={cheatSheetOpen}
            bookmarks={bookmarks}
            loadedPdfs={pdfs}
            stackedFractions={settings.humanStackedFractions}
            onInspectSource={handleInspectBookmarkSource}
            onBrowseFormulas={() => navigateTo('reviewer', 'push')}
            onCopiedToast={showToast}
            onClose={() => setCheatSheetOpen(false)}
          />

          <StudyExportModal
            isOpen={studyExportOpen}
            bookmarks={bookmarks}
            loadedPdfs={pdfs}
            chatHistoryByExample={chatHistoryByExample}
            stackedFractions={settings.humanStackedFractions}
            onToast={showToast}
            onClose={() => setStudyExportOpen(false)}
          />

          <EquationPlotterModal
            isOpen={plotterOpen}
            bookmarks={bookmarks}
            initialBookmarkId={plotterBookmarkId}
            stackedFractions={settings.humanStackedFractions}
            onInspectSource={handleInspectBookmarkSource}
            onBrowseFormulas={() => navigateTo('reviewer', 'push')}
            onClose={() => setPlotterOpen(false)}
          />

          <DimensionalValidatorModal
            isOpen={validatorOpen}
            bookmarks={bookmarks}
            initialBookmarkId={validatorBookmarkId}
            stackedFractions={settings.humanStackedFractions}
            onInspectSource={handleInspectBookmarkSource}
            onBrowseFormulas={() => navigateTo('reviewer', 'push')}
            onClose={() => setValidatorOpen(false)}
          />

          <SourcePagePreviewSheet
            pdf={sourcePreviewPdf}
            citation={activeCitation}
            stackedFractions={settings.humanStackedFractions}
            onClose={() => {
              setActiveCitation(null);
              setCitationPdfId(null);
            }}
            onConfirmAccurate={(pageNumber) => {
              setActiveCitation(null);
              setCitationPdfId(null);
              showToast(`Source verified on page ${pageNumber}`);
            }}
            onOpenFullPage={(pageNumber, highlightText) => {
              if (citationPdfId && citationPdfId !== activePdfId) {
                const targetPdf = pdfs.find((p) => p.id === citationPdfId);
                if (targetPdf) {
                  setActivePdfId(targetPdf.id);
                  if (targetPdf.examples[0]) setSelectedExampleId(targetPdf.examples[0].id);
                }
              }
              setFlashcardDeck(null);
              setCheatSheetOpen(false);
              setPlotterOpen(false);
              setValidatorOpen(false);
              setActiveCitation(null);
              setCitationPdfId(null);
              setReaderTarget({ pageNumber, highlightText });
              navigateTo('pdf-reader', 'push');
            }}
          />

          <FloatingToast message={toastMessage} />
        </div>
      </div>
    </MotionConfig>
  );
}
