import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Tv, ShieldAlert } from 'lucide-react';
import { Match, Team, Tournament } from '../types/vcl';
import { TeamCrest } from './VclLogo';

interface MatchPreviewModalProps {
  match: Match | null;
  teams: Team[];
  tournaments: Tournament[];
  onClose: () => void;
  onOpenAdmin?: () => void;
  onOpenPublicLive?: (matchId: string) => void;
  onOpenScorecard?: (matchId: string) => void;
  onOpenObsOverlay?: (matchId: string) => void;
}

export const MatchPreviewModal: React.FC<MatchPreviewModalProps> = ({
  match,
  teams,
  tournaments,
  onClose,
  onOpenAdmin,
  onOpenPublicLive,
  onOpenScorecard,
  onOpenObsOverlay,
}) => {
  if (!match) return null;

  const teamA = teams.find((t) => t.id === match.teamAId);
  const teamB = teams.find((t) => t.id === match.teamBId);
  const tournament = tournaments.find((t) => t.id === match.tournamentId);
  const battingTeam = teams.find((t) => t.id === match.battingTeamId);

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-labelledby="match-preview-title"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 8 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 8 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-2xl bg-[#10233D] border border-white/15 rounded-xl overflow-hidden text-white"
        >
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#071426]/60">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-300">
                <span
                  className={
                    match.status === 'LIVE'
                      ? 'font-semibold text-[#FF8A24]'
                      : match.status === 'UPCOMING'
                        ? 'font-semibold text-[#00D9FF]'
                        : 'font-semibold text-slate-300'
                  }
                >
                  {match.status}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{tournament?.name ?? 'Tournament Fixture'}</span>
              </div>
              <h2 id="match-preview-title" className="font-display text-2xl font-bold tracking-tight mt-0.5 truncate">
                {match.matchNumber}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close match preview"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {teamA && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-[#071426]/70 border border-white/10">
                  <TeamCrest
                    shortCode={teamA.shortCode}
                    primaryColor={teamA.primaryColor}
                    secondaryColor={teamA.secondaryColor}
                    logoUrl={teamA.logoUrl}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{teamA.name}</p>
                    <p className="text-xs text-slate-400">
                      {teamA.district} · Capt. {teamA.captainName}
                    </p>
                  </div>
                </div>
              )}
              {teamB && (
                <div className="flex items-center gap-3 p-4 rounded-lg bg-[#071426]/70 border border-white/10">
                  <TeamCrest
                    shortCode={teamB.shortCode}
                    primaryColor={teamB.primaryColor}
                    secondaryColor={teamB.secondaryColor}
                    logoUrl={teamB.logoUrl}
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{teamB.name}</p>
                    <p className="text-xs text-slate-400">
                      {teamB.district} · Capt. {teamB.captainName}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {match.status === 'LIVE' && match.scoreRuns !== undefined && (
              <div className="p-5 rounded-lg bg-[#071426] border border-[#00D9FF]/30 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#00D9FF] font-medium">
                      Innings {match.inningsNumber ?? 1} · {battingTeam?.name ?? 'Batting'}
                    </p>
                    <div className="flex items-baseline gap-3 mt-1">
                      <span className="font-mono-tabular text-4xl font-bold text-white">
                        {match.scoreRuns}/{match.scoreWickets ?? 0}
                      </span>
                      <span className="font-mono-tabular text-lg text-slate-300">
                        ({match.oversBowled} / {match.overs} ov)
                      </span>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular text-xs text-slate-300 space-y-1">
                    {match.currentRunRate !== undefined && (
                      <p>CRR: {match.currentRunRate.toFixed(2)}</p>
                    )}
                    {match.targetRuns !== undefined && (
                      <p className="text-[#FF8A24]">
                        Target: {match.targetRuns} · RRR: {match.requiredRunRate?.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>

                {match.batters && match.batters.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-white/10 text-sm">
                    {match.batters.map((b) => (
                      <div key={b.name} className="flex items-center justify-between">
                        <span className="text-slate-200">
                          {b.name}
                          {b.onStrike ? ' *' : ''}
                        </span>
                        <span className="font-mono-tabular text-white font-semibold">
                          {b.runs} ({b.balls})
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {match.bowler && (
                  <div className="flex items-center justify-between pt-3 border-t border-white/10 text-sm">
                    <span className="text-slate-300">Bowler: {match.bowler.name}</span>
                    <span className="font-mono-tabular text-slate-200">
                      {match.bowler.overs}-{match.bowler.maidens}-{match.bowler.runsConceded}-
                      {match.bowler.wickets}
                    </span>
                  </div>
                )}

                {match.recentBalls && match.recentBalls.length > 0 && (
                  <div className="flex items-center gap-2 pt-2">
                    <span className="text-xs text-slate-400 mr-1">Recent:</span>
                    {match.recentBalls.map((ball, idx) => (
                      <span
                        key={`${ball}-${idx}`}
                        className={`w-7 h-7 rounded flex items-center justify-center font-mono-tabular text-xs font-semibold border ${
                          ball === 'W'
                            ? 'bg-red-500/20 border-red-400/50 text-red-200'
                            : ball === '6' || ball === '4'
                              ? 'bg-[#00D9FF]/15 border-[#00D9FF]/40 text-[#00D9FF]'
                              : 'bg-white/5 border-white/10 text-slate-200'
                        }`}
                      >
                        {ball}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {match.status === 'COMPLETED' && match.resultSummary && (
              <div className="p-4 rounded-lg bg-[#071426]/80 border border-white/10 space-y-1">
                <p className="font-semibold text-[#00D9FF]">{match.resultSummary}</p>
                {match.playerOfMatch && (
                  <p className="text-sm text-slate-300">
                    Player of the Match: {match.playerOfMatch}
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#00D9FF] mt-0.5 shrink-0" />
                <span>{match.venue}</span>
              </div>
              <div className="flex items-start gap-2">
                <Tv className="w-4 h-4 text-[#FF8A24] mt-0.5 shrink-0" />
                <span>
                  {match.ballType} · {match.overs} Overs · {match.scheduledAt}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 border-t border-white/10 pt-4 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                {match.tossSummary}. Real-time public scorecards and transparent OBS Studio
                browser overlays are synced via Cloud Firestore.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-[#071426]/60">
            {onOpenObsOverlay && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenObsOverlay(match.id);
                }}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                OBS Overlay
              </button>
            )}
            {onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-white/15 text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Admin Console
              </button>
            )}
            {onOpenScorecard && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenScorecard(match.id);
                }}
                className="px-4 py-2 text-sm font-semibold rounded-lg border border-[#00D9FF]/40 text-[#00D9FF] hover:bg-[#00D9FF]/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Full Scorecard
              </button>
            )}
            {onOpenPublicLive ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPublicLive(match.id);
                }}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Open Full Match Center
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold rounded-lg bg-[#00D9FF] text-[#071426] hover:bg-[#33E1FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Close Preview
              </button>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
