import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBowler } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const NoBallAnimationGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { bowlingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const bowler = extractDisplayBowler(scoreState, match);

  const primary = '#F59E0B';
  const primaryLight = '#FDE68A';
  const sirenRed = '#EF4444';

  return (
    <motion.div
      data-testid="graphic-no-ball-animation"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.78, y: 26 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: -24 }}
      transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 30px 88px rgba(0,0,0,0.82), 0 0 0 2px ${primary}AA, inset 0 1px 0 rgba(255,255,255,0.45)`,
        background: theme.isLight
          ? 'linear-gradient(135deg, rgba(255,251,235,0.97) 0%, rgba(254,226,226,0.94) 100%)'
          : 'linear-gradient(135deg, rgba(42,18,6,0.95) 0%, rgba(24,8,10,0.96) 58%, rgba(245,158,11,0.34) 100%)',
      }}
      className="relative overflow-hidden px-12 py-9 rounded-[30px] backdrop-blur-md flex items-center gap-10 min-w-[820px]"
    >
      {/* Top glossy glass bevel reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-30"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.06) 55%, rgba(255,255,255,0) 100%)',
        }}
      />

      {/* Diagonal warning chevron bar (subtle TV broadcast flair) */}
      <motion.div
        aria-hidden="true"
        initial={{ x: '-30%' }}
        animate={{ x: '20%' }}
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-x-0 top-0 h-2.5 opacity-90"
        style={{
          background:
            'repeating-linear-gradient(-45deg, #F59E0B, #F59E0B 18px, #EF4444 18px, #EF4444 36px)',
        }}
      />

      {/* Specular diagonal sweep */}
      <StingerSweepOverlay color={primary} />

      {/* Dual expanding amber/crimson siren rings */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.38, opacity: 0.85 }}
        animate={{ scale: 2.45, opacity: 0 }}
        transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: primary }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-4 will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.32, opacity: 0.75 }}
        animate={{ scale: 1.95, opacity: 0 }}
        transition={{ duration: 0.85, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        style={{ borderColor: sirenRed }}
        className="pointer-events-none absolute left-20 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 will-change-transform"
      />

      {/* Glossy 3D NB Emblem Tile */}
      <div className="relative z-10 shrink-0">
        <motion.div
          initial={{ scale: 0.45, rotate: -10 }}
          animate={{ scale: [0.45, 1.12, 1], rotate: [0, -3, 3, 0] }}
          transition={{ duration: 0.56, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: `linear-gradient(145deg, ${primaryLight} 0%, ${primary} 55%, ${sirenRed} 100%)`,
            boxShadow: `0 16px 40px ${primary}70, inset 0 2px 1px rgba(255,255,255,0.75), inset 0 -4px 8px rgba(0,0,0,0.34)`,
          }}
          className="relative w-36 h-36 rounded-[24px] flex flex-col items-center justify-center font-display text-[#1F0B04] border border-white/60 overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[44%] bg-gradient-to-b from-white/55 to-transparent"
          />
          <span className="relative z-10 text-[76px] font-extrabold leading-[0.82] drop-shadow-sm">
            NB
          </span>
          <span className="relative z-10 text-xs font-extrabold tracking-[0.22em] uppercase mt-1 opacity-90">
            +1 RUN
          </span>
        </motion.div>
      </div>

      {/* Broadcast Info Stack */}
      <div className="relative z-10 space-y-2.5 flex-1">
        <div className="flex items-center gap-3.5">
          <HdTeamEmblem team={bowlingTeam} fallbackCode="BWL" size="md" />
          <div
            style={{
              background: `${sirenRed}26`,
              borderColor: `${primary}88`,
              color: theme.isLight ? '#9A3412' : primaryLight,
            }}
            className="px-3.5 py-1 rounded-full border font-display text-base font-extrabold tracking-[0.18em] uppercase"
          >
            EXTRA BALL · FREE HIT COMING UP
          </div>
        </div>

        <motion.h2
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.34, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className={`font-display text-[72px] font-extrabold leading-[0.94] tracking-tight ${
            theme.isLight ? 'text-[#7C2D12]' : 'text-white'
          }`}
        >
          NO BALL!
        </motion.h2>

        <div className="flex items-center gap-4 pt-1 font-mono-tabular">
          {bowler.name && (
            <>
              <span
                className={`text-2xl font-extrabold ${
                  theme.isLight ? 'text-[#0F172A]' : 'text-white'
                }`}
              >
                {bowler.name}
              </span>
              <span
                style={{ background: theme.isLight ? '#FEF3C7' : 'rgba(245,158,11,0.2)' }}
                className={`px-3 py-1 rounded-lg text-lg font-bold ${
                  theme.isLight ? 'text-[#B45309]' : 'text-[#FDE68A]'
                }`}
              >
                {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
              </span>
            </>
          )}
          <span className={`text-base font-semibold ${theme.mutedTextClass}`}>
            Next ball is a Free Hit
          </span>
        </div>
      </div>

      {/* Animated draining broadcast duration bar */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 3.4, ease: 'linear' }}
        style={{
          transformOrigin: 'left center',
          background: `linear-gradient(90deg, ${primary}, ${sirenRed})`,
        }}
        className="pointer-events-none absolute bottom-0 inset-x-0 h-[5px]"
      />
    </motion.div>
  );
};
