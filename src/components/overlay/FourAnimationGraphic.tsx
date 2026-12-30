import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const FourAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, bowlingTeam, players, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match, {
    players,
    battingTeam,
    bowlingTeam,
  });

  // PRIME BROADCAST 2.0 semantic FOUR color: #20C9F2
  const accent = '#20C9F2';
  const accentLight = '#99E9FC';

  return (
    <motion.div
      data-testid="graphic-four-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.84, x: -36 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      exit={{ opacity: 0, scale: 0.94, x: 36 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 26px 76px rgba(0,0,0,0.8), 0 0 0 1.5px ${accent}99`,
        background: `linear-gradient(135deg, ${theme.surfaceBg} 0%, #0E1F3A 64%, rgba(32,201,242,0.22) 100%)`,
      }}
      className={`relative overflow-hidden px-12 py-8 ${theme.shapeClass} flex items-center gap-10 min-w-[760px]`}
    >
      {/* Crisp cyan sweep beam */}
      <StingerSweepOverlay color={accent} />

      {/* Expanding boundary shockwave ring */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.45, opacity: 0.85 }}
        animate={{ scale: 2.35, opacity: 0 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: accent }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-[3px] will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.4, opacity: 0.6 }}
        animate={{ scale: 1.85, opacity: 0 }}
        transition={{ duration: 0.78, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: accentLight }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 will-change-transform"
      />

      {/* Horizontal boundary velocity lines */}
      {[20, 50, 80].map((topPct, idx) => (
        <motion.div
          key={`f-streak-${topPct}`}
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0 }}
          animate={{ x: '260%', opacity: [0, 0.65, 0] }}
          transition={{ duration: 0.68, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
          style={{
            top: `${topPct}%`,
            background: `linear-gradient(90deg, transparent, ${accentLight}, transparent)`,
          }}
          className="pointer-events-none absolute left-0 w-72 h-[2px] will-change-transform"
        />
      ))}

      {/* Large bold animated 4 */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.5, x: -16 }}
          animate={{ scale: [0.5, 1.12, 1], x: 0 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: 'linear-gradient(145deg, #20C9F2 0%, #176BEB 100%)',
            boxShadow: '0 14px 36px rgba(32,201,242,0.45)',
          }}
          className="relative w-36 h-36 rounded-2xl flex items-center justify-center font-display text-[112px] font-black leading-none text-[#0B1220] border border-white/40"
        >
          <span>4</span>
        </motion.div>
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2 flex-1 min-w-0">
        <div className="flex items-center gap-3.5">
          {battingTeam && <HdTeamEmblem team={battingTeam} fallbackCode="BAT" size="md" />}
          <span
            style={{ background: 'rgba(32,201,242,0.18)', borderColor: 'rgba(32,201,242,0.55)', color: accentLight }}
            className="px-3.5 py-1 rounded border font-display text-sm font-extrabold tracking-[0.2em] uppercase"
          >
            BOUNDARY{battingTeam?.name ? ` · ${battingTeam.name}` : ''}
          </span>
        </div>

        <motion.h2
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-[76px] font-black leading-[0.92] tracking-tight text-[#F8FAFC]"
        >
          FOUR!
        </motion.h2>

        {striker.name && (
          <div className="flex items-center gap-3.5 pt-1 font-mono-tabular flex-wrap">
            <span className="text-2xl font-extrabold text-[#F8FAFC]">{striker.name}</span>
            <span className="px-3 py-0.5 rounded bg-white/10 text-lg font-bold text-[#99E9FC]">
              {striker.runs}* ({striker.balls})
            </span>
            <span className="text-sm font-semibold text-[#A7B3C8]">
              {striker.fours} Fours · SR {striker.strikeRate}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};
