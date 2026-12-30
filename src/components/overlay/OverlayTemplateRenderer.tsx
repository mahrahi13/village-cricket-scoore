import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { Team } from '../../types/vcl';
import {
  computeRemainingRunsAndBalls,
  extractDisplayBatters,
  extractDisplayBowler,
  extractOverBallDisplay,
  type OverlayAnimationEvent,
  type OverlayRenderData,
} from './overlayUtils';
import {
  getBallShapeClass,
  getThemedBallBadgeTone,
  resolveOverlayTheme,
  type OverlayThemeDefinition,
} from './overlayThemes';
import {
  AnimatedScoreTicker,
  HdTeamEmblem,
  ScoreboardEventRibbon,
  ScoreboardEventWave,
  getEventFxPalette,
} from './HdOverlayPrimitives';
import {
  getPlacementAlignClass,
  type OverlayAnimationIntensityMode,
  type OverlayPlacement,
  type OverlaySizeMode,
  type OverlayTemplateId,
  type OverlayVisibilityConfig,
} from './overlayDesignSystem';

export interface OverlayTemplateRendererProps {
  templateId: OverlayTemplateId;
  data: OverlayRenderData;
  visibility: OverlayVisibilityConfig;
  activeAlert?: OverlayAnimationEvent | null;
  sizeMode?: OverlaySizeMode;
  placement?: OverlayPlacement;
  sponsorText?: string;
  animationIntensity?: OverlayAnimationIntensityMode;
  isVertical?: boolean;
  /** Optional local preview trigger from Design Studio to demonstrate Batter Swap animation */
  previewSwapTick?: number;
}

function getTeamDisplay(
  team: Team | undefined,
  fallback: string,
  vis: OverlayVisibilityConfig
): string {
  if (!vis.showTeamFullNames && !vis.showTeamAbbreviations) return '';
  if (vis.showTeamFullNames && team?.name) return team.name;
  if (vis.showTeamAbbreviations && team?.shortCode) return team.shortCode;
  return team?.shortCode ?? team?.name ?? fallback;
}

function getStatusLabel(status: string): string {
  if (status === 'LIVE') return 'LIVE';
  if (status === 'INNINGS_BREAK') return 'BREAK';
  if (status === 'COMPLETED') return 'FINAL';
  return 'UPCOMING';
}

const BallChips: React.FC<{
  balls: string[];
  label?: string;
  theme: OverlayThemeDefinition;
  vis: OverlayVisibilityConfig;
  legalBalls: number;
  fxActive: boolean;
  fxAccent?: string;
  compact?: boolean;
  showEmptyDots?: boolean;
}> = ({
  balls,
  label,
  theme,
  vis,
  legalBalls,
  fxActive,
  fxAccent,
  compact = false,
  showEmptyDots = true,
}) => {
  if (!vis.showLastSixBalls && !vis.showCurrentOverBalls) return null;
  const visible = balls.slice(-8);
  const legalInOver = visible.filter(
    (b) => !b.includes('Wd') && !b.includes('Nb') && !b.includes('Pen') && b !== 'DB'
  ).length;
  const emptyCount = showEmptyDots ? Math.max(0, 6 - legalInOver) : 0;
  const shapeClass = getBallShapeClass(theme.ballShapeVariant, compact);
  const isSkew = theme.ballShapeVariant === 'skew-chip';

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {label && (
        <span
          className={`text-[11px] font-extrabold uppercase tracking-[0.14em] shrink-0 ${theme.labelTextClass}`}
        >
          {label}
        </span>
      )}
      <div className="flex items-center gap-1.5 flex-wrap">
        {visible.map((ball, i) => {
          const isLast = fxActive && i === visible.length - 1;
          const tone = vis.showDeliveryMarkers
            ? getThemedBallBadgeTone(ball, theme)
            : theme.ballDefaultClass;
          return (
            <motion.span
              key={`${ball}-${i}-${legalBalls}`}
              initial={false}
              animate={isLast ? { scale: [1, 1.18, 1] } : { scale: 1 }}
              transition={{ duration: 0.28 }}
              style={isLast && fxAccent ? { boxShadow: `0 0 0 2px ${fxAccent}` } : undefined}
              className={`${shapeClass} ${compact ? 'text-[11px]' : 'text-xs'} flex items-center justify-center font-mono-tabular font-extrabold border ${tone}`}
            >
              <span className={isSkew ? 'skew-x-12 inline-block' : undefined}>{ball}</span>
            </motion.span>
          );
        })}
        {Array.from({ length: emptyCount }).map((_, idx) => (
          <span
            key={`empty-${idx}`}
            className={`${shapeClass} border border-dashed flex items-center justify-center opacity-35 text-xs border-white/40 text-white/60`}
            aria-hidden="true"
          >
            <span className={isSkew ? 'skew-x-12 inline-block' : undefined}>·</span>
          </span>
        ))}
      </div>
    </div>
  );
};

interface BatterRowProps {
  name: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: string;
  isStriker: boolean;
  theme: OverlayThemeDefinition;
  vis: OverlayVisibilityConfig;
  swapPulse: boolean;
  showGridCols?: boolean;
}

const BatterRow: React.FC<BatterRowProps> = ({
  name,
  runs,
  balls,
  fours,
  sixes,
  strikeRate,
  isStriker,
  theme,
  vis,
  swapPulse,
  showGridCols = false,
}) => {
  return (
    <motion.div
      layout
      initial={false}
      animate={
        swapPulse
          ? {
              x: isStriker ? [-18, 0] : [18, 0],
              opacity: [0.65, 1],
            }
          : { x: 0, opacity: 1 }
      }
      transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
      className={`flex items-center justify-between gap-2 min-w-0 px-2.5 py-1 rounded-md transition-colors ${
        isStriker ? 'bg-white/[0.06]' : 'bg-transparent'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {vis.showStrikerIndicator && (
          <span
            style={{
              backgroundColor: isStriker ? theme.strikerAccent : 'transparent',
            }}
            className={`w-1.5 h-5 rounded-full shrink-0 transition-all duration-300 ${
              isStriker ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          />
        )}
        <span
          className={`text-[19px] leading-tight truncate ${
            isStriker
              ? `font-extrabold ${theme.titleTextClass}`
              : `font-semibold ${theme.mutedTextClass}`
          }`}
        >
          {name}
          {isStriker && vis.showStrikerIndicator ? (
            <span style={{ color: theme.strikerAccent }} className="ml-1">
              *
            </span>
          ) : null}
        </span>
      </div>

      {showGridCols ? (
        <div className="flex items-center gap-2.5 font-mono-tabular shrink-0 text-sm">
          {vis.showBatterRunsBalls && (
            <span className={`font-black text-base min-w-[56px] text-right ${isStriker ? theme.titleTextClass : theme.mutedTextClass}`}>
              {runs}
              <span className="text-xs font-medium opacity-75 ml-0.5">({balls})</span>
            </span>
          )}
          {vis.showBatterBoundaries && (
            <>
              <span className="text-[11px] font-semibold text-[#20C9F2] min-w-[30px] text-right">
                {fours}×4
              </span>
              <span className="text-[11px] font-semibold text-[#FFC857] min-w-[30px] text-right">
                {sixes}×6
              </span>
              <span className={`text-[11px] font-bold min-w-[44px] text-right ${theme.mutedTextClass}`}>
                {strikeRate}
              </span>
            </>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-2.5 shrink-0 font-mono-tabular">
          {vis.showBatterBoundaries && balls > 0 && (
            <span className={`text-[11px] font-semibold hidden xl:inline ${theme.mutedTextClass} opacity-80`}>
              {fours}×4 {sixes}×6
            </span>
          )}
          {vis.showBatterRunsBalls && (
            <span
              className={`text-[19px] leading-none font-black ${
                isStriker ? theme.titleTextClass : theme.mutedTextClass
              }`}
            >
              {runs}
              <span className="text-sm font-semibold ml-1 opacity-75">({balls})</span>
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
};

/**
 * PRIME BROADCAST 2.0 multi-theme scoreboard renderer.
 * Renders 10 genuinely distinct broadcast layout architectures with real player names,
 * integrated 5-section structure, and event-driven Batter Swap cross-slide animation.
 */
export const OverlayTemplateRenderer: React.FC<OverlayTemplateRendererProps> = ({
  templateId,
  data,
  visibility: vis,
  activeAlert,
  placement = 'center',
  sponsorText,
  animationIntensity = 'standard',
  isVertical = false,
  previewSwapTick = 0,
}) => {
  const { match, tournament, battingTeam, bowlingTeam, players, scoreState } = data;
  const theme = resolveOverlayTheme(templateId || data.settings.overlayTheme);
  const entityContext = { players, battingTeam, bowlingTeam };
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match, entityContext);
  const bowler = extractDisplayBowler(scoreState, match, entityContext);
  const overDisplay = extractOverBallDisplay(scoreState);
  const overBalls = overDisplay.balls;
  const chase = computeRemainingRunsAndBalls(scoreState, match);
  const alignClass = getPlacementAlignClass(placement);

  const crr =
    scoreState.legalBalls > 0 ? (scoreState.runs * 6) / scoreState.legalBalls : 0;
  const showChase = chase.runsNeeded !== undefined && scoreState.targetRuns !== undefined;
  const rrr =
    showChase && chase.ballsRemaining > 0
      ? (chase.runsNeeded! * 6) / chase.ballsRemaining
      : undefined;

  const fxPalette =
    animationIntensity === 'off'
      ? null
      : getEventFxPalette(activeAlert?.type ?? null, theme.primaryAccent);
  const fxActive = Boolean(fxPalette);

  const batName = getTeamDisplay(battingTeam, 'BAT', vis);
  const bowlName = getTeamDisplay(bowlingTeam, 'BOWL', vis);
  const statusLabel = getStatusLabel(match.status);
  const matchHeaderLabel =
    tournament?.name || (match.matchNumber ? `Match ${match.matchNumber}` : 'VILLAGE CRICKET LIVE');
  const formatTag = `${match.ballType || match.format} · ${chase.totalOvers} OV`;
  const effectiveSponsor = sponsorText?.trim() || '';
  const hasVisibleBatters =
    (vis.showStriker && Boolean(striker.name)) ||
    (vis.showNonStriker && Boolean(nonStriker?.name));
  const hasVisibleBowler = vis.showBowlerName && Boolean(bowler.name);

  // Real Batter Swap detection — ignores initial mount and identical refreshes!
  const prevStrikerKeyRef = useRef<string | null>(null);
  const prevPairRef = useRef<string>('');
  const prevPreviewTickRef = useRef<number>(previewSwapTick);
  const swapTimerRef = useRef<number | undefined>(undefined);
  const [swapPulse, setSwapPulse] = useState(false);
  const [previewFlipped, setPreviewFlipped] = useState(false);

  const strikerKey = (scoreState.strikerId || striker.name || '').trim().toLowerCase();
  const nonStrikerKey = (scoreState.nonStrikerId || nonStriker?.name || '').trim().toLowerCase();
  const pairSetKey = [strikerKey, nonStrikerKey].filter(Boolean).sort().join('|');

  useEffect(() => {
    if (animationIntensity === 'off') {
      prevStrikerKeyRef.current = strikerKey;
      prevPairRef.current = pairSetKey;
      return;
    }
    const prevStriker = prevStrikerKeyRef.current;
    const prevPair = prevPairRef.current;
    if (
      prevStriker !== null &&
      strikerKey &&
      prevStriker !== strikerKey &&
      pairSetKey &&
      pairSetKey === prevPair
    ) {
      setSwapPulse(true);
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
      swapTimerRef.current = window.setTimeout(() => setSwapPulse(false), 680);
    }
    prevStrikerKeyRef.current = strikerKey;
    prevPairRef.current = pairSetKey;
  }, [strikerKey, pairSetKey, animationIntensity]);

  // Design Studio demo-only swap preview trigger (never touches Firestore or real match state)
  useEffect(() => {
    if (previewSwapTick === prevPreviewTickRef.current) return;
    prevPreviewTickRef.current = previewSwapTick;
    if (animationIntensity === 'off') return;
    setPreviewFlipped((f) => !f);
    setSwapPulse(true);
    if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    swapTimerRef.current = window.setTimeout(() => setSwapPulse(false), 700);
  }, [previewSwapTick, animationIntensity]);

  useEffect(() => {
    return () => {
      if (swapTimerRef.current) window.clearTimeout(swapTimerRef.current);
    };
  }, []);

  const topBatter =
    previewFlipped && nonStriker?.name ? { ...nonStriker, isStriker: true } : { ...striker, isStriker: true };
  const secondBatter =
    previewFlipped && nonStriker?.name
      ? { ...striker, isStriker: false }
      : nonStriker?.name
        ? { ...nonStriker, isStriker: false }
        : null;

  const teamAccentColor = battingTeam?.primaryColor || theme.primaryAccent;

  // Integrated Section A: Broadcast Header Strip
  const renderBroadcastHeader = (extraClass = '') => {
    if (
      !vis.showTournamentName &&
      !vis.showMatchStatus &&
      !vis.showVenue &&
      !(vis.showSponsorText && effectiveSponsor) &&
      !(vis.showTarget && showChase) &&
      !fxPalette
    ) {
      return null;
    }
    return (
      <div
        className={`px-6 py-1.5 flex items-center justify-between gap-4 text-[13px] font-semibold ${theme.headerBarClass} ${extraClass}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {vis.showMatchStatus && (
            <span
              className={`px-2 py-0.5 rounded-[4px] text-[11px] font-black tracking-[0.14em] uppercase shrink-0 inline-flex items-center gap-1.5 ${
                match.status === 'LIVE'
                  ? 'bg-[#FF4D5D] text-white'
                  : match.status === 'COMPLETED'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-600 text-white'
              }`}
            >
              {match.status === 'LIVE' && (
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
              )}
              {statusLabel}
            </span>
          )}
          {vis.showTournamentName && (
            <span className="text-[#F8FAFC] font-bold tracking-wide truncate">
              {matchHeaderLabel}
            </span>
          )}
          <span className="text-[#A7B3C8] text-[11px] font-mono-tabular font-semibold uppercase hidden md:inline shrink-0">
            {formatTag}
          </span>
          {vis.showVenue && match.venue && (
            <span className="text-[#A7B3C8] truncate hidden xl:inline">· {match.venue}</span>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {fxPalette && animationIntensity === 'standard' && activeAlert && (
            <ScoreboardEventRibbon
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
          {vis.showTarget && showChase && (
            <span
              style={{ color: '#FFC857' }}
              className="font-mono-tabular text-xs font-extrabold tracking-wide"
            >
              TARGET {scoreState.targetRuns} · NEED {chase.runsNeeded} ({chase.ballsRemaining}b)
            </span>
          )}
          {vis.showSponsorText && effectiveSponsor && (
            <span className="text-[#A7B3C8] uppercase tracking-[0.14em] text-[11px] font-bold">
              {effectiveSponsor}
            </span>
          )}
        </div>
      </div>
    );
  };

  // Native 9:16 Vertical Portrait Scoreboard
  if (isVertical) {
    return (
      <div className={`w-full max-w-[940px] ${alignClass}`}>
        <div
          data-testid={`overlay-theme-bar-${theme.id}`}
          data-layout-variant={theme.layoutVariant}
          className={`relative overflow-hidden ${theme.shapeClass} ${theme.shellClass}`}
        >
          <div className="h-[4px] w-full" style={{ background: theme.accentLineStyle }} />
          {fxPalette && activeAlert && (
            <ScoreboardEventWave
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}

          {renderBroadcastHeader()}

          <div className="px-6 py-5 flex items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <span
                className="w-1.5 h-14 rounded-full shrink-0"
                style={{ backgroundColor: teamAccentColor }}
                aria-hidden="true"
              />
              {vis.showTeamLogos && battingTeam && (
                <HdTeamEmblem team={battingTeam} size="lg" />
              )}
              <div className="min-w-0">
                {batName && (
                  <p className={`font-display text-4xl font-extrabold leading-none truncate ${theme.titleTextClass}`}>
                    {batName}
                  </p>
                )}
                {bowlName && (
                  <p className={`text-lg font-medium mt-1 truncate ${theme.mutedTextClass}`}>
                    vs {bowlName}
                    {vis.showInningsLabel ? ` · INN ${scoreState.inningsNumber}` : ''}
                  </p>
                )}
              </div>
            </div>

            {vis.showRunsWickets && (
              <div
                style={
                  theme.scoreBlockClip ? { clipPath: theme.scoreBlockClip } : undefined
                }
                className={`px-7 py-3 rounded-xl text-right shrink-0 ${theme.scoreBlockClass}`}
              >
                <AnimatedScoreTicker
                  value={`${scoreState.runs}/${scoreState.wickets}`}
                  className={`font-mono-tabular text-5xl font-black leading-none ${theme.scoreTextClass}`}
                />
                {vis.showOvers && (
                  <span className={`font-mono-tabular text-base font-bold mt-1 block ${theme.scoreTextClass} opacity-90`}>
                    {scoreState.oversDisplay}/{chase.totalOvers} OV
                  </span>
                )}
              </div>
            )}
          </div>

          {(vis.showCurrentRunRate || (vis.showTarget && showChase)) && (
            <div
              className={`mx-6 mb-4 px-4 py-2 rounded-lg flex flex-wrap items-center justify-between gap-3 text-base font-bold ${theme.targetStripClass}`}
            >
              {vis.showTarget && showChase ? (
                <span>
                  Need {chase.runsNeeded} off {chase.ballsRemaining} balls
                </span>
              ) : (
                <span className="uppercase text-sm tracking-wider opacity-85">
                  Innings {scoreState.inningsNumber}
                </span>
              )}
              <div className="flex items-center gap-4 font-mono-tabular">
                {vis.showCurrentRunRate && <span>CRR {crr.toFixed(2)}</span>}
                {vis.showRequiredRunRate && rrr !== undefined && <span>RRR {rrr.toFixed(2)}</span>}
              </div>
            </div>
          )}

          {(hasVisibleBatters || hasVisibleBowler || vis.showLastSixBalls || vis.showCurrentOverBalls) && (
            <div className={`px-6 pb-5 pt-3 border-t space-y-3 ${theme.dividerClass}`}>
              {hasVisibleBatters && (
                <div className={`p-2 rounded-lg space-y-1 ${theme.insetPanelClass}`}>
                  {vis.showStriker && topBatter.name && (
                    <BatterRow
                      {...topBatter}
                      isStriker
                      theme={theme}
                      vis={vis}
                      swapPulse={swapPulse}
                    />
                  )}
                  {vis.showNonStriker && secondBatter?.name && (
                    <BatterRow
                      {...secondBatter}
                      isStriker={false}
                      theme={theme}
                      vis={vis}
                      swapPulse={swapPulse}
                    />
                  )}
                </div>
              )}

              {(hasVisibleBowler || vis.showLastSixBalls || vis.showCurrentOverBalls) && (
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  {hasVisibleBowler && (
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`text-xs font-extrabold uppercase tracking-wider ${theme.labelTextClass}`}>
                        BOWL
                      </span>
                      <span className={`text-xl font-bold truncate ${theme.titleTextClass}`}>
                        {bowler.name}
                      </span>
                      {vis.showBowlerFigures && (
                        <span className={`font-mono-tabular text-lg font-bold ${theme.mutedTextClass}`}>
                          {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                        </span>
                      )}
                    </div>
                  )}
                  <BallChips
                    balls={overBalls}
                    label={overDisplay.label}
                    theme={theme}
                    vis={vis}
                    legalBalls={scoreState.legalBalls}
                    fxActive={fxActive}
                    fxAccent={fxPalette?.accent}
                    compact
                    showEmptyDots={!overDisplay.isCompletedOver}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // LAYOUT VARIANT 1: Scoreline Ultra (compact single-band low-profile broadcast ribbon)
  if (theme.layoutVariant === 'ultra-compact') {
    return (
      <div className={`w-full max-w-[1620px] ${alignClass}`}>
        <div
          data-testid={`overlay-theme-bar-${theme.id}`}
          data-layout-variant={theme.layoutVariant}
          className={`relative overflow-hidden ${theme.shapeClass} ${theme.shellClass}`}
        >
          {fxPalette && activeAlert && (
            <ScoreboardEventWave
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
          <div className="h-[3px] w-full" style={{ background: theme.accentLineStyle }} />
          <div className="px-5 py-2.5 flex items-center justify-between gap-5 min-h-[68px]">
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              {vis.showMatchStatus && match.status === 'LIVE' && (
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF4D5D] animate-pulse shrink-0" aria-hidden="true" />
              )}
              <span
                className="w-1 h-9 rounded-full shrink-0"
                style={{ backgroundColor: teamAccentColor }}
                aria-hidden="true"
              />
              {vis.showTeamLogos && battingTeam && (
                <HdTeamEmblem team={battingTeam} size="sm" />
              )}
              {batName && (
                <span className={`font-display text-2xl font-black tracking-tight truncate ${theme.titleTextClass}`}>
                  {battingTeam?.shortCode || batName}
                </span>
              )}
              {vis.showRunsWickets && (
                <div className={`px-4 py-1.5 rounded-md flex items-baseline gap-2.5 ${theme.scoreBlockClass}`}>
                  <AnimatedScoreTicker
                    value={`${scoreState.runs}/${scoreState.wickets}`}
                    className={`font-mono-tabular text-3xl font-black leading-none ${theme.scoreTextClass}`}
                  />
                  {vis.showOvers && (
                    <span className="font-mono-tabular text-sm font-bold text-white/90">
                      {scoreState.oversDisplay}
                    </span>
                  )}
                </div>
              )}
              {vis.showCurrentRunRate && (
                <span className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                  CRR {crr.toFixed(2)}
                </span>
              )}
            </div>

            {hasVisibleBatters && (
              <div className="flex items-center gap-4 min-w-0 flex-1 justify-center border-x border-white/10 px-4">
                {vis.showStriker && topBatter.name && (
                  <motion.span
                    key={`uc-s-${topBatter.name}`}
                    animate={swapPulse ? { x: [-12, 0] } : { x: 0 }}
                    className="text-base font-extrabold text-white truncate"
                  >
                    {topBatter.name}
                    {vis.showStrikerIndicator ? <span className="text-[#C7F36B] ml-1">*</span> : null}{' '}
                    <span className="font-mono-tabular text-sm text-[#A7B3C8]">
                      {topBatter.runs}({topBatter.balls})
                    </span>
                  </motion.span>
                )}
                {vis.showNonStriker && secondBatter?.name && (
                  <span className="text-base font-semibold text-[#A7B3C8] truncate hidden lg:inline">
                    {secondBatter.name}{' '}
                    <span className="font-mono-tabular text-sm opacity-80">
                      {secondBatter.runs}({secondBatter.balls})
                    </span>
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center gap-4 shrink-0">
              {hasVisibleBowler && (
                <span className="text-sm font-bold text-white hidden xl:inline">
                  {bowler.name}{' '}
                  <span className="font-mono-tabular text-[#93C5FD]">
                    {bowler.wickets}-{bowler.runsConceded} ({bowler.overs})
                  </span>
                </span>
              )}
              <BallChips
                balls={overBalls}
                theme={theme}
                vis={vis}
                legalBalls={scoreState.legalBalls}
                fxActive={fxActive}
                fxAccent={fxPalette?.accent}
                compact
                showEmptyDots={false}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LAYOUT VARIANT 2: Royal Championship (Centered metallic gold hero score!)
  if (theme.layoutVariant === 'royal-centerpiece') {
    return (
      <div className={`w-full max-w-[1720px] ${alignClass}`}>
        <div
          data-testid={`overlay-theme-bar-${theme.id}`}
          data-layout-variant={theme.layoutVariant}
          className={`relative overflow-hidden ${theme.shapeClass} ${theme.shellClass}`}
        >
          {fxPalette && activeAlert && (
            <ScoreboardEventWave
              eventId={activeAlert.eventId}
              eventType={activeAlert.type}
              themePrimary={theme.primaryAccent}
            />
          )}
          <div className="h-[4px] w-full" style={{ background: theme.accentLineStyle }} />
          {renderBroadcastHeader()}

          <div className="grid grid-cols-12 items-stretch min-h-[106px]">
            {/* Left: Batters */}
            <div className="col-span-4 px-5 py-2.5 flex flex-col justify-center gap-0.5 min-w-0">
              {vis.showStriker && topBatter.name && (
                <BatterRow
                  {...topBatter}
                  isStriker
                  theme={theme}
                  vis={vis}
                  swapPulse={swapPulse}
                />
              )}
              {vis.showNonStriker && secondBatter?.name && (
                <BatterRow
                  {...secondBatter}
                  isStriker={false}
                  theme={theme}
                  vis={vis}
                  swapPulse={swapPulse}
                />
              )}
            </div>

            {/* Center: Royal Team + Hero Gold Scoreboard */}
            <div className={`col-span-4 border-x ${theme.dividerClass} flex items-stretch`}>
              <div className="flex items-center gap-3 px-4 py-2 min-w-0 flex-1 justify-end text-right">
                <div className="min-w-0">
                  {batName && (
                    <p className={`font-display text-3xl font-black leading-none truncate ${theme.titleTextClass}`}>
                      {battingTeam?.shortCode || batName}
                    </p>
                  )}
                  <p className="font-mono-tabular text-xs font-bold text-[#F5DC87] mt-1">
                    {vis.showCurrentRunRate ? `CRR ${crr.toFixed(2)}` : ''}
                    {vis.showRequiredRunRate && rrr !== undefined ? ` · RRR ${rrr.toFixed(2)}` : ''}
                  </p>
                </div>
                {vis.showTeamLogos && battingTeam && (
                  <HdTeamEmblem team={battingTeam} size="md" />
                )}
              </div>
              {vis.showRunsWickets && (
                <div className={`px-7 py-2.5 flex flex-col items-center justify-center shrink-0 min-w-[186px] ${theme.scoreBlockClass}`}>
                  <AnimatedScoreTicker
                    value={`${scoreState.runs}/${scoreState.wickets}`}
                    className={`font-mono-tabular text-5xl font-black leading-none ${theme.scoreTextClass}`}
                  />
                  {vis.showOvers && (
                    <span className={`font-mono-tabular text-xs font-black tracking-widest mt-1 ${theme.scoreTextClass} opacity-90`}>
                      {scoreState.oversDisplay}/{chase.totalOvers} OV
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right: Bowler & Over */}
            <div className="col-span-4 px-5 py-2.5 flex flex-col justify-center gap-2 min-w-0">
              {hasVisibleBowler && (
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${theme.labelTextClass}`}>
                      BOWL
                    </span>
                    <span className={`text-lg font-extrabold truncate ${theme.titleTextClass}`}>
                      {bowler.name}
                    </span>
                  </div>
                  {vis.showBowlerFigures && (
                    <span className="font-mono-tabular text-base font-black text-[#F5DC87] shrink-0">
                      {bowler.overs}-{bowler.maidens}-{bowler.runsConceded}-{bowler.wickets}
                    </span>
                  )}
                </div>
              )}
              <BallChips
                balls={overBalls}
                label={overDisplay.label}
                theme={theme}
                vis={vis}
                legalBalls={scoreState.legalBalls}
                fxActive={fxActive}
                fxAccent={fxPalette?.accent}
                showEmptyDots={!overDisplay.isCompletedOver}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // LAYOUT VARIANT 3: Glass Studio (separated floating translucent studio modules)
  if (theme.layoutVariant === 'frosted-float') {
    return (
      <div className={`w-full max-w-[1720px] ${alignClass} space-y-2`}>
        <div
          data-testid={`overlay-theme-bar-${theme.id}`}
          data-layout-variant={theme.layoutVariant}
          className="relative flex items-stretch gap-3"
        >
          {/* Floating Left Module: Team + Score */}
          <div className={`relative overflow-hidden flex-none flex items-center gap-5 px-5 py-3 ${theme.shapeClass} ${theme.shellClass}`}>
            {fxPalette && activeAlert && (
              <ScoreboardEventWave
                eventId={activeAlert.eventId}
                eventType={activeAlert.type}
                themePrimary={theme.primaryAccent}
              />
            )}
            {vis.showTeamLogos && battingTeam && (
              <HdTeamEmblem team={battingTeam} size="md" />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {vis.showMatchStatus && match.status === 'LIVE' && (
                  <span className="w-2 h-2 rounded-full bg-[#FF4D5D] animate-pulse" aria-hidden="true" />
                )}
                {batName && (
                  <p className={`font-display text-3xl font-extrabold leading-none truncate ${theme.titleTextClass}`}>
                    {batName}
                  </p>
                )}
              </div>
              <p className={`text-xs font-semibold mt-1 ${theme.mutedTextClass}`}>
                {bowlName ? `vs ${bowlName}` : matchHeaderLabel}
                {vis.showCurrentRunRate ? ` · CRR ${crr.toFixed(2)}` : ''}
              </p>
            </div>
            {vis.showRunsWickets && (
              <div className={`px-6 py-2.5 rounded-xl text-center shrink-0 ${theme.scoreBlockClass}`}>
                <AnimatedScoreTicker
                  value={`${scoreState.runs}/${scoreState.wickets}`}
                  className="font-mono-tabular text-5xl font-black leading-none text-white"
                />
                {vis.showOvers && (
                  <span className="font-mono-tabular text-xs font-bold text-white/85 block mt-1">
                    {scoreState.oversDisplay}/{chase.totalOvers} OV
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Floating Center Module: Batters */}
          <div className={`flex-1 min-w-0 px-4 py-2.5 flex flex-col justify-center gap-0.5 ${theme.shapeClass} ${theme.shellClass}`}>
            {vis.showStriker && topBatter.name && (
              <BatterRow
                {...topBatter}
                isStriker
                theme={theme}
                vis={vis}
                swapPulse={swapPulse}
              />
            )}
            {vis.showNonStriker && secondBatter?.name && (
              <BatterRow
                {...secondBatter}
                isStriker={false}
                theme={theme}
                vis={vis}
                swapPulse={swapPulse}
              />
            )}
          </div>

          {/* Floating Right Module: Bowler & Current Over */}
          <div className={`flex-none min-w-[380px] px-5 py-2.5 flex flex-col justify-center gap-2 ${theme.shapeClass} ${theme.shellClass}`}>
            {hasVisibleBowler && (
              <div className="flex items-center justify-between gap-3">
                <span className={`text-lg font-extrabold truncate ${theme.titleTextClass}`}>
                  {bowler.name}
                </span>
                {vis.showBowlerFigures && (
                  <span className="font-mono-tabular text-base font-black text-[#BAE6FD]">
                    {bowler.overs}-{bowler.maidens}-{bowler.runsConceded}-{bowler.wickets} · E {bowler.economy}
                  </span>
                )}
              </div>
            )}
            <BallChips
              balls={overBalls}
              label={overDisplay.label}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={fxActive}
              fxAccent={fxPalette?.accent}
              compact
              showEmptyDots={!overDisplay.isCompletedOver}
            />
          </div>
        </div>
      </div>
    );
  }

  // DEFAULT & REMAINING DISTINCT ARCHITECTURES:
  // prime-segmented | angled-bevel | framed-crest | dual-rail | analytics-grid | kinetic-skew | digital-board
  const isDualRail = theme.layoutVariant === 'dual-rail';
  const isAnalytics = theme.layoutVariant === 'analytics-grid';
  const isDigital = theme.layoutVariant === 'digital-board';

  return (
    <div className={`w-full max-w-[1720px] ${alignClass}`}>
      <div
        data-testid={`overlay-theme-bar-${theme.id}`}
        data-layout-variant={theme.layoutVariant}
        className={`relative overflow-hidden ${theme.shapeClass} ${theme.shellClass}`}
      >
        {/* Dual neon side rails for Neon Pulse */}
        {isDualRail && (
          <>
            <span
              className="absolute inset-y-0 left-0 w-1.5 z-20"
              style={{ background: theme.primaryAccent }}
              aria-hidden="true"
            />
            <span
              className="absolute inset-y-0 right-0 w-1.5 z-20"
              style={{ background: theme.secondaryAccent }}
              aria-hidden="true"
            />
          </>
        )}

        {/* Active event light wave */}
        {fxPalette && activeAlert && (
          <ScoreboardEventWave
            eventId={activeAlert.eventId}
            eventType={activeAlert.type}
            themePrimary={theme.primaryAccent}
          />
        )}

        {/* Top hairline accent rule */}
        <div className="h-[4px] w-full" style={{ background: theme.accentLineStyle }} />

        {/* Section A: Integrated Broadcast Header */}
        {renderBroadcastHeader()}

        {/* Main 5-Section Broadcast Deck */}
        <div className="grid grid-cols-12 items-stretch min-h-[106px]">
          {/* Section B + C: Team Identity & Main Score Panel */}
          <div className="col-span-5 flex items-stretch min-w-0">
            <div className="flex items-center gap-4 px-5 py-3 min-w-0 flex-1">
              <span
                className="w-1.5 h-12 rounded-full shrink-0"
                style={{ backgroundColor: teamAccentColor }}
                aria-hidden="true"
              />
              {vis.showTeamLogos && battingTeam && (
                <HdTeamEmblem team={battingTeam} size="md" />
              )}
              <div className="min-w-0">
                {batName && (
                  <p className={`font-display text-3xl font-black tracking-tight leading-none truncate ${theme.titleTextClass}`}>
                    {batName}
                  </p>
                )}
                <div className={`flex items-center gap-2.5 mt-1.5 text-sm font-semibold ${theme.mutedTextClass}`}>
                  {bowlName && <span className="truncate">vs {bowlName}</span>}
                  {vis.showInningsLabel && (
                    <span className={`font-extrabold uppercase text-xs ${theme.labelTextClass}`}>
                      INN {scoreState.inningsNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {vis.showRunsWickets && (
              <div
                style={
                  theme.scoreBlockClip ? { clipPath: theme.scoreBlockClip } : undefined
                }
                className={`px-7 py-3 flex flex-col justify-center items-center shrink-0 min-w-[200px] ${
                  isDigital ? 'm-2 rounded' : ''
                } ${theme.scoreBlockClass}`}
              >
                <AnimatedScoreTicker
                  value={`${scoreState.runs}/${scoreState.wickets}`}
                  className={`font-mono-tabular text-5xl font-black leading-none tracking-tight ${theme.scoreTextClass}`}
                />
                {vis.showOvers && (
                  <span
                    className={`font-mono-tabular text-sm font-extrabold mt-1 block text-center ${theme.scoreTextClass} opacity-90`}
                  >
                    {scoreState.oversDisplay}/{chase.totalOvers} OV
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Section D1: Active Batters (with real Batter Swap cross-slide animation) */}
          <div
            className={`col-span-3 px-3 py-2 border-l flex flex-col justify-center gap-0.5 min-w-0 ${theme.dividerClass}`}
          >
            {isAnalytics && (
              <div className="flex items-center justify-between px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9DA9BE]">
                <span>BATTER</span>
                <div className="flex items-center gap-2.5 font-mono-tabular">
                  <span className="min-w-[56px] text-right">R(B)</span>
                  <span className="min-w-[30px] text-right">4s</span>
                  <span className="min-w-[30px] text-right">6s</span>
                  <span className="min-w-[44px] text-right">SR</span>
                </div>
              </div>
            )}
            {vis.showStriker && topBatter.name && (
              <BatterRow
                {...topBatter}
                isStriker
                theme={theme}
                vis={vis}
                swapPulse={swapPulse}
                showGridCols={isAnalytics}
              />
            )}
            {vis.showNonStriker && secondBatter?.name && (
              <BatterRow
                {...secondBatter}
                isStriker={false}
                theme={theme}
                vis={vis}
                swapPulse={swapPulse}
                showGridCols={isAnalytics}
              />
            )}
            <div
              className={`flex items-center justify-between gap-2 text-xs font-mono-tabular font-bold px-2.5 pt-0.5 ${theme.labelTextClass}`}
            >
              <div className="flex items-center gap-3">
                {vis.showCurrentRunRate && <span>CRR {crr.toFixed(2)}</span>}
                {vis.showRequiredRunRate && rrr !== undefined && <span>RRR {rrr.toFixed(2)}</span>}
              </div>
              {vis.showTarget && showChase && (
                <span className="text-[#FFC857] font-bold hidden 2xl:inline">
                  REQ {chase.runsNeeded}
                </span>
              )}
            </div>
          </div>

          {/* Section D2 + E: Current Bowler & Current Over Ball Chips */}
          <div
            className={`col-span-4 px-5 py-2.5 border-l flex flex-col justify-center gap-2 min-w-0 ${theme.dividerClass}`}
          >
            {hasVisibleBowler && (
              <div className="flex items-center justify-between gap-3 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-[11px] font-extrabold uppercase tracking-[0.14em] shrink-0 ${theme.labelTextClass}`}>
                    BOWL
                  </span>
                  <span className={`text-lg font-extrabold truncate ${theme.titleTextClass}`}>
                    {bowler.name}
                  </span>
                </div>
                {vis.showBowlerFigures && (
                  <span className={`font-mono-tabular text-base font-black shrink-0 ${theme.titleTextClass}`}>
                    {bowler.overs}-{bowler.maidens}-{bowler.runsConceded}-{bowler.wickets}
                    <span className={`text-xs font-semibold ml-1.5 ${theme.mutedTextClass}`}>
                      E {bowler.economy}
                    </span>
                  </span>
                )}
              </div>
            )}

            <BallChips
              balls={overBalls}
              label={overDisplay.label}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={fxActive}
              fxAccent={fxPalette?.accent}
              showEmptyDots={!overDisplay.isCompletedOver}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
