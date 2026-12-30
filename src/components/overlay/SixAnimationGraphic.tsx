import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const SixAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, bowlingTeam, players, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match, {
    players,
    battingTeam,
    bowlingTeam,
  });

  // PRIME BROADCAST 2.0 semantic SIX color: #FFC857
  const gold = '#FFC857';
  const goldLight = '#FFE8B0';

  return (
    <motion.div
      data-testid="graphic-six-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.78, y: 36 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: -28 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 28px 86px rgba(0,0,0,0.84), 0 0 0 1.5px ${gold}AA`,
        background: `linear-gradient(135deg, #17120A 0%, ${theme.surfaceBg} 58%, rgba(255,200,87,0.24) 100%)`,
      }}
      className={`relative overflow-hidden px-12 py-8 ${theme.shapeClass} flex items-center gap-10 min-w-[780px]`}
    >
      {/* Golden sweep beam */}
      <StingerSweepOverlay color={gold} />

      {/* Stronger golden expanding rings */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.35, opacity: 0.92 }}
        animate={{ scale: 2.75, opacity: 0 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: gold }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.3, opacity: 0.72 }}
        animate={{ scale: 2.15, opacity: 0 }}
        transition={{ duration: 0.9, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: goldLight }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.28, opacity: 0.5 }}
        animate={{ scale: 1.65, opacity: 0 }}
        transition={{ duration: 0.72, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: '#FFFFFF' }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border will-change-transform"
      />

      {/* Strong golden 6 emblem + controlled particle bursts */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.42, y: 20, rotate: 8 }}
          animate={{ scale: [0.42, 1.16, 1], y: 0, rotate: 0 }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: 'linear-gradient(145deg, #FFE8B0 0%, #FFC857 55%, #D98A16 100%)',
            boxShadow: '0 16px 42px rgba(255,200,87,0.52)',
          }}
          className="relative w-36 h-36 rounded-2xl flex items-center justify-center font-display text-[116px] font-black leading-none text-[#0B1220] border border-white/55"
        >
          <span>6</span>
        </motion.div>

        {/* Controlled golden particles */}
        {[
          { x: -26, y: -24, dx: -34, dy: -28, d: 0.06 },
          { x: 64, y: -20, dx: 0, dy: -46, d: 0.1 },
          { x: 132, y: -16, dx: 36, dy: -24, d: 0.14 },
          { x: 138, y: 74, dx: 38, dy: 20, d: 0.18 },
          { x: 108, y: 124, dx: 22, dy: 30, d: 0.22 },
          { x: -22, y: 110, dx: -28, dy: 24, d: 0.24 },
        ].map((p, idx) => (
          <motion.span
            key={`s-pt-${idx}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.2, x: 0, y: 0 }}
            animate={{ opacity: [0, 1, 0], scale: [0.3, 1.35, 0.2], x: p.dx, y: p.dy }}
            transition={{ duration: 0.92, delay: p.d, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: `${p.x}px`, top: `${p.y}px`, backgroundColor: idx % 2 === 0 ? goldLight : gold }}
            className="pointer-events-none absolute w-3 h-3 rounded-full will-change-transform"
          />
        ))}
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2 flex-1 min-w-0">
        <div className="flex items-center gap-3.5">
          {battingTeam && <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="md" />}
          <span
            style={{ background: 'rgba(255,200,87,0.2)', borderColor: 'rgba(255,200,87,0.65)', color: goldLight }}
            className="px-3.5 py-1 rounded border font-display text-sm font-extrabold tracking-[0.2em] uppercase"
          >
            MAXIMUM{battingTeam?.name ? ` · ${battingTeam.name}` : ''}
          </span>
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[80px] font-black leading-[0.92] tracking-tight text-[#F8FAFC]"
        >
          SIX!
        </motion.h2>

        {striker.name && (
          <div className="flex items-center gap-3.5 pt-1 font-mono-tabular flex-wrap">
            <span className="text-2xl font-extrabold text-[#F8FAFC]">{striker.name}</span>
            <span className="px-3 py-0.5 rounded bg-white/10 text-lg font-bold text-[#FFE8B0]">
              {striker.runs}* ({striker.balls})
            </span>
            <span className="text-sm font-semibold text-[#A7B3C8]">
              {striker.sixes} Sixes · SR {striker.strikeRate}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};
