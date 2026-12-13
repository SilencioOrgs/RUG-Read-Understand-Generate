import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AppSettings, CalculatorModel, LocalAiProvider } from '../types';
import {
  LocalAiConnectionStatus,
  isBrowserBuiltInAiAvailable,
  testLocalAiConnection,
} from '../utils/localAiClient';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface SettingsScreenProps {
  settings: AppSettings;
  pdfCount: number;
  totalExamplesCount: number;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenLibrarySwitcher: () => void;
  onOpenStudyExport: () => void;
  onRequestClearCache: () => void;
}

const PROVIDER_DEFAULTS: Record<LocalAiProvider, { label: string; endpoint: string; model: string }> = {
  ollama: {
    label: 'Ollama',
    endpoint: 'http://localhost:11434',
    model: 'qwen2.5-math:7b',
  },
  'openai-compatible': {
    label: 'LM Studio / v1',
    endpoint: 'http://localhost:1234/v1',
    model: 'local-model',
  },
  'browser-ai': {
    label: 'Browser AI',
    endpoint: '',
    model: 'browser-builtin-llm',
  },
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  pdfCount,
  totalExamplesCount,
  onBack,
  onUpdateSettings,
  onOpenLibrarySwitcher,
  onOpenStudyExport,
  onRequestClearCache,
}) => {
  const [testingAi, setTestingAi] = useState(false);
  const [aiStatus, setAiStatus] = useState<LocalAiConnectionStatus | null>(null);
  const browserAiSupported = isBrowserBuiltInAiAvailable();

  const cycleCalculatorModel = () => {
    const models: CalculatorModel[] = ['Casio fx-991ES PLUS', 'Canon F-789SGA', 'v2 Preview'];
    const idx = models.indexOf(settings.calculatorModel);
    onUpdateSettings({ calculatorModel: models[(idx + 1) % models.length] });
  };

  const updateLocalAi = (patch: Partial<AppSettings['localAi']>) => {
    onUpdateSettings({
      localAi: {
        ...settings.localAi,
        ...patch,
      },
    });
  };

  const handleSelectProvider = (provider: LocalAiProvider) => {
    const preset = PROVIDER_DEFAULTS[provider];
    setAiStatus(null);
    updateLocalAi({
      provider,
      endpointUrl: preset.endpoint,
      model: preset.model,
    });
  };

  const handleTestConnection = async () => {
    setTestingAi(true);
    const result = await testLocalAiConnection(settings.localAi);
    setAiStatus(result);
    if (result.ok && result.models.length > 0 && !result.models.includes(settings.localAi.model)) {
      updateLocalAi({ model: result.models[0] });
    }
    setTestingAi(false);
  };

  const renderSwitch = (
    checked: boolean,
    label: string,
    onToggle: () => void,
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className={`w-11 h-6 rounded-pill p-0.5 flex items-center shrink-0 transition-colors cursor-pointer ${
        checked
          ? 'bg-night justify-end'
          : 'bg-stone border border-edge/60 justify-start'
      }`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={`w-5 h-5 rounded-pill shadow-sm ${
          checked ? 'bg-night-foreground' : 'bg-card dark:bg-ink2'
        }`}
      />
    </button>
  );

  return (
    <div className="h-full w-full bg-surface relative overflow-hidden flex flex-col">
      {/* Subtle Blurred Pastel Orbs */}
      <div
        className="pointer-events-none absolute top-12 -right-12 w-52 h-52 rounded-pill bg-orange-pale blur-3xl opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-24 -left-12 w-52 h-52 rounded-pill bg-blue-pale blur-3xl opacity-45"
        aria-hidden="true"
      />

      {/* Frosted Glass Fixed Header */}
      <header className="relative z-20 shrink-0 min-h-[60px] flex items-center justify-between gap-sm px-md py-3 rug-glass-bar border-b">
        <div className="flex items-center gap-sm">
          <motion.button
            whileTap={{ scale: 0.92 }}
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-9 h-9 rounded-pill rug-glass-card border border-edge/70 flex items-center justify-center shrink-0 text-ink hover:bg-surface transition-colors cursor-pointer"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </motion.button>
          <h1 className="font-title text-section-title text-ink">Settings</h1>
        </div>
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
          Offline-First
        </span>
      </header>

      {/* Main ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-md pb-lg">
        {/* Local AI Engine (Offline-First, Zero Cloud Lock-In) */}
        <section
          aria-label="Local AI Engine Configuration"
          className="rug-glass-card border rounded-lg p-md flex flex-col gap-md"
        >
          <div className="flex items-start justify-between gap-sm">
            <div className="flex flex-col min-w-0">
              <h2 className="font-title text-card-title text-ink">Local AI Engine</h2>
              <span className="font-caption text-caption text-ink2">
                100% private on-device tutoring &amp; PDF extraction
              </span>
            </div>
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-orange-pale text-ink">
              Zero Cloud
            </span>
          </div>

          {/* Local Runtime Provider Selector */}
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Local AI runtime">
            {(['ollama', 'openai-compatible', 'browser-ai'] as LocalAiProvider[]).map((prov) => {
              const active = settings.localAi.provider === prov;
              return (
                <motion.button
                  key={prov}
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectProvider(prov)}
                  className={`h-8 px-2 text-[11px] font-semibold rounded-pill border transition-colors cursor-pointer truncate ${
                    active
                      ? 'bg-night text-night-foreground border-night'
                      : 'bg-surface/80 text-ink2 border-edge/70 hover:text-ink'
                  }`}
                >
                  {PROVIDER_DEFAULTS[prov].label}
                </motion.button>
              );
            })}
          </div>

          {settings.localAi.provider !== 'browser-ai' ? (
            <div className="flex flex-col gap-sm">
              <label className="flex flex-col gap-1">
                <span className="font-caption text-caption font-semibold text-ink2">
                  Local Endpoint URL
                </span>
                <input
                  type="url"
                  value={settings.localAi.endpointUrl}
                  onChange={(e) => updateLocalAi({ endpointUrl: e.target.value })}
                  placeholder={PROVIDER_DEFAULTS[settings.localAi.provider].endpoint}
                  className="h-9 px-3 rounded-md bg-surface border border-edge text-meta font-mono text-ink placeholder:text-muted"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-caption text-caption font-semibold text-ink2">
                  Local Model Name
                </span>
                <input
                  type="text"
                  value={settings.localAi.model}
                  onChange={(e) => updateLocalAi({ model: e.target.value })}
                  placeholder="e.g. qwen2.5-math:7b, llama3.2, deepseek-r1:8b"
                  className="h-9 px-3 rounded-md bg-surface border border-edge text-meta font-mono text-ink placeholder:text-muted"
                />
              </label>
            </div>
          ) : (
            <div className="rounded-md bg-surface border border-hairline px-3 py-2 text-caption text-ink2">
              {browserAiSupported
                ? 'Browser Built-in LanguageModel API detected. Runs fully offline inside your browser.'
                : 'Browser Built-in AI is not active in this browser. Switch to Ollama or LM Studio to run local models.'}
            </div>
          )}

          {/* Discovered Models Pills */}
          {aiStatus?.ok && aiStatus.models.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {aiStatus.models.slice(0, 6).map((modelName) => {
                const selected = settings.localAi.model === modelName;
                return (
                  <button
                    key={modelName}
                    type="button"
                    onClick={() => updateLocalAi({ model: modelName })}
                    className={`h-6 px-2.5 text-[11px] font-mono rounded-pill border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-orange-pale border-orange text-orange-dark font-semibold'
                        : 'bg-surface border-edge text-ink2 hover:text-ink'
                    }`}
                  >
                    {modelName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Test Connection & Auto-Enrich Toggle */}
          <div className="flex items-center justify-between gap-sm pt-xs border-t border-hairline">
            <div className="flex flex-col min-w-0">
              <span className="font-body text-body text-ink">Auto-Enrich Imported PDFs</span>
              <span className="font-caption text-caption text-ink2">
                Generate formulas &amp; quizzes via Local AI after PDF.js scan
              </span>
            </div>
            {renderSwitch(settings.localAi.autoEnrichOnImport, 'Auto-Enrich Imported PDFs', () =>
              updateLocalAi({ autoEnrichOnImport: !settings.localAi.autoEnrichOnImport }),
            )}
          </div>

          <div className="flex items-center justify-between gap-sm">
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="button"
              disabled={testingAi}
              onClick={handleTestConnection}
              className="h-9 px-4 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 bg-night text-night-foreground hover:bg-night2 disabled:opacity-55 transition-colors cursor-pointer"
            >
              {testingAi ? 'Checking Local AI…' : 'Test & Detect Models'}
            </motion.button>
            {settings.localAi.provider === 'ollama' && (
              <span className="font-mono text-[10px] text-ink2 truncate">
                OLLAMA_ORIGINS=&quot;*&quot;
              </span>
            )}
          </div>

          {aiStatus && (
            <div
              role="status"
              className={`rounded-md px-3 py-2 text-caption border ${
                aiStatus.ok
                  ? 'bg-green-pale/45 border-green/40 text-ink'
                  : 'bg-yellow-pale/55 border-yellow/50 text-ink'
              }`}
            >
              {aiStatus.message}
              {aiStatus.latencyMs !== undefined && aiStatus.ok ? ` (${aiStatus.latencyMs} ms)` : ''}
            </div>
          )}
        </section>

        {/* Appearance & Late-Night Dark Theme Card */}
        <section className="rug-glass-card border rounded-lg p-md flex flex-col gap-sm">
          <div className="flex items-center justify-between gap-sm">
            <div className="flex items-center gap-sm min-w-0">
              <div
                className={`w-9 h-9 rounded-pill border flex items-center justify-center shrink-0 transition-colors ${
                  settings.darkMode
                    ? 'bg-purple-pale border-purple/40 text-ink'
                    : 'bg-yellow-pale/80 border-yellow/50 text-ink'
                }`}
                aria-hidden="true"
              >
                {settings.darkMode ? (
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                ) : (
                  <svg
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                  </svg>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title text-section-title text-ink">Dark Theme</span>
                <span className="font-caption text-caption text-ink2">
                  Low-glare warm obsidian for late-night studying
                </span>
              </div>
            </div>
            {renderSwitch(settings.darkMode, 'Dark Theme', () =>
              onUpdateSettings({ darkMode: !settings.darkMode }),
            )}
          </div>
        </section>

        {/* Default Scientific Calculator Selector Card */}
        <motion.button
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={cycleCalculatorModel}
          className="w-full text-left rug-glass-card border rounded-lg p-md flex items-center justify-between gap-sm hover:border-edge transition-colors cursor-pointer"
        >
          <div className="flex flex-col min-w-0">
            <span className="font-title text-section-title text-ink">Default Scientific Calculator</span>
            <span className="font-caption text-caption text-ink2">Keystroke Coach target model</span>
          </div>
          <div className="flex items-center gap-xs shrink-0">
            <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-surface border border-edge text-ink">
              {settings.calculatorModel}
            </span>
            <svg
              className="w-4 h-4 text-ink2"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 18l6-6-6-6" />
            </svg>
          </div>
        </motion.button>

        {/* Math & Visual Preferences */}
        <section className="rug-glass-card border rounded-lg p-md flex flex-col gap-md">
          <h2 className="font-title text-card-title text-ink">Math &amp; Visual Preferences</h2>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Human Stacked Fractions</span>
              <span className="font-caption text-caption text-ink2">Horizontal fraction bars</span>
            </div>
            {renderSwitch(settings.humanStackedFractions, 'Human Stacked Fractions', () =>
              onUpdateSettings({ humanStackedFractions: !settings.humanStackedFractions }),
            )}
          </div>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Three.js + GSAP Simulations</span>
              <span className="font-caption text-caption text-ink2">Interactive 3D force stages</span>
            </div>
            {renderSwitch(settings.threeJsSimulations, 'Three.js and GSAP Simulations', () =>
              onUpdateSettings({ threeJsSimulations: !settings.threeJsSimulations }),
            )}
          </div>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">DEG / RAD Angle Alert</span>
              <span className="font-caption text-caption text-ink2">Remind before trig entry</span>
            </div>
            {renderSwitch(settings.degRadAngleAlert, 'DEG / RAD Angle Alert', () =>
              onUpdateSettings({ degRadAngleAlert: !settings.degRadAngleAlert }),
            )}
          </div>

          <div className="flex items-center justify-between gap-sm">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Auto-Detect PDF Diagrams</span>
              <span className="font-caption text-caption text-ink2">Link figures to worked examples</span>
            </div>
            {renderSwitch(settings.autoDetectDiagrams, 'Auto-Detect PDF Diagrams', () =>
              onUpdateSettings({ autoDetectDiagrams: !settings.autoDetectDiagrams }),
            )}
          </div>
        </section>

        {/* Offline Storage & Library Management */}
        <section className="rug-glass-card border rounded-lg p-md flex flex-col gap-md">
          <h2 className="font-title text-card-title text-ink">Offline Storage &amp; Library</h2>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Install Offline App (PWA)</span>
              <span className="font-caption text-caption text-ink2">
                Launch standalone with full offline caching
              </span>
            </div>
            <PWAInstallButton />
          </div>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Export Study Packet</span>
              <span className="font-caption text-caption text-ink2">
                Equations, flashcards &amp; tutor notes (.md / PDF)
              </span>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onOpenStudyExport}
              aria-label="Export study packet as Markdown or PDF"
              className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
            >
              Export
            </motion.button>
          </div>

          <div className="flex items-center justify-between gap-sm pb-sm border-b border-hairline">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Manage Imported PDFs ({pdfCount})</span>
              <span className="font-caption text-caption text-ink2 tabular-nums">
                {totalExamplesCount} worked examples stored in IndexedDB
              </span>
            </div>
            <motion.button
              whileTap={{ scale: 0.95 }}
              type="button"
              onClick={onOpenLibrarySwitcher}
              className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
            >
              Manage
            </motion.button>
          </div>

          <div className="flex items-center justify-between gap-sm">
            <div className="flex flex-col">
              <span className="font-body text-body text-ink">Local IndexedDB Storage</span>
              <span className="font-caption text-caption text-ink2 tabular-nums">
                {settings.cacheSizeMb} MB stored offline on device
              </span>
            </div>
            <motion.button
              whileTap={settings.cacheSizeMb > 0 || pdfCount > 0 ? { scale: 0.95 } : undefined}
              type="button"
              onClick={onRequestClearCache}
              disabled={settings.cacheSizeMb === 0 && pdfCount === 0}
              className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-red-pale text-ink disabled:opacity-45 hover:opacity-90 transition-opacity cursor-pointer"
            >
              {settings.cacheSizeMb === 0 && pdfCount === 0 ? 'Empty' : 'Clear Data'}
            </motion.button>
          </div>
        </section>
      </main>
    </div>
  );
};
