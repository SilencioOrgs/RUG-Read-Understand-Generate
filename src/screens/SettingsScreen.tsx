import React from 'react';
import { motion } from 'motion/react';
import { AppSettings, CalculatorModel } from '../types';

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
  const cycleCalculatorModel = () => {
    const models: CalculatorModel[] = ['Casio fx-991ES PLUS', 'Canon F-789SGA', 'v2 Preview'];
    const idx = models.indexOf(settings.calculatorModel);
    onUpdateSettings({ calculatorModel: models[(idx + 1) % models.length] });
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
        <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-purple-pale text-ink">
          v1.4
        </span>
      </header>

      {/* Main ScrollView */}
      <main className="relative z-10 flex-1 overflow-y-auto no-scrollbar flex flex-col gap-md px-md pt-md pb-lg">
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

        {/* Library Management */}
        <section className="rug-glass-card border rounded-lg p-md flex flex-col gap-md">
          <h2 className="font-title text-card-title text-ink">Library Management</h2>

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
                {totalExamplesCount} worked examples indexed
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
              <span className="font-body text-body text-ink">Temporary Study Cache</span>
              <span className="font-caption text-caption text-ink2 tabular-nums">
                {settings.cacheSizeMb} MB simulation snapshots
              </span>
            </div>
            <motion.button
              whileTap={settings.cacheSizeMb > 0 ? { scale: 0.95 } : undefined}
              type="button"
              onClick={onRequestClearCache}
              disabled={settings.cacheSizeMb === 0}
              className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-red-pale text-ink disabled:opacity-45 hover:opacity-90 transition-opacity cursor-pointer"
            >
              {settings.cacheSizeMb === 0 ? 'Cleared' : 'Clear Cache'}
            </motion.button>
          </div>
        </section>
      </main>
    </div>
  );
};
