import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { formatRef } from '../lib/refs';
import { Excerpt } from './Excerpt';

/**
 * A scripture citation. Clicking it opens a small popover with the passage itself and a button to
 * open the whole chapter in the reader, instead of leaving the current view.
 */
export function VerseRef({ refStr, className = 'ref' }: { refStr: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`verse-ref ${className}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
      >
        {formatRef(refStr)}
      </button>
      {createPortal(
        <AnimatePresence>{open && <VersePop key={refStr} refStr={refStr} anchor={btn.current} onClose={() => setOpen(false)} />}</AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function VersePop({ refStr, anchor, onClose }: { refStr: string; anchor: HTMLElement | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; below: boolean } | null>(null);

  useLayoutEffect(() => {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const W = Math.min(360, window.innerWidth - 24);
    const left = Math.max(12, Math.min(r.left + r.width / 2 - W / 2, window.innerWidth - W - 12));
    const below = window.innerHeight - r.bottom > 260 || r.top < 260;
    setPos(below ? { left, top: r.bottom + 8, below } : { left, bottom: window.innerHeight - r.top + 8, below });
  }, [anchor]);

  // Close on a click elsewhere, Escape, or when the page under it scrolls or resizes.
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const scroll = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', scroll, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', scroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [anchor, onClose]);

  if (!pos) return null;
  return (
    <motion.div
      ref={box}
      className="verse-pop"
      role="dialog"
      aria-label={formatRef(refStr)}
      style={{ left: pos.left, top: pos.top, bottom: pos.bottom }}
      initial={{ opacity: 0, y: pos.below ? -6 : 6, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
    >
      <Excerpt refStr={refStr} max={8} jumpLabel="Read the full chapter" onJump={onClose} />
    </motion.div>
  );
}
