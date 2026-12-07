import { useRef } from 'react';
import { useMap } from './state';

const yearLabel = (y: number) => (y < 0 ? `${Math.round(-y)} BC` : `AD ${Math.round(y)}`);

/**
 * The border timeline: one stop per political map, evenly spaced. Dragging between stops blends the
 * two maps; letting go settles on the nearest one.
 */
export function BorderTimeline({ onSettle, onClose }: { onSettle: (index: number) => void; onClose: () => void }) {
  const snapshots = useMap((s) => s.snapshots);
  const pos = useMap((s) => s.pos);
  const setPos = useMap((s) => s.setPos);
  const glideTo = useMap((s) => s.glideTo);
  const tribes = useMap((s) => s.tribes);
  const setTribes = useMap((s) => s.setTribes);
  const track = useRef<HTMLDivElement>(null);
  const n = snapshots.length;
  if (!n) return null;

  const lo = Math.max(0, Math.min(n - 1, Math.floor(pos))), hi = Math.min(n - 1, lo + 1);
  const f = pos - lo;
  const year = snapshots[lo].year + (snapshots[hi].year - snapshots[lo].year) * f;
  const near = snapshots[Math.max(0, Math.min(n - 1, Math.round(pos)))];

  const fromPointer = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, ((clientX - r.left) / r.width) * (n - 1)));
  };
  const settle = (p: number) => {
    const i = Math.round(p);
    glideTo(i);
    onSettle(i);
  };

  return (
    <div className="btl glass" role="group" aria-label="Political map timeline">
      <div className="btl-head">
        <span className="btl-year">c. {yearLabel(year)}</span>
        <span className="btl-title">{near.title}</span>
        <label className="btl-check" title="Show the tribal allotments of Joshua 13–19">
          <input type="checkbox" checked={tribes} onChange={(e) => setTribes(e.target.checked)} />
          Tribes of Israel
        </label>
        <button className="btl-x" onClick={onClose} aria-label="Hide borders">×</button>
      </div>
      <div
        className="btl-track"
        ref={track}
        role="slider"
        tabIndex={0}
        aria-valuemin={0}
        aria-valuemax={n - 1}
        aria-valuenow={Math.round(pos)}
        aria-valuetext={`${near.label}: ${near.title}`}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          setPos(fromPointer(e.clientX));
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) setPos(fromPointer(e.clientX));
        }}
        onPointerUp={(e) => settle(fromPointer(e.clientX))}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') settle(Math.min(n - 1, Math.round(pos) + 1));
          if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') settle(Math.max(0, Math.round(pos) - 1));
        }}
      >
        <div className="btl-rail" />
        <div className="btl-fill" style={{ width: `${(pos / (n - 1)) * 100}%` }} />
        {snapshots.map((s, i) => (
          <span key={s.id} className={`btl-tick${Math.round(pos) === i ? ' on' : ''}`} style={{ left: `${(i / (n - 1)) * 100}%` }}>
            <i />
            <b>{yearLabel(s.year)}</b>
          </span>
        ))}
        <div className="btl-thumb" style={{ left: `${(pos / (n - 1)) * 100}%` }} />
      </div>
    </div>
  );
}
