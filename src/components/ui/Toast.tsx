import { motion } from 'motion/react';

interface ToastProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

export function Toast({ message, actionLabel, onAction }: ToastProps) {
  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="fixed bottom-5 left-5 z-50 flex items-center gap-3 overflow-hidden rounded-lg border border-border bg-surface px-3 py-2 text-[13px] text-fg shadow-[0_8px_24px_rgb(0_0_0/0.16)]"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onAction}
        className="font-medium text-accent-strong transition-colors hover:underline"
      >
        {actionLabel}
      </button>
      {/* Shows how long the undo window lasts; remounted per action via key in App. */}
      <span aria-hidden className="toast-timer absolute inset-x-0 bottom-0 h-px origin-left bg-accent-strong/60" />
    </motion.div>
  );
}
