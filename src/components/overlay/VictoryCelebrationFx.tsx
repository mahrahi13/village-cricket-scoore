import React, { useMemo } from 'react';
import { motion } from 'motion/react';

interface VictoryCelebrationFxProps {
  primaryColor?: string;
  secondaryColor?: string;
  intensity?: 'full' | 'subtle';
  className?: string;
}

interface ConfettiPiece {
  id: number;
  leftPct: number;
  width: number;
  height: number;
  delay: number;
  duration: number;
  driftX: number;
  rotateStart: number;
  rotateEnd: number;
  colorIndex: number;
  isRibbon: boolean;
}

interface FireworkSpark {
  id: number;
  angleDeg: number;
  distance: number;
  size: number;
  colorIndex: number;
}

interface FireworkBurst {
  id: string;
  xPct: number;
  yPct: number;
  delay: number;
  scale: number;
  sparks: FireworkSpark[];
}

interface EmberParticle {
  id: number;
  leftPct: number;
  size: number;
  delay: number;
  duration: number;
  driftX: number;
}

// Deterministic seeded generator so animations never flicker across re-renders
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * High-resolution compositor-only celebration layer for OBS 1920x1080 transparent broadcasts.
 * Renders stadium fireworks, fluttering team-color confetti, golden embers, and rotating light rays.
 */
export const VictoryCelebrationFx: React.FC<VictoryCelebrationFxProps> = ({
  primaryColor = '#00D9FF',
  secondaryColor = '#FF8A24',
  intensity = 'full',
  className = '',
}) => {
  const isFull = intensity === 'full';
  const palette = useMemo(
    () => ['#F5C451', '#FEF08A', primaryColor, secondaryColor, '#FFFFFF'],
    [primaryColor, secondaryColor]
  );

  const confetti = useMemo<ConfettiPiece[]>(() => {
    const count = isFull ? 44 : 18;
    return Array.from({ length: count }, (_, i) => {
      const r1 = seededRandom(i + 1);
      const r2 = seededRandom(i + 101);
      const r3 = seededRandom(i + 202);
      const r4 = seededRandom(i + 303);
      const r5 = seededRandom(i + 404);
      const isRibbon = i % 3 === 0;
      return {
        id: i,
        leftPct: 3 + r1 * 94,
        width: isRibbon ? 7 : 10 + r2 * 6,
        height: isRibbon ? 22 + r3 * 12 : 8 + r3 * 6,
        delay: isFull ? r2 * 2.4 : r2 * 3.8,
        duration: (isFull ? 3.4 : 4.8) + r4 * 2.2,
        driftX: (r5 - 0.5) * (isFull ? 160 : 90),
        rotateStart: r3 * 180,
        rotateEnd: r3 * 180 + (r5 > 0.5 ? 540 : -540),
        colorIndex: i % 5,
        isRibbon,
      };
    });
  }, [isFull]);

  const bursts = useMemo<FireworkBurst[]>(() => {
    const defs = isFull
      ? [
          { id: 'b-left', xPct: 16, yPct: 24, delay: 0.12, scale: 1.05, count: 14 },
          { id: 'b-right', xPct: 84, yPct: 22, delay: 0.42, scale: 1.1, count: 14 },
          { id: 'b-center', xPct: 50, yPct: 14, delay: 0.78, scale: 1.2, count: 16 },
          { id: 'b-low-l', xPct: 22, yPct: 68, delay: 1.35, scale: 0.85, count: 12 },
          { id: 'b-low-r', xPct: 78, yPct: 66, delay: 1.65, scale: 0.85, count: 12 },
        ]
      : [
          { id: 'b-sub-l', xPct: 14, yPct: 22, delay: 0.3, scale: 0.75, count: 10 },
          { id: 'b-sub-r', xPct: 86, yPct: 24, delay: 1.8, scale: 0.75, count: 10 },
        ];

    return defs.map((def, bi) => ({
      id: def.id,
      xPct: def.xPct,
      yPct: def.yPct,
      delay: def.delay,
      scale: def.scale,
      sparks: Array.from({ length: def.count }, (_, si) => {
        const angleDeg = (360 / def.count) * si;
        const r = seededRandom(bi * 50 + si + 7);
        return {
          id: si,
          angleDeg,
          distance: (88 + r * 52) * def.scale,
          size: si % 2 === 0 ? 10 : 6,
          colorIndex: (si + bi) % 4,
        };
      }),
    }));
  }, [isFull]);

  const embers = useMemo<EmberParticle[]>(() => {
    const count = isFull ? 20 : 10;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      leftPct: 6 + seededRandom(i + 505) * 88,
      size: 4 + seededRandom(i + 606) * 5,
      delay: seededRandom(i + 707) * 3.2,
      duration: 3.4 + seededRandom(i + 808) * 2.0,
      driftX: (seededRandom(i + 909) - 0.5) * 80,
    }));
  }, [isFull]);

  return (
    <div
      data-testid="victory-celebration-fx"
      data-intensity={intensity}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Subtle radial championship spotlight beams behind winner card */}
      <motion.div
        initial={{ opacity: 0, rotate: 0, scale: 0.85 }}
        animate={{
          opacity: isFull ? [0, 0.34, 0.22] : [0, 0.16, 0.1],
          rotate: 360,
          scale: 1,
        }}
        transition={{
          opacity: { duration: 1.4, ease: [0.16, 1, 0.3, 1] },
          scale: { duration: 1.0, ease: [0.16, 1, 0.3, 1] },
          rotate: { duration: 36, repeat: Infinity, ease: 'linear' },
        }}
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, ${palette[0]}40 16deg, transparent 36deg, transparent 60deg, ${primaryColor}33 76deg, transparent 96deg, transparent 120deg, ${palette[0]}38 136deg, transparent 156deg, transparent 180deg, ${secondaryColor}33 196deg, transparent 216deg, transparent 240deg, ${palette[0]}40 256deg, transparent 276deg, transparent 300deg, ${primaryColor}30 316deg, transparent 336deg)`,
          WebkitMaskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 42%, rgba(0,0,0,0) 70%)',
          maskImage: 'radial-gradient(circle, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 42%, rgba(0,0,0,0) 70%)',
        }}
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[1350px] h-[1350px] will-change-transform"
      />

      {/* Fireworks radial bursts */}
      {bursts.map((burst) => (
        <div
          key={burst.id}
          style={{ left: `${burst.xPct}%`, top: `${burst.yPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-1/2"
        >
          {/* Expanding ring wave */}
          <motion.div
            initial={{ scale: 0.2, opacity: 0 }}
            animate={{ scale: [0.2, 2.6], opacity: [0, 0.72, 0] }}
            transition={{
              duration: 1.2,
              delay: burst.delay,
              repeat: Infinity,
              repeatDelay: isFull ? 2.6 : 4.2,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ borderColor: palette[burst.sparks[0]?.colorIndex ?? 0] }}
            className="absolute -left-10 -top-10 w-20 h-20 rounded-full border-2 will-change-transform"
          />

          {/* Radial spark streaks */}
          {burst.sparks.map((spark) => {
            const rad = (spark.angleDeg * Math.PI) / 180;
            const tx = Math.cos(rad) * spark.distance;
            const ty = Math.sin(rad) * spark.distance;
            const color = palette[spark.colorIndex];
            return (
              <motion.span
                key={`${burst.id}-sp-${spark.id}`}
                initial={{ x: 0, y: 0, opacity: 0, scale: 0.2 }}
                animate={{
                  x: [0, tx * 0.78, tx],
                  y: [0, ty * 0.78, ty + 18],
                  opacity: [0, 1, 0],
                  scale: [0.3, 1.35, 0.2],
                }}
                transition={{
                  duration: 1.15,
                  delay: burst.delay,
                  repeat: Infinity,
                  repeatDelay: isFull ? 2.6 : 4.2,
                  ease: [0.16, 1, 0.3, 1],
                }}
                style={{
                  width: `${spark.size}px`,
                  height: `${spark.size}px`,
                  marginLeft: `-${spark.size / 2}px`,
                  marginTop: `-${spark.size / 2}px`,
                  background: color,
                  boxShadow: `0 0 12px ${color}`,
                }}
                className="absolute rounded-full will-change-transform"
              />
            );
          })}
        </div>
      ))}

      {/* Fluttering Confetti Ribbons & Tiles */}
      {confetti.map((piece) => {
        const color = palette[piece.colorIndex];
        return (
          <motion.span
            key={`conf-${piece.id}`}
            initial={{ y: -48, x: 0, opacity: 0, rotate: piece.rotateStart }}
            animate={{
              y: ['0%', '1120px'],
              x: [0, piece.driftX * 0.5, piece.driftX],
              opacity: [0, 0.95, 0.92, 0],
              rotate: piece.rotateEnd,
            }}
            transition={{
              duration: piece.duration,
              delay: piece.delay,
              repeat: Infinity,
              repeatDelay: 0.2,
              ease: 'linear',
            }}
            style={{
              left: `${piece.leftPct}%`,
              top: '-36px',
              width: `${piece.width}px`,
              height: `${piece.height}px`,
              background: color,
              borderRadius: piece.isRibbon ? '3px' : '2px',
              boxShadow: `0 2px 6px rgba(0,0,0,0.35)`,
            }}
            className="absolute will-change-transform"
          />
        );
      })}

      {/* Rising golden stadium embers */}
      {embers.map((em) => (
        <motion.span
          key={`emb-${em.id}`}
          initial={{ y: 0, x: 0, opacity: 0, scale: 0.4 }}
          animate={{
            y: -460,
            x: [0, em.driftX * 0.6, em.driftX],
            opacity: [0, 0.85, 0.55, 0],
            scale: [0.4, 1.25, 0.5],
          }}
          transition={{
            duration: em.duration,
            delay: em.delay,
            repeat: Infinity,
            ease: 'easeOut',
          }}
          style={{
            left: `${em.leftPct}%`,
            bottom: '18px',
            width: `${em.size}px`,
            height: `${em.size}px`,
            background: '#FEF08A',
            boxShadow: '0 0 10px #F5C451',
          }}
          className="absolute rounded-full will-change-transform"
        />
      ))}
    </div>
  );
};
