let audio = null;

export function stopVoice() {
  if (audio) {
    try {
      audio.pause();
      audio.src = '';
    } catch {
      /* ignore */
    }
    audio = null;
  }
}

export function playVoiceUrl(url, { onEnd, onError } = {}) {
  stopVoice();
  if (typeof window === 'undefined' || !url) return false;
  try {
    audio = new Audio(url);
    audio.volume = 1;
    audio.onended = () => {
      audio = null;
      onEnd?.();
    };
    audio.onerror = () => {
      audio = null;
      (onError || onEnd)?.();
    };
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        audio = null;
        (onError || onEnd)?.();
      });
    }
    return true;
  } catch {
    (onError || onEnd)?.();
    return false;
  }
}

export function getLocalVoice() {
  try {
    const d = JSON.parse(window.localStorage.getItem('fj_draft'));
    return (d && typeof d.voiceRec === 'string' && d.voiceRec) || '';
  } catch {
    return '';
  }
}
