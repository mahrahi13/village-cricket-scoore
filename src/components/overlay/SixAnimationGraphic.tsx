import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const SixAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match);

  const badgeBg =
    theme.id === 'glass-broadcast'
      ? '#EA580C'
      : theme.id === 'ipl-gold' || theme.id === 'bengal-tiger'
        ? '#F5C451'
        : theme.secondaryAccent;
  const badgeTop =
    theme.id === 'glass-broadcast' ? '#FDBA74' : '#FFE08A';

  return (
    <motion.div
      data-testid="graphic-six-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.72, y: 44 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -38 }}
      transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 30px 88px rgba(0,0,0,0.78), 0 0 0 1.5px ${badgeBg}99, inset 0 1px 0 rgba(255,255,255,0.48)`,
        background: theme.isLight
          ? 'linear-gradient(135deg, rgba(255,255,255,0.97) 0%, rgba(255,237,213,0.95) 100%)'
          : 'linear-gradient(135deg, rgba(28,16,8,0.95) 0%, rgba(11,18,38,0.96) 58%, rgba(255,138,36,0.34) 100%)',
      }}
      className="relative overflow-hidden px-12 py-9 rounded-[30px] backdrop-blur-md flex items-center gap-10 min-w-[800px]"
    >
      {/* Top glossy glass bevel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-30"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Specular diagonal sweep */}
      <StingerSweepOverlay color={badgeBg} />

      {/* Triple expanding energy shockwave rings */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.35, opacity: 0.9 }}
        animate={{ scale: 2.75, opacity: 0 }}
        transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: badgeBg }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.3, opacity: 0.72 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.88, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: badgeTop }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.25, opacity: 0.6 }}
        animate={{ scale: 1.75, opacity: 0 }}
        transition={{ duration: 0.7, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: '#FFFFFF' }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border will-change-transform"
      />

      {/* Horizontal stadium flare streaks */}
      {[22, 52, 80].map((topPct, idx) => (
        <motion.div
          key={`s-streak-${topPct}`}
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '260%', opacity: [0, 0.75, 0] }}
          transition={{ duration: 0.76, delay: idx * 0.09, ease: [0.16, 1, 0.3, 1] }}
          style={{ top: `${topPct}%`, background: `linear-gradient(90deg, transparent, ${badgeTop}, transparent)` }}
          className="pointer-events-none absolute left-0 w-80 h-[2.5px] will-change-transform"
        />
      ))}

      {/* Glossy 3D Emblem Tile */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.4, y: 26, rotate: 12 }}
          animate={{ scale: [0.4, 1.18, 1], y: 0, rotate: 0 }}
          transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: `linear-gradient(145deg, ${badgeTop} 0%, ${badgeBg} 58%, #B45309 100%)`,
            boxShadow: `0 16px 40px ${badgeBg}70, inset 0 2px 1px rgba(255,255,255,0.78), inset 0 -4px 8px rgba(0,0,0,0.32)`,
          }}
          className={`relative w-36 h-36 rounded-[24px] flex items-center justify-center font-display text-[108px] font-extrabold leading-none border border-white/60 overflow-hidden ${
            theme.id === 'glass-broadcast' || theme.id === 'arctic-glass' ? 'text-white' : 'text-[#0B0F14]'
          }`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/55 to-transparent"
          />
          <span className="relative z-10 drop-shadow-sm">6</span>
        </motion.div>

        {/* Golden radial burst sparks */}
        {[
          { x: -28, y: -28, d: 0.06 },
          { x: 56, y: -38, d: 0.1 },
          { x: 128, y: -24, d: 0.15 },
          { x: 136, y: 66, d: 0.18 },
          { x: 112, y: 122, d: 0.22 },
          { x: -24, y: 112, d: 0.25 },
        ].map((sp, i) => (
          <motion.span
            key={`s-sp-${i}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0, rotate: 45 }}
            animate={{ opacity: [0, 1, 0], scale: [0.3, 1.5, 0.3], rotate: 45 }}
            transition={{ duration: 0.85, delay: sp.d, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: `${sp.x}px`, top: `${sp.y}px`, background: badgeTop }}
            className="pointer-events-none absolute w-4 h-4 rounded-[2px] will-change-transform"
          />
        ))}
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2.5 flex-1">
        <div className="flex items-center gap-3.5">
          <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="md" />
          <div
            style={{
              background: `${badgeBg}26`,
              borderColor: `${badgeBg}77`,
              color: theme.isLight ? '#C2410C' : badgeTop,
            }}
            className="px-3.5 py-1 rounded-full border font-display text-base font-extrabold tracking-[0.18em] uppercase"
          >
            INTO THE STANDS · {battingTeam?.name ?? match.matchNumber}
          </div>
        </div>

        <motion.h2
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.36, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className={`font-display text-[74px] font-extrabold leading-[0.94] tracking-tight ${theme.titleTextClass}`}
        >
          MAXIMUM SIX!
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
              style={{ background: theme.isLight ? '#FFEDD5' : 'rgba(255,255,255,0.12)' }}
              className={`px-3 py-1 rounded-lg text-lg font-bold ${
                theme.isLight ? 'text-[#C2410C]' : 'text-[#FFE08A]'
              }`}
            >
              {striker.runs}* ({striker.balls})
            </span>
            <span className={`text-base font-semibold ${theme.mutedTextClass}`}>
              {striker.sixes} Sixes · SR {striker.strikeRate}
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
          background: `linear-gradient(90deg, ${badgeTop}, ${badgeBg})`,
        }}
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[5px]"
      />
    </motion.div>
  );
};
