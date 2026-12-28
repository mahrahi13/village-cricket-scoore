import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBowler } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const BowlerCardGraphic: React.FC<{
  data: OverlayRenderData;
  kicker?: string;
  ignoreSpotlight?: boolean;
}> = ({ data, kicker = 'NEW BOWLER INTO THE ATTACK', ignoreSpotlight = false }) => {
  const { players, teams, bowlingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const bowler = extractDisplayBowler(scoreState, match);

  if (!bowler.name.trim()) {
    return null;
  }

  const matchedPlayer =
    (!ignoreSpotlight && settings.spotlightPlayerId
      ? players.find((p) => p.id === settings.spotlightPlayerId)
      : undefined) ??
    (scoreState.bowlerId ? players.find((p) => p.id === scoreState.bowlerId) : undefined) ??
    players.find((p) => p.name.toLowerCase() === bowler.name.toLowerCase());

  const displayTeam = matchedPlayer
    ? teams.find((t) => t.id === matchedPlayer.teamId) ?? bowlingTeam
    : bowlingTeam;

  const isSafePhoto =
    matchedPlayer?.photoUrl &&
    (matchedPlayer.photoUrl.startsWith('https://') ||
      matchedPlayer.photoUrl.startsWith('http://') ||
      matchedPlayer.photoUrl.startsWith('/'));

  return (
    <motion.div
      data-testid="graphic-bowler-card"
      data-theme={theme.id}
      initial={{ opacity: 0, x: 40, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -32, scale: 0.95 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: '0 26px 76px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.34)',
      }}
      className={`relative w-full max-w-[1060px] mx-auto ${theme.shapeClass} ${theme.shellClass} backdrop-blur-md overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 opacity-20"
        style={{
          background:
            'linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 100%)',
        }}
      />

      <div className={`px-8 py-3.5 ${theme.headerBarClass} flex items-center justify-between gap-4`}>
        <span
          style={{ color: theme.secondaryAccent }}
          className="font-display text-lg font-extrabold tracking-[0.16em] uppercase"
        >
          {kicker}
        </span>
        <span className="font-mono-tabular text-sm font-bold text-slate-200 uppercase">
          {displayTeam?.name ?? 'BOWLING SIDE'}
        </span>
      </div>

      <div className="p-8 flex items-center gap-8">
        <div
          style={{
            borderColor: theme.secondaryAccent,
            background: `linear-gradient(145deg, ${displayTeam?.secondaryColor || '#10233D'} 0%, #061222 100%)`,
          }}
          className="w-32 h-32 rounded-2xl border-2 flex items-center justify-center overflow-hidden shrink-0 shadow-xl"
        >
          {isSafePhoto ? (
            <img
              src={matchedPlayer!.photoUrl}
              alt={bowler.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              style={{ color: theme.secondaryAccent }}
              className="font-display text-5xl font-extrabold"
            >
              {getInitials(matchedPlayer?.name ?? bowler.name)}
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <h2
                  className={`font-display text-[52px] font-extrabold leading-none truncate ${theme.titleTextClass}`}
                >
                  {bowler.name}
                </h2>
                {matchedPlayer?.jerseyNumber !== undefined && (
                  <span
                    style={{ color: theme.primaryAccent }}
                    className="font-mono-tabular text-2xl font-extrabold shrink-0"
                  >
                    #{matchedPlayer.jerseyNumber}
                  </span>
                )}
              </div>
              <p className={`text-base font-semibold mt-1.5 ${theme.mutedTextClass}`}>
                {matchedPlayer
                  ? `${matchedPlayer.role} · ${matchedPlayer.bowlingStyle}`
                  : `Attacking for ${displayTeam?.name ?? 'Bowling Side'}`}
              </p>
            </div>
            <HdTeamEmblem team={displayTeam} fallbackCode="BWL" size="lg" />
          </div>

          <div className="grid grid-cols-5 gap-3 font-mono-tabular">
            <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
              <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>OVERS</p>
              <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                {bowler.overs}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
              <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>MAIDENS</p>
              <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                {bowler.maidens}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
              <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>RUNS</p>
              <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                {bowler.runsConceded}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
              <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>WICKETS</p>
              <p
                style={{ color: theme.secondaryAccent }}
                className="text-3xl font-extrabold mt-0.5"
              >
                {bowler.wickets}
              </p>
            </div>
            <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
              <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>ECON</p>
              <p
                style={{ color: theme.primaryAccent }}
                className="text-3xl font-extrabold mt-0.5"
              >
                {bowler.economy}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
