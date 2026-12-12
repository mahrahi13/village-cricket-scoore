import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  ExternalLink,
  Radio,
  RotateCcw,
  Send,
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
import { OverlayAnimationEvent, OverlayRenderData } from './overlay';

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

  const overlayUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/overlay/${encodeURIComponent(match.id)}`
      : `/overlay/${encodeURIComponent(match.id)}`;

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

      {/* Stinger Animation Triggers */}
      <div>
        <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#00D9FF]" />
          <span>Trigger Event Stinger (3.6s)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              ['FOUR', 'Four (4)'],
              ['SIX', 'Six (6)'],
              ['WICKET', 'Wicket'],
              ['OVER_COMPLETE', 'Over End'],
            ] as ReadonlyArray<readonly [OverlayManualAnimationType, string]>
          ).map(([anim, label]) => (
            <button
              key={anim}
              type="button"
              data-testid={`anim-btn-${anim}`}
              onClick={() => handleTriggerAnimation(anim)}
              className="min-h-[40px] py-1.5 px-2 rounded-xl bg-[#071426] border border-white/15 text-xs font-semibold text-slate-100 hover:border-[#00D9FF]/60 hover:text-[#00D9FF] cursor-pointer"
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
            onClick={() => void handleCopyUrl()}
            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#10233D] border border-white/15 text-[11px] font-semibold text-[#00D9FF] hover:bg-white/10 cursor-pointer shrink-0"
          >
            {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
