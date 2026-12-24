import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { IconClose } from './Icons';

export interface RadialItem {
  id: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  onSelect: () => void;
}

/**
 * A bottom-bar button that holds several destinations. Tapping it dims the screen and fans its
 * buttons out in an arc above it; tapping one goes there, tapping anywhere else folds them back.
 * `side` says which way the arc leans so it stays on screen ("left" leans right, toward the middle).
 */
export function RadialNav({
  label,
  icon,
  items,
  side,
  className = '',
}: {
  label: string;
  icon: ReactNode;
  items: RadialItem[];
  side: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  // Sideways phones have the bar standing on the left or right edge (see usePortSide in App).
  const rail = document.documentElement.dataset.rail as 'left' | 'right' | undefined;
  const btn = useRef<HTMLButtonElement>(null);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const active = items.some((i) => i.active);

  const toggle = () => {
    if (open) return setOpen(false);
    const r = btn.current?.getBoundingClientRect();
    // The fan is centred on the button; on the bottom bar it lifts just enough that the lowest choice
    // and its name stay on screen.
    if (r) setOrigin({ x: r.left + r.width / 2, y: rail ? r.top + r.height / 2 : Math.min(r.top + r.height / 2 - 4, window.innerHeight - 78) });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', () => setOpen(false), { once: true });
    return () => window.removeEventListener('keydown', key);
  }, [open]);

  // An even arc around the button, from just left of straight up round toward the middle of the
  // screen: angles in degrees from the positive x axis (-90 is straight up), 60° apart so the
  // buttons and their names never touch.
  // On a standing bar the same arc is turned to face the text: what fanned up now fans sideways,
  // and what leaned toward the middle of the bar leans toward Read.
  // Four buttons share a wider, steeper arc, so the last stays clear of Read.
  const four = items.length > 3;
  // Five share a longer arc still (worked out so no name touches a neighbour's button on phones
  // from 375 to 430 points wide).
  const five = items.length > 4;
  const base = side === 'left'
    ? (four ? [-100, -73, -47, -20] : [-110, -50, 10])
    : five ? [-84, -104, -128, -153, -178] : four ? [-80, -106, -140, -168] : [-70, -130, 170];
  const angles = rail === 'right' ? base.map((t) => 90 - t) : rail === 'left' ? base.map((t) => 90 + t) : base;
  const R = five ? 220 : four ? 160 : 96;
  const spots = items.map((_, i) => {
    const a = ((angles[i] ?? -90) * Math.PI) / 180;
    const x = Math.cos(a) * R;
    const y = Math.sin(a) * R;
    if (!origin) return { x, y };
    // Keep each button on screen.
    const minX = 46 - origin.x, maxX = window.innerWidth - 46 - origin.x;
    const minY = 36 - origin.y, maxY = window.innerHeight - 56 - origin.y;
    return { x: Math.min(maxX, Math.max(minX, x)), y: Math.min(maxY, Math.max(minY, y)) };
  });

  return (
    <>
      <button
        ref={btn}
        className={`nav-btn nav-group ${className}`}
        aria-current={active ? 'page' : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={toggle}
      >
        {icon}
        {label}
      </button>
      {createPortal(
        <AnimatePresence>
          {open && origin && (
            <motion.div
              className="radial"
              role="menu"
              aria-label={label}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2, delay: 0.05 } }}
              transition={{ duration: 0.22 }}
              onClick={() => setOpen(false)}
            >
              {/* A disc grows from the button behind the choices: the "opening". */}
              <motion.span
                className={`radial-disc ${five ? 'wide' : ''}`}
                style={{ left: origin.x, top: origin.y }}
                initial={{ scale: 0.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.2, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              />
              {items.map((it, i) => (
                <motion.button
                  key={it.id}
                  role="menuitem"
                  className={`radial-item ${it.active ? 'on' : ''}`}
                  style={{ left: origin.x, top: origin.y }}
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 0 }}
                  animate={{ x: spots[i].x, y: spots[i].y, scale: 1, opacity: 1 }}
                  exit={{ x: 0, y: 0, scale: 0.3, opacity: 0, transition: { duration: 0.18 } }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24, delay: 0.04 * i }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    it.onSelect();
                  }}
                >
                  <span className="radial-dot">{it.icon}</span>
                  <span className="radial-label">{it.label}</span>
                </motion.button>
              ))}
              <motion.button
                className="radial-close"
                style={{ left: origin.x, top: origin.y }}
                aria-label={`Close ${label}`}
                initial={{ rotate: -90, scale: 0.6 }}
                animate={{ rotate: 0, scale: 1 }}
                exit={{ rotate: -90, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 380, damping: 26 }}
              >
                <IconClose />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
