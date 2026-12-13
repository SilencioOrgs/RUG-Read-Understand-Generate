import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-green-pale text-ink">
        Installed Offline
      </span>
    );
  }

  if (isInstallable) {
    return (
      <motion.button
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={install}
        className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-night text-night-foreground hover:bg-night2 transition-colors cursor-pointer"
      >
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>Install App</span>
      </motion.button>
    );
  }

  if (isIOS) {
    return (
      <>
        <motion.button
          whileTap={{ scale: 0.95 }}
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="h-[34px] px-3.5 text-caption font-semibold rounded-pill inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 bg-card text-ink border border-edge hover:bg-surface transition-colors cursor-pointer"
        >
          Install on iOS
        </motion.button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-ink/40 backdrop-blur-sm flex items-center justify-center p-md"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-sm rug-glass-card border rounded-xl p-lg flex flex-col gap-sm"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="font-title text-card-title text-ink">Install on iPhone / iPad</h3>
              <p className="font-body text-body text-ink2">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> for full offline access.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-xs w-full h-10 rounded-pill bg-night text-night-foreground text-meta font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <span className="h-6 px-2.5 text-[11px] font-semibold rounded-pill inline-flex items-center whitespace-nowrap shrink-0 bg-surface border border-edge text-ink2">
      Offline Ready
    </span>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-pill bg-night text-night-foreground px-3.5 py-1.5 text-caption font-semibold shadow-lg border border-white/15"
    >
      <span className="h-2 w-2 rounded-pill bg-orange animate-pulse" aria-hidden="true" />
      <span>Offline Mode — Local Storage &amp; AI Active</span>
    </div>
  );
};
