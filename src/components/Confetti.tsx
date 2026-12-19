import { useMemo } from 'react';

interface ConfettiProps {
  active: boolean;
  seedKey: string;
}

const COLORS = [
  '#10b981',
  '#38bdf8',
  '#f59e0b',
  '#fb7185',
  '#a855f7',
  '#facc15',
  '#22d3ee',
];

/** Pure CSS confetti burst shown when winning a round. */
export function Confetti({ active, seedKey }: ConfettiProps) {
  const pieces = useMemo(() => {
    if (!active) return [];
    let hash = 0;
    for (let i = 0; i < seedKey.length; i += 1) {
      hash = (hash * 31 + seedKey.charCodeAt(i)) | 0;
    }
    const rand = (n: number) => {
      const x = Math.sin(hash + n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };

    return Array.from({ length: 42 }, (_, idx) => ({
      id: idx,
      left: `${Math.round(rand(idx * 3 + 1) * 96 + 2)}%`,
      delay: `${(rand(idx * 3 + 2) * 0.45).toFixed(2)}s`,
      duration: `${(1.8 + rand(idx * 3 + 3) * 1.4).toFixed(2)}s`,
      color: COLORS[idx % COLORS.length]!,
      rotate: `${Math.round(rand(idx * 5) * 360)}deg`,
      size: `${Math.round(7 + rand(idx * 7) * 6)}px`,
    }));
  }, [active, seedKey]);

  if (!active) return null;

  return (
    <div className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{
            left: p.left,
            width: p.size,
            height: `calc(${p.size} * 0.6)`,
            backgroundColor: p.color,
            animationDelay: p.delay,
            animationDuration: p.duration,
            transform: `rotate(${p.rotate})`,
          }}
        />
      ))}
    </div>
  );
}
