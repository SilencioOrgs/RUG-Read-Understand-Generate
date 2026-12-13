import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { createEmptyPdfFromLocalFile } from './data/libraryData';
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
import { toggleEquationBookmark } from './utils/bookmarks';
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
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  DEFAULT_LOCAL_AI_CONFIG,
  askLocalAiTutor,
  enrichPdfWithLocalAi,
} from './utils/localAiClient';
import {
  buildStudyDocFromExtractedPages,
  extractRawPagesFromPdfBuffer,
} from './utils/localPdfParser';
import {
  clearOfflineDbAll,
  deletePdfBlobOffline,
  estimateOfflineStorageMb,
  loadOfflineWorkspace,
  savePdfBlobOffline,
  saveWorkspaceKvOffline,
  syncPdfsToOfflineDb,
} from './utils/offlineDb';

type NavDirection = 'push' | 'pop' | 'tab' | 'fade';

const STORAGE_KEYS = {
  pdfs: 'rug_pdfs_v3',
  settings: 'rug_settings_v2',
  legacySettings: 'rug_settings_v1',
  studyMode: 'rug_study_mode_v1',
  bookmarks: 'rug_bookmarks_v2',
  chat: 'rug_tutor_chat_v2',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  darkMode: false,
  calculatorModel: 'Casio fx-991ES PLUS',
  humanStackedFractions: true,
  threeJsSimulations: true,
  degRadAngleAlert: true,
  autoDetectDiagrams: true,
  cacheSizeMb: 0,
  localAi: DEFAULT_LOCAL_AI_CONFIG,
};

function loadStoredPdfs(): PdfDocumentItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.pdfs);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function loadStoredSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        darkMode: resolveDarkModeFlag(parsed?.darkMode, DEFAULT_SETTINGS.darkMode),
        localAi: {
          ...DEFAULT_LOCAL_AI_CONFIG,
          ...(parsed?.localAi && typeof parsed.localAi === 'object' ? parsed.localAi : {}),
        },
      };
    }
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.legacySettings);
    if (legacyRaw) {
      const parsedLegacy = JSON.parse(legacyRaw);
      return {
        ...DEFAULT_SETTINGS,
        darkMode: resolveDarkModeFlag(parsedLegacy?.darkMode, DEFAULT_SETTINGS.darkMode),
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

function loadStoredMode(): StudyMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.studyMode);
    if (raw === 'words' || raw === 'math') return raw;
  } catch {
    // ignore
  }
  return 'math';
}

function loadStoredBookmarks(): BookmarkedEquation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.bookmarks);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function loadStoredChatHistory(): Record<string, ChatMessage[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.chat);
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

const PDF_REQUIRED_SCREENS: ReadonlySet<ScreenId> = new Set([
  'extraction-complete',
  'hub',
  'pdf-reader',
  'tutor-chat',
  'scicalc-coach',
  'reviewer',
  'test-me',
]);

export default function App() {
  const [screen, setScreen] = useState<ScreenId>(getInitialScreen);
  const [previousScreen, setPreviousScreen] = useState<ScreenId>('overview');
  const [navDirection, setNavDirection] = useState<NavDirection>('fade');

  const [studyMode, setStudyMode] = useState<StudyMode>(loadStoredMode);
  const [settings, setSettings] = useState<AppSettings>(loadStoredSettings);
  const [pdfs, setPdfs] = useState<PdfDocumentItem[]>(loadStoredPdfs);
  const [bookmarks, setBookmarks] = useState<BookmarkedEquation[]>(loadStoredBookmarks);
  const [activePdfId, setActivePdfId] = useState<string>(() => loadStoredPdfs()[0]?.id ?? '');
  const [selectedExampleId, setSelectedExampleId] = useState<string>('');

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

  // Import Parsing Modal State (ready for backend extraction stream)
  const [importOpen, setImportOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importPageCount, setImportPageCount] = useState(0);
  const [importSubject, setImportSubject] = useState('Engineering');
  const [importProgress, setImportProgress] = useState(0);
  const [importStatus, setImportStatus] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const pendingExtractedPdfRef = useRef<PdfDocumentItem | null>(null);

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

  const offlineHydratedRef = useRef(false);

  // Hydrate offline IndexedDB workspace once on mount
  useEffect(() => {
    let active = true;
    (async () => {
      const snapshot = await loadOfflineWorkspace();
      if (!active) return;
      if (snapshot) {
        if (snapshot.pdfs.length > 0) {
          setPdfs(snapshot.pdfs);
          setActivePdfId((prev) => prev || snapshot.pdfs[0].id);
        }
        if (snapshot.bookmarks.length > 0) {
          setBookmarks(snapshot.bookmarks);
        }
        if (Object.keys(snapshot.chatHistory).length > 0) {
          setChatHistoryByExample(snapshot.chatHistory);
        }
      }
      const mb = await estimateOfflineStorageMb();
      if (active) {
        setSettings((s) => (s.cacheSizeMb === mb ? s : { ...s, cacheSizeMb: mb }));
        offlineHydratedRef.current = true;
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.pdfs, JSON.stringify(pdfs));
    } catch {
      // ignore quota; IndexedDB handles full storage
    }
    if (!offlineHydratedRef.current) return;
    void syncPdfsToOfflineDb(pdfs)
      .then(() => estimateOfflineStorageMb())
      .then((mb) => setSettings((s) => (s.cacheSizeMb === mb ? s : { ...s, cacheSizeMb: mb })))
      .catch(() => {});
  }, [pdfs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    applyThemeToElement(document.documentElement, settings.darkMode);
  }, [settings.darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.studyMode, studyMode);
    } catch {
      // ignore
    }
  }, [studyMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
    if (!offlineHydratedRef.current) return;
    void saveWorkspaceKvOffline('bookmarks', bookmarks).catch(() => {});
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(chatHistoryByExample));
    } catch {
      // ignore
    }
    if (!offlineHydratedRef.current) return;
    void saveWorkspaceKvOffline('chatHistory', chatHistoryByExample).catch(() => {});
  }, [chatHistoryByExample]);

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

  const handleContinueFromOverview = () => {
    if (pdfs.length === 0) {
      navigateTo('empty-workspace', 'push');
    } else {
      navigateTo('hub', 'push');
    }
  };

  const openImportSourceSheet = () => {
    setImportSourceOpen(true);
  };

  const triggerLocalPdfPicker = () => {
    setImportSourceOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportFileName(file.name);
    setImportPageCount(0);
    setImportSubject('Scanning...');
    setImportProgress(8);
    setImportStatus('Reading PDF locally on device...');
    setImportError(null);
    pendingExtractedPdfRef.current = null;
    setImportOpen(true);

    try {
      const buffer = await file.arrayBuffer();
      const { totalPages, pages } = await extractRawPagesFromPdfBuffer(buffer, (pct, msg) => {
        setImportProgress(pct);
        setImportStatus(msg);
      });

      setImportPageCount(totalPages);
      setImportProgress(74);
      setImportStatus('Indexing equations & pages offline...');

      let extractedDoc = buildStudyDocFromExtractedPages(file.name, pages);
      setImportSubject(extractedDoc.subject);

      await savePdfBlobOffline(extractedDoc.id, file.name, buffer, file.type || 'application/pdf');

      if (settings.localAi.autoEnrichOnImport) {
        setImportProgress(86);
        setImportStatus(`Checking Local AI (${settings.localAi.provider}) for deeper notes...`);
        const aiResult = await enrichPdfWithLocalAi(extractedDoc, settings.localAi);
        extractedDoc = aiResult.doc;
        setImportStatus(
          aiResult.enriched
            ? 'Offline PDF.js + Local AI extraction complete!'
            : 'Offline PDF.js extraction complete (Local AI idle).',
        );
      } else {
        setImportStatus('Offline PDF.js extraction complete!');
      }

      pendingExtractedPdfRef.current = extractedDoc;
      setImportProgress(100);
      const mb = await estimateOfflineStorageMb();
      setSettings((s) => ({ ...s, cacheSizeMb: mb }));
    } catch (err) {
      // Keep fallback shell option only if file is not parseable as PDF
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not read this PDF file. Please select a valid .pdf document.';
      setImportError(`Offline PDF parse failed: ${msg}`);
      const fallback = createEmptyPdfFromLocalFile(file.name);
      pendingExtractedPdfRef.current = fallback;
    }
  };

  const handleCancelImport = () => {
    setImportOpen(false);
    setImportProgress(0);
    setImportStatus('');
    setImportError(null);
  };

  const handleOpenExtracted = () => {
    const extracted = pendingExtractedPdfRef.current;
    setImportOpen(false);
    if (!extracted) return;

    setPdfs((prev) => {
      const exists = prev.some((p) => p.id === extracted.id);
      return exists ? prev : [extracted, ...prev];
    });
    setActivePdfId(extracted.id);
    setSelectedExampleId(extracted.examples[0]?.id ?? '');
    showToast(`Saved ${extracted.fileName} offline`);
    navigateTo('extraction-complete', 'push');
  };

  const handleDeletePdf = (id: string) => {
    void deletePdfBlobOffline(id)
      .then(() => estimateOfflineStorageMb())
      .then((mb) => setSettings((s) => ({ ...s, cacheSizeMb: mb })))
      .catch(() => {});

    setPdfs((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (id === activePdfId && next.length > 0) {
        setActivePdfId(next[0].id);
        setSelectedExampleId(next[0].examples[0]?.id ?? '');
      }
      if (next.length === 0) {
        setActivePdfId('');
        setSelectedExampleId('');
        setLibraryModalOpen(false);
        navigateTo('empty-workspace', 'fade');
      }
      return next;
    });
    showToast('Removed PDF from offline storage');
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

    const priorMessages = chatHistoryByExample[key] ?? [];
    setChatHistoryByExample((prev) => ({
      ...prev,
      [key]: [...(prev[key] ?? []), userMsg],
    }));
    setChatError(null);
    setIsSendingChat(true);

    try {
      const replyText = await askLocalAiTutor({
        config: settings.localAi,
        pdf: activePdf,
        example: activeExample,
        studyMode,
        calculatorModel: settings.calculatorModel,
        liveParams,
        history: priorMessages,
        question: text,
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatHistoryByExample((prev) => ({
        ...prev,
        [key]: [...(prev[key] ?? []), assistantMsg],
      }));
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Could not reach your Local AI engine. Check Settings → Local AI Engine.',
      );
    } finally {
      setIsSendingChat(false);
    }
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
    () => pdfs.reduce((acc, item) => acc + item.examples.length, 0),
    [pdfs],
  );

  const effectiveScreen: ScreenId =
    PDF_REQUIRED_SCREENS.has(screen) && !activePdf ? 'empty-workspace' : screen;

  const screenMotionProps = useMemo(() => {
    const fastExit = { duration: 0.12, ease: 'easeOut' as const };
    if (navDirection === 'push') {
      return {
        initial: { opacity: 0, x: 24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12, transition: fastExit },
      };
    }
    if (navDirection === 'pop') {
      return {
        initial: { opacity: 0, x: -24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: 12, transition: fastExit },
      };
    }
    return {
      initial: { opacity: 0, scale: 0.985 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.99, transition: fastExit },
    };
  }, [navDirection]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="rug-app-backdrop h-[100dvh] w-full overflow-hidden bg-[#e7e5df] dark:bg-[#090908] text-ink font-body antialiased flex items-center justify-center sm:p-4 transition-colors duration-200">
        {/* Hidden Local PDF File Input */}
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
              key={effectiveScreen}
              initial={screenMotionProps.initial}
              animate={screenMotionProps.animate}
              exit={screenMotionProps.exit}
              transition={SPRING_SCREEN}
              className={`h-full w-full ${cheatSheetOpen || studyExportOpen ? 'print-hide' : ''}`}
            >
              {effectiveScreen === 'splash' && (
                <SplashScreen onContinue={() => navigateTo('overview', 'fade')} />
              )}

              {effectiveScreen === 'overview' && (
                <OverviewScreen
                  studyMode={studyMode}
                  onSelectStudyMode={setStudyMode}
                  onOpenSciCalcGuide={() => navigateTo('scicalc-guide', 'push')}
                  onContinueWithPdf={handleContinueFromOverview}
                />
              )}

              {effectiveScreen === 'scicalc-guide' && (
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

              {effectiveScreen === 'empty-workspace' && (
                <EmptyWorkspaceScreen
                  onImportPdf={openImportSourceSheet}
                  onBackToOverview={() => navigateTo('overview', 'pop')}
                  onOpenSettings={() => navigateTo('settings', 'push')}
                  onOpenStudyExport={() => setStudyExportOpen(true)}
                  onOpenSciCalcGuide={() => navigateTo('scicalc-guide', 'push')}
                />
              )}

              {effectiveScreen === 'extraction-complete' && activePdf && (
                <ExtractionCompleteScreen
                  pdf={activePdf}
                  onBack={() => navigateTo('hub', 'pop')}
                  onContinueToChat={() => navigateTo('tutor-chat', 'push')}
                  onViewHub={() => navigateTo('hub', 'push')}
                />
              )}

              {effectiveScreen === 'hub' && activePdf && (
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

              {effectiveScreen === 'pdf-reader' && activePdf && (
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

              {effectiveScreen === 'tutor-chat' && activePdf && activeExample && (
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

              {effectiveScreen === 'tutor-chat' && activePdf && !activeExample && (
                <div className="h-full w-full bg-surface flex flex-col items-center justify-center p-lg gap-md text-center">
                  <p className="font-body text-body text-ink2">
                    No worked examples extracted for {activePdf.fileName} yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('hub', 'pop')}
                    className="h-10 px-4 text-meta font-semibold rounded-pill bg-night text-night-foreground cursor-pointer"
                  >
                    Back to Hub
                  </button>
                </div>
              )}

              {effectiveScreen === 'scicalc-coach' && activeExample && (
                <SciCalcCoachScreen
                  example={activeExample}
                  calculatorModel={settings.calculatorModel}
                  onChangeModel={(model) => setSettings((s) => ({ ...s, calculatorModel: model }))}
                  degRadAlert={settings.degRadAngleAlert}
                  stackedFractions={settings.humanStackedFractions}
                  onBackToChat={() => navigateTo('tutor-chat', 'pop')}
                />
              )}

              {effectiveScreen === 'scicalc-coach' && activePdf && !activeExample && (
                <div className="h-full w-full bg-surface flex flex-col items-center justify-center p-lg gap-md text-center">
                  <p className="font-body text-body text-ink2">
                    Select an extracted worked example to launch the Sci-Calc Keystroke Coach.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('hub', 'pop')}
                    className="h-10 px-4 text-meta font-semibold rounded-pill bg-night text-night-foreground cursor-pointer"
                  >
                    Back to Hub
                  </button>
                </div>
              )}

              {effectiveScreen === 'reviewer' && activePdf && (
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

              {effectiveScreen === 'test-me' && activePdf && (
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

              {effectiveScreen === 'settings' && (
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
              setSelectedExampleId(found?.examples[0]?.id ?? '');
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
              void clearOfflineDbAll();
              setPdfs([]);
              setBookmarks([]);
              setChatHistoryByExample({});
              setActivePdfId('');
              setSelectedExampleId('');
              setSettings((s) => ({ ...s, cacheSizeMb: 0 }));
              setClearCacheOpen(false);
              showToast('Offline study storage cleared');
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
                  setSelectedExampleId(targetPdf.examples[0]?.id ?? '');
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
          <OfflineIndicator />
        </div>
      </div>
    </MotionConfig>
  );
}
