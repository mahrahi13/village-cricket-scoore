import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const FourAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match);
  const accent = theme.isLight ? '#0284C7' : theme.primaryAccent;
  const accentLight = theme.isLight ? '#38BDF8' : '#7CEBFF';

  return (
    <motion.div
      data-testid="graphic-four-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.78, x: -48 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.92, x: 52 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 28px 80px rgba(0,0,0,0.72), 0 0 0 1.5px ${accent}88, inset 0 1px 0 rgba(255,255,255,0.42)`,
        background: theme.isLight
          ? 'linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(224,242,254,0.94) 100%)'
          : 'linear-gradient(135deg, rgba(10,30,58,0.94) 0%, rgba(4,16,32,0.96) 62%, rgba(0,120,168,0.34) 100%)',
      }}
      className="relative overflow-hidden px-12 py-9 rounded-[30px] backdrop-blur-md flex items-center gap-10 min-w-[780px]"
    >
      {/* Top glossy glass bevel reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-30"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Specular diagonal beam sweep */}
      <StingerSweepOverlay color={accent} />

      {/* Expanding dual geometric shockwave rings */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.4, opacity: 0.8 }}
        animate={{ scale: 2.5, opacity: 0 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: accent }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.35, opacity: 0.6 }}
        animate={{ scale: 1.95, opacity: 0 }}
        transition={{ duration: 0.78, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: accentLight }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 will-change-transform"
      />

      {/* Horizontal boundary velocity streaks */}
      {[18, 46, 74].map((topPct, idx) => (
        <motion.div
          key={`f-streak-${topPct}`}
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '260%', opacity: [0, 0.65, 0] }}
          transition={{ duration: 0.72, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
          style={{ top: `${topPct}%`, background: `linear-gradient(90deg, transparent, ${accentLight}, transparent)` }}
          className="pointer-events-none absolute left-0 w-72 h-[2px] will-change-transform"
        />
      ))}

      {/* Glossy 3D Emblem Tile */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.45, rotate: -14 }}
          animate={{ scale: [0.45, 1.14, 1], rotate: 0 }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: `linear-gradient(145deg, ${accentLight} 0%, ${accent} 58%, #0369A1 100%)`,
            boxShadow: `0 14px 36px ${accent}66, inset 0 2px 1px rgba(255,255,255,0.72), inset 0 -4px 8px rgba(0,0,0,0.28)`,
          }}
          className={`relative w-36 h-36 rounded-[24px] flex items-center justify-center font-display text-[104px] font-extrabold leading-none border border-white/50 overflow-hidden ${
            theme.id === 'glass-broadcast' || theme.id === 'arctic-glass' ? 'text-white' : 'text-[#03101F]'
          }`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/50 to-transparent"
          />
          <span className="relative z-10 drop-shadow-sm">4</span>
        </motion.div>
        {/* Geometric diamond sparks */}
        {[
          { x: -24, y: -32, d: 0.08 },
          { x: 118, y: -26, d: 0.14 },
          { x: 124, y: 110, d: 0.2 },
          { x: -18, y: 108, d: 0.24 },
        ].map((sp, i) => (
          <motion.span
            key={`f-sp-${i}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0, rotate: 45 }}
            animate={{ opacity: [0, 1, 0], scale: [0.3, 1.35, 0.4], rotate: 45 }}
            transition={{ duration: 0.72, delay: sp.d, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: `${sp.x}px`, top: `${sp.y}px`, background: accentLight }}
            className="pointer-events-none absolute w-3.5 h-3.5 rounded-[2px] will-change-transform"
          />
        ))}
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2.5 flex-1">
        <div className="flex items-center gap-3.5">
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="md" />
          <div
            style={{
              background: `${accent}24`,
              borderColor: `${accent}66`,
              color: theme.isLight ? '#0369A1' : accentLight,
            }}
            className="px-3.5 py-1 rounded-full border font-display text-base font-extrabold tracking-[0.18em] uppercase"
          >
            BOUNDARY · {battingTeam?.name ?? match.matchNumber}
          </div>
        </div>

        <motion.h2
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.34, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className={`font-display text-[72px] font-extrabold leading-[0.94] tracking-tight ${theme.titleTextClass}`}
        >
          CRACKING FOUR!
        </motion.h2>

        {striker.name && (
          <div className="flex items-center gap-4 pt-1 font-mono-tabular">
            <span
              className={`text-2xl font-extrabold ${
                theme.isLight ? 'text-[#0B1D3A]' : 'text-white'
              }`}
            >
              {striker.name}
            </span>
            <span
              style={{ background: theme.isLight ? '#E0F2FE' : 'rgba(255,255,255,0.12)' }}
              className={`px-3 py-1 rounded-lg text-lg font-bold ${
                theme.isLight ? 'text-[#0369A1]' : accentLight
              }`}
            >
              {striker.runs}* ({striker.balls})
            </span>
            <span className={`text-base font-semibold ${theme.mutedTextClass}`}>
              {striker.fours} Fours · SR {striker.strikeRate}
            </span>
          </div>
        )}
      </div>

      {/* Animated draining duration accent bar */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 3.5, ease: 'linear' }}
        style={{
          transformOrigin: 'left center',
          background: `linear-gradient(90deg, ${accentLight}, ${accent})`,
        }}
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[5px]"
      />
    </motion.div>
  );
};
