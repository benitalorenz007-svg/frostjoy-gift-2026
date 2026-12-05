export function parseGiftParams(search) {
  const params = new URLSearchParams(search ?? '');
  const CAPS = { msg: 3000, q1: 400, q2: 400, q3: 400, so: 120, to: 80, from: 80, photo: 2400, track: 2400, music: 20, bg: 20 };
  const get = (key, fallback) => {
    const value = params.get(key)?.trim();
    if (!value) return fallback;
    return value.slice(0, CAPS[key] ?? 200);
  };
  return {
    to: get('to', 'Friend'),
    from: get('from', 'Someone special'),
    msg: get('msg', 'Wishing you a Christmas wrapped in warmth, laughter and light. Merry Christmas!'),
    photo: get('photo', ''),
    q1: get('q1', 'You make every day brighter just by being you.'),
    q2: get('q2', 'Thank you for always being there.'),
    q3: get('q3', 'Merry Christmas, from my heart.'),
    music: get('music', 'merry'),
    bg: get('bg', 'vintage'),
    so: get('so', ''),
    track: get('track', ''),
  };
}
