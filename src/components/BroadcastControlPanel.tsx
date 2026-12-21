import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  ExternalLink,
  Radio,
  RotateCcw,
  Send,
  Settings2,
  Sparkles,
  Tv,
} from 'lucide-react';
import { AdminSession, Match, Player, Team, Tournament } from '../types/vcl';
import {
  BroadcastSettingsDoc,
  InningsDoc,
  LiveScoreStateDoc,
  OverlayGraphicMode,
  OverlayManualAnimationType,
} from '../utils/firestoreService';
import { LanguageSwitcher, useLanguage } from '../utils/LanguageContext';
import { ObsCanvasStage } from './ObsOverlayPage';
import {
  DEFAULT_OVERLAY_THEME,
  OVERLAY_THEME_LIST,
  OverlayAnimationEvent,
  OverlayRenderData,
} from './overlay';

interface BroadcastControlPanelProps {
  match: Match;
  tournament?: Tournament;
  teams: Team[];
  players: Player[];
  session: AdminSession | null;
  scoreState: LiveScoreStateDoc;
  inningsDocs?: InningsDoc[];
  liveSettings: BroadcastSettingsDoc;
  onPublishSettings: (patch: Partial<BroadcastSettingsDoc>) => Promise<void> | void;
  onOpenObsOverlay: (matchId: string) => void;
  onOpenPublicLive?: (matchId: string) => void;
}

export const BroadcastControlPanel: React.FC<BroadcastControlPanelProps> = ({
  match,
  tournament,
  teams,
  players,
  session,
  scoreState,
  inningsDocs = [],
  liveSettings,
  onPublishSettings,
  onOpenObsOverlay,
  onOpenPublicLive,
}) => {
  const { t } = useLanguage();
  const [previewMode, setPreviewMode] = useState(false);
  const [draftSettings, setDraftSettings] = useState<BroadcastSettingsDoc>(liveSettings);
  const [previewAlert, setPreviewAlert] = useState<OverlayAnimationEvent | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);

  const monitorContainerRef = useRef<HTMLDivElement | null>(null);
  const [monitorSize, setMonitorSize] = useState<{ w: number; h: number }>({ w: 480, h: 270 });
  const alertTimerRef = useRef<number | undefined>(undefined);

  const canControlBroadcast = session?.role === 'ADMIN' || session?.role === 'SCORER';

  useEffect(() => {
    if (!previewMode) {
      setDraftSettings(liveSettings);
    }
  }, [liveSettings, previewMode]);

  useEffect(() => {
    const el = monitorContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setMonitorSize({ w: rect.width, h: rect.height });
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    };
  }, []);

  const displayedSettings = previewMode ? draftSettings : liveSettings;

  const teamA = useMemo(() => teams.find((tm) => tm.id === match.teamAId), [teams, match.teamAId]);
  const teamB = useMemo(() => teams.find((tm) => tm.id === match.teamBId), [teams, match.teamBId]);
  const battingTeam = useMemo(
    () => teams.find((tm) => tm.id === (scoreState.battingTeamId ?? match.teamAId)) ?? teamA,
    [teams, scoreState.battingTeamId, match.teamAId, teamA]
  );
  const bowlingTeam = battingTeam?.id === teamA?.id ? teamB : teamA;

  const monitorData: OverlayRenderData = useMemo(
    () => ({
      match,
      tournament,
      teamA,
      teamB,
      battingTeam,
      bowlingTeam,
      teams,
      players,
      scoreState,
      inningsDocs,
      settings: displayedSettings,
    }),
    [
      battingTeam,
      bowlingTeam,
      displayedSettings,
      inningsDocs,
      match,
      players,
      scoreState,
      teamA,
      teamB,
      teams,
      tournament,
    ]
  );

  if (!canControlBroadcast) {
    return null;
  }

  const activeThemeId = displayedSettings.overlayTheme ?? DEFAULT_OVERLAY_THEME;
  const layoutQuery =
    displayedSettings.layoutMode === 'LOWER_THIRD'
      ? 'lower-third'
      : displayedSettings.layoutMode;
  const overlayUrlPath = `/overlay/${encodeURIComponent(match.id)}?layout=${encodeURIComponent(
    layoutQuery
  )}&theme=${encodeURIComponent(activeThemeId)}`;
  const overlayUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${overlayUrlPath}`
      : overlayUrlPath;

  const obsCustomCss =
    'body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }';

  const showLocalMonitorAlert = (eventId: string, type: OverlayManualAnimationType) => {
    if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    setPreviewAlert({ eventId, type });
    alertTimerRef.current = window.setTimeout(() => {
      setPreviewAlert(null);
    }, 3600);
  };

  const handlePatch = (patch: Partial<BroadcastSettingsDoc>) => {
    if (previewMode) {
      setDraftSettings((prev) => ({ ...prev, ...patch }));
      return;
    }
    void onPublishSettings(patch);
  };

  const handleTriggerAnimation = (animType: OverlayManualAnimationType) => {
    const eventId = `obs-anim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    showLocalMonitorAlert(eventId, animType);

    if (previewMode) {
      setDraftSettings((prev) => ({
        ...prev,
        manualAnimationEventId: eventId,
        manualAnimationType: animType,
      }));
      return;
    }

    void onPublishSettings({
      manualAnimationEventId: eventId,
      manualAnimationType: animType,
    });
  };

  const handlePushPreviewLive = () => {
    void onPublishSettings(draftSettings);
    setPreviewMode(false);
  };

  const handleTogglePreview = () => {
    if (!previewMode) {
      setDraftSettings(liveSettings);
      setPreviewMode(true);
    } else {
      setDraftSettings(liveSettings);
      setPreviewAlert(null);
      setPreviewMode(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(obsCustomCss);
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 2000);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  return (
    <section
      data-testid="broadcast-control-panel"
      aria-label="OBS Broadcast Control Panel"
      className="p-4 sm:p-5 rounded-2xl bg-[#10233D] border border-white/10 space-y-4"
    >
      {/* Header & OBS Route Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <Tv className="w-4 h-4 text-[#00D9FF] shrink-0" />
          <h2 className="font-display text-lg font-bold text-white truncate">
            {t('obsControls')}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="preview-mode-toggle"
            aria-pressed={previewMode}
            onClick={handleTogglePreview}
            className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              previewMode
                ? 'bg-[#FF8A24] text-[#071426] border-[#FF8A24]'
                : 'bg-[#071426] text-slate-200 border-white/15 hover:border-[#00D9FF]/60'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{previewMode ? 'Previewing Draft' : 'Preview Mode'}</span>
          </button>

          <button
            type="button"
            data-testid="open-obs-overlay-btn"
            onClick={() => onOpenObsOverlay(match.id)}
            className="min-h-[36px] px-2.5 text-xs font-semibold text-[#00D9FF] hover:underline cursor-pointer whitespace-nowrap"
          >
            {t('openOverlay')}
          </button>
        </div>
      </div>

      {/* Quick Mobile Links */}
      {onOpenPublicLive && (
        <div className="flex flex-wrap items-center justify-between gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => onOpenPublicLive(match.id)}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-[#071426] text-xs font-semibold text-white cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#00D9FF]" />
            <span>{t('publicLive')}</span>
          </button>
          <LanguageSwitcher />
        </div>
      )}

      {/* Scaled 1920x1080 Broadcast Monitor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-slate-300 flex items-center gap-1.5">
            <Radio
              className={`w-3.5 h-3.5 ${previewMode ? 'text-[#FF8A24]' : 'text-[#00D9FF]'}`}
            />
            <span>
              {previewMode
                ? 'PREVIEW MONITOR (1920×1080 · Draft Not Live)'
                : 'LIVE PROGRAM MONITOR (1920×1080)'}
            </span>
          </span>
          <span className="font-mono-tabular text-slate-400">
            {displayedSettings.layoutMode} · {displayedSettings.activeOverlayGraphic}
          </span>
        </div>

        <div
          ref={monitorContainerRef}
          data-testid="obs-preview-monitor"
          style={{
            backgroundImage:
              'linear-gradient(45deg, #0b192d 25%, transparent 25%), linear-gradient(-45deg, #0b192d 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0b192d 75%), linear-gradient(-45deg, transparent 75%, #0b192d 75%)',
            backgroundSize: '18px 18px',
            backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
          }}
          className={`w-full aspect-video rounded-xl bg-[#060f1d] border overflow-hidden flex items-center justify-center ${
            previewMode ? 'border-[#FF8A24]' : 'border-white/15'
          }`}
        >
          <ObsCanvasStage
            data={monitorData}
            activeAlert={previewAlert}
            themeOverride={activeThemeId}
            containerWidth={monitorSize.w}
            containerHeight={monitorSize.h}
            forceLandscape1920
          />
        </div>

        {previewMode && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              data-testid="push-preview-live-btn"
              onClick={handlePushPreviewLive}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00D9FF] text-[#071426] text-xs font-bold hover:bg-[#33E1FF] cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Push Preview Live to OBS</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftSettings(liveSettings);
                setPreviewAlert(null);
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-[#071426] text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Overlay HD Design Theme Switcher */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-slate-400">HD Overlay Design (10 Themes)</p>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#00D9FF]">
            1920×1080 Crisp
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[270px] overflow-y-auto pr-1">
          {OVERLAY_THEME_LIST.map((theme) => {
            const isSelected = activeThemeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                data-testid={`theme-btn-${theme.id}`}
                aria-pressed={isSelected}
                onClick={() => handlePatch({ overlayTheme: theme.id })}
                className={`min-h-[54px] p-2.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-2.5 ${
                  isSelected
                    ? 'bg-[#163156] border-[#00D9FF] text-white'
                    : 'bg-[#071426] border-white/12 text-slate-300 hover:border-white/30 hover:text-white'
                }`}
              >
                <div className="flex flex-col gap-0.5 shrink-0 w-7">
                  <span
                    className="h-2.5 w-full rounded-sm border border-white/15"
                    style={{ backgroundColor: theme.swatches[0] }}
                  />
                  <div className="flex gap-0.5">
                    <span
                      className="h-2 flex-1 rounded-sm"
                      style={{ backgroundColor: theme.swatches[1] }}
                    />
                    <span
                      className="h-2 flex-1 rounded-sm"
                      style={{ backgroundColor: theme.swatches[2] }}
                    />
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-tight truncate">{theme.name}</p>
                  <p className="text-[10px] text-slate-400 leading-tight truncate mt-0.5">
                    {theme.bengaliName}
                  </p>
                </div>
                {isSelected && <Check className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Layout Aspect Switcher */}
      <div>
        <p className="text-xs text-slate-400 mb-2">Scoreboard Layout</p>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              ['16:9', 'Main 16:9'],
              ['LOWER_THIRD', 'Lower Third'],
              ['9:16', 'Vertical 9:16'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              data-testid={`layout-btn-${mode}`}
              onClick={() => handlePatch({ layoutMode: mode })}
              className={`min-h-[42px] py-2 px-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                displayedSettings.layoutMode === mode
                  ? 'bg-[#00D9FF] text-[#071426]'
                  : 'bg-[#071426] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Card & Summary Overlays */}
      <div>
        <p className="text-xs text-slate-400 mb-2">Broadcast Graphic Card</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              ['NONE', 'Scoreboard Only'],
              ['MATCH_INTRO', 'Match Intro'],
              ['TOSS', 'Toss Result'],
              ['OVER_COMPLETE', 'Over Complete'],
              ['INNINGS_BREAK', 'Innings Break'],
              ['PARTNERSHIP', 'Partnership (2)'],
              ['PLAYER_CARD', 'Player Card (1)'],
              ['BOWLER_CARD', 'Bowler Card'],
              ['SQUAD_LIST', 'Team Squad XI'],
              ['RESULT', 'Match Result'],
              ['POTM', 'Player of Match'],
            ] as ReadonlyArray<readonly [OverlayGraphicMode, string]>
          ).map(([graphic, label]) => (
            <button
              key={graphic}
              type="button"
              data-testid={`graphic-btn-${graphic}`}
              onClick={() => handlePatch({ activeOverlayGraphic: graphic })}
              className={`min-h-[42px] py-2 px-2.5 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
                displayedSettings.activeOverlayGraphic === graphic
                  ? 'bg-[#FF8A24] text-[#071426] font-semibold'
                  : 'bg-[#071426] border border-white/15 text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Admin On-Demand Spotlight Pickers */}
      <div className="p-3 rounded-xl bg-[#071426] border border-[#00D9FF]/20 space-y-2.5">
        <p className="text-[11px] font-bold text-[#00D9FF] uppercase tracking-wider">
          Spotlight Picker (যেকোনো প্লেয়ার বা টিম লিস্ট)
        </p>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <select
              aria-label="Spotlight Player"
              data-testid="spotlight-player-select"
              value={displayedSettings.spotlightPlayerId ?? ''}
              onChange={(e) => {
                const pid = e.target.value || undefined;
                handlePatch({ spotlightPlayerId: pid });
              }}
              className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#10233D] border border-white/15 text-xs text-white focus:outline-none focus:border-[#00D9FF]"
            >
              <option value="">Select Player (Team A / Team B)</option>
              {players
                .filter((p) => p.teamId === match.teamAId || p.teamId === match.teamBId)
                .map((p) => {
                  const tm = teams.find((x) => x.id === p.teamId);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} · {tm?.shortCode ?? 'TM'} ({p.role})
                    </option>
                  );
                })}
            </select>
            <button
              type="button"
              data-testid="show-selected-player-btn"
              onClick={() => handlePatch({ activeOverlayGraphic: 'PLAYER_CARD' })}
              className="min-h-[38px] px-3 rounded-lg bg-[#00D9FF] text-[#071426] text-[11px] font-bold hover:bg-[#33E1FF] cursor-pointer shrink-0"
            >
              Show
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="show-teama-squad-btn"
              onClick={() =>
                handlePatch({
                  spotlightTeamId: match.teamAId,
                  activeOverlayGraphic: 'SQUAD_LIST',
                })
              }
              className="min-h-[38px] px-2.5 rounded-lg bg-[#10233D] border border-white/15 text-[11px] font-semibold text-white hover:border-[#00D9FF]/60 cursor-pointer truncate"
            >
              XI: {teamA?.shortCode ?? 'Team A'} List
            </button>
            <button
              type="button"
              data-testid="show-teamb-squad-btn"
              onClick={() =>
                handlePatch({
                  spotlightTeamId: match.teamBId,
                  activeOverlayGraphic: 'SQUAD_LIST',
                })
              }
              className="min-h-[38px] px-2.5 rounded-lg bg-[#10233D] border border-white/15 text-[11px] font-semibold text-white hover:border-[#00D9FF]/60 cursor-pointer truncate"
            >
              XI: {teamB?.shortCode ?? 'Team B'} List
            </button>
          </div>
        </div>
      </div>

      {/* Stinger Animation Triggers */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#00D9FF]" />
          <span>Trigger Event Stinger (Auto-Hides)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              ['FOUR', 'Four (4)'],
              ['SIX', 'Six (6)'],
              ['NO_BALL', 'No Ball'],
              ['WICKET', 'Wicket'],
              ['OVER_COMPLETE', 'Over End'],
              ['NEW_BATTER', 'New Batter'],
              ['NEW_BOWLER', 'New Bowler'],
              ['INNINGS_BREAK', 'Innings Break'],
              ['MATCH_RESULT', 'Win Celebration'],
            ] as ReadonlyArray<readonly [OverlayManualAnimationType, string]>
          ).map(([anim, label]) => (
            <button
              key={anim}
              type="button"
              data-testid={`anim-btn-${anim}`}
              onClick={() => handleTriggerAnimation(anim)}
              className={`min-h-[40px] py-1.5 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                anim === 'MATCH_RESULT'
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/35 hover:text-amber-100'
                  : 'bg-[#071426] border-white/15 text-slate-100 hover:border-[#00D9FF]/60 hover:text-[#00D9FF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tournament Bug Toggle & OBS URL Copy */}
      <div className="pt-3 border-t border-white/10 space-y-3">
        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer min-h-[36px]">
          <span>Show Tournament Sponsor Bug</span>
          <input
            type="checkbox"
            checked={displayedSettings.showSponsorBanner}
            onChange={(e) => handlePatch({ showSponsorBanner: e.target.checked })}
            className="w-5 h-5 accent-[#00D9FF]"
          />
        </label>

        <div className="p-2.5 rounded-xl bg-[#071426] border border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              OBS Browser Source (1920 × 1080)
            </p>
            <p className="font-mono-tabular text-[11px] text-slate-200 truncate">{overlayUrl}</p>
          </div>
          <button
            type="button"
            data-testid="copy-obs-url-btn"
            onClick={() => void handleCopyUrl()}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#10233D] border border-white/15 text-[11px] font-semibold text-[#00D9FF] hover:bg-white/10 cursor-pointer shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {/* Full HD OBS Browser Source Settings Guide */}
        <div
          data-testid="obs-hd-guide"
          className="p-3 rounded-xl bg-[#071426] border border-[#00D9FF]/25 space-y-2.5"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#00D9FF]">
            <Settings2 className="w-3.5 h-3.5 shrink-0" />
            <span>OBS Studio Full HD Settings (ঝকঝকে রেজুলেশনের জন্য)</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="px-2 py-1.5 rounded-lg bg-[#10233D] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Width</span>
              <span className="font-mono-tabular font-bold text-white">1920</span>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#10233D] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Height</span>
              <span className="font-mono-tabular font-bold text-white">1080</span>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#10233D] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Custom FPS</span>
              <span className="font-mono-tabular font-bold text-white">60 FPS</span>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#10233D] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Shutdown</span>
              <span className="font-mono-tabular font-bold text-[#FF8A24]">OFF</span>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#040B16] border border-white/10">
            <code className="font-mono-tabular text-[10px] text-slate-300 truncate">
              {obsCustomCss}
            </code>
            <button
              type="button"
              data-testid="copy-obs-css-btn"
              onClick={() => void handleCopyCss()}
              className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded bg-[#10233D] border border-white/15 text-[10px] font-semibold text-[#00D9FF] hover:bg-white/10 cursor-pointer shrink-0"
            >
              {copiedCss ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedCss ? 'Copied' : 'CSS'}</span>
            </button>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            OBS-এ Browser Source খুলে ডিফল্ট 800×600 বদলে 1920×1080 দিন এবং “Use custom frame rate” চালু করে 60 দিন। এতে স্কোরবোর্ড ও এনিমেশন Full HD ক্রিস্টাল-ক্লিয়ার দেখাবে।
          </p>
        </div>
      </div>
    </section>
  );
};
