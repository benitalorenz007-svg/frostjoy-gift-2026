import { useEffect, useRef, useState } from 'react';
import { MUSIC_OPTIONS, TRACK_SRC } from './audio.js';

const IMGBB_KEY = '46376ebece8c223eb6b2727a8888314a';
const DRAFT_KEY = 'fj_draft';

function loadDraft() {
  try {
    const d = JSON.parse(window.localStorage.getItem(DRAFT_KEY));
    return d && typeof d === 'object' ? d : null;
  } catch {
    return null;
  }
}

const fmtTime = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const MOODS = {
  Merry: {
    msg: 'Wishing you a Christmas wrapped in warmth, laughter and light. Merry Christmas!',
    notes: [
      'You make the season brighter just by being you.',
      'So grateful this year brought us closer.',
      'Hoping your day is as wonderful as you are.',
    ],
  },
  Grateful: {
    msg: 'Thank you for every kind word and quiet help this year. I see it all, and I appreciate you more than I say.',
    notes: [
      'Thank you for always being there.',
      'You have helped me more than you know.',
      'I hope this year gives back to you tenfold.',
    ],
  },
  Love: {
    msg: 'Being loved by you is the best gift life has given me. Merry Christmas, my love.',
    notes: [
      'You are the best part of every day.',
      'My favorite hello and hardest goodbye.',
      'Here is to another year of us.',
    ],
  },
  Proud: {
    msg: 'Look how far you have come this year — I hope you see yourself the way I see you. So proud of you.',
    notes: [
      'I have watched you grow and it is remarkable.',
      'You carried so much and still shone.',
      'This next year is yours. Go get it.',
    ],
  },
  Funny: {
    msg: 'Merry Christmas to the only person I would share my last cookie with… maybe. Love you lots!',
    notes: [
      'You are the reason I laugh so hard.',
      'Never change — except your gift wrapping skills.',
      'Another year of putting up with me. You deserve a medal.',
    ],
  },
};

function readImage(file, max = 800) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.75));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function uploadPhoto(dataUrl) {
  const form = new FormData();
  form.append('key', IMGBB_KEY);
  form.append('image', dataUrl.split(',')[1]);
  const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body: form });
  const json = await res.json();
  return json?.data?.url ?? '';
}

export default function CreatePage({ onPreview }) {
  const [step, setStep] = useState(1);
  const [to, setTo] = useState(() => loadDraft()?.to || '');
  const [sender, setSender] = useState(() => {
    const d = loadDraft();
    return d?.sender && typeof d.sender === 'object' ? d.sender : { name: '', whatsapp: '' };
  });
  const [activeMood, setActiveMood] = useState(() => loadDraft()?.activeMood || 'Merry');
  const [msg, setMsg] = useState(() => loadDraft()?.msg || MOODS.Merry.msg);
  const [notes, setNotes] = useState(() => {
    const d = loadDraft();
    return Array.isArray(d?.notes) && d.notes.length === 3 ? d.notes : ['', '', ''];
  });
  const [sel, setSel] = useState([null, null, null]);
  const [suggBase, setSuggBase] = useState([0, 0, 0]);
  const [music, setMusic] = useState(() => loadDraft()?.music || 'merry');
  const [bg, setBg] = useState(() => loadDraft()?.bg || 'vintage');
  const [signoff, setSignoff] = useState(() => loadDraft()?.signoff || '');
  const [voiceRec, setVoiceRec] = useState(() => loadDraft()?.voiceRec || '');
  const [recording, setRecording] = useState(false);
  const [recElapsed, setRecElapsed] = useState(0);
  const [recErr, setRecErr] = useState('');
  const [recPlaying, setRecPlaying] = useState(false);
  const [photo, setPhoto] = useState(() => {
    try {
      return localStorage.getItem('fj_photo') || '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stepErr, setStepErr] = useState('');
  const [msgHist, setMsgHist] = useState(() => ({ list: [loadDraft()?.msg || MOODS.Merry.msg], idx: 0 }));
  const lastPushRef = useRef(0);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);
  const [previewId, setPreviewId] = useState(null);
  const [previewTime, setPreviewTime] = useState(0);
  const [previewDur, setPreviewDur] = useState(0);
  const [muted, setMuted] = useState(false);
  const [moreId, setMoreId] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiNote, setAiNote] = useState(false);
  const [customName, setCustomName] = useState(() => loadDraft()?.customName || '');
  const [customUrl, setCustomUrl] = useState(() => loadDraft()?.customUrl || '');
  const [restored, setRestored] = useState(() => {
    const d = loadDraft();
    return !!(d && (d.to || d.msg || d.sender?.name || d.signoff || d.voiceRec || d.customUrl));
  });
  const customObjectRef = useRef('');
  const audioRef = useRef(null);
  const recRef = useRef({ recorder: null, stream: null });
  const recTimerRef = useRef(null);
  const playRecRef = useRef(null);

  const stopPreview = () => {
    setPreviewTime(0);
    setPreviewDur(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setPreviewId(null);
  };

  const togglePreview = (id, e) => {
    e.stopPropagation();
    if (previewId === id) {
      stopPreview();
      return;
    }
    stopPreview();
    const src = id === 'custom' ? customUrl.trim() || customObjectRef.current : TRACK_SRC[id];
    if (!src) return;
    try {
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = 0.7;
      audio.muted = muted;
      audio.addEventListener('timeupdate', () => setPreviewTime(audio.currentTime));
      audio.addEventListener('loadedmetadata', () => {
        setPreviewDur(Number.isFinite(audio.duration) ? audio.duration : 0);
      });
      const p = audio.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
      audioRef.current = audio;
      setPreviewId(id);
    } catch {
      /* preview unavailable — silent */
    }
  };

  const onSeek = (e) => {
    e.stopPropagation();
    const a = audioRef.current;
    if (!a || !previewDur) return;
    a.currentTime = (Number(e.target.value) / 100) * previewDur;
    setPreviewTime(a.currentTime);
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    const next = !muted;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const onCustomFile = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (customObjectRef.current) URL.revokeObjectURL(customObjectRef.current);
    customObjectRef.current = URL.createObjectURL(file);
    setCustomName(file.name);
    setMusic('custom');
    setMoreId(null);
    stopPreview();
  };

  useEffect(() => stopPreview, [step]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({
            to,
            sender,
            activeMood,
            msg,
            notes,
            music,
            bg,
            signoff,
            voiceRec,
            customUrl,
            customName,
          }),
        );
      } catch {
        /* storage unavailable — silent */
      }
    }, 500);
    return () => window.clearTimeout(t);
  }, [to, sender, activeMood, msg, notes, music, bg, signoff, voiceRec, customUrl, customName]);

  const config = {
    to: to.trim() || 'Friend',
    from: sender.name.trim() || 'Someone special',
    msg: msg.trim() || 'Merry Christmas!',
    photo,
    q1: notes[0].trim() || MOODS[activeMood].notes[0],
    q2: notes[1].trim() || MOODS[activeMood].notes[1],
    q3: notes[2].trim() || MOODS[activeMood].notes[2],
    music,
    bg,
    so: signoff.trim(),
    track: customUrl.trim(),
  };

  const applyMood = (mood) => {
    setActiveMood(mood);
    setMsg(MOODS[mood].msg);
    pushMsg(MOODS[mood].msg, true);
    setNotes(['', '', '']);
    setSel([null, null, null]);
  };

  const pushMsg = (value, force = false) => {
    const now = Date.now();
    const coalesce = !force && now - lastPushRef.current < 500;
    lastPushRef.current = now;
    setMsgHist((h) => {
      const base = h.list.slice(0, h.idx + 1);
      if (coalesce) {
        const list = [...base];
        list[list.length - 1] = value;
        return { list, idx: list.length - 1 };
      }
      if (base[base.length - 1] === value) return h;
      const list = [...base, value].slice(-60);
      return { list, idx: list.length - 1 };
    });
  };

  const onMsgChange = (e) => {
    const value = e.target.value;
    setMsg(value);
    pushMsg(value);
  };

  const undoMsg = () => {
    const { list, idx } = msgHist;
    if (idx <= 0) return;
    setMsgHist({ list, idx: idx - 1 });
    setMsg(list[idx - 1]);
  };

  const redoMsg = () => {
    const { list, idx } = msgHist;
    if (idx >= list.length - 1) return;
    setMsgHist({ list, idx: idx + 1 });
    setMsg(list[idx + 1]);
  };

  const goStep2 = () => {
    if (!to.trim() || !sender.name.trim()) {
      setStepErr('Fill in both names to continue.');
      return;
    }
    setStepErr('');
    setStep(2);
  };

  const clearDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    if (customObjectRef.current) {
      try {
        URL.revokeObjectURL(customObjectRef.current);
      } catch {
        /* ignore */
      }
      customObjectRef.current = '';
    }
    setTo('');
    setSender({ name: '', whatsapp: '' });
    setActiveMood('Merry');
    setMsg(MOODS.Merry.msg);
    setMsgHist({ list: [MOODS.Merry.msg], idx: 0 });
    setNotes(['', '', '']);
    setSel([null, null, null]);
    setSuggBase([0, 0, 0]);
    setMusic('merry');
    setBg('vintage');
    setSignoff('');
    setVoiceRec('');
    setRecording(false);
    setRecElapsed(0);
    setRecErr('');
    clearRecTimer();
    setCustomUrl('');
    setCustomName('');
    setAiPrompt('');
    setAiNote(false);
    setStepErr('');
    setRestored(false);
    stopPreview();
    setStep(1);
  };

  const clearRecTimer = () => {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
  };

  const toggleRec = async () => {
    if (recording) {
      clearRecTimer();
      setRecording(false);
      const { recorder } = recRef.current;
      recRef.current = { recorder: null, stream: null };
      try {
        if (recorder && recorder.state !== 'inactive') recorder.stop();
      } catch {
        /* ignore */
      }
      return;
    }
    setRecErr('');
    try {
      if (window.isSecureContext === false) {
        setRecErr('The mic needs https or localhost — open the page securely to record.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setRecErr("This browser can't reach the mic.");
        return;
      }
      if (typeof window.MediaRecorder === 'undefined') {
        setRecErr("This browser can't record.");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(
        (t) => window.MediaRecorder.isTypeSupported && window.MediaRecorder.isTypeSupported(t),
      );
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () => {
        setRecErr('Recorder hit an error — try again.');
        setRecording(false);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!chunks.length) {
          setRecErr('Nothing captured — tap the mic, speak, then tap stop.');
          return;
        }
        try {
          const blob = new Blob(chunks, { type: mime || 'audio/webm' });
          const reader = new FileReader();
          reader.onload = () => setVoiceRec(String(reader.result || ''));
          reader.readAsDataURL(blob);
        } catch {
          setRecErr('Could not save that recording — try again.');
        }
      };
      recorder.start();
      recRef.current = { recorder, stream };
      setRecording(true);
      setRecElapsed(0);
      clearRecTimer();
      let sec = 0;
      recTimerRef.current = window.setInterval(() => {
        sec += 1;
        setRecElapsed(sec);
        if (sec >= 60) {
          clearRecTimer();
          setRecording(false);
          recRef.current = { recorder: null, stream: null };
          try {
            if (recorder.state !== 'inactive') recorder.stop();
          } catch {
            /* ignore */
          }
        }
      }, 1000);
    } catch (err) {
      const name = err && err.name;
      setRecErr(
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? 'Microphone blocked — allow mic access in your browser, then tap again.'
          : name === 'NotReadableError'
            ? 'Mic is busy in another app — close it and try again.'
            : "Recording isn't available in this browser.",
      );
      setRecording(false);
      clearRecTimer();
    }
  };

  const playRec = () => {
    try {
      if (recPlaying && playRecRef.current) {
        playRecRef.current.pause();
        playRecRef.current = null;
        setRecPlaying(false);
        return;
      }
      const a = new Audio(voiceRec);
      playRecRef.current = a;
      a.onended = () => {
        setRecPlaying(false);
        playRecRef.current = null;
      };
      a.onerror = () => {
        setRecPlaying(false);
        playRecRef.current = null;
        setRecErr("Couldn't play that — tap play again.");
      };
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') {
        pr.catch(() => {
          setRecPlaying(false);
          playRecRef.current = null;
          setRecErr("Playback was blocked — tap play again.");
        });
      }
      setRecErr('');
      setRecPlaying(true);
    } catch {
      setRecErr("Couldn't play that — tap play again.");
    }
  };

  const deleteRec = () => {
    if (playRecRef.current) {
      try {
        playRecRef.current.pause();
      } catch {
        /* ignore */
      }
      playRecRef.current = null;
    }
    setRecPlaying(false);
    setVoiceRec('');
    setRecElapsed(0);
    setRecErr('');
  };

  const onAudioFile = (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 3.5 * 1024 * 1024) {
      setRecErr('That file is too big — pick one under 3.5 MB.');
      return;
    }
    const rd = new FileReader();
    rd.onload = () => {
      setVoiceRec(String(rd.result));
      setRecPlaying(false);
      setRecErr('');
    };
    rd.onerror = () => setRecErr("Couldn't read that file — try another.");
    rd.readAsDataURL(f);
  };

  useEffect(
    () => () => {
      clearRecTimer();
      const { recorder, stream } = recRef.current;
      try {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (recorder && recorder.state !== 'inactive') recorder.stop();
      } catch {
        /* ignore */
      }
    },
    [],
  );

  const EXTRA = ['Thinking of you this Christmas.', 'So lucky to know you.', 'You deserve every bit of joy.'];

  const poolFor = (i) => {
    const base = MOODS[activeMood].notes;
    return [base[i], EXTRA[i], base[(i + 1) % base.length], EXTRA[(i + 2) % EXTRA.length], base[(i + 2) % base.length]];
  };

  const shownFor = (i) => {
    const pool = poolFor(i);
    const b = suggBase[i];
    return [0, 1, 2].map((k) => pool[(b + k) % pool.length]);
  };

  const pickNote = (i, text) => {
    const next = [...notes];
    next[i] = text;
    setNotes(next);
    const sNext = [...sel];
    sNext[i] = text;
    setSel(sNext);
  };

  const buildLink = () => {
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set('to', config.to);
    url.searchParams.set('from', config.from);
    url.searchParams.set('msg', config.msg);
    url.searchParams.set('q1', config.q1);
    url.searchParams.set('q2', config.q2);
    url.searchParams.set('q3', config.q3);
    url.searchParams.set('music', config.music);
    url.searchParams.set('bg', config.bg);
    if (config.so) url.searchParams.set('so', config.so);
    if (config.track && /^https?:/.test(config.track)) url.searchParams.set('track', config.track);
    if (config.photo && /^https?:/.test(config.photo)) url.searchParams.set('photo', config.photo);
    return url.toString();
  };

  const onPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const dataUrl = await readImage(file);
      try {
        localStorage.setItem('fj_photo', dataUrl);
      } catch {
        /* quota — keep going */
      }
      let url = '';
      try {
        url = await uploadPhoto(dataUrl);
      } catch {
        url = '';
      }
      setPhoto(url || dataUrl);
      setError(url ? '' : 'Photo saved on this device — the share link will skip it until upload works.');
    } catch {
      setError('Could not read that image — try another one.');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    const link = buildLink();
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      window.prompt('Copy your gift link:', link);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <main className="create">
      <header className="create-top">
        <a className="create-back" href="/" aria-label="Back to templates">
          ✕
        </a>
        <div className="template-id">
          <h1>Christmas Wishes</h1>
          <p>A special note just for you.</p>
        </div>
        <span className="step-chip">Step {step} of 2</span>
      </header>
      <div
        className="step-progress"
        role="progressbar"
        aria-label="Gift creation progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={step === 1 ? 33 : 66}
      >
        <div
          className="step-progress-fill"
          style={{ transform: `scaleX(${step === 1 ? 0.33 : 0.66})` }}
        />
      </div>

      {restored && (
        <div className="draft-banner" role="status">
          <p>Draft restored — your progress was saved</p>
          <button type="button" className="draft-clear" onClick={clearDraft}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 1 2 2 2 2v2" />
              <line x1="10" x2="10" y1="11" y2="17" />
              <line x1="14" x2="14" y1="11" y2="17" />
            </svg>
            Start over
          </button>
        </div>
      )}

      {step === 1 ? (
        <div className="create-body">
          <div className="form-col">
            <h2>Who is this gift for?</h2>
            <p className="muted">Sender and receiver, all in one place. Names stay on this device until you share the link.</p>

            <label className="field">
              <span>Their name</span>
              <input
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  if (stepErr) setStepErr('');
                }}
                placeholder="Benita"
              />
            </label>

            <label className="field">
              <span>Your name <em>(optional)</em></span>
              <input
                value={sender.name}
                onChange={(e) => {
                  setSender({ ...sender, name: e.target.value });
                  if (stepErr) setStepErr('');
                }}
                placeholder="Your name"
                autoComplete="name"
              />
            </label>

            <label className="field">
              <span>WhatsApp number <em>(optional)</em></span>
              <input
                value={sender.whatsapp}
                onChange={(e) => setSender({ ...sender, whatsapp: e.target.value })}
                placeholder="+91 98765 43210"
                inputMode="tel"
              />
              <small>Used for gift-open updates on premium gifts. Never shared.</small>
            </label>

            {stepErr && <p className="error">{stepErr}</p>}

            <div className="actions">
              <button type="button" className="button-primary" onClick={goStep2}>
                Continue to the message
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="create-body two-col">
          <div className="form-col">
            <h2>Write it with a tap</h2>
            <p className="muted">Pick a mood — we'll fill the words. Edit anything you like.</p>

            <div className="field letter-field">
              <span>Their card message</span>
              <div className="letter-tools" role="toolbar" aria-label="Message editing">
                <button
                  type="button"
                  className="tool-btn"
                  aria-label="Undo"
                  disabled={msgHist.idx <= 0}
                  onClick={undoMsg}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 14 4 9l5-5" />
                    <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="tool-btn"
                  aria-label="Redo"
                  disabled={msgHist.idx >= msgHist.list.length - 1}
                  onClick={redoMsg}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m15 14 5-5-5-5" />
                    <path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />
                  </svg>
                </button>
                <span className={`tool-count ${msg.length > 2700 ? 'warn' : ''}`}>
                  {msg.length}/3000
                </span>
              </div>
              <textarea
                className="letter-area"
                value={msg}
                onChange={onMsgChange}
                rows={6}
                maxLength={3000}
                placeholder="Write your letter…"
              />
            </div>

            <div className="field">
              <span>Need a spark?</span>
              <div className="mood-row" role="group" aria-label="Message mood">
                {Object.keys(MOODS).map((mood) => (
                  <button
                    key={mood}
                    type="button"
                    className={`button-pill mood ${activeMood === mood ? 'on' : ''}`}
                    onClick={() => applyMood(mood)}
                  >
                    {mood}
                  </button>
                ))}
              </div>
            </div>

            {[0, 1, 2].map((i) => (
              <div className="field" key={i}>
                <span>Little note {i + 1} <em>(opens in an envelope)</em></span>
                <input
                  value={notes[i]}
                  onChange={(e) => {
                    const next = [...notes];
                    next[i] = e.target.value;
                    setNotes(next);
                  }}
                  maxLength={140}
                  placeholder="Tap a suggestion below"
                />
                <div className="sugg-row" role="group" aria-label={`Suggestions for note ${i + 1}`}>
                  {shownFor(i).map((text, k) => (
                    <button
                      key={k}
                      type="button"
                      className={`sugg-chip ${sel[i] === text ? 'on' : ''}`}
                      onClick={() => pickNote(i, text)}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        auto_awesome
                      </span>
                      {text}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="sugg-chip more"
                    onClick={() => {
                      const next = [...suggBase];
                      next[i] = (next[i] + 1) % poolFor(i).length;
                      setSuggBase(next);
                    }}
                  >
                    ↻ More
                  </button>
                </div>
              </div>
            ))}

            <div className="field">
              <span>Sign-off <em>(optional)</em></span>
              <input
                value={signoff}
                onChange={(e) => setSignoff(e.target.value)}
                maxLength={120}
                placeholder="How should the card end?"
              />
              <div className="sugg-row" role="group" aria-label="Sign-off ideas">
                {['With all my love', 'Always yours', 'Your favourite person', 'Love you lots'].map(
                  (s) => (
                    <button
                      key={s}
                      type="button"
                      className={`sugg-chip ${signoff.startsWith(s) ? 'on' : ''}`}
                      onClick={() => setSignoff(`${s}, ${sender.name.trim() || 'Someone special'}`)}
                    >
                      {s}, {sender.name.trim() || 'You'}
                    </button>
                  ),
                )}
              </div>
              <small>Their card closes with this instead of “— your name”.</small>
            </div>

            <label className="field">
              <span>Their photo <em>(optional)</em></span>
              <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} className="file" />
              <small>{busy ? 'Uploading…' : photo ? 'Photo added ✓ — tap to change' : 'Appears top-right on the card'}</small>
            </label>

            <div className="field">
              <span>Record your voice <em>(optional)</em></span>
              <div className={`rec-card ${recording ? 'live' : ''}`}>
                <button
                  type="button"
                  className={`rec-btn ${recording ? 'on' : ''}`}
                  aria-label={recording ? 'Stop recording' : 'Start recording'}
                  onClick={toggleRec}
                >
                  {recording ? (
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" />
                    </svg>
                  ) : (
                    <svg
                      viewBox="0 0 24 24"
                      width="21"
                      height="21"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <rect x="9" y="2.5" width="6" height="11" rx="3" />
                      <path d="M6.2 11a5.8 5.8 0 0 0 11.6 0" />
                      <line x1="10.3" y1="5.6" x2="13.7" y2="5.6" />
                      <line x1="10.3" y1="8.2" x2="13.7" y2="8.2" />
                      <path d="M12 16.8v3" />
                      <path d="M8.6 20.8h6.8" />
                    </svg>
                  )}
                </button>
                <div className="rec-body">
                  <span className="rec-time">{fmtTime(recElapsed)} / 1:00</span>
                  <div className="rec-track" aria-hidden="true">
                    <div
                      className={`rec-fill ${recording ? 'live' : ''}`}
                      style={{ width: `${Math.min(100, (recElapsed / 60) * 100)}%` }}
                    />
                  </div>
                  <span className="rec-hint">
                    {recErr ||
                      (recPlaying
                        ? 'Playing your recording…'
                        : recording
                          ? 'Recording… auto-stops at 60 seconds'
                          : voiceRec
                            ? 'Saved — preview it or re-record anytime'
                            : 'Tap the mic — up to 60 seconds')}
                  </span>
                </div>
                {voiceRec && !recording && (
                  <>
                    <button
                      type="button"
                      className="tool-btn"
                      aria-label={recPlaying ? 'Pause recording' : 'Play recording'}
                      onClick={playRec}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {recPlaying ? 'pause' : 'play_arrow'}
                      </span>
                    </button>
                    <button type="button" className="tool-btn" aria-label="Delete recording" onClick={deleteRec}>
                      <span className="material-symbols-outlined" aria-hidden="true">delete</span>
                    </button>
                  </>
                )}
              </div>
              {!recording && (
                <label className="rec-upload">
                  <input type="file" accept="audio/*" hidden onChange={onAudioFile} />
                  <span className="material-symbols-outlined" aria-hidden="true">upload</span>
                  {voiceRec ? 'Replace with an audio file' : '…or upload an audio file instead'}
                </label>
              )}
            </div>

            {error && <p className="error">{error}</p>}

            <div className="music-section">
              <span className="music-h2">Music when they open it</span>

              <div className="song-list" role="radiogroup" aria-label="Music">
                {MUSIC_OPTIONS.filter((opt) => opt.id !== 'off').map((opt) => {
                  const on = music === opt.id;
                  const previewing = previewId === opt.id;
                  return (
                    <div
                      key={opt.id}
                      role="radio"
                      aria-checked={on}
                      aria-label={opt.label}
                      tabIndex={0}
                      className={`song-card ${on ? 'on' : ''}`}
                      onClick={() => {
                        setMusic(opt.id);
                        setMoreId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setMusic(opt.id);
                        }
                      }}
                    >
                      <div className="song-top">
                        <span className="song-badge" aria-hidden="true">
                          <span className="material-symbols-outlined">{opt.icon}</span>
                        </span>
                        <span className="song-meta">
                          <span className="song-title">{opt.label}</span>
                          <span className="song-sub">{opt.blurb}</span>
                        </span>
                        <button
                          type="button"
                          className="use-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMusic(opt.id);
                            setMoreId(null);
                          }}
                        >
                          {on ? '✓ Using' : 'Use this'}
                        </button>
                      </div>

                      <div className="song-player" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="pl-btn"
                          aria-label={`${previewing ? 'Pause' : 'Preview'} ${opt.label}`}
                          onClick={(e) => togglePreview(opt.id, e)}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {previewing ? 'pause' : 'play_arrow'}
                          </span>
                        </button>
                        <span className="song-time">
                          {previewing ? `${fmtTime(previewTime)} / ${fmtTime(previewDur)}` : '0:00 / 0:00'}
                        </span>
                        <input
                          type="range"
                          className="song-seek"
                          min={0}
                          max={100}
                          value={previewing && previewDur ? Math.round((previewTime / previewDur) * 100) : 0}
                          aria-label={`Seek ${opt.label}`}
                          onChange={onSeek}
                          onClick={(e) => e.stopPropagation()}
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={muted ? 'Unmute' : 'Mute'}
                          onClick={toggleMute}
                        >
                          <span className="material-symbols-outlined" aria-hidden="true">
                            {muted ? 'volume_off' : 'volume_up'}
                          </span>
                        </button>
                        <span className="more-wrap">
                          <button
                            type="button"
                            className="icon-btn"
                            aria-label={`More options for ${opt.label}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setMoreId(moreId === opt.id ? null : opt.id);
                            }}
                          >
                            <span className="material-symbols-outlined" aria-hidden="true">
                              more_vert
                            </span>
                          </button>
                          {moreId === opt.id && (
                            <span className="more-menu" role="menu">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setMoreId(null);
                                  stopPreview();
                                  setMusic('off');
                                }}
                              >
                                Turn music off
                              </button>
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}

                <div
                  role="radio"
                  aria-checked={music === 'off'}
                  aria-label="Off"
                  tabIndex={0}
                  className={`song-card slim ${music === 'off' ? 'on' : ''}`}
                  onClick={() => {
                    stopPreview();
                    setMusic('off');
                    setMoreId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      stopPreview();
                      setMusic('off');
                    }
                  }}
                >
                  <div className="song-top">
                    <span className="song-badge" aria-hidden="true">
                      <span className="material-symbols-outlined">volume_off</span>
                    </span>
                    <span className="song-meta">
                      <span className="song-title">Off</span>
                      <span className="song-sub">Silence — just the visuals</span>
                    </span>
                    <button
                      type="button"
                      className="use-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        stopPreview();
                        setMusic('off');
                      }}
                    >
                      {music === 'off' ? '✓ Using' : 'Use this'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="music-options">
                <div className="opt-card">
                  <div className="opt-head">
                    <span className="opt-badge" aria-hidden="true">
                      <span className="material-symbols-outlined">auto_awesome</span>
                    </span>
                    <span className="song-meta">
                      <span className="opt-title">Create an AI song</span>
                      <span className="opt-sub">Turn your message into a custom song</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="opt-btn"
                    onClick={() => {
                      setAiOpen((v) => !v);
                      setAiNote(false);
                    }}
                  >
                    {aiOpen ? 'Close' : 'Create song'}
                  </button>
                  {aiOpen && (
                    <div className="opt-form">
                      <input
                        className="opt-input"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        maxLength={200}
                        placeholder="e.g. A cozy song about Benita…"
                      />
                      <button
                        type="button"
                        className="opt-btn"
                        onClick={() => setAiNote(true)}
                        disabled={!aiPrompt.trim()}
                      >
                        Generate
                      </button>
                      {aiNote && (
                        <small className="opt-note">
                          AI studio coming soon — your provider plugs in right here.
                        </small>
                      )}
                    </div>
                  )}
                </div>

                <div className="opt-card">
                  <div className="opt-head">
                    <span className="opt-badge" aria-hidden="true">
                      <span className="material-symbols-outlined">upload</span>
                    </span>
                    <span className="song-meta">
                      <span className="opt-title">Upload your own audio</span>
                      <span className="opt-sub">MP3 or WAV — plays as they open the gift</span>
                    </span>
                  </div>
                  <label className="opt-btn file-btn">
                    {customName ? 'Change file' : 'Choose file'}
                    <input type="file" accept="audio/*" hidden onChange={onCustomFile} />
                  </label>
                  <input
                    className="opt-input"
                    value={customUrl}
                    onChange={(e) => setCustomUrl(e.target.value)}
                    maxLength={2400}
                    placeholder="or paste an audio link"
                  />
                  {customName && (
                    <small className="opt-note">
                      ✓ {customName}
                      {customUrl.trim() ? '' : ' — paste a link so it travels with the gift'}
                    </small>
                  )}
                  {(customName || customUrl.trim()) && (
                    <button
                      type="button"
                      className="opt-btn ghost"
                      onClick={(e) => togglePreview('custom', e)}
                    >
                      <span className="material-symbols-outlined" aria-hidden="true">
                        {previewId === 'custom' ? 'pause' : 'play_arrow'}
                      </span>
                      {previewId === 'custom' ? ' Pause' : ' Preview'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="field">
              <span>Card background</span>
              <div className="mood-row" role="group" aria-label="Card background">
                <button
                  type="button"
                  className={`button-pill mood ${bg === 'vintage' ? 'on' : ''}`}
                  onClick={() => setBg('vintage')}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    image
                  </span>
                  Classic Vintage
                </button>
                <button
                  type="button"
                  className={`button-pill mood ${bg === 'baubles' ? 'on' : ''}`}
                  onClick={() => setBg('baubles')}
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    auto_awesome
                  </span>
                  Golden Baubles
                </button>
              </div>
            </div>

            <div className="actions">
              <button
                type="button"
                className="button-primary"
                onClick={() => {
                  stopPreview();
                  onPreview(config);
                }}
              >
                Preview my gift
              </button>
              <button type="button" className="button-accept" onClick={copyLink} disabled={busy}>
                {copied ? 'Link copied ✓' : 'Copy gift link'}
              </button>
            </div>
            <p className="muted">Send the link on WhatsApp — they open it in any browser, no app needed.</p>
          </div>

          <aside className="preview-col" aria-label="Gift preview">
            <div className={`mini-preview ${bg === 'baubles' ? 'bg-baubles' : ''}`}>
              <img className="card-photo mini-photo-tr" src={photo || undefined} alt="" hidden={!photo} />
              <div className="card-text">
                <p className="card-kicker">A Christmas gift for {config.to}</p>
                <p className="card-merry">Merry Christmas</p>
                <p className="card-msg">{config.msg}</p>
                <p className="card-sign">— {config.from}</p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
