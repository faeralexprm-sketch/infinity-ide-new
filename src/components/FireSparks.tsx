import React, { useMemo } from "react";

export const FireSparks: React.FC<{ count?: number }> = ({ count = 24 }) => {
  const sparks = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        id: i,
        size: 1.5 + ((i * 7) % 10) * 0.22,
        left: ((i * 37) % 96) + 2,
        duration: 4.5 + ((i * 13) % 4),
        delay: ((i * 11) % 6) * 0.9,
        drift: (((i % 5) - 2) * 16),
        rise: 45 + ((i * 17) % 20),
      })),
    [count],
  );

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
      aria-hidden="true"
    >
      {sparks.map((s) => (
        <span
          key={s.id}
          className="absolute rounded-full"
          style={
            {
              left: `${s.left}vw`,
              bottom: "-12px",
              width: `${s.size}px`,
              height: `${s.size}px`,
              background:
                "radial-gradient(circle, rgba(255,225,170,1) 0%, rgba(255,150,40,0.95) 45%, rgba(255,90,10,0.4) 100%)",
              boxShadow: "0 0 6px 1px rgba(255,140,40,0.8)",
              "--rise": `-${s.rise}vh`,
              "--drift": `${s.drift}px`,
              animation: `eternaSpark ${s.duration}s ease-out ${s.delay}s infinite`,
              opacity: 0,
              willChange: "transform, opacity",
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
