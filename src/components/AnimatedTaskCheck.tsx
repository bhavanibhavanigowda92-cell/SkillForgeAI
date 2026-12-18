import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface AnimatedTaskCheckProps {
  completed: boolean;
  onToggle: () => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  externalBurstTrigger?: number;
}

const CONFETTI_PARTICLES = [
  { angle: -90, dist: 26, color: '#3B82F6', shape: 'circle', size: 5 },
  { angle: -52, dist: 30, color: '#8B5CF6', shape: 'rect', size: 5 },
  { angle: -18, dist: 24, color: '#10B981', shape: 'circle', size: 4 },
  { angle: 18, dist: 29, color: '#60A5FA', shape: 'rect', size: 5 },
  { angle: 55, dist: 25, color: '#A78BFA', shape: 'circle', size: 4 },
  { angle: 95, dist: 28, color: '#34D399', shape: 'rect', size: 5 },
  { angle: 132, dist: 26, color: '#38BDF8', shape: 'circle', size: 4 },
  { angle: 168, dist: 30, color: '#8B5CF6', shape: 'rect', size: 5 },
  { angle: -155, dist: 25, color: '#10B981', shape: 'circle', size: 4 },
  { angle: -122, dist: 28, color: '#60A5FA', shape: 'rect', size: 5 },
];

export const AnimatedTaskCheck: React.FC<AnimatedTaskCheckProps> = ({
  completed,
  onToggle,
  ariaLabel,
  size = 'md',
  externalBurstTrigger = 0,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [burstKey, setBurstKey] = useState(0);
  const prevCompletedRef = useRef(completed);
  const prevTriggerRef = useRef(externalBurstTrigger);

  useEffect(() => {
    if (!prevCompletedRef.current && completed) {
      setBurstKey((k) => k + 1);
    }
    prevCompletedRef.current = completed;
  }, [completed]);

  useEffect(() => {
    if (externalBurstTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = externalBurstTrigger;
      if (completed) {
        setBurstKey((k) => k + 1);
      }
    }
  }, [externalBurstTrigger, completed]);

  const boxClass = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  const iconClass = size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-pressed={completed}
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 transition-transform active:scale-90 ${boxClass}`}
    >
      {/* Expanding ring pulse + Confetti burst when newly completed */}
      <AnimatePresence>
        {burstKey > 0 && completed && !prefersReducedMotion && (
          <React.Fragment key={burstKey}>
            <motion.span
              initial={{ scale: 0.7, opacity: 0.75 }}
              animate={{ scale: 2.1, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
              aria-hidden="true"
            />
            {CONFETTI_PARTICLES.map((p, idx) => {
              const rad = (p.angle * Math.PI) / 180;
              const targetX = Math.cos(rad) * p.dist;
              const targetY = Math.sin(rad) * p.dist;
              return (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                  animate={{
                    x: targetX,
                    y: targetY,
                    scale: [0.6, 1.15, 0.2],
                    opacity: [1, 1, 0],
                    rotate: idx % 2 === 0 ? 140 : -140,
                  }}
                  transition={{
                    duration: 0.62,
                    delay: idx * 0.012,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    width: p.size,
                    height: p.shape === 'rect' ? p.size * 0.65 : p.size,
                    backgroundColor: p.color,
                    borderRadius: p.shape === 'circle' ? '9999px' : '1.5px',
                  }}
                  className="pointer-events-none absolute z-20"
                  aria-hidden="true"
                />
              );
            })}
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Checkbox Surface */}
      <motion.span
        initial={false}
        animate={{
          scale: completed && !prefersReducedMotion ? [1, 1.18, 1] : 1,
        }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className={`flex items-center justify-center rounded-full border transition-colors duration-200 ${boxClass} ${
          completed
            ? 'bg-emerald-500 border-emerald-400 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.45)]'
            : 'bg-[#080E1E] border-slate-600 hover:border-blue-400 text-transparent'
        }`}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          className={iconClass}
          aria-hidden="true"
        >
          <motion.path
            d="M3.5 8.5L6.5 11.5L12.5 4.5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{
              pathLength: completed ? 1 : 0,
              opacity: completed ? 1 : 0,
            }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.24,
              ease: [0.16, 1, 0.3, 1],
            }}
          />
        </svg>
      </motion.span>
    </button>
  );
};
