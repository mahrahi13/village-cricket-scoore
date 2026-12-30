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
  const goldAccent = theme.id === 'midnight-pro' ? '#20C9F2' : '#FFC857';
  const goldLight = theme.id === 'midnight-pro' ? '#99E9FC' : '#FFE8B0';
  const teamGlow = result.winnerTeam?.primaryColor || theme.primaryAccent;
  const teamSecondary = result.winnerTeam?.secondaryColor || goldAccent;

  const headerTitle = isWin
    ? 'OFFICIAL WINNER · CHAMPIONS'
    : isTie
      ? 'MATCH TIED · THRILLING FINISH'
      : result.outcomeKind === 'NO_RESULT'
        ? 'OFFICIAL MATCH STATUS'
        : 'OFFICIAL MATCH RESULT';

  const championBg =
    theme.winnerVariant === 'obsidian-gold' || theme.winnerVariant === 'championship-crest'
      ? `linear-gradient(145deg, ${theme.surfaceBg} 0%, #14120B 56%, rgba(212,175,55,0.22) 100%)`
      : theme.winnerVariant === 'cyber-prism'
        ? 'linear-gradient(145deg, #06070B 0%, #101228 52%, rgba(168,85,247,0.24) 100%)'
        : `linear-gradient(145deg, ${theme.surfaceBg} 0%, #111C33 55%, rgba(255,200,87,0.18) 100%)`;

  const hasHighlights = Boolean(result.potmName || result.topBatter || result.topBowler);
  const teamAWon = isWin && Boolean(teamA && result.winnerTeam?.id === teamA.id);
  const teamBWon = isWin && Boolean(teamB && result.winnerTeam?.id === teamB.id);

  return (
    <div className="relative w-full max-w-[1260px] mx-auto flex items-center justify-center">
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
        initial={{ opacity: 0, scale: 0.88, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 18 }}
        transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: isWin ? championBg : undefined,
          boxShadow: isWin
            ? `0 32px 96px rgba(0,0,0,0.82), 0 0 0 2px ${goldAccent}99`
            : undefined,
        }}
        className={`relative z-10 w-full ${theme.shapeClass} ${
          isWin ? '' : theme.shellClass
        } overflow-hidden backdrop-blur-md`}
      >
        {isWin && <StingerSweepOverlay color={goldLight} />}

        <BroadcastAccentSweep
          gradient={
            isWin
              ? `linear-gradient(90deg, #B45309 0%, ${goldLight} 50%, ${goldAccent} 100%)`
              : theme.accentLineStyle
          }
          heightClass="h-[6px]"
        />

        {/* Header */}
        <div
          className={`relative z-10 px-9 py-3.5 ${
            isWin ? 'border-b border-white/12 bg-black/25' : theme.headerBarClass
          } flex items-center justify-between gap-4`}
        >
          <div style={{ color: isWin ? goldLight : theme.secondaryAccent }} className="flex items-center gap-2.5">
            {isWin ? <Crown className="w-5 h-5" /> : <Trophy className="w-5 h-5" />}
            <span className="font-display text-lg font-extrabold tracking-[0.18em] uppercase">
              {headerTitle}
            </span>
          </div>
          <span className="text-sm font-bold uppercase tracking-wider text-[#F8FAFC] truncate">
            {tournament?.name ?? match.matchNumber}
          </span>
        </div>

        {/* Center Winner Reveal Sequence */}
        <div className="relative z-10 px-10 pt-8 pb-7 text-center space-y-6">
          <div className="flex flex-col items-center gap-4">
            <div className="relative flex items-center justify-center">
              {isWin && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ scale: 0.65, opacity: 0.8 }}
                    animate={{ scale: 2.05, opacity: 0 }}
                    transition={{
                      duration: 1.9,
                      repeat: Infinity,
                      repeatDelay: 0.7,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ borderColor: goldAccent }}
                    className="pointer-events-none absolute w-28 h-28 rounded-full border-2 will-change-transform"
                  />
                  <motion.div
                    aria-hidden="true"
                    initial={{ scale: 0.65, opacity: 0.6 }}
                    animate={{ scale: 1.65, opacity: 0 }}
                    transition={{
                      duration: 1.9,
                      delay: 0.45,
                      repeat: Infinity,
                      repeatDelay: 0.7,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ borderColor: teamGlow }}
                    className="pointer-events-none absolute w-28 h-28 rounded-full border will-change-transform"
                  />
                </>
              )}

              <motion.div
                initial={{ scale: 0.5, y: 18 }}
                animate={{ scale: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="relative flex items-center justify-center gap-5"
              >
                {isWin && (
                  <motion.div
                    animate={{ rotate: [0, -6, 6, 0], y: [0, -4, 0] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                    style={{
                      background: `linear-gradient(145deg, ${goldLight} 0%, ${goldAccent} 62%, #B45309 100%)`,
                      boxShadow: `0 12px 30px ${goldAccent}55`,
                    }}
                    className="w-20 h-20 rounded-2xl flex items-center justify-center text-[#0B1220] border border-white/60"
                  >
                    <Trophy className="w-11 h-11" />
                  </motion.div>
                )}

                {result.winnerTeam ? (
                  <div className="relative">
                    <HdTeamEmblem team={result.winnerTeam} fallbackCode="WIN" size="xl" />
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.42, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      style={{ background: goldAccent }}
                      className="absolute -top-3.5 -right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-[#0B1220] border-2 border-white/80"
                    >
                      <Crown className="w-5 h-5" />
                    </motion.div>
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-2xl border-2 border-[#176BEB] bg-[#101A2E] flex items-center justify-center">
                    <Trophy style={{ color: goldAccent }} className="w-12 h-12" />
                  </div>
                )}
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2.5"
            >
              {result.marginBadge && (
                <div
                  style={{
                    background: isWin ? goldAccent : 'rgba(23,107,235,0.22)',
                    color: isWin ? '#0B1220' : '#F8FAFC',
                  }}
                  className="inline-flex items-center gap-2 px-5 py-1 rounded-full font-display text-base font-extrabold tracking-[0.18em] uppercase"
                >
                  {isWin && <Sparkles className="w-4 h-4" />}
                  <span>{result.marginBadge}</span>
                </div>
              )}

              <h2 className="font-display text-6xl font-black leading-[1.02] tracking-tight text-[#F8FAFC]">
                {result.headline}
                {isWin && (
                  <span style={{ color: goldLight }} className="ml-3">
                    WIN!
                  </span>
                )}
              </h2>

              <p className="text-lg font-semibold text-[#A7B3C8]">
                {result.summaryText} · {match.matchNumber}
                {match.venue ? ` · ${match.venue}` : ''}
              </p>
            </motion.div>
          </div>

          {/* Side-by-side Final Score */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
            className={`grid grid-cols-2 gap-5 pt-5 border-t ${theme.dividerClass} text-left`}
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
                        background: 'rgba(255,200,87,0.12)',
                      }
                    : undefined
                }
                className={`p-4 rounded-xl border ${
                  row.won ? '' : `${theme.insetPanelClass} border-white/10`
                } flex items-center justify-between gap-4`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <HdTeamEmblem team={row.team} fallbackCode={row.fallback} size="md" />
                  <div className="min-w-0">
                    {row.won && (
                      <div
                        style={{ color: goldLight }}
                        className="flex items-center gap-1 text-[11px] font-extrabold tracking-[0.18em] uppercase mb-0.5"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>WINNER</span>
                      </div>
                    )}
                    <span className="text-xl font-extrabold text-[#F8FAFC] truncate block">
                      {row.team?.name ?? (idx === 0 ? 'Team A' : 'Team B')}
                    </span>
                  </div>
                </div>
                <span
                  style={{ color: row.won ? goldLight : '#CBD5E1' }}
                  className="font-mono-tabular text-2xl font-black shrink-0"
                >
                  {row.score}
                </span>
              </div>
            ))}
          </motion.div>

          {/* POTM / Top Batter / Best Bowler when real data exists */}
          {hasHighlights && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className={`grid grid-cols-1 ${
                [result.potmName, result.topBatter, result.topBowler].filter(Boolean).length === 3
                  ? 'md:grid-cols-3'
                  : [result.potmName, result.topBatter, result.topBowler].filter(Boolean).length === 2
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-1'
              } gap-4 text-left`}
            >
              {result.potmName && (
                <div className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5 border border-[#FFC857]/35`}>
                  {result.potmPlayer?.photoUrl && !potmPhotoFailed ? (
                    <img
                      src={result.potmPlayer.photoUrl}
                      alt={result.potmName}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      onError={() => setPotmPhotoFailed(true)}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-[#FFC857] shrink-0"
                    />
                  ) : (
                    <div
                      style={{ background: 'rgba(255,200,87,0.2)', color: goldLight }}
                      className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    >
                      <Award className="w-6 h-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p style={{ color: goldLight }} className="text-[11px] font-extrabold uppercase tracking-[0.14em]">
                      Player of the Match
                    </p>
                    <p className="text-base font-extrabold text-[#F8FAFC] truncate">{result.potmName}</p>
                    {result.potmStatText && (
                      <p className="font-mono-tabular text-xs font-bold text-[#A7B3C8]">{result.potmStatText}</p>
                    )}
                  </div>
                </div>
              )}

              {result.topBatter && (
                <div className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5`}>
                  <div className="w-11 h-11 rounded-xl bg-[#20C9F2]/20 text-[#20C9F2] flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#20C9F2]">
                      Top Scorer
                    </p>
                    <p className="text-base font-extrabold text-[#F8FAFC] truncate">{result.topBatter.name}</p>
                    <p className="font-mono-tabular text-xs font-bold text-[#A7B3C8]">
                      {result.topBatter.statLabel} · {result.topBatter.subLabel}
                    </p>
                  </div>
                </div>
              )}

              {result.topBowler && (
                <div className={`p-4 rounded-xl ${theme.insetPanelClass} flex items-center gap-3.5`}>
                  <div className="w-11 h-11 rounded-xl bg-[#C7F36B]/20 text-[#C7F36B] flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#C7F36B]">
                      Best Bowler
                    </p>
                    <p className="text-base font-extrabold text-[#F8FAFC] truncate">{result.topBowler.name}</p>
                    <p className="font-mono-tabular text-xs font-bold text-[#A7B3C8]">
                      {result.topBowler.statLabel} ({result.topBowler.subLabel})
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {showProgressBar && (
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: 8.4, ease: 'linear' }}
            style={{
              transformOrigin: 'left center',
              background: `linear-gradient(90deg, #B45309, ${goldLight}, ${goldAccent})`,
            }}
            className="pointer-events-none absolute bottom-0 inset-x-0 h-[5px]"
          />
        )}
      </motion.div>
    </div>
  );
};
