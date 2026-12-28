import React from 'react';
import { motion } from 'motion/react';
import { OverlayRenderData, extractDisplayBatters, extractDisplayBowler } from './overlayUtils';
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

export const PlayerCardGraphic: React.FC<{
  data: OverlayRenderData;
  kicker?: string;
  ignoreSpotlight?: boolean;
}> = ({ data, kicker, ignoreSpotlight = false }) => {
  const { players, teams, battingTeam, bowlingTeam, scoreState, match, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);

  const { striker } = extractDisplayBatters(scoreState, match);
  const bowler = extractDisplayBowler(scoreState, match);

  const selectedPlayer =
    !ignoreSpotlight && settings.spotlightPlayerId
      ? players.find((p) => p.id === settings.spotlightPlayerId)
      : undefined;

  const isSelectedBowler =
    selectedPlayer?.role === 'Bowler' ||
    (selectedPlayer && selectedPlayer.id === scoreState.bowlerId);

  const displayName = (selectedPlayer?.name ?? striker.name).trim();
  if (!displayName) {
    return null;
  }
  const displayTeam = selectedPlayer
    ? teams.find((t) => t.id === selectedPlayer.teamId) ?? battingTeam
    : battingTeam ?? bowlingTeam;
  const isSafePhoto =
    selectedPlayer?.photoUrl &&
    (selectedPlayer.photoUrl.startsWith('https://') ||
      selectedPlayer.photoUrl.startsWith('http://') ||
      selectedPlayer.photoUrl.startsWith('/'));

  const isLiveStriker =
    !selectedPlayer ||
    selectedPlayer.id === scoreState.strikerId ||
    selectedPlayer.name === striker.name;

  const labelText =
    kicker ??
    (isSelectedBowler
      ? 'PLAYER SPOTLIGHT · BOWLER'
      : selectedPlayer
        ? `PLAYER SPOTLIGHT · ${selectedPlayer.role.toUpperCase()}`
        : 'NEW BATTER AT THE CREASE');

  return (
    <motion.div
      data-testid="graphic-player-card"
      data-theme={theme.id}
      initial={{ opacity: 0, y: 32, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.95 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 26px 76px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.34)`,
      }}
      className={`relative w-full max-w-[1060px] mx-auto ${theme.shapeClass} ${theme.shellClass} backdrop-blur-md overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      {/* Top Glass Highlight */}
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
          style={{ color: theme.primaryAccent }}
          className="font-display text-lg font-extrabold tracking-[0.16em] uppercase"
        >
          {labelText}
        </span>
        <span className="font-mono-tabular text-sm font-bold text-slate-200 uppercase">
          {displayTeam?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-8 flex items-center gap-8">
        {/* Player Avatar */}
        <div
          style={{
            borderColor: theme.primaryAccent,
            background: `linear-gradient(145deg, ${displayTeam?.secondaryColor || '#10233D'} 0%, #061222 100%)`,
          }}
          className="w-32 h-32 rounded-2xl border-2 flex items-center justify-center overflow-hidden shrink-0 shadow-xl"
        >
          {isSafePhoto ? (
            <img
              src={selectedPlayer!.photoUrl}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              style={{ color: theme.primaryAccent }}
              className="font-display text-5xl font-extrabold"
            >
              {getInitials(displayName)}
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
                  {displayName}
                </h2>
                {selectedPlayer?.jerseyNumber !== undefined && (
                  <span
                    style={{ color: theme.secondaryAccent }}
                    className="font-mono-tabular text-2xl font-extrabold shrink-0"
                  >
                    #{selectedPlayer.jerseyNumber}
                  </span>
                )}
              </div>
              <p className={`text-base font-semibold mt-1.5 ${theme.mutedTextClass}`}>
                {selectedPlayer
                  ? `${selectedPlayer.role} · ${selectedPlayer.battingStyle} · ${selectedPlayer.bowlingStyle}`
                  : `${battingTeam?.name ?? 'Batting'} · Innings ${scoreState.inningsNumber}`}
              </p>
            </div>
            <HdTeamEmblem team={displayTeam} fallbackCode="VCL" size="lg" />
          </div>

          <div className="grid grid-cols-4 gap-3 font-mono-tabular">
            {isSelectedBowler ? (
              <>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>
                    {selectedPlayer?.id === scoreState.bowlerId ? 'FIGURES' : 'WICKETS'}
                  </p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {selectedPlayer?.id === scoreState.bowlerId
                      ? `${bowler.wickets}-${bowler.runsConceded}`
                      : selectedPlayer?.wickets ?? 0}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>OVERS</p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {selectedPlayer?.id === scoreState.bowlerId
                      ? bowler.overs
                      : Math.floor((selectedPlayer?.oversBalls ?? 0) / 6)}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>ECON</p>
                  <p
                    style={{ color: theme.primaryAccent }}
                    className="text-3xl font-extrabold mt-0.5"
                  >
                    {selectedPlayer?.id === scoreState.bowlerId
                      ? bowler.economy
                      : (selectedPlayer?.economy ?? 0).toFixed(2)}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>MATCHES</p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {selectedPlayer?.matches ?? 1}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>RUNS</p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {isLiveStriker ? `${striker.runs}*` : selectedPlayer?.runs ?? 0}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>
                    {isLiveStriker ? 'BALLS' : 'MATCHES'}
                  </p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {isLiveStriker ? striker.balls : selectedPlayer?.matches ?? 0}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>4s / 6s</p>
                  <p className={`text-3xl font-extrabold mt-0.5 ${theme.titleTextClass}`}>
                    {isLiveStriker
                      ? `${striker.fours}/${striker.sixes}`
                      : `${selectedPlayer?.fours ?? 0}/${selectedPlayer?.sixes ?? 0}`}
                  </p>
                </div>
                <div className={`p-3 rounded-xl ${theme.insetPanelClass} text-center`}>
                  <p className={`text-[11px] font-bold uppercase ${theme.labelTextClass}`}>SR</p>
                  <p
                    style={{ color: theme.primaryAccent }}
                    className="text-3xl font-extrabold mt-0.5"
                  >
                    {isLiveStriker
                      ? striker.strikeRate
                      : (selectedPlayer?.strikeRate ?? 0).toFixed(1)}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
