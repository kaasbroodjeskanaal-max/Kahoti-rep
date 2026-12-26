import React, { useMemo } from "react";

interface Snowflake {
  id: number;
  left: number; // percentage
  size: number; // px
  duration: number; // seconds
  delay: number; // seconds
  opacity: number;
  char: string;
  swayDuration: number;
}

const SNOW_CHARS = ["❄", "❅", "❆", "•", "✦"];

export default function SnowEffect({ count = 30 }: { count?: number }) {
  const flakes: Snowflake[] = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      size: Math.floor(Math.random() * 14) + 10,
      duration: Math.random() * 7 + 6, // 6 to 13s
      delay: -(Math.random() * 10), // start at random progress
      opacity: Math.random() * 0.6 + 0.25,
      char: SNOW_CHARS[Math.floor(Math.random() * SNOW_CHARS.length)],
      swayDuration: Math.random() * 3 + 2,
    }));
  }, [count]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-30 overflow-hidden select-none"
    >
      <style>{`
        @keyframes snowfall {
          0% {
            transform: translate3d(0, -20px, 0) rotate(0deg);
          }
          25% {
            transform: translate3d(14px, 26dvh, 0) rotate(90deg);
          }
          50% {
            transform: translate3d(0, 52dvh, 0) rotate(180deg);
          }
          75% {
            transform: translate3d(-14px, 78dvh, 0) rotate(270deg);
          }
          100% {
            transform: translate3d(0, 105dvh, 0) rotate(360deg);
          }
        }
        .snowflake-particle {
          -webkit-backface-visibility: hidden;
          backface-visibility: hidden;
        }
        @media (prefers-reduced-motion: reduce) {
          .snowflake-particle {
            animation: none !important;
            opacity: 0.15 !important;
          }
        }
      `}</style>
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake-particle absolute text-white"
          style={{
            left: `${f.left}%`,
            top: "-25px",
            fontSize: `${f.size}px`,
            opacity: f.opacity,
            animation: `snowfall ${f.duration}s linear infinite`,
            animationDelay: `${f.delay}s`,
          }}
        >
          {f.char}
        </span>
      ))}
    </div>
  );
}
