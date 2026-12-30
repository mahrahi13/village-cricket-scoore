import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBowler } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

/**
 * Animated SVG cricket stumps + flying bails impact graphic for WICKET events.
 */
const AnimatedStumpsImpact: React.FC = () => {
  return (
    <svg
      viewBox="0 0 120 120"
      className="w-28 h-28 overflow-visible"
      aria-hidden="true"
    >
      {/* Ground crease shadow */}
      <ellipse cx="60" cy="108" rx="40" ry="6" fill="rgba(0,0,0,0.45)" />

      {/* Left stump — leans out on impact */}
      <motion.rect
        x="34"
        y="30"
        width="8"
        height="76"
        rx="4"
        fill="#F8FAFC"
        initial={{ rotate: 0, x: 0 }}
        animate={{ rotate: -14, x: -6 }}
        transition={{ duration: 0.42, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '38px 106px' }}
      />

      {/* Middle stump — knocked back hard */}
      <motion.rect
        x="56"
        y="30"
        width="8"
        height="76"
        rx="4"
        fill="#FFE4E6"
        initial={{ rotate: 0, y: 0, opacity: 1 }}
        animate={{ rotate: 24, y: -10, x: 8 }}
        transition={{ duration: 0.46, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '60px 106px' }}
      />

      {/* Right stump — slight tremor */}
      <motion.rect
        x="78"
        y="30"
        width="8"
        height="76"
        rx="4"
        fill="#F8FAFC"
        initial={{ rotate: 0, x: 0 }}
        animate={{ rotate: 11, x: 5 }}
        transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '82px 106px' }}
      />

      {/* Left flying bail */}
      <motion.rect
        x="36"
        y="22"
        width="22"
        height="6"
        rx="3"
        fill="#FF4D5D"
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
        animate={{ x: -24, y: -28, rotate: -115, opacity: [1, 1, 0.85] }}
        transition={{ duration: 0.65, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '47px 25px' }}
      />

      {/* Right flying bail */}
      <motion.rect
        x="62"
        y="22"
        width="22"
        height="6"
        rx="3"
        fill="#FFC857"
        initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
        animate={{ x: 28, y: -32, rotate: 135, opacity: [1, 1, 0.85] }}
        transition={{ duration: 0.7, delay: 0.07, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformOrigin: '73px 25px' }}
      />

      {/* Impact burst spark at middle bail */}
      <motion.circle
        cx="60"
        cy="34"
        r="10"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 2.6, opacity: 0 }}
        transition={{ duration: 0.55, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
      />
    </svg>
  );
};

export const WicketAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, bowlingTeam, players, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const bowler = extractDisplayBowler(scoreState, match, {
    players,
    battingTeam,
    bowlingTeam,
  });

  // PRIME BROADCAST 2.0 semantic WICKET color: #FF4D5D
  const red = '#FF4D5D';

  return (
    <motion.div
      data-testid="graphic-wicket-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.84, y: 24 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: 0,
        x: [0, -8, 8, -4, 3, 0],
      }}
      exit={{ opacity: 0, scale: 0.94, y: -20 }}
      transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: '0 28px 88px rgba(0,0,0,0.86), 0 0 0 2px rgba(255,77,93,0.78)',
        background: `linear-gradient(135deg, #2A0910 0%, #16060B 60%, rgba(255,77,93,0.28) 100%)`,
      }}
      className={`relative overflow-hidden px-12 py-8 ${theme.shapeClass} flex items-center gap-10 min-w-[780px]`}
    >
      {/* Short red impact flash */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.55 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        style={{ backgroundColor: red }}
        className="pointer-events-none absolute inset-0"
      />

      {/* Crimson sweep */}
      <StingerSweepOverlay color={red} />

      {/* Impact ring */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.4, opacity: 0.85 }}
        animate={{ scale: 2.35, opacity: 0 }}
        transition={{ duration: 0.82, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: red }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 will-change-transform"
      />

      {/* Animated SVG Stumps & Bails tile */}
      <div
        style={{
          background: 'linear-gradient(145deg, #3B0D16 0%, #1C060B 100%)',
          borderColor: 'rgba(255,77,93,0.7)',
        }}
        className="relative z-10 w-36 h-36 rounded-2xl border-2 flex items-center justify-center shrink-0"
      >
        <AnimatedStumpsImpact />
      </div>

      {/* Broadcast Info Stack (real data only — never fabricates dismissal text) */}
      <div className="relative z-10 space-y-2 flex-1 min-w-0">
        <div className="flex items-center gap-3.5">
          {bowlingTeam && <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="md" />}
          <span className="px-3.5 py-1 rounded border border-[#FF4D5D]/60 bg-[#FF4D5D]/20 text-[#FFA8B1] font-display text-sm font-extrabold tracking-[0.2em] uppercase">
            BREAKTHROUGH{bowlingTeam?.name ? ` · ${bowlingTeam.name}` : ''}
          </span>
        </div>

        <motion.h2
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.28, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[76px] font-black leading-[0.92] tracking-tight text-[#F8FAFC]"
        >
          WICKET!
        </motion.h2>

        <div className="flex items-center gap-3.5 pt-1 font-mono-tabular flex-wrap">
          <span className="text-2xl font-extrabold text-[#F8FAFC]">
            {battingTeam?.shortCode ?? 'BAT'} {scoreState.runs}/{scoreState.wickets} ({scoreState.oversDisplay})
          </span>
          {bowler.name && (
            <span className="px-3 py-0.5 rounded bg-white/10 text-lg font-bold text-[#FFA8B1]">
              {bowler.name} {bowler.wickets}-{bowler.runsConceded}
            </span>
          )}
        </div>
      </div>

      {/* Controlled impact sparks */}
      {[
        { x: 112, y: 34, dx: 26, dy: -22 },
        { x: 56, y: 28, dx: -24, dy: -28 },
        { x: 122, y: 88, dx: 30, dy: 16 },
      ].map((sp, i) => (
        <motion.span
          key={`wk-sp-${i}`}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0.3, 1.2, 0.2], x: sp.dx, y: sp.dy }}
          transition={{ duration: 0.65, delay: 0.05 + i * 0.04 }}
          style={{ left: `${sp.x}px`, top: `${sp.y}px`, backgroundColor: i === 1 ? '#FFC857' : '#FF4D5D' }}
          className="pointer-events-none absolute w-2.5 h-2.5 rounded-full will-change-transform"
        />
      ))}
    </motion.div>
  );
};
