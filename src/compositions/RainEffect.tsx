import React from 'react';

export interface RainEffectProps {
  frame: number;
  intensity?: number; // 0.0 s/d 1.0
}

export const RainEffect: React.FC<RainEffectProps> = ({ frame, intensity = 1.0 }) => {
  if (intensity <= 0) return null;

  const numDrops = 45;
  const drops = Array.from({ length: numDrops }, (_, i) => {
    // Posisi deterministik berbasis frame
    const speed = 24 + (i % 12);
    const dropY = ((i * 97 + frame * speed) % 2100) - 100;
    const dropX = (i * 24.5) % 1080;
    const length = 50 + (i % 35);
    const opacity = (0.2 + (i % 5) * 0.12) * intensity;

    return { id: i, x: dropX, y: dropY, length, opacity };
  });

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: 1080,
        height: 1920,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 5,
      }}
    >
      {drops.map((drop) => (
        <div
          key={drop.id}
          style={{
            position: 'absolute',
            left: drop.x,
            top: drop.y,
            width: 2,
            height: drop.length,
            background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(186,230,253,0.8) 100%)',
            opacity: drop.opacity,
            borderRadius: 2,
            transform: 'rotate(-4deg)', // Kemiringan rintik hujan
          }}
        />
      ))}
    </div>
  );
};

