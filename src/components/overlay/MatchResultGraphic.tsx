import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Award, Crown, Shield, Sparkles, Trophy } from 'lucide-react';
import { OverlayRenderData, resolveMatchResultDetails } from './overlayUtils';
import { resolveOverlayTheme } from './overlayThemes';
import {
  BroadcastAccentSweep,
  HdTeamEmblem,
  StingerSweepOverlay,
} from './HdOverlayPrimitives';
import { VictoryCelebrationFx } from './VictoryCelebrationFx';

interface MatchResultGraphicProps {
  data: OverlayRenderData;
  celebrationIntensity?: 'full' | 'subtle';
  showProgressBar?: boolean;
  hideBackdropFx?: boolean;
}

export const MatchResultGraphic: React.FC<MatchResultGraphicProps> = ({
  data,
  celebrationIntensity = 'subtle',
  showProgressBar = false,
  hideBackdropFx = false,
}) => {
  const { match, tournament, teamA, teamB, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const result = resolveMatchResultDetails(data);
  const [potmPhotoFailed, setPotmPhotoFailed] = useState(false);

  useEffect(() => {
    setPotmPhotoFailed(false);
  }, [result.potmPlayer?.photoUrl]);

  const isWin = result.outcomeKind === 'WIN';
  const isTie = result.outcomeKind === 'TIE';
  const goldAccent = theme.isLight ? '#B45309' : '#F5C451';
  const goldLight = theme.isLight ? '#D97706' : '#FEF08A';
  const teamGlow = result.winnerTeam?.primaryColor || theme.primaryAccent;
  const teamSecondary = result.winnerTeam?.secondaryColor || theme.secondaryAccent;

  const headerTitle = isWin
    ? 'OFFICIAL WINNER · CHAMPIONS'
    : isTie
      ? 'MATCH TIED · THRILLING FINISH'
      : result.outcomeKind === 'NO_RESULT'
        ? 'OFFICIAL MATCH STATUS'
        : 'OFFICIAL MATCH RESULT';

  const championGradient = theme.isLight
    ? 'linear-gradient(135deg, rgba(255,255,255,0.97) 0%, rgba(254,243,199,0.96) 55%, rgba(255,251,235,0.97) 100%)'
    : 'linear-gradient(145deg, rgba(9,20,38,0.96) 0%, rgba(16,32,58,0.96) 52%, rgba(45,30,10,0.94) 100%)';

  const hasHighlights = Boolean(result.potmName || result.topBatter || result.topBowler);
  const teamAWon = isWin && Boolean(teamA && result.winnerTeam?.id === teamA.id);
  const teamBWon = isWin && Boolean(teamB && result.winnerTeam?.id === teamB.id);

  return (
    <div className="relative w-full max-w-[1260px] mx-auto flex items-center justify-center">
      {/* Standalone celebratory fireworks & confetti when not hosted inside full-stage ObsCanvasStage */}
      {isWin && !hideBackdropFx && (
        <div className="pointer-events-none absolute -inset-12 z-0 overflow-hidden rounded-3xl">
          <VictoryCelebrationFx
            primaryColor={teamGlow}
            secondaryColor={teamSecondary}
            intensity={celebrationIntensity}
          />
        </div>
      )}

      <motion.div
        data-testid="graphic-match-result"
        data-theme={theme.id}
        data-outcome={result.outcomeKind}
        initial={{ opacity: 0, scale: 0.84, y: 34 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 20 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: isWin ? championGradient : undefined,
          boxShadow: isWin
            ? `0 34px 96px rgba(0,0,0,0.78), 0 0 0 2px ${goldAccent}99, 0 0 56px ${teamGlow}36, inset 0 1px 0 rgba(255,255,255,0.45)`
            : undefined,
        }}
        className={`relative z-10 w-full ${theme.shapeClass} ${
          isWin ? '' : theme.shellClass
        } overflow-hidden backdrop-blur-md`}
      >
        {/* Top glossy specular bevel */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 opacity-20"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.05) 55%, rgba(255,255,255,0) 100%)',
          }}
        />

        {isWin && <StingerSweepOverlay color={goldLight} />}

        <BroadcastAccentSweep
          gradient={
            isWin
              ? 'linear-gradient(90deg, #D97706 0%, #FEF08A 48%, #F59E0B 100%)'
              : theme.accentLineStyle
          }
          heightClass="h-[7px]"
        />

        {/* Top Broadcast Header Strip */}
        <div
          style={
            isWin
              ? {
                  background: theme.isLight
                    ? 'linear-gradient(90deg, rgba(245,158,11,0.18), rgba(254,243,199,0.55), rgba(245,158,11,0.18))'
                    : 'linear-gradient(90deg, rgba(217,119,6,0.28), rgba(15,23,42,0.88), rgba(217,119,6,0.28))',
                }
              : undefined
          }
          className={`relative z-10 px-9 py-4 ${isWin ? 'border-b border-amber-400/25' : theme.headerBarClass} flex items-center justify-between gap-4`}
        >
          <div style={{ color: isWin ? goldLight : theme.secondaryAccent }} className="flex items-center gap-2.5">
            {isWin ? <Crown className="w-6 h-6" /> : <Trophy className="w-5 h-5" />}
            <span className="font-display text-xl font-extrabold tracking-[0.14em] uppercase">
              {headerTitle}
            </span>
          </div>
          <span
            style={{ color: theme.isLight ? '#0F172A' : '#E2E8F0' }}
            className="text-sm font-bold uppercase tracking-wider truncate"
          >
            {tournament?.name ?? match.matchNumber}
          </span>
        </div>

        {/* Center Winner Hero Showcase */}
        <div className="relative z-10 px-10 pt-9 pb-7 text-center space-y-6">
          <div className="flex flex-col items-center gap-4">
            {/* Trophy + Winning Emblem with expanding triple victory rings */}
            <div className="relative flex items-center justify-center">
              {isWin && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ scale: 0.65, opacity: 0.85 }}
                    animate={{ scale: 2.15, opacity: 0 }}
                    transition={{
                      duration: 1.9,
                      repeat: Infinity,
                      repeatDelay: 0.6,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ borderColor: goldAccent }}
                    className="pointer-events-none absolute w-28 h-28 rounded-full border-2 will-change-transform"
                  />
                  <motion.div
                    aria-hidden="true"
                    initial={{ scale: 0.65, opacity: 0.7 }}
                    animate={{ scale: 1.75, opacity: 0 }}
                    transition={{
                      duration: 1.9,
                      delay: 0.45,
                      repeat: Infinity,
                      repeatDelay: 0.6,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ borderColor: teamGlow }}
                    className="pointer-events-none absolute w-28 h-28 rounded-full border will-change-transform"
                  />
                </>
              )}

              <motion.div
                initial={{ scale: 0.45, rotate: -8, y: 18 }}
                animate={{ scale: 1, rotate: 0, y: 0 }}
                transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex items-center justify-center gap-5"
              >
                {isWin && (
                  <motion.div
                    animate={{ rotate: [0, -8, 8, 0], y: [0, -5, 0] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background: 'linear-gradient(145deg, #FEF08A 0%, #F59E0B 60%, #B45309 100%)',
                      boxShadow: '0 12px 32px rgba(245,158,11,0.55), inset 0 2px 1px rgba(255,255,255,0.75)',
                    }}
                    className="w-20 h-20 rounded-2xl flex items-center justify-center text-[#1A1002] border border-white/60"
                  >
                    <Trophy className="w-11 h-11" />
                  </motion.div>
                )}

                {result.winnerTeam ? (
                  <div className="relative">
                    <motion.div
                      animate={{ scale: [1, 1.06, 1] }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                      className="rounded-2xl"
                      style={{
                        boxShadow: `0 0 38px ${teamGlow}66, 0 14px 36px rgba(0,0,0,0.5)`,
                      }}
                    >
                      <HdTeamEmblem team={result.winnerTeam} fallbackCode="WIN" size="xl" />
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0, y: 10 }}
                      animate={{ scale: 1, y: 0 }}
                      transition={{ delay: 0.35, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        background: 'linear-gradient(135deg, #FEF08A, #F59E0B)',
                        boxShadow: '0 4px 12px rgba(245,158,11,0.55)',
                      }}
                      className="absolute -top-4 -right-4 w-9 h-9 rounded-full flex items-center justify-center text-[#1A1002] border-2 border-white/80"
                    >
                      <Crown className="w-5 h-5" />
                    </motion.div>
                  </div>
                ) : (
                  <div
                    style={{
                      background: 'linear-gradient(145deg, #334155, #0F172A)',
                      borderColor: theme.primaryAccent,
                    }}
                    className="w-24 h-24 rounded-2xl border-2 flex items-center justify-center"
                  >
                    <Trophy style={{ color: theme.secondaryAccent }} className="w-12 h-12" />
                  </div>
                )}
              </motion.div>
            </div>

            {/* Champion Title & Victory Margin */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.44, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2.5"
            >
              {result.marginBadge && (
                <div
                  style={{
                    background: isWin
                      ? 'linear-gradient(90deg, #D97706 0%, #FDE68A 50%, #F59E0B 100%)'
                      : `${theme.primaryAccent}24`,
                    color: isWin ? '#1A1102' : theme.primaryAccent,
                    boxShadow: isWin ? '0 8px 24px rgba(245,158,11,0.4)' : undefined,
                  }}
                  className="inline-flex items-center gap-2 px-5 py-1.5 rounded-full font-display text-base font-extrabold tracking-[0.18em] uppercase"
                >
                  {isWin && <Sparkles className="w-4 h-4" />}
                  <span>{result.marginBadge}</span>
                </div>
              )}

              <h2
                className={`font-display text-6xl font-extrabold leading-[1.02] tracking-tight ${theme.titleTextClass}`}
              >
                {result.headline}
                {isWin && (
                  <span style={{ color: goldLight }} className="ml-3">
                    WIN!
                  </span>
                )}
              </h2>

              <p className={`text-lg font-semibold ${theme.mutedTextClass}`}>
                {result.summaryText} · {match.matchNumber} · {match.venue}
              </p>
            </motion.div>
          </div>

          {/* Side-by-Side Final Score Comparison */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`grid grid-cols-2 gap-6 pt-5 border-t ${theme.dividerClass} text-left`}
          >
            {[
              { team: teamA, fallback: 'TMA', score: result.teamAScoreText, won: teamAWon },
              { team: teamB, fallback: 'TMB', score: result.teamBScoreText, won: teamBWon },
            ].map((row, idx) => (
              <div
                key={`res-tm-${idx}`}
                style={
                  row.won
                    ? {
                        borderColor: `${goldAccent}CC`,
                        background: theme.isLight
                          ? 'linear-gradient(135deg, rgba(254,243,199,0.8), rgba(255,255,255,0.92))'
                          : 'linear-gradient(135deg, rgba(217,119,6,0.22), rgba(15,23,42,0.82))',
                        boxShadow: `0 8px 28px rgba(245,158,11,0.22)`,
                      }
                    : undefined
                }
                className={`p-5 rounded-2xl border ${
                  row.won ? '' : `${theme.insetPanelClass} border-transparent`
                } flex items-center justify-between gap-4`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <HdTeamEmblem team={row.team} fallbackCode={row.fallback} size="md" />
                  <div className="min-w-0">
                    {row.won && (
                      <div
                        style={{ color: goldLight }}
                        className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.18em] uppercase mb-0.5"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>WINNER</span>
                      </div>
                    )}
                    <span className={`text-xl font-extrabold truncate block ${theme.titleTextClass}`}>
                      {row.team?.name ?? (idx === 0 ? 'Team A' : 'Team B')}
                    </span>
                  </div>
                </div>
                <span
                  style={{ color: row.won ? goldLight : theme.isLight ? '#334155' : '#CBD5E1' }}
                  className="font-mono-tabular text-2xl font-extrabold shrink-0"
                >
                  {row.score}
                </span>
              </div>
            ))}
          </motion.div>

          {/* Match Highlights Strip: Player of the Match · Top Batter · Top Bowler */}
          {hasHighlights && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className={`grid grid-cols-1 ${
                [result.potmName, result.topBatter, result.topBowler].filter(Boolean).length === 3
                  ? 'md:grid-cols-3'
                  : [result.potmName, result.topBatter, result.topBowler].filter(Boolean).length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-1'
              } gap-4 text-left`}
            >
              {result.potmName && (
                <div
                  className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5 border border-amber-400/25`}
                >
                  {result.potmPlayer?.photoUrl && !potmPhotoFailed ? (
                    <img
                      src={result.potmPlayer.photoUrl}
                      alt={result.potmName}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      onError={() => setPotmPhotoFailed(true)}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400 shrink-0"
                    />
                  ) : (
                    <div
                      style={{ background: `${goldAccent}22`, color: goldLight }}
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <Award className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p
                      style={{ color: goldLight }}
                      className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                    >
                      Player of the Match
                    </p>
                    <p className={`text-base font-extrabold truncate ${theme.titleTextClass}`}>
                      {result.potmName}
                    </p>
                    {result.potmStatText && (
                      <p className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                        {result.potmStatText}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {result.topBatter && (
                <div className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5`}>
                  <div
                    style={{ background: `${theme.primaryAccent}20`, color: theme.primaryAccent }}
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      style={{ color: theme.primaryAccent }}
                      className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                    >
                      Top Scorer
                    </p>
                    <p className={`text-base font-extrabold truncate ${theme.titleTextClass}`}>
                      {result.topBatter.name}
                    </p>
                    <p className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                      {result.topBatter.statLabel} · {result.topBatter.subLabel}
                    </p>
                  </div>
                </div>
              )}

              {result.topBowler && (
                <div className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5`}>
                  <div
                    style={{ background: `${theme.secondaryAccent}20`, color: theme.secondaryAccent }}
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  >
                    <Shield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p
                      style={{ color: theme.secondaryAccent }}
                      className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                    >
                      Best Bowler
                    </p>
                    <p className={`text-base font-extrabold truncate ${theme.titleTextClass}`}>
                      {result.topBowler.name}
                    </p>
                    <p className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                      {result.topBowler.statLabel} ({result.topBowler.subLabel})
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* Optional draining timer bar when triggered as a full celebration stinger */}
        {showProgressBar && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: 8.4, ease: 'linear' }}
            style={{
              transformOrigin: 'left center',
              background: 'linear-gradient(90deg, #D97706, #FEF08A, #F59E0B)',
            }}
            className="pointer-events-none absolute bottom-0 inset-x-0 h-[5px]"
          />
        )}
      </motion.div>
    </div>
  );
};
