import { useEffect, useRef } from 'react';

export const MUSIC_OPTIONS = [
  {
    id: 'merry',
    icon: 'featured_seasonal_and_gifts',
    label: 'We Wish You a Merry Christmas',
    blurb: 'Classic carol with lyrics — joyful and bright',
    src: '/music/merry-christmas.mp3',
  },
  {
    id: 'velvet',
    icon: 'bookmark',
    label: 'Velvet Ribbon Morning',
    blurb: 'Soft, cozy festive instrumental',
    src: '/music/velvet-ribbon.mp3',
  },
  {
    id: 'bells',
    icon: 'notifications',
    label: 'Jingle bells',
    blurb: 'The classic Jingle Bells tune — festive and bright',
    src: '/music/jingle-bells.mp3',
  },
  {
    id: 'off',
    icon: 'volume_off',
    label: 'Off',
    blurb: 'Silence — just the visuals',
    src: '',
  },
];

export const TRACK_SRC = Object.fromEntries(
  MUSIC_OPTIONS.filter((t) => t.src).map((t) => [t.id, t.src]),
);

export function useJingle(enabled) {
  const ctxRef = useRef(null);
  const timerRef = useRef(null);

  const stop = () => {
    window.clearInterval(timerRef.current);
    timerRef.current = null;
    try {
      ctxRef.current?.close();
    } catch {
      /* noop */
    }
    ctxRef.current = null;
  };

  const start = () => {
    if (!enabled || ctxRef.current) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      ctxRef.current = ctx;

      const MEL = [
        659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659, 0, 0, 0,
        698, 698, 698, 698, 659, 659, 659, 659, 587, 587, 659, 587, 0, 0, 784, 0,
      ];
      const BEAT = 0.3;
      const schedule = (t0) => {
        MEL.forEach((f, i) => {
          if (!f) return;
          const t = t0 + i * BEAT;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'triangle';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(0.5, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          o.connect(g);
          g.connect(master);
          o.start(t);
          o.stop(t + 0.3);
        });
      };
      schedule(ctx.currentTime + 0.1);
      timerRef.current = window.setInterval(
        () => schedule(ctxRef.current.currentTime + 0.05),
        MEL.length * BEAT * 1000,
      );
    } catch {
      /* audio unavailable — stay silent */
    }
  };

  useEffect(() => stop, []);

  return [start, stop];
}
