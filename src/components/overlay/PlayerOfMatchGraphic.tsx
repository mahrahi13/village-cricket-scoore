import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Crown } from 'lucide-react';
import { OverlayRenderData, extractDisplayBatters } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import { BroadcastAccentSweep, HdTeamEmblem, StingerSweepOverlay } from './HdOverlayPrimitives';

export const PlayerOfMatchGraphic: React.FC<{ data: OverlayRenderData }> = ({ data }) => {
  const { match, tournament, teams, players, scoreState, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const { striker } = extractDisplayBatters(scoreState, match);
  const potmName = match.playerOfMatch?.trim() || striker.name || 'To Be Announced';

  const matchedPlayer = players.find(
    (p) =>
      p.id === match.potmPlayerId ||
      p.name.toLowerCase() === potmName.toLowerCase()
  );
  const playerTeam = matchedPlayer
    ? teams.find((t) => t.id === matchedPlayer.teamId)
    : teams.find((t) => t.id === (scoreState.battingTeamId ?? match.teamAId));

  const [photoFailed, setPhotoFailed] = useState(false);
  useEffect(() => {
    setPhotoFailed(false);
  }, [matchedPlayer?.photoUrl]);

  const goldAccent = theme.isLight ? '#B45309' : '#F5C451';

  return (
    <motion.div
      data-testid="graphic-potm"
      data-theme={theme.id}
      initial={{ opacity: 0, scale: 0.9, y: 28 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: 18 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      style={{
        boxShadow: `0 28px 80px rgba(0,0,0,0.72), 0 0 0 1.5px ${goldAccent}80`,
      }}
      className={`relative w-full max-w-[1080px] mx-auto ${theme.shapeClass} ${theme.shellClass} overflow-hidden backdrop-blur-md`}
    >
      <StingerSweepOverlay color={goldAccent} />
      <BroadcastAccentSweep
        gradient="linear-gradient(90deg, #D97706 0%, #FEF08A 50%, #F59E0B 100%)"
        heightClass="h-[6px]"
      />

      <div
        className={`relative z-10 px-9 py-4 ${theme.headerBarClass} flex items-center justify-between gap-4`}
      >
        <div
          style={{ color: goldAccent }}
          className="flex items-center gap-2.5"
        >
          <Award className="w-5 h-5" />
          <span className="font-display text-xl font-extrabold tracking-[0.14em] uppercase">
            PLAYER OF THE MATCH
          </span>
        </div>
        <span className="text-sm font-bold text-slate-200 uppercase tracking-wider">
          {tournament?.name ?? match.matchNumber}
        </span>
      </div>

      <div className="relative z-10 p-10 flex items-center gap-9">
        <div className="relative shrink-0">
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.6, 0.35] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ background: `radial-gradient(circle, ${goldAccent}55 0%, transparent 70%)` }}
            className="absolute -inset-5 rounded-full pointer-events-none"
          />
          {matchedPlayer?.photoUrl && !photoFailed ? (
            <img
              src={matchedPlayer.photoUrl}
              alt={potmName}
              referrerPolicy="no-referrer"
              decoding="async"
              onError={() => setPhotoFailed(true)}
              style={{ borderColor: goldAccent }}
              className="relative z-10 w-36 h-36 rounded-2xl object-cover border-4 shadow-2xl"
            />
          ) : (
            <div className="relative z-10">
              {playerTeam ? (
                <HdTeamEmblem team={playerTeam} fallbackCode="MVP" size="xl" />
              ) : (
                <div
                  className={`w-28 h-28 rounded-2xl ${theme.insetPanelClass} flex items-center justify-center`}
                >
                  <Award style={{ color: goldAccent }} className="w-14 h-14" />
                </div>
              )}
            </div>
          )}
          <div
            style={{ background: 'linear-gradient(135deg, #FEF08A, #F59E0B)' }}
            className="absolute -top-3 -right-3 z-20 w-8 h-8 rounded-full flex items-center justify-center text-[#1A1002] border-2 border-white/80 shadow-lg"
          >
            <Crown className="w-4 h-4" />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 space-y-2.5"
        >
          <div
            style={{ color: goldAccent }}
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
        </motion.div>
      </div>
    </motion.div>
  );
};
