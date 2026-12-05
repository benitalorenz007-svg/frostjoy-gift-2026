import { useEffect, useMemo, useRef, useState } from 'react';
import { parseGiftParams } from './params';
import { TRACK_SRC, useJingle } from './audio.js';
import { playVoiceUrl, stopVoice, getLocalVoice } from './voice.js';
import Sparkles from './Sparkles.jsx';
import CreatePage from './CreatePage.jsx';
import NordicGift from './NordicGift.jsx';

function Snow({ count = 36 }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: (i * 97) % 100,
        delay: (i % 12) * 0.7,
        duration: 6 + (i % 5) * 2,
        size: 4 + (i % 4) * 3,
        opacity: 0.45 + (i % 5) * 0.1,
      })),
    [count],
  );
  return (
    <div className="snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          className="flake"
          style={{
            left: `${f.left}%`,
            animationDelay: `-${f.delay}s`,
            animationDuration: `${f.duration}s`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
          }}
        />
      ))}
    </div>
  );
}

const BULB_COLORS = ['#e74c3c', '#f1c40f', '#2ecc71', '#3498db', '#e74c3c', '#f1c40f'];

function StringLights() {
  return (
    <div className="lights" aria-hidden="true">
      <span className="wire" />
      <div className="bulbs">
        {BULB_COLORS.map((color, i) => (
          <span key={i} className="bulb" style={{ background: color, animationDelay: `${i * 0.35}s` }} />
        ))}
      </div>
    </div>
  );
}

function SantaArt() {
  return (
    <svg className="santa" viewBox="0 0 260 230" aria-hidden="true">
      <path d="M62 74 Q84 20 138 32 Q170 40 158 64" fill="#c22a1e" />
      <circle cx="160" cy="62" r="11" fill="#ffffff" />
      <rect x="60" y="66" width="100" height="15" rx="7.5" fill="#ffffff" />
      <circle cx="110" cy="98" r="31" fill="#f2c9a0" />
      <path d="M80 102 Q110 158 140 102 Q136 138 110 146 Q84 138 80 102" fill="#ffffff" />
      <circle cx="100" cy="94" r="4" fill="#361726" />
      <circle cx="122" cy="94" r="4" fill="#361726" />
      <circle cx="111" cy="104" r="6.5" fill="#e8927c" />
      <path d="M100 116 Q111 125 122 116" stroke="#c22a1e" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M72 148 Q110 134 148 148 L156 222 L64 222 Z" fill="#c22a1e" />
      <rect x="66" y="186" width="88" height="17" fill="#361726" />
      <rect x="100" y="186" width="18" height="17" rx="2" fill="#f2c14e" />
      <rect x="146" y="152" width="52" height="15" rx="7.5" fill="#c22a1e" transform="rotate(-14 146 152)" />
      <g className="santa-box">
        <rect x="176" y="130" width="58" height="48" rx="6" fill="#7a1611" stroke="#f2c14e" strokeWidth="3" />
        <rect x="200" y="130" width="10" height="48" fill="#f2c14e" />
        <rect x="176" y="149" width="58" height="10" fill="#f2c14e" />
        <circle cx="197" cy="130" r="8" fill="#f2c14e" />
        <circle cx="213" cy="130" r="8" fill="#f2c14e" />
      </g>
    </svg>
  );
}

function HoldGift({ to, onOpen }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(null);

  const start = () => {
    if (holding) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onOpen();
    }, 1500);
  };
  const cancel = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <button
      type="button"
      className={`gift-btn ${holding ? 'holding' : ''}`}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      aria-label={`Press and hold to open the gift for ${to}`}
    >
      <span className="hold-wrap">
        <svg className="hold-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" />
        </svg>
        <span className="gift" aria-hidden="true">
          <span className="gift-lid">
            <span className="ribbon-v" />
            <span className="bow left" />
            <span className="bow right" />
          </span>
          <span className="gift-body">
            <span className="ribbon-h" />
          </span>
        </span>
      </span>
      <span className="tap-hint">{holding ? 'Hold it…' : 'Press and hold to open'}</span>
    </button>
  );
}

function Cover({ config, onStart }) {
  return (
    <section className="cover">
      <StringLights />
      <SantaArt />
      <p className="kicker">A little something, just for you</p>
      <h1 className="for-name">
        A Christmas gift for <em>{config.to}</em>
      </h1>
      <HoldGift to={config.to} onOpen={onStart} />
      <Snow count={30} />
    </section>
  );
}

function Envelope({ index, text, opened, onOpen }) {
  return (
    <div className={`env ${opened ? 'open' : ''}`} style={{ animationDelay: `${index * 0.15}s` }}>
      <button
        type="button"
        className="env-btn"
        onClick={onOpen}
        disabled={opened}
        aria-label={opened ? `Note ${index + 1} opened` : `Open note ${index + 1}`}
      >
        <span className="env-body">
          <span className="env-seal">✦</span>
        </span>
        <span className="env-flap" />
      </button>
      {opened && <p className="env-note">{text}</p>}
    </div>
  );
}

function EnvelopeScene({ config, onCard }) {
  const notes = [config.q1, config.q2, config.q3];
  const [count, setCount] = useState(1);
  const [opened, setOpened] = useState(0);

  const open = (i) => {
    if (i !== opened) return;
    setOpened(i + 1);
    if (i + 1 < notes.length) setCount(i + 2);
  };

  return (
    <section className="env-scene">
      <StringLights />
      <p className="kicker">Before your card…</p>
      <h2 className="env-title">Three little notes for you</h2>
      <div className="env-row">
        {notes.slice(0, count).map((text, i) => (
          <Envelope key={i} index={i} text={text} opened={i < opened} onOpen={() => open(i)} />
        ))}
      </div>
      {opened === notes.length && (
        <button type="button" className="button-primary env-next" onClick={onCard}>
          Open your card
        </button>
      )}
      <p className="share-note">{`from ${config.from}`}</p>
      <Snow count={40} />
    </section>
  );
}

function useTypewriter(text, speed, start = true, delay = 0) {
  const [n, setN] = useState(start ? 0 : -1);
  useEffect(() => {
    if (!start) {
      setN(-1);
      return undefined;
    }
    setN(0);
    let i = 0;
    let intervalId;
    const timeoutId = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        i += 1;
        setN(i);
        if (i >= text.length) window.clearInterval(intervalId);
      }, speed);
    }, delay);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, [text, speed, start, delay]);
  return n < 0 ? '' : text.slice(0, n);
}

function CardScene({ config, onVoiceState }) {
  const merry = useTypewriter('Merry Christmas', 55, true, 1700);
  const merryDone = merry === 'Merry Christmas';
  const msgText = useTypewriter(config.msg, 22, true, 2700);
  const msgDone = msgText === config.msg;
  const soFull = config.so || '';
  const soText = useTypewriter(soFull, 40, true, 2700 + config.msg.length * 22 + 500);
  const soDone = soText === soFull;
  const voiceSrc = getLocalVoice();
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [voiceErr, setVoiceErr] = useState(false);
  const signDone = config.so ? soDone : msgDone;
  const voiceCbRef = useRef(onVoiceState);
  voiceCbRef.current = onVoiceState;

  useEffect(() => {
    voiceCbRef.current?.(voicePlaying);
  }, [voicePlaying]);

  useEffect(() => () => voiceCbRef.current?.(false), []);

  useEffect(() => () => stopVoice(), []);

  const toggleStrip = () => {
    setVoiceErr(false);
    if (voicePlaying) {
      stopVoice();
      setVoicePlaying(false);
      return;
    }
    const started = playVoiceUrl(voiceSrc, {
      onEnd: () => setVoicePlaying(false),
      onError: () => {
        setVoicePlaying(false);
        setVoiceErr(true);
      },
    });
    setVoicePlaying(!!started);
    if (!started) setVoiceErr(true);
  };

  return (
    <section className="card-stage">
      <StringLights />
      <Sparkles className="stage-sparkles" count={14} />
      <div className={`vintage-card paper-reveal ${config.bg === 'baubles' ? 'bg-baubles' : ''}`}>
        <span className="vc-ornament" aria-hidden="true">
          ✦ ─ ❦ ─ ✦
        </span>
        <div className="card-text">
          <p className="card-kicker fade-in">A Christmas gift for {config.to}</p>
          <h2 className={`card-merry ${merry && !merryDone ? 'typing' : ''}`}>{merry || '\u00A0'}</h2>
          <p className={`card-msg ${merryDone && !msgDone ? 'typing' : ''}`}>{msgText || (merryDone ? '\u00A0' : '')}</p>
          {msgDone &&
            (config.so ? (
              <p className={`card-sign ${!soDone ? 'typing' : ''}`}>{soText || '\u00A0'}</p>
            ) : (
              <p className="card-sign fade-in">— {config.from}</p>
            ))}
          {signDone && voiceSrc && (
            <div className={`voice-strip ${voicePlaying ? 'playing' : ''}`}>
              <button
                type="button"
                className="vs-play"
                aria-label={voicePlaying ? 'Pause voice message' : 'Play voice message'}
                onClick={toggleStrip}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  {voicePlaying ? 'pause' : 'play_arrow'}
                </span>
              </button>
              <div className="vs-body">
                <span className={`vs-label ${voiceErr ? 'err' : ''}`}>
                  {voiceErr
                    ? "Couldn't play — tap again"
                    : voicePlaying
                      ? `Playing ${config.from}’s message…`
                      : `${config.from} kept a message for you`}
                </span>
                <div className="vs-bars" aria-hidden="true">
                  {Array.from({ length: 16 }, (_, i) => (
                    <span key={i} style={{ animationDelay: `${i * 0.07}s` }} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        {config.photo ? (
          <img className="card-photo" src={config.photo} alt={`For ${config.to}`} />
        ) : (
          <span className="card-photo placeholder" aria-hidden="true">
            <span className="material-symbols-outlined">ac_unit</span>
          </span>
        )}
      </div>
      <p className="share-note">Made with love · open it again any time</p>
      <Snow count={44} />
    </section>
  );
}

function GiftView({ config, onBack, watermark }) {
  const [stage, setStage] = useState('journey');
  const [beginJingle] = useJingle(config.music !== 'off' && config.music !== 'custom' && !TRACK_SRC[config.music]);
  const trackRef = useRef(null);

  const duckTrack = (playing) => {
    if (trackRef.current) trackRef.current.volume = playing ? 0.18 : 0.55;
  };

  const beginMusic = () => {
    const src = config.music === 'custom' ? config.track : TRACK_SRC[config.music];
    if (src) {
      if (!trackRef.current) {
        const audio = new Audio(src);
        audio.loop = true;
        audio.volume = 0.55;
        trackRef.current = audio;
      }
      try {
        const p = trackRef.current.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        /* autoplay blocked — silent */
      }
    } else {
      beginJingle();
    }
  };

  useEffect(
    () => () => {
      if (trackRef.current) {
        trackRef.current.pause();
        trackRef.current.src = '';
        trackRef.current = null;
      }
    },
    [],
  );

  const backBtn = onBack && (
    <button type="button" className="back-btn" onClick={onBack}>
      ← Back to edit
    </button>
  );
  const wm = watermark ? <div className="preview-watermark" aria-hidden="true" /> : null;

  if (stage !== 'card') {
    return (
      <>
        {backBtn}
        {wm}
        <NordicGift config={config} onFirstPress={beginMusic} onAllRead={() => setStage('card')} />
      </>
    );
  }

  return (
    <>
      {backBtn}
      {wm}
      <CardScene config={config} onVoiceState={duckTrack} />
    </>
  );
}

export default function App() {
  const gift = useMemo(() => {
    const hasGift = new URLSearchParams(window.location.search).get('to');
    return hasGift ? parseGiftParams(window.location.search) : null;
  }, []);
  const [preview, setPreview] = useState(null);

  if (gift) return <GiftView config={gift} />;
  return (
    <>
      {preview && <GiftView config={preview} onBack={() => setPreview(null)} watermark />}
      <div hidden={!!preview}>
        <CreatePage onPreview={setPreview} />
      </div>
    </>
  );
}
