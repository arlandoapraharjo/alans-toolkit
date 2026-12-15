import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/utils';

interface RollingNumberProps {
  value: number;
  className?: string;
}

/** Numeric count that slides vertically when its value changes. */
export function RollingNumber({ value, className }: RollingNumberProps) {
  return (
    <span className={cn('relative inline-grid overflow-hidden align-bottom', className)}>
      <span className="sr-only">{value}</span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          aria-hidden
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="tabular-nums"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
