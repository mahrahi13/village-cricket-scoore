import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const PartnershipCardGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { battingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match);

  const totalP = scoreState.partnershipRuns ?? striker.runs + (nonStriker?.runs ?? 0);
  const totalPBalls = scoreState.partnershipBalls ?? striker.balls + (nonStriker?.balls ?? 0);

  const combinedBatterRuns = Math.max(1, striker.runs + (nonStriker?.runs ?? 0));
  const strikerShare = Math.round((striker.runs / combinedBatterRuns) * 100);
  const nonStrikerShare = 100 - strikerShare;

  return (
    <motion.div
      data-testid="graphic-partnership-card"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 32, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.95 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: '0 26px 78px rgba(0,0,0,0.78), inset 0 1px 0 rgba(255,255,255,0.34)',
      }}
      className={`relative w-full max-w-[1180px] mx-auto ${theme.shapeClass} ${theme.shellClass} backdrop-blur-md overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}>
        <span
          style={{ color: theme.primaryAccent }}
          className="font-display text-xl font-extrabold tracking-[0.16em] uppercase"
        >
          CURRENT PARTNERSHIP · {battingTeam?.name ?? match.matchNumber}
        </span>
        <span className="font-mono-tabular text-base font-bold text-slate-200 uppercase">
          INNINGS {scoreState.inningsNumber} · {scoreState.runs}/{scoreState.wickets} ({scoreState.oversDisplay})
        </span>
      </div>

      <div className="p-9 space-y-6">
        <div className="grid grid-cols-12 items-center gap-6">
          {/* Striker */}
          <div className={`col-span-4 p-6 rounded-2xl ${theme.insetPanelClass} space-y-2`}>
            {striker.name ? (
              <>
                <p className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
                  ▶ ON STRIKE
                </p>
                <h3 className={`font-display text-4xl font-extrabold truncate ${theme.titleTextClass}`}>
                  {striker.name}
                </h3>
                <p className="font-mono-tabular text-4xl font-extrabold" style={{ color: theme.primaryAccent }}>
                  {striker.runs}*
                  <span className={`text-xl font-semibold ml-2 ${theme.mutedTextClass}`}>
                    ({striker.balls}b)
                  </span>
                </p>
                <p className={`font-mono-tabular text-sm font-bold ${theme.mutedTextClass}`}>
                  4s: {striker.fours} · 6s: {striker.sixes} · SR {striker.strikeRate}
                </p>
              </>
            ) : (
              <p className={`text-sm font-semibold ${theme.mutedTextClass}`}>—</p>
            )}
          </div>

          {/* Combined Partnership Center */}
          <div className="col-span-4 text-center space-y-2">
            <div className="flex justify-center">
              <HdTeamEmblem team={battingTeam} fallbackCode="PTN" size="lg" />
            </div>
            <p
              style={{ color: theme.secondaryAccent }}
              className="font-display text-lg font-extrabold tracking-[0.18em] uppercase"
            >
              TOGETHER
            </p>
            <p
              className={`font-display text-[82px] font-extrabold leading-[0.88] tabular-nums ${theme.titleTextClass}`}
            >
              {totalP}
            </p>
            <p className={`font-mono-tabular text-xl font-bold ${theme.mutedTextClass}`}>
              OFF {totalPBalls} BALLS
            </p>
          </div>

          {/* Non-Striker */}
          <div className={`col-span-4 p-6 rounded-2xl ${theme.insetPanelClass} space-y-2 text-right`}>
            {nonStriker?.name ? (
              <>
                <p className={`text-xs font-extrabold uppercase tracking-widest ${theme.mutedTextClass}`}>
                  NON-STRIKER
                </p>
                <h3 className={`font-display text-4xl font-extrabold truncate ${theme.titleTextClass}`}>
                  {nonStriker.name}
                </h3>
                <p className="font-mono-tabular text-4xl font-extrabold" style={{ color: theme.secondaryAccent }}>
                  {nonStriker.runs}
                  <span className={`text-xl font-semibold ml-2 ${theme.mutedTextClass}`}>
                    ({nonStriker.balls}b)
                  </span>
                </p>
                <p className={`font-mono-tabular text-sm font-bold ${theme.mutedTextClass}`}>
                  4s: {nonStriker.fours} · 6s: {nonStriker.sixes} · SR{' '}
                  {nonStriker.strikeRate}
                </p>
              </>
            ) : (
              <p className={`text-sm font-semibold ${theme.mutedTextClass}`}>—</p>
            )}
          </div>
        </div>

        {/* Animated Contribution Split Bar */}
        <div className="space-y-2">
          <div className="flex justify-between font-mono-tabular text-xs font-bold uppercase">
            <span style={{ color: theme.primaryAccent }}>
              {striker.name ? `${striker.name} (${strikerShare}%)` : ''}
            </span>
            <span style={{ color: theme.secondaryAccent }}>
              {nonStriker?.name ? `${nonStriker.name} (${nonStrikerShare}%)` : ''}
            </span>
          </div>
          <div className="h-3.5 w-full rounded-full overflow-hidden bg-black/40 border border-white/15 flex">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: `${strikerShare}%`,
                background: theme.primaryAccent,
                transformOrigin: 'left center',
              }}
              className="h-full"
            />
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              style={{
                width: `${nonStrikerShare}%`,
                background: theme.secondaryAccent,
                transformOrigin: 'right center',
              }}
              className="h-full"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
};
