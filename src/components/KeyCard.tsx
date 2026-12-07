import { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import { PROVIDER_INFO, type Provider } from '../lib/licensed';

/** Asks for the reader's own API key for a licensed translation (ESV, NIV). */
export function KeyCard({
  provider, translationName, reason, message, onDone,
}: {
  provider: Provider;
  translationName: string;
  reason?: 'missing' | 'rejected' | 'unavailable';
  message?: string;
  onDone?: () => void;
}) {
  const info = PROVIDER_INFO[provider];
  const current = useStore((s) => s.keys[provider]);
  const setKey = useStore((s) => s.setKey);
  const setTranslation = useStore((s) => s.setTranslation);
  const [value, setValue] = useState(current);

  const save = () => {
    setKey(provider, value);
    onDone?.();
  };

  return (
    <motion.div className="keycard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="keycard-eyebrow">Licensed translation</div>
      <h3>Connect the {translationName}</h3>
      <p className="keycard-lede">
        The {translationName} is copyrighted, so it's read through the publisher's own service using a free personal key from{' '}
        <b>{info.label}</b>. The key is saved only on this device.
      </p>
      {reason && reason !== 'missing' && <div className="keycard-err">{message}</div>}
      <ol className="keycard-steps">
        {info.steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
      <form
        className="keycard-row"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          className="keycard-input"
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder="Paste your API key"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label={`${info.label} API key`}
        />
        <button className="btn primary" type="submit" disabled={!value.trim()}>Save key</button>
      </form>
      <div className="keycard-foot">
        <a href={info.signup} target="_blank" rel="noreferrer">Get a free key ↗</a>
        {current && (
          <button className="link-btn" onClick={() => { setKey(provider, ''); setValue(''); }}>Remove saved key</button>
        )}
        {!onDone && <button className="link-btn" onClick={() => setTranslation('BSB')}>Read in BSB instead</button>}
        {onDone && <button className="link-btn" onClick={onDone}>Cancel</button>}
      </div>
      <p className="keycard-terms">{info.terms}</p>
    </motion.div>
  );
}
