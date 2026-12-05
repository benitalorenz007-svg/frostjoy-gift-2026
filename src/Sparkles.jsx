const POS = [
  { l: 8, t: 10 },
  { l: 24, t: 5 },
  { l: 40, t: 13 },
  { l: 57, t: 4 },
  { l: 72, t: 12 },
  { l: 88, t: 7 },
  { l: 14, t: 34 },
  { l: 84, t: 36 },
  { l: 28, t: 86 },
  { l: 62, t: 90 },
  { l: 46, t: 95 },
  { l: 5, t: 62 },
  { l: 93, t: 64 },
  { l: 35, t: 22 },
];

export default function Sparkles({ count = 13, className = '' }) {
  return (
    <span className={`sparkles ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const pos = POS[i % POS.length];
        const glyph = i % 3 === 0 ? '✦' : i % 3 === 1 ? '✧' : '❋';
        return (
          <span
            key={i}
            className={`sparkle s${i % 3}`}
            style={{
              left: `${pos.l}%`,
              top: `${pos.t}%`,
              animationDelay: `${(i % 7) * 0.22 + 0.15}s`,
            }}
          >
            {glyph}
          </span>
        );
      })}
    </span>
  );
}
