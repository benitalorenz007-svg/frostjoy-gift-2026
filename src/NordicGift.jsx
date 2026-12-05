import { useEffect, useRef, useState } from 'react';
import Sparkles from './Sparkles.jsx';

const CHAPTERS = [
  { roman: 'I', chapter: 'Chapter One • Appreciation', headline: 'A Quiet Thank You', closing: 'With sincere gratitude' },
  { roman: 'II', chapter: 'Chapter Two • Holiday Wish', headline: 'Peace, Warmth & Wonder', closing: "Warmest season's greetings" },
  { roman: 'III', chapter: 'Chapter Three • Your Gift', headline: 'Your Christmas Surprise', closing: 'Merry Christmas' },
];

const CONFETTI_COLORS = ['#f3e5ab', '#d4af37', '#ffffff', '#f9b4b8', '#fde68a'];

function DeckSnow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <span
          key={i}
          className="flake"
          style={{
            left: `${(i * 97) % 100}%`,
            animationDelay: `-${(i % 12) * 0.7}s`,
            animationDuration: `${6 + (i % 5) * 2}s`,
            width: 4 + (i % 4) * 3,
            height: 4 + (i % 4) * 3,
            opacity: 0.45 + (i % 5) * 0.1,
          }}
        />
      ))}
    </div>
  );
}

export default function NordicGift({ config, onFirstPress, onAllRead }) {
  const [hold, setHold] = useState(0);
  const [unboxed, setUnboxed] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [active, setActive] = useState(-1);
  const [opened, setOpened] = useState([]);
  const [burst, setBurst] = useState(false);
  const [finalHold, setFinalHold] = useState(0);
  const modeRef = useRef('idle');
  const timerRef = useRef(null);
  const revealRef = useRef(null);
  const finalRef = useRef({ mode: 'idle', timer: null, p: 0 });
  const pRef = useRef(0);
  const pressedRef = useRef(false);

  const letters = CHAPTERS.map((c, i) => ({ ...c, body: [config.q1, config.q2, config.q3][i] }));

  const clearTimer = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const start = () => {
    if (unboxed || modeRef.current === 'charge') return;
    clearTimer();
    modeRef.current = 'charge';
    if (!pressedRef.current) {
      pressedRef.current = true;
      onFirstPress?.();
    }
    timerRef.current = window.setInterval(() => {
      pRef.current = Math.min(100, pRef.current + 2);
      setHold(pRef.current);
      if (pRef.current >= 100) {
        clearTimer();
        modeRef.current = 'idle';
        setUnboxed(true);
        setBurst(true);
        navigator.vibrate?.([35, 25, 75]);
        revealRef.current = window.setTimeout(() => setRevealed(true), 700);
      }
    }, 60);
  };

  const stop = () => {
    if (modeRef.current !== 'charge') return;
    clearTimer();
    modeRef.current = 'decay';
    timerRef.current = window.setInterval(() => {
      pRef.current = Math.max(0, pRef.current - 4);
      setHold(pRef.current);
      if (pRef.current <= 0) {
        clearTimer();
        modeRef.current = 'idle';
      }
    }, 60);
  };

  const clearFinal = () => {
    if (finalRef.current.timer) {
      window.clearInterval(finalRef.current.timer);
      finalRef.current.timer = null;
    }
  };

  const startFinal = () => {
    const st = finalRef.current;
    if (st.mode === 'charge') return;
    clearFinal();
    st.mode = 'charge';
    st.timer = window.setInterval(() => {
      st.p = Math.min(100, st.p + 2);
      setFinalHold(st.p);
      if (st.p >= 100) {
        clearFinal();
        st.mode = 'done';
        navigator.vibrate?.([30, 40, 60]);
        onAllRead();
      }
    }, 60);
  };

  const stopFinal = () => {
    const st = finalRef.current;
    if (st.mode !== 'charge') return;
    clearFinal();
    st.mode = 'decay';
    st.timer = window.setInterval(() => {
      st.p = Math.max(0, st.p - 4);
      setFinalHold(st.p);
      if (st.p <= 0) {
        clearFinal();
        st.mode = 'idle';
      }
    }, 60);
  };

  useEffect(
    () => () => {
      clearTimer();
      clearFinal();
      window.clearTimeout(revealRef.current);
    },
    [],
  );

  const openCard = (i) => {
    setActive(i);
    if (!opened.includes(i)) setOpened([...opened, i]);
  };

  const circumference = 2 * Math.PI * 44;

  return (
    <div className="nordic">
      <div className="nordic-glow" aria-hidden="true" />
      <div className="nordic-motes" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 21) % 100}%`,
              top: `${(i * 19) % 100}%`,
              animationDuration: `${5 + (i % 4)}s`,
              animationDelay: `${i * 0.3}s`,
              width: (i % 2) + 2,
              height: (i % 2) + 2,
            }}
          />
        ))}
      </div>

      {revealed && <DeckSnow />}

      {burst && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${8 + ((i * 37) % 84)}%`,
                background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 7) * 0.05}s`,
                ['--tx']: `${(i % 2 ? 1 : -1) * (30 + ((i * 17) % 140))}px`,
              }}
            />
          ))}
        </div>
      )}

      <header className="nordic-header">
        <p className="nordic-brand">NOËL COLLECTION • 2026</p>
        <h1 className="nordic-title">
          A Gift for <em>{config.to}</em>
        </h1>
        <p className="nordic-curated">
          <span />
          Curated by {config.from}
          <span />
        </p>
      </header>

      <main className="nordic-stage">
        {!revealed ? (
          <div className={`nordic-sealed ${unboxed ? 'popping' : ''}`}>
            <div className={`giftbox ${hold > 0 ? 'holding' : ''}`}>
              <span className="gb-ribbon-v" style={{ transform: `scaleY(${1 + hold * 0.002})` }} />
              <span className="gb-ribbon-h" style={{ transform: `scaleX(${1 + hold * 0.002})` }} />
              <svg className="gb-hat" viewBox="0 0 100 80" aria-hidden="true">
                <path
                  d="M14 58 C18 30 46 8 82 13 C72 24 60 42 56 60 Z"
                  fill="#cf3333"
                  stroke="#8e1a14"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M8 54 C22 64 46 68 62 58 L58 70 C42 78 18 74 4 64 Z"
                  fill="#fff7ee"
                  stroke="#e8dcc8"
                  strokeWidth="1.5"
                />
                <circle cx="86" cy="12" r="9" fill="#fff7ee" stroke="#e8dcc8" strokeWidth="1.5" />
              </svg>
              <button
                type="button"
                className="seal"
                onPointerDown={start}
                onPointerUp={stop}
                onPointerLeave={stop}
                onPointerCancel={stop}
                aria-label="Press and hold the seal to unwrap"
              >
                <svg className="seal-ring" viewBox="0 0 100 100" aria-hidden="true">
                  <circle cx="50" cy="50" r="44" className="seal-ring-bg" />
                  <circle
                    cx="50"
                    cy="50"
                    r="44"
                    className="seal-ring-fill"
                    style={{ strokeDasharray: circumference, strokeDashoffset: circumference - (hold / 100) * circumference }}
                  />
                </svg>
                <span className="seal-face">
                  <b>{hold > 0 ? `${hold}%` : '✦'}</b>
                  <small>{hold > 0 ? 'Unsealing' : 'Hold'}</small>
                </span>
              </button>
            </div>
            <p className="nordic-caption">{hold > 0 ? `Breaking Seal • ${hold}%` : 'Press & Hold Seal to Unwrap'}</p>
            <p className="nordic-sub">{`Contains 3 personal notes for ${config.to}`}</p>
          </div>
        ) : (
          <div className="nordic-unboxed">
            <p className="nordic-status">
              {opened.length < letters.length
                ? `Select a Card to Read (${opened.length} of ${letters.length})`
                : '✦ All Three Notes Opened ✦'}
            </p>
            <div className="deck">
              {letters.map((letter, i) => {
                const isOpened = opened.includes(i);
                return (
                  <button
                    key={letter.roman}
                    type="button"
                    className={`gcard c${i} ${isOpened ? 'is-open' : ''}`}
                    onClick={() => openCard(i)}
                    aria-label={`Open letter ${letter.roman}`}
                  >
                    <span className="gcard-frame" aria-hidden="true" />
                    <span className="gcard-top">
                      <b className="gcard-roman">{letter.roman}</b>
                      <span className={`gcard-status ${isOpened ? 'read' : ''}`}>{isOpened ? 'Read ✓' : 'Sealed'}</span>
                    </span>
                    <span className="gcard-chapter">{letter.chapter}</span>
                    <span className="gcard-headline">{letter.headline}</span>
                    <span className="gcard-prompt">Open letter →</span>
                  </button>
                );
              })}
            </div>
            {opened.length === letters.length && (
              <button
                type="button"
                className="final-hold"
                onPointerDown={startFinal}
                onPointerUp={stopFinal}
                onPointerLeave={stopFinal}
                onPointerCancel={stopFinal}
                aria-label="Press and hold to open your card"
              >
                <span className="final-hold-ring">
                  <svg className="seal-ring" viewBox="0 0 100 100" aria-hidden="true">
                    <circle cx="50" cy="50" r="44" className="seal-ring-bg" />
                    <circle
                      cx="50"
                      cy="50"
                      r="44"
                      className="seal-ring-fill"
                      style={{
                        strokeDasharray: circumference,
                        strokeDashoffset: circumference - (finalHold / 100) * circumference,
                      }}
                    />
                  </svg>
                  <span className="final-hold-face">{finalHold > 0 ? `${finalHold}%` : '✦'}</span>
                </span>
                <span className="final-hold-label">
                  {finalHold > 0 ? 'Opening your card…' : 'Hold to open your card'}
                </span>
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="nordic-footer">Sent with care • Christmas Gifting</footer>

      {active >= 0 && (
        <div className="letter-overlay nordic-overlay" onClick={() => setActive(-1)}>
          <div className="letter-modal nordic-sheet" onClick={(e) => e.stopPropagation()}>
            <span className="sheet-frame" aria-hidden="true" />
            <span className="sheet-corner sc-tl" aria-hidden="true" />
            <span className="sheet-corner sc-tr" aria-hidden="true" />
            <span className="sheet-corner sc-bl" aria-hidden="true" />
            <span className="sheet-corner sc-br" aria-hidden="true" />
            <Sparkles className="sheet-sparkles" count={12} />
            <p className="sheet-chapter">{letters[active].chapter}</p>
            <span className="sheet-ornament" aria-hidden="true">
              ✦ ─ ❧ ─ ✦
            </span>
            <h2 className="sheet-headline">{letters[active].headline}</h2>
            <p className="sheet-body">{letters[active].body}</p>
            <span className="sheet-watermark" aria-hidden="true">
              ✦
            </span>
            <p className="sheet-closing">{letters[active].closing}</p>
            <button type="button" className="nordic-close" onClick={() => setActive(-1)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
