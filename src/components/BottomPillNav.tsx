import React from 'react';
import { motion } from 'motion/react';
import { ScreenId } from '../types';

interface BottomPillNavProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
}

export const BottomPillNav: React.FC<BottomPillNavProps> = ({ activeScreen, onNavigate }) => {
  const items: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
    {
      id: 'hub',
      label: 'Workspace',
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        </svg>
      ),
    },
    {
      id: 'tutor-chat',
      label: 'Chat',
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      ),
    },
    {
      id: 'reviewer',
      label: 'Reviewer',
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h6" />
        </svg>
      ),
    },
    {
      id: 'test-me',
      label: 'Test Me',
      icon: (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      ),
    },
  ];

  return (
    <nav
      aria-label="Main Navigation"
      className="absolute bottom-4 left-4 right-4 z-30 pointer-events-none"
    >
      <div className="pointer-events-auto grid grid-cols-4 gap-xs p-xs bg-card/90 backdrop-blur-xl border border-card ring-1 ring-line rounded-pill shadow-sm">
        {items.map((item) => {
          const active = activeScreen === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative z-0 flex flex-col items-center justify-center gap-xs py-sm rounded-pill transition-colors cursor-pointer ${
                active ? 'text-night-foreground' : 'text-ink2 hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="rug-bottom-nav-pill"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 bg-night rounded-pill z-0"
                />
              )}
              <span className="relative z-10">{item.icon}</span>
              <span className="relative z-10 font-caption text-caption leading-none">{item.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
