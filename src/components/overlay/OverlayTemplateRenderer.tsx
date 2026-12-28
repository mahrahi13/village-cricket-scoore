import React from 'react';
import { motion } from 'motion/react';
import type { Team } from '../../types/vcl';
import {
  computeRemainingRunsAndBalls,
  extractCurrentOverBalls,
  extractDisplayBatters,
  extractDisplayBowler,
  type OverlayAnimationEvent,
  type OverlayRenderData,
} from './overlayUtils';
import { getThemedBallBadgeTone, resolveOverlayTheme, type OverlayThemeDefinition } from './overlayThemes';
import {
  AnimatedScoreTicker,
  BroadcastAccentSweep,
  HdTeamEmblem,
  ScoreboardEventRibbon,
  ScoreboardEventWave,
  getEventFxPalette,
} from './HdOverlayPrimitives';
import {
  getPlacementAlignClass,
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
}

function getTeamDisplay(team: Team | undefined, fallback: string, vis: OverlayVisibilityConfig): string {
  if (!vis.showTeamFullNames && !vis.showTeamAbbreviations) return '';
  if (vis.showTeamFullNames && team?.name) return team.name;
  if (vis.showTeamAbbreviations && team?.shortCode) return team.shortCode;
  return team?.shortCode ?? team?.name ?? fallback;
}

function getShortCode(team: Team | undefined, fallback: string): string {
  return (team?.shortCode ?? fallback).slice(0, 4).toUpperCase();
}

function getStatusLabel(status: string): string {
  if (status === 'LIVE') return 'LIVE';
  if (status === 'INNINGS_BREAK') return 'BREAK';
  if (status === 'COMPLETED') return 'FINAL';
  return 'UPCOMING';
}

const BallRow: React.FC<{
  balls: string[];
  theme: OverlayThemeDefinition;
  vis: OverlayVisibilityConfig;
  legalBalls: number;
  fxActive: boolean;
  fxAccent?: string;
  compact?: boolean;
  showEmpty?: boolean;
}> = ({ balls, theme, vis, legalBalls, fxActive, fxAccent, compact = false, showEmpty = true }) => {
  if (!vis.showLastSixBalls && !vis.showCurrentOverBalls) return null;
  const visible = balls.slice(-6);
  const legalInOver = visible.filter(
    (b) => !b.includes('Wd') && !b.includes('Nb') && !b.includes('Pen') && b !== 'DB'
  ).length;
  const emptyCount = showEmpty ? Math.max(0, 6 - legalInOver) : 0;
  const sizeClass = compact ? 'min-w-7 h-7 text-xs px-1.5' : 'min-w-9 h-9 text-sm px-2';

  return (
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
            animate={isLast ? { scale: [1, 1.2, 1] } : { scale: 1 }}
            transition={{ duration: 0.4 }}
            style={
              isLast && fxAccent
                ? { boxShadow: `0 0 0 2px ${fxAccent}, 0 0 14px ${fxAccent}88` }
                : undefined
            }
            className={`${sizeClass} rounded-full flex items-center justify-center font-mono-tabular font-extrabold border-2 ${tone}`}
          >
            {ball}
          </motion.span>
        );
      })}
      {Array.from({ length: emptyCount }).map((_, idx) => (
        <span
          key={`empty-${idx}`}
          className={`${compact ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-xs'} rounded-full border-2 border-dashed flex items-center justify-center opacity-35 ${
            theme.isLight ? 'border-slate-500 text-slate-600' : 'border-white/40 text-white/60'
          }`}
          aria-hidden="true"
        >
          ·
        </span>
      ))}
    </div>
  );
};

/**
 * Shared reusable renderer for all 20 persistent scoreboard templates across
 * Groups 1 (Landscape), 2 (Compact), 3 (Stats-Focused), and 4 (Vertical 9:16).
 */
export const OverlayTemplateRenderer: React.FC<OverlayTemplateRendererProps> = ({
  templateId,
  data,
  visibility: vis,
  activeAlert,
  sizeMode = 'normal',
  placement = 'center',
  sponsorText,
}) => {
  const { match, tournament, battingTeam, bowlingTeam, scoreState, settings } = data;
  const theme = resolveOverlayTheme(settings.overlayTheme);
  const fxPalette = getEventFxPalette(activeAlert?.type, theme.primaryAccent);
  const { totalOvers, target, runsNeeded, ballsRemaining } = computeRemainingRunsAndBalls(
    scoreState,
    match
  );
  const { striker, nonStriker } = extractDisplayBatters(scoreState, match);
  const bowler = extractDisplayBowler(scoreState, match);
  const currentOverBalls = extractCurrentOverBalls(scoreState);
  const statusText = getStatusLabel(scoreState.status);
  const alignClass = getPlacementAlignClass(placement);

  const scaleFactor = sizeMode === 'compact' ? 0.88 : sizeMode === 'large' ? 1.05 : 1;
  const scaleWrapStyle: React.CSSProperties =
    Math.abs(scaleFactor - 1) > 0.001
      ? { transform: `scale(${scaleFactor})`, transformOrigin: placement === 'left' ? 'bottom left' : placement === 'right' ? 'bottom right' : 'bottom center' }
      : {};

  const batLabel = getTeamDisplay(battingTeam, 'BAT', vis);
  const bowlLabel = getTeamDisplay(bowlingTeam, 'BOWL', vis);
  const batCode = getShortCode(battingTeam, 'BAT');
  const bowlCode = getShortCode(bowlingTeam, 'BOWL');
  const remOversStr =
    ballsRemaining !== undefined
      ? `${Math.floor(ballsRemaining / 6)}.${ballsRemaining % 6}`
      : '0.0';
  const progressPct = Math.min(
    100,
    totalOvers > 0 ? Math.round((scoreState.legalBalls / (totalOvers * 6)) * 100) : 0
  );
  const isFreshOver = currentOverBalls.length === 0;
  const headerLine = [
    vis.showTournamentName ? tournament?.name ?? 'VILLAGE CRICKET LIVE' : null,
    vis.showVenue && match.venue ? match.venue : null,
    vis.showInningsLabel ? `INNINGS ${scoreState.inningsNumber}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const scoreFigure = (sizeClass: string, overSizeClass = 'text-xl') => (
    <div className="flex items-baseline gap-2.5 flex-wrap">
      {vis.showRunsWickets && (
        <motion.span
          key={`tpl-score-${scoreState.runs}-${scoreState.wickets}`}
          initial={{ scale: 1.04, opacity: 0.85 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className={`font-display ${sizeClass} font-extrabold leading-[0.9] tracking-tight tabular-nums origin-left will-change-transform`}
        >
          <AnimatedScoreTicker value={scoreState.runs} />
          <span className="opacity-70 mx-0.5">/</span>
          <AnimatedScoreTicker value={scoreState.wickets} />
        </motion.span>
      )}
      {vis.showOvers && (
        <span className={`font-mono-tabular ${overSizeClass} font-bold opacity-90 whitespace-nowrap`}>
          {scoreState.oversDisplay}
          <span className="opacity-70 text-[0.78em]">/{totalOvers}</span>
        </span>
      )}
    </div>
  );

  const renderBattersCompact = (textClass = 'text-base', showBounds = false) => (
    <div className={`space-y-1 font-mono-tabular ${textClass}`}>
      {vis.showStriker && striker.name && (
        <div className="flex items-center justify-between gap-3">
          <span className={`font-sans font-extrabold truncate flex items-center gap-1.5 ${theme.titleTextClass}`}>
            {vis.showStrikerIndicator && (
              <span style={{ color: theme.secondaryAccent }} className="text-xs leading-none">
                ▶
              </span>
            )}
            <span className="truncate">{striker.name}</span>
          </span>
          {vis.showBatterRunsBalls && (
            <span className={`font-extrabold shrink-0 ${theme.titleTextClass}`}>
              {striker.runs}
              <span className={`font-medium ml-1 opacity-75`}>({striker.balls})</span>
              {showBounds && vis.showBatterBoundaries && (
                <span className={`text-xs ml-2 ${theme.labelTextClass}`}>
                  4s:{striker.fours} 6s:{striker.sixes}
                </span>
              )}
            </span>
          )}
        </div>
      )}
      {vis.showNonStriker && nonStriker?.name && (
        <div className="flex items-center justify-between gap-3">
          <span className={`font-sans font-semibold truncate ${vis.showStrikerIndicator ? 'pl-4' : ''} ${theme.mutedTextClass}`}>
            {nonStriker.name}
          </span>
          {vis.showBatterRunsBalls && (
            <span className={`font-bold shrink-0 ${theme.mutedTextClass}`}>
              {nonStriker.runs}
              <span className="font-normal opacity-75 ml-1">({nonStriker.balls})</span>
            </span>
          )}
        </div>
      )}
    </div>
  );

  const renderBowlerCompact = (textClass = 'text-base') => {
    if (!bowler.name || (!vis.showBowlerName && !vis.showBowlerFigures)) return null;
    return (
      <div className="min-w-0">
        {vis.showBowlerName && (
          <p className={`font-sans font-extrabold truncate leading-tight ${textClass} ${theme.titleTextClass}`}>
            {bowler.name}
          </p>
        )}
        {vis.showBowlerFigures && (
          <p className={`font-mono-tabular text-sm font-bold ${theme.mutedTextClass}`}>
            <span style={{ color: theme.primaryAccent }}>
              {bowler.wickets}-{bowler.runsConceded}
            </span>{' '}
            <span>({bowler.overs} ov · Econ {bowler.economy})</span>
          </p>
        )}
      </div>
    );
  };

  const renderSponsorFooter = () => {
    if (!vis.showSponsorText || !sponsorText?.trim()) return null;
    return (
      <div className={`px-5 py-1 text-right text-[11px] font-semibold tracking-wider uppercase border-t ${theme.dividerClass} ${theme.mutedTextClass}`}>
        {sponsorText.trim()}
      </div>
    );
  };

  const shellWrapper = (content: React.ReactNode, widthClass = 'w-full max-w-[1820px]', extraShape = '') => (
    <div style={scaleWrapStyle} className={`relative ${widthClass} ${alignClass}`}>
      {fxPalette && activeAlert && (
        <div className="h-9 flex items-end pointer-events-none">
          <ScoreboardEventRibbon
            key={`tpl-ribbon-${activeAlert.eventId}`}
            eventId={activeAlert.eventId}
            eventType={activeAlert.type}
            themePrimary={theme.primaryAccent}
          />
        </div>
      )}
      <motion.div
        data-testid={`tpl-stage-${templateId}`}
        data-theme={theme.id}
        data-template={templateId}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        style={
          fxPalette
            ? { boxShadow: `0 0 38px ${fxPalette.accent}55, 0 18px 48px rgba(0,0,0,0.72)` }
            : undefined
        }
        className={`relative overflow-hidden ${extraShape || theme.shapeClass} ${theme.shellClass}`}
      >
        {fxPalette && activeAlert && (
          <ScoreboardEventWave
            eventId={activeAlert.eventId}
            eventType={activeAlert.type}
            themePrimary={theme.primaryAccent}
          />
        )}
        <BroadcastAccentSweep
          gradient={fxPalette ? fxPalette.gradient : theme.accentLineStyle}
          heightClass="h-[4px]"
        />
        {content}
        {renderSponsorFooter()}
      </motion.div>
    </div>
  );

  // =========================================================================
  // GROUP 1 — LANDSCAPE BROADCAST SCOREBOARDS
  // =========================================================================
  if (templateId === 'classic-tv-lt') {
    return shellWrapper(
      <>
        {headerLine && (
          <div className={`px-7 py-2 ${theme.headerBarClass} flex items-center justify-between gap-4`}>
            <span className={`font-display text-sm font-bold tracking-wider uppercase truncate ${theme.labelTextClass}`}>
              {headerLine}
            </span>
            <div className="flex items-center gap-4 shrink-0 font-mono-tabular text-xs font-bold">
              {vis.showMatchStatus && (
                <span style={{ color: scoreState.status === 'LIVE' ? theme.primaryAccent : theme.secondaryAccent }}>
                  {statusText}
                </span>
              )}
              {vis.showTarget && target !== undefined && runsNeeded !== undefined && (
                <span className={`px-3 py-0.5 rounded ${theme.targetStripClass}`}>
                  TGT {target} · NEED {runsNeeded} ({ballsRemaining}b)
                </span>
              )}
            </div>
          </div>
        )}
        <div className="grid grid-cols-12 items-center px-6 py-3.5 gap-4">
          {/* Left: Batting team & batters */}
          <div className="col-span-4 flex items-center gap-4 min-w-0">
            {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
            <div className="min-w-0 flex-1 space-y-1">
              {batLabel && (
                <p className={`font-display text-xl font-extrabold uppercase truncate ${theme.titleTextClass}`}>
                  {batLabel}
                </p>
              )}
              {renderBattersCompact('text-sm', false)}
            </div>
          </div>

          {/* Center: Prominent Score Block */}
          <div className={`col-span-4 px-5 py-2.5 rounded-xl ${theme.scoreBlockClass} text-center ${theme.scoreTextClass}`}>
            <div className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-widest opacity-85 mb-0.5">
              {vis.showTeamAbbreviations && <span>{batCode} v {bowlCode}</span>}
              {vis.showCurrentRunRate && <span>· CRR {scoreState.currentRunRate.toFixed(2)}</span>}
              {vis.showRequiredRunRate && scoreState.requiredRunRate !== undefined && (
                <span>· RRR {scoreState.requiredRunRate.toFixed(2)}</span>
              )}
            </div>
            <div className="flex justify-center">{scoreFigure('text-[56px]', 'text-2xl')}</div>
          </div>

          {/* Right: Bowling team & bowler + balls */}
          <div className="col-span-4 flex flex-col items-end gap-2 min-w-0 text-right">
            <div className="flex items-center gap-3 min-w-0 justify-end">
              {renderBowlerCompact('text-base')}
              {vis.showTeamLogos && <HdTeamEmblem team={bowlingTeam} fallbackCode={bowlCode} size="md" />}
            </div>
            <BallRow
              balls={currentOverBalls}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={Boolean(fxPalette)}
              fxAccent={fxPalette?.accent}
              compact
            />
          </div>
        </div>
      </>
    );
  }

  if (templateId === 'split-team-bar') {
    return shellWrapper(
      <div className="grid grid-cols-12 items-stretch min-h-[116px]">
        {/* Team A panel */}
        <div className={`col-span-4 px-6 py-3.5 ${theme.headerBarClass} flex items-center gap-4 min-w-0 border-r ${theme.dividerClass}`}>
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="lg" />}
          <div className="min-w-0 flex-1 space-y-1">
            {batLabel && (
              <p className={`font-display text-2xl font-extrabold uppercase truncate ${theme.titleTextClass}`}>
                {batLabel}
              </p>
            )}
            {vis.showTeamAbbreviations && (
              <p className={`text-xs font-bold tracking-wider ${theme.labelTextClass}`}>
                BATTING · {batCode}
              </p>
            )}
            {renderBattersCompact('text-sm', false)}
          </div>
        </div>

        {/* Central elevated score divider */}
        <div className={`col-span-4 px-6 py-3 flex flex-col items-center justify-center ${theme.scoreBlockClass} ${theme.scoreTextClass}`}>
          {vis.showMatchStatus && (
            <span className="text-[11px] font-extrabold tracking-[0.2em] uppercase opacity-85">
              {statusText} {vis.showInningsLabel ? `· INN ${scoreState.inningsNumber}` : ''}
            </span>
          )}
          <div className="my-0.5">{scoreFigure('text-[60px]', 'text-2xl')}</div>
          <div className="flex items-center gap-3 text-xs font-mono-tabular font-bold opacity-90">
            {vis.showCurrentRunRate && <span>CRR {scoreState.currentRunRate.toFixed(2)}</span>}
            {vis.showTarget && target !== undefined && <span>· TGT {target}</span>}
          </div>
        </div>

        {/* Team B panel */}
        <div className={`col-span-4 px-6 py-3.5 ${theme.headerBarClass} flex items-center justify-end gap-4 min-w-0 border-l ${theme.dividerClass}`}>
          <div className="min-w-0 flex-1 text-right space-y-1.5">
            {bowlLabel && (
              <p className={`font-display text-2xl font-extrabold uppercase truncate ${theme.titleTextClass}`}>
                {bowlLabel}
              </p>
            )}
            {renderBowlerCompact('text-sm')}
            <div className="flex justify-end">
              <BallRow
                balls={currentOverBalls}
                theme={theme}
                vis={vis}
                legalBalls={scoreState.legalBalls}
                fxActive={Boolean(fxPalette)}
                fxAccent={fxPalette?.accent}
                compact
              />
            </div>
          </div>
          {vis.showTeamLogos && <HdTeamEmblem team={bowlingTeam} fallbackCode={bowlCode} size="lg" />}
        </div>
      </div>
    );
  }

  if (templateId === 'centered-capsule') {
    return (
      <div style={scaleWrapStyle} className={`w-full flex justify-center`}>
        <div
          data-testid="tpl-stage-centered-capsule"
          data-theme={theme.id}
          className={`inline-flex items-center gap-0 ${theme.shellClass} rounded-full px-3 py-2.5 shadow-2xl max-w-[1620px]`}
        >
          {/* Left wing: Striker & Non-Striker */}
          <div className="hidden md:flex items-center gap-4 pl-4 pr-6 min-w-0">
            {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
            <div className="min-w-[190px] max-w-[260px]">
              {renderBattersCompact('text-sm', false)}
            </div>
          </div>

          {/* Capsule Score */}
          <div className={`px-7 py-2 rounded-full ${theme.scoreBlockClass} ${theme.scoreTextClass} flex items-center gap-4 shrink-0`}>
            <span className="font-display text-lg font-extrabold tracking-wide uppercase">
              {batCode}
            </span>
            {scoreFigure('text-[46px]', 'text-lg')}
            <span className="font-display text-sm font-bold opacity-80">
              v {bowlCode}
            </span>
          </div>

          {/* Right wing: Bowler & Balls */}
          <div className="hidden md:flex items-center gap-4 pl-6 pr-4 min-w-0">
            <div className="min-w-[160px] max-w-[230px]">
              {renderBowlerCompact('text-sm')}
            </div>
            <BallRow
              balls={currentOverBalls}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={Boolean(fxPalette)}
              fxAccent={fxPalette?.accent}
              compact
              showEmpty={false}
            />
          </div>
        </div>
      </div>
    );
  }

  if (templateId === 'angled-ribbon') {
    return (
      <div style={scaleWrapStyle} className={`w-full max-w-[1780px] ${alignClass}`}>
        <div
          data-testid="tpl-stage-angled-ribbon"
          data-theme={theme.id}
          style={{ clipPath: 'polygon(1.5% 0%, 100% 0%, 98.5% 100%, 0% 100%)' }}
          className={`relative overflow-hidden ${theme.shellClass}`}
        >
          <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[5px]" />
          <div className="flex items-stretch min-h-[104px]">
            <div
              style={{ clipPath: 'polygon(0 0, 100% 0, 91% 100%, 0 100%)' }}
              className={`${theme.scoreBlockClass} ${theme.scoreTextClass} pl-10 pr-14 py-3 flex items-center gap-5 shrink-0`}
            >
              {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest opacity-85">
                  {batCode} {vis.showInningsLabel ? `· INN ${scoreState.inningsNumber}` : ''}
                </p>
                {scoreFigure('text-[54px]', 'text-xl')}
              </div>
            </div>

            <div className="flex-1 px-6 py-3 flex items-center justify-between gap-6 min-w-0">
              <div className="min-w-0 flex-1 max-w-[420px]">
                {renderBattersCompact('text-base', false)}
              </div>
              <div className="min-w-0 max-w-[280px] border-l border-white/15 pl-5">
                {renderBowlerCompact('text-base')}
              </div>
              <div className="shrink-0 space-y-1 text-right">
                {vis.showTarget && target !== undefined && runsNeeded !== undefined ? (
                  <p className={`text-xs font-mono-tabular font-bold ${theme.labelTextClass}`}>
                    NEED {runsNeeded} OFF {ballsRemaining}b
                  </p>
                ) : vis.showCurrentRunRate ? (
                  <p className={`text-xs font-mono-tabular font-bold ${theme.labelTextClass}`}>
                    CRR {scoreState.currentRunRate.toFixed(2)}
                  </p>
                ) : null}
                <BallRow
                  balls={currentOverBalls}
                  theme={theme}
                  vis={vis}
                  legalBalls={scoreState.legalBalls}
                  fxActive={Boolean(fxPalette)}
                  fxAccent={fxPalette?.accent}
                  compact
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (templateId === 'corner-score-bug') {
    const cornerAlign = placement === 'right' ? 'ml-auto mr-0' : placement === 'center' ? 'mx-auto' : 'mr-auto ml-0';
    return (
      <div style={scaleWrapStyle} className={`w-[500px] ${cornerAlign}`}>
        <div
          data-testid="tpl-stage-corner-score-bug"
          data-theme={theme.id}
          className={`overflow-hidden ${theme.shapeClass} ${theme.shellClass}`}
        >
          <BroadcastAccentSweep gradient={theme.accentLineStyle} heightClass="h-[4px]" />
          <div className={`px-4 py-1.5 ${theme.headerBarClass} flex items-center justify-between text-xs font-bold`}>
            <span className={`truncate ${theme.labelTextClass}`}>
              {vis.showTournamentName ? (tournament?.shortCode ?? 'VCL') : batCode}
              {vis.showInningsLabel ? ` · INN ${scoreState.inningsNumber}` : ''}
            </span>
            {vis.showMatchStatus && (
              <span style={{ color: theme.primaryAccent }} className="font-mono-tabular">
                {statusText}
              </span>
            )}
          </div>
          <div className={`px-4 py-3 ${theme.scoreBlockClass} ${theme.scoreTextClass} flex items-center justify-between gap-3`}>
            <div className="flex items-center gap-3 min-w-0">
              {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
              <span className="font-display text-2xl font-extrabold uppercase truncate">{batCode}</span>
            </div>
            {scoreFigure('text-[44px]', 'text-lg')}
          </div>
          <div className="px-4 py-2.5 space-y-2">
            {renderBattersCompact('text-sm', false)}
            <div className={`pt-2 border-t ${theme.dividerClass} flex items-center justify-between gap-2`}>
              {renderBowlerCompact('text-xs')}
              {vis.showCurrentRunRate && (
                <span className={`font-mono-tabular text-xs font-bold shrink-0 ${theme.labelTextClass}`}>
                  CRR {scoreState.currentRunRate.toFixed(2)}
                </span>
              )}
            </div>
            <BallRow
              balls={currentOverBalls}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={Boolean(fxPalette)}
              fxAccent={fxPalette?.accent}
              compact
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // GROUP 2 — COMPACT SCOREBARS
  // =========================================================================
  if (templateId === 'slim-ticker') {
    return shellWrapper(
      <div className="px-5 py-2 flex items-center justify-between gap-5 text-base whitespace-nowrap">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
          <span className={`font-display text-lg font-extrabold uppercase ${theme.titleTextClass}`}>
            {batCode} v {bowlCode}
          </span>
          <span className={`font-mono-tabular text-2xl font-extrabold ${theme.labelTextClass}`}>
            {vis.showRunsWickets ? `${scoreState.runs}/${scoreState.wickets}` : ''}
          </span>
          {vis.showOvers && (
            <span className={`font-mono-tabular text-sm ${theme.mutedTextClass}`}>
              ({scoreState.oversDisplay}/{totalOvers})
            </span>
          )}
        </div>
        <div className="flex items-center gap-5 font-mono-tabular text-sm min-w-0 overflow-hidden">
          {vis.showStriker && striker.name && (
            <span className={`truncate ${theme.titleTextClass}`}>
              ▶ {striker.name} {vis.showBatterRunsBalls ? `${striker.runs}(${striker.balls})` : ''}
            </span>
          )}
          {vis.showBowlerName && bowler.name && (
            <span className={`truncate ${theme.mutedTextClass}`}>
              {bowler.name} {vis.showBowlerFigures ? `${bowler.wickets}-${bowler.runsConceded}` : ''}
            </span>
          )}
          {vis.showTarget && target !== undefined && (
            <span style={{ color: theme.secondaryAccent }} className="font-bold shrink-0">
              TGT {target}
            </span>
          )}
          {vis.showCurrentRunRate && (
            <span className={theme.labelTextClass}>CRR {scoreState.currentRunRate.toFixed(2)}</span>
          )}
        </div>
        <BallRow
          balls={currentOverBalls}
          theme={theme}
          vis={vis}
          legalBalls={scoreState.legalBalls}
          fxActive={Boolean(fxPalette)}
          fxAccent={fxPalette?.accent}
          compact
          showEmpty={false}
        />
      </div>,
      'w-full max-w-[1840px]',
      'rounded-xl'
    );
  }

  if (templateId === 'two-row-compact') {
    return shellWrapper(
      <>
        <div className={`px-5 py-1.5 ${theme.headerBarClass} flex items-center justify-between gap-4 text-xs font-mono-tabular font-bold`}>
          <span className={`truncate font-sans uppercase tracking-wider ${theme.labelTextClass}`}>
            {batLabel || batCode} vs {bowlLabel || bowlCode}
            {vis.showInningsLabel ? ` · INN ${scoreState.inningsNumber}` : ''}
          </span>
          <div className="flex items-center gap-4 shrink-0">
            {vis.showCurrentRunRate && <span className={theme.mutedTextClass}>CRR {scoreState.currentRunRate.toFixed(2)}</span>}
            {vis.showTarget && target !== undefined && runsNeeded !== undefined && (
              <span style={{ color: theme.secondaryAccent }}>
                NEED {runsNeeded} OFF {ballsRemaining}b
              </span>
            )}
          </div>
        </div>
        <div className="px-5 py-2.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 shrink-0">
            {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
            {scoreFigure('text-[42px]', 'text-lg')}
          </div>
          <div className="flex-1 grid grid-cols-2 gap-6 min-w-0">
            {renderBattersCompact('text-sm', false)}
            <div className="flex items-center justify-end gap-4">
              {renderBowlerCompact('text-sm')}
            </div>
          </div>
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
            compact
            showEmpty={false}
          />
        </div>
      </>,
      'w-full max-w-[1620px]',
      'rounded-xl'
    );
  }

  if (templateId === 'corner-badge') {
    const cornerAlign = placement === 'right' ? 'ml-auto mr-0' : placement === 'center' ? 'mx-auto' : 'mr-auto ml-0';
    return (
      <div style={scaleWrapStyle} className={`w-[300px] ${cornerAlign}`}>
        <div
          data-testid="tpl-stage-corner-badge"
          data-theme={theme.id}
          className={`px-4 py-3 ${theme.shapeClass} ${theme.shellClass} space-y-2`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
              <span className={`font-display text-xl font-extrabold ${theme.titleTextClass}`}>{batCode}</span>
            </div>
            {vis.showMatchStatus && (
              <span style={{ color: theme.primaryAccent }} className="text-[11px] font-bold">
                {statusText}
              </span>
            )}
          </div>
          <div className={theme.titleTextClass}>{scoreFigure('text-[44px]', 'text-base')}</div>
          {vis.showLastSixBalls && currentOverBalls.length > 0 && (
            <BallRow
              balls={currentOverBalls}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={Boolean(fxPalette)}
              fxAccent={fxPalette?.accent}
              compact
              showEmpty={false}
            />
          )}
        </div>
      </div>
    );
  }

  if (templateId === 'floating-pill') {
    return (
      <div style={scaleWrapStyle} className={`w-full flex ${placement === 'left' ? 'justify-start' : placement === 'right' ? 'justify-end' : 'justify-center'}`}>
        <div
          data-testid="tpl-stage-floating-pill"
          data-theme={theme.id}
          className={`inline-flex items-center gap-5 px-6 py-2.5 rounded-full ${theme.shellClass}`}
        >
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
          <span className={`font-display text-xl font-extrabold ${theme.titleTextClass}`}>{batCode}</span>
          <div className={`px-4 py-1 rounded-full ${theme.scoreBlockClass} ${theme.scoreTextClass}`}>
            {scoreFigure('text-[36px]', 'text-base')}
          </div>
          {vis.showCurrentRunRate && (
            <span className={`font-mono-tabular text-sm font-bold ${theme.labelTextClass}`}>
              CRR {scoreState.currentRunRate.toFixed(2)}
            </span>
          )}
          {vis.showTarget && target !== undefined && (
            <span className={`font-mono-tabular text-sm font-bold ${theme.mutedTextClass}`}>
              TGT {target}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (templateId === 'minimal-strip') {
    return (
      <div style={scaleWrapStyle} className={`w-full max-w-[560px] ${alignClass}`}>
        <div
          data-testid="tpl-stage-minimal-strip"
          data-theme={theme.id}
          className={`px-6 py-2.5 rounded-lg ${theme.shellClass} flex items-center justify-between gap-4`}
        >
          <span className={`font-display text-2xl font-extrabold tracking-wide ${theme.titleTextClass}`}>
            {batCode} <span className="opacity-50 font-sans text-base">v</span> {bowlCode}
          </span>
          <div className={theme.labelTextClass}>{scoreFigure('text-[38px]', 'text-lg')}</div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // GROUP 3 — STATS-FOCUSED DESIGNS
  // =========================================================================
  if (templateId === 'batter-bowler-split') {
    return shellWrapper(
      <div className="grid grid-cols-12 items-stretch">
        {/* Left: Batters (equal 5-col weight) */}
        <div className={`col-span-5 px-6 py-4 border-r ${theme.dividerClass} flex flex-col justify-center gap-2`}>
          <p className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
            BATTERS AT THE CREASE
          </p>
          {renderBattersCompact('text-lg', true)}
        </div>

        {/* Center: Compact Score Pillar */}
        <div className={`col-span-2 px-4 py-3 ${theme.scoreBlockClass} ${theme.scoreTextClass} flex flex-col items-center justify-center text-center`}>
          <span className="text-xs font-extrabold uppercase tracking-wider opacity-85">{batCode}</span>
          {vis.showRunsWickets && (
            <span className="font-display text-[46px] font-extrabold leading-none tabular-nums my-1">
              {scoreState.runs}/{scoreState.wickets}
            </span>
          )}
          {vis.showOvers && (
            <span className="font-mono-tabular text-sm font-bold opacity-90">
              {scoreState.oversDisplay}/{totalOvers} ov
            </span>
          )}
        </div>

        {/* Right: Bowler (equal 5-col weight) */}
        <div className="col-span-5 px-6 py-4 flex flex-col justify-center gap-2">
          <div className="flex items-center justify-between">
            <p className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
              CURRENT BOWLER
            </p>
            {vis.showCurrentRunRate && (
              <span className={`font-mono-tabular text-xs font-bold ${theme.mutedTextClass}`}>
                CRR {scoreState.currentRunRate.toFixed(2)}
              </span>
            )}
          </div>
          {renderBowlerCompact('text-xl')}
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
            compact
          />
        </div>
      </div>
    );
  }

  if (templateId === 'striker-spotlight') {
    return shellWrapper(
      <div className="grid grid-cols-12 items-stretch">
        <div className={`col-span-5 px-7 py-4 ${theme.headerBarClass} border-r ${theme.dividerClass} flex items-center justify-between gap-4`}>
          {striker.name && (
            <>
              <div className="min-w-0">
                <p className={`text-xs font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
                  ▶ ON STRIKE
                </p>
                <p className={`font-display text-3xl font-extrabold truncate ${theme.titleTextClass}`}>
                  {striker.name}
                </p>
                {vis.showBatterBoundaries && (
                  <p className={`font-mono-tabular text-sm font-semibold mt-0.5 ${theme.mutedTextClass}`}>
                    4s: {striker.fours} · 6s: {striker.sixes} · SR: {striker.strikeRate}
                  </p>
                )}
              </div>
              {vis.showBatterRunsBalls && (
                <div className="text-right shrink-0 font-mono-tabular">
                  <span style={{ color: theme.secondaryAccent }} className="font-display text-5xl font-extrabold leading-none">
                    {striker.runs}
                  </span>
                  <span className={`block text-sm font-bold ${theme.mutedTextClass}`}>
                    ({striker.balls} balls)
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        <div className={`col-span-3 px-5 py-3 ${theme.scoreBlockClass} ${theme.scoreTextClass} flex flex-col justify-center items-center`}>
          <span className="text-xs font-bold uppercase tracking-wider opacity-85">{batCode} v {bowlCode}</span>
          {scoreFigure('text-[48px]', 'text-lg')}
        </div>

        <div className="col-span-4 px-6 py-4 flex flex-col justify-center gap-2">
          {vis.showNonStriker && nonStriker?.name && (
            <p className={`font-mono-tabular text-sm ${theme.mutedTextClass}`}>
              <strong className={theme.titleTextClass}>{nonStriker.name}</strong> {nonStriker.runs}({nonStriker.balls})
            </p>
          )}
          {renderBowlerCompact('text-base')}
        </div>
      </div>
    );
  }

  if (templateId === 'recent-balls-rail') {
    return shellWrapper(
      <div className="px-7 py-4 flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4 shrink-0">
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
          <div>
            <p className={`text-xs font-bold uppercase tracking-wider ${theme.labelTextClass}`}>
              {batCode} · {isFreshOver ? 'NEW OVER' : 'THIS OVER'}
            </p>
            <div className={theme.titleTextClass}>{scoreFigure('text-[48px]', 'text-xl')}</div>
          </div>
        </div>

        {/* Dedicated oversized recent deliveries rail */}
        <div className={`flex-1 flex flex-col items-center gap-1.5 px-6 py-2.5 rounded-xl ${theme.insetPanelClass}`}>
          <span className={`text-[11px] font-extrabold uppercase tracking-[0.2em] ${theme.labelTextClass}`}>
            LAST SIX DELIVERIES
          </span>
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
          />
        </div>

        <div className="min-w-[220px] text-right">
          {renderBowlerCompact('text-base')}
          {vis.showOverSummary && scoreState.lastCompletedOverRuns !== undefined && (
            <p className={`font-mono-tabular text-xs mt-1 ${theme.mutedTextClass}`}>
              Prev Over: {scoreState.lastCompletedOverRuns}/{scoreState.lastCompletedOverWickets ?? 0}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (templateId === 'chase-pressure') {
    return shellWrapper(
      <div className="grid grid-cols-12 items-stretch">
        <div className={`col-span-4 px-6 py-4 ${theme.scoreBlockClass} ${theme.scoreTextClass} flex items-center gap-4`}>
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider opacity-85">{batLabel || batCode}</p>
            {scoreFigure('text-[50px]', 'text-xl')}
          </div>
        </div>
        <div className="col-span-5 px-6 py-3.5 flex flex-col justify-center items-center text-center gap-1">
          {target !== undefined && runsNeeded !== undefined ? (
            <>
              <p className={`text-xs font-extrabold uppercase tracking-[0.2em] ${theme.labelTextClass}`}>
                TARGET {target} · CHASE PRESSURE
              </p>
              <p className={`font-display text-4xl font-extrabold ${theme.titleTextClass} tabular-nums`}>
                NEED <span style={{ color: theme.secondaryAccent }}>{runsNeeded}</span> OFF{' '}
                <span>{ballsRemaining}</span> BALLS
              </p>
              <p className={`font-mono-tabular text-sm font-bold ${theme.mutedTextClass}`}>
                {remOversStr} overs remaining
                {vis.showRequiredRunRate && scoreState.requiredRunRate !== undefined
                  ? ` · RRR ${scoreState.requiredRunRate.toFixed(2)}`
                  : ''}
                {vis.showCurrentRunRate ? ` · CRR ${scoreState.currentRunRate.toFixed(2)}` : ''}
              </p>
            </>
          ) : (
            <>
              <p className={`text-xs font-extrabold uppercase tracking-[0.2em] ${theme.labelTextClass}`}>
                1ST INNINGS · SETTING TARGET
              </p>
              <p className={`font-display text-3xl font-extrabold ${theme.titleTextClass} tabular-nums`}>
                PROJECTED {Math.round(scoreState.currentRunRate * totalOvers)} RUNS
              </p>
              <p className={`font-mono-tabular text-sm ${theme.mutedTextClass}`}>
                {vis.showCurrentRunRate ? `CRR ${scoreState.currentRunRate.toFixed(2)} · ` : ''}
                {progressPct}% overs completed
              </p>
            </>
          )}
        </div>
        <div className={`col-span-3 px-5 py-3.5 border-l ${theme.dividerClass} flex flex-col justify-center`}>
          {renderBattersCompact('text-sm', false)}
        </div>
      </div>
    );
  }

  if (templateId === 'partnership-panel') {
    return shellWrapper(
      <div className="px-7 py-4 space-y-3">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
            <div>
              <p className={`text-xs font-bold uppercase tracking-wider ${theme.labelTextClass}`}>
                {batLabel || batCode} · INNINGS {scoreState.inningsNumber}
              </p>
              <div className={theme.titleTextClass}>{scoreFigure('text-[48px]', 'text-xl')}</div>
            </div>
          </div>

          <div className={`px-6 py-2.5 rounded-xl ${theme.insetPanelClass} text-center shrink-0`}>
            <p className={`text-[11px] font-extrabold uppercase tracking-widest ${theme.labelTextClass}`}>
              PARTNERSHIP
            </p>
            <p className={`font-display text-4xl font-extrabold tabular-nums ${theme.titleTextClass}`}>
              {scoreState.partnershipRuns ?? 0}{' '}
              <span className={`font-mono-tabular text-lg font-semibold ${theme.mutedTextClass}`}>
                ({scoreState.partnershipBalls ?? 0}b)
              </span>
            </p>
          </div>

          <div className="min-w-[260px]">
            {renderBattersCompact('text-sm', false)}
          </div>
        </div>

        {/* Clean innings overs progress bar */}
        <div className="space-y-1">
          <div className={`flex justify-between text-xs font-mono-tabular ${theme.mutedTextClass}`}>
            <span>Innings Progress ({scoreState.oversDisplay} / {totalOvers} ov)</span>
            <span>{progressPct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              style={{ width: `${progressPct}%`, background: theme.accentLineStyle }}
              className="h-full rounded-full transition-all duration-300"
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // GROUP 4 — VERTICAL 9:16 DESIGNS
  // =========================================================================
  if (templateId === 'v-stacked-cards') {
    return (
      <div style={scaleWrapStyle} className="w-full max-w-[920px] mx-auto space-y-3">
        <div className={`p-4 ${theme.shapeClass} ${theme.shellClass} flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-3 min-w-0">
            {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
            <span className={`font-display text-2xl font-extrabold truncate ${theme.titleTextClass}`}>{batLabel || batCode}</span>
          </div>
          <span className={`text-xs font-bold uppercase ${theme.labelTextClass}`}>BATTING</span>
        </div>

        <div className={`p-6 ${theme.shapeClass} ${theme.scoreBlockClass} ${theme.scoreTextClass} text-center`}>
          <div className="flex justify-center">{scoreFigure('text-[76px]', 'text-3xl')}</div>
          {vis.showCurrentRunRate && (
            <p className="font-mono-tabular text-base font-bold opacity-90 mt-1">
              CRR {scoreState.currentRunRate.toFixed(2)}
              {vis.showTarget && target !== undefined ? ` · TGT ${target}` : ''}
            </p>
          )}
        </div>

        <div className={`p-4 ${theme.shapeClass} ${theme.shellClass} flex items-center justify-between gap-4`}>
          <div className="flex items-center gap-3 min-w-0">
            {vis.showTeamLogos && <HdTeamEmblem team={bowlingTeam} fallbackCode={bowlCode} size="md" />}
            <span className={`font-display text-2xl font-extrabold truncate ${theme.titleTextClass}`}>{bowlLabel || bowlCode}</span>
          </div>
          {renderBowlerCompact('text-base')}
        </div>
      </div>
    );
  }

  if (templateId === 'v-score-tower') {
    return shellWrapper(
      <div className="p-6 space-y-4">
        <div className="text-center border-b border-white/10 pb-3">
          {vis.showInningsLabel && (
            <p className={`text-xs font-extrabold uppercase tracking-[0.2em] ${theme.labelTextClass}`}>
              INNINGS {scoreState.inningsNumber} {vis.showMatchStatus ? `· ${statusText}` : ''}
            </p>
          )}
          <div className={`flex justify-center mt-1 ${theme.titleTextClass}`}>
            {scoreFigure('text-[72px]', 'text-2xl')}
          </div>
          {vis.showTarget && target !== undefined && (
            <p style={{ color: theme.secondaryAccent }} className="font-mono-tabular text-sm font-bold mt-1">
              Target {target} · Need {runsNeeded} off {ballsRemaining}b
            </p>
          )}
        </div>
        {renderBattersCompact('text-lg', true)}
        <div className={`pt-3 border-t ${theme.dividerClass} flex items-center justify-between gap-3`}>
          {renderBowlerCompact('text-base')}
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
            compact
            showEmpty={false}
          />
        </div>
      </div>,
      'w-full max-w-[540px]'
    );
  }

  if (templateId === 'v-header-center-bottom') {
    return shellWrapper(
      <>
        <div className={`px-6 py-3 ${theme.headerBarClass} text-center`}>
          <p className={`font-display text-xl font-extrabold uppercase truncate ${theme.labelTextClass}`}>
            {tournament?.name ?? 'VILLAGE CRICKET LIVE'}
          </p>
          <p className={`text-sm font-semibold ${theme.mutedTextClass}`}>
            {batLabel || batCode} vs {bowlLabel || bowlCode}
          </p>
        </div>
        <div className={`px-6 py-6 ${theme.scoreBlockClass} ${theme.scoreTextClass} text-center`}>
          <div className="flex justify-center">{scoreFigure('text-[82px]', 'text-3xl')}</div>
        </div>
        <div className="px-6 py-4 space-y-3">
          {renderBattersCompact('text-lg', false)}
          <div className={`pt-3 border-t ${theme.dividerClass}`}>{renderBowlerCompact('text-base')}</div>
          <div className="flex justify-center">
            <BallRow
              balls={currentOverBalls}
              theme={theme}
              vis={vis}
              legalBalls={scoreState.legalBalls}
              fxActive={Boolean(fxPalette)}
              fxAccent={fxPalette?.accent}
            />
          </div>
        </div>
      </>,
      'w-full max-w-[820px]'
    );
  }

  if (templateId === 'v-split-panels') {
    return (
      <div style={scaleWrapStyle} className="w-full max-w-[920px] mx-auto space-y-2.5">
        <div className="grid grid-cols-2 gap-3">
          <div className={`p-5 ${theme.shapeClass} ${theme.scoreBlockClass} ${theme.scoreTextClass} text-center`}>
            <div className="flex justify-center mb-2">
              {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="md" />}
            </div>
            <p className="font-display text-xl font-extrabold uppercase truncate">{batCode}</p>
            {vis.showRunsWickets && (
              <p className="font-display text-5xl font-extrabold tabular-nums mt-1">
                {scoreState.runs}/{scoreState.wickets}
              </p>
            )}
            {vis.showOvers && (
              <p className="font-mono-tabular text-sm opacity-90">{scoreState.oversDisplay}/{totalOvers} ov</p>
            )}
          </div>
          <div className={`p-5 ${theme.shapeClass} ${theme.shellClass} text-center flex flex-col justify-center`}>
            <div className="flex justify-center mb-2">
              {vis.showTeamLogos && <HdTeamEmblem team={bowlingTeam} fallbackCode={bowlCode} size="md" />}
            </div>
            <p className={`font-display text-xl font-extrabold uppercase truncate ${theme.titleTextClass}`}>{bowlCode}</p>
            <div className="mt-2">{renderBowlerCompact('text-sm')}</div>
          </div>
        </div>
        <div className={`px-5 py-3 ${theme.shapeClass} ${theme.shellClass} flex items-center justify-between gap-4`}>
          <div className="flex-1">{renderBattersCompact('text-sm', false)}</div>
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
            compact
            showEmpty={false}
          />
        </div>
      </div>
    );
  }

  // 'v-social-short' (default fallback for Group 4)
  return (
    <div style={scaleWrapStyle} className="w-full max-w-[780px] mx-auto">
      <div
        data-testid="tpl-stage-v-social-short"
        data-theme={theme.id}
        className={`rounded-3xl ${theme.shellClass} px-6 py-5 text-center space-y-3`}
      >
        <div className="flex items-center justify-center gap-3">
          {vis.showTeamLogos && <HdTeamEmblem team={battingTeam} fallbackCode={batCode} size="sm" />}
          <span className={`font-display text-2xl font-extrabold uppercase ${theme.titleTextClass}`}>
            {batCode} v {bowlCode}
          </span>
          {vis.showMatchStatus && (
            <span style={{ color: theme.primaryAccent }} className="text-xs font-extrabold tracking-widest">
              {statusText}
            </span>
          )}
        </div>
        <div className={`flex justify-center ${theme.labelTextClass}`}>
          {scoreFigure('text-[84px]', 'text-3xl')}
        </div>
        <div className="flex justify-center">
          <BallRow
            balls={currentOverBalls}
            theme={theme}
            vis={vis}
            legalBalls={scoreState.legalBalls}
            fxActive={Boolean(fxPalette)}
            fxAccent={fxPalette?.accent}
          />
        </div>
      </div>
    </div>
  );
};
