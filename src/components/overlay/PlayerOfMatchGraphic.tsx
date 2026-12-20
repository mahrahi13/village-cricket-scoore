import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award } from 'lucide-react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem } from './HdOverlayPrimitives';

export const PlayerOfMatchGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teams, players, scoreState, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match);
  const potmName = match.playerOfMatch?.trim() || striker.name || 'To Be Announced';

  const matchedPlayer = players.find(
    (p) => p.name.toLowerCase() === potmName.toLowerCase()
  );
  const playerTeam = matchedPlayer
    ? teams.find((t) => t.id === matchedPlayer.teamId)
    : teams.find((t) => t.id === (scoreState.battingTeamId ?? match.teamAId));

  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => {
    setPhotoFailed(false);
  }, [matchedPlayer?.photoUrl]);

  return (
    <motion.div
      data-testid="graphic-potm"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.93, y: 26 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`w-full max-w-[1060px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden`}
    >
      <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[6px]" />

      <div
        className={`px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <div
          style={{ color: theme.primaryAccent }}
          className="flex items-center gap-2.5"
        >
          <Award className="w-5 h-5" />
          <span className="font-display text-xl font-extrabold tracking-wider uppercase">
            PLAYER OF THE MATCH
          </span>
        </div>
        <span className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="p-10 flex items-center gap-9">
        {matchedPlayer?.photoUrl && !photoFailed ? (
          <img
            src={matchedPlayer.photoUrl}
            alt={potmName}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={() => setPhotoFailed(true)}
            style={{ borderColor: theme.secondaryAccent }}
            className="w-36 h-36 rounded-2xl object-cover border-4 shrink-0 shadow-2xl"
          />
        ) : (
          <div className="shrink-0">
            {playerTeam ? (
              <HdTeamEmblem team={playerTeam} fallbackCode="MVP" size="xl" />
            ) : (
              <div
                className={`w-28 h-28 rounded-2xl ${theme.insetPanelClass} flex items-center justify-center`}
              >
                <Award style={{ color: theme.secondaryAccent }} className="w-14 h-14" />
              </div>
            )}
          </div>
        )}

        <div className="flex-1 space-y-2.5">
          <div
            style={{ color: theme.secondaryAccent }}
            className="flex flex-wrap items-center gap-3 text-base font-extrabold uppercase tracking-wider"
          >
            <span>{playerTeam?.name ?? match.matchNumber}</span>
            {matchedPlayer && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  #{matchedPlayer.jerseyNumber} {matchedPlayer.role}
                </span>
              </>
            )}
          </div>
          <h2 className={`font-display text-6xl font-extrabold leading-none ${theme.titleTextClass}`}>
            {potmName}
          </h2>
          <p className={`font-mono-tabular text-xl font-bold ${theme.mutedTextClass}`}>
            {matchedPlayer
              ? `Career: ${matchedPlayer.matches} Matches · ${matchedPlayer.runs} Runs · ${matchedPlayer.wickets} Wickets`
              : `${match.resultSummary || match.matchNumber} · ${match.venue}`}
          </p>
        </div>
      </div>
    </motion.div>
  );
};
