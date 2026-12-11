import React, { useEffect } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onContinue: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onContinue }) => {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <div
      onClick={onContinue}
      className="h-full w-full bg-surface relative overflow-hidden flex flex-col items-center justify-center px-lg cursor-pointer select-none"
    >
      {/* Subtle Frosted Glass Refraction Orbs */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.55, scale: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="pointer-events-none absolute top-24 -right-12 w-56 h-56 rounded-pill bg-orange-pale blur-3xl"
        aria-hidden="true"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 0.5, scale: 1 }}
        transition={{ duration: 0.9, ease: 'easeOut', delay: 0.1 }}
        className="pointer-events-none absolute bottom-24 -left-12 w-56 h-56 rounded-pill bg-blue-pale blur-3xl"
        aria-hidden="true"
      />

      {/* Centered Frosted Glass Refraction Container */}
      <motion.main
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="relative z-10 flex flex-col items-center gap-md bg-card/80 backdrop-blur-xl border border-card ring-1 ring-line rounded-xl px-xl py-xl shadow-sm"
      >
        <motion.div
          initial={{ scale: 0.82, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 22, delay: 0.08 }}
          className="w-20 h-20 rounded-xl bg-night flex items-center justify-center shadow-sm"
        >
          <svg
            viewBox="0 0 48 48"
            className="w-11 h-11"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="RUG geometric prism and integral mark"
          >
            <path d="M24 8L40 36H8L24 8Z" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
            <path
              d="M29 14C25 14 24 19 24 24C24 29 23 34 19 34"
              stroke="#e96e3a"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="24" cy="24" r="2.2" fill="#e96e3a" />
          </svg>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16 }}
          className="flex flex-col items-center gap-xs text-center"
        >
          <h1 className="font-wordmark text-page-title text-ink tracking-tight">RUG</h1>
          <p className="font-meta text-meta text-ink2">Engineering STEM Tutor</p>
        </motion.div>
      </motion.main>
    </div>
  );
};
