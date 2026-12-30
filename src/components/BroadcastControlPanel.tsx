import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  ExternalLink,
  Layers,
  Monitor,
  Palette,
  Radio,
  RotateCcw,
  Save,
  Send,
  Settings2,
  SlidersHorizontal,
  Smartphone,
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
  ALL_VISIBILITY_KEYS,
  DEFAULT_OVERLAY_THEME,
  DEFAULT_OVERLAY_VISIBILITY,
  DEFAULT_TEMPLATE_ID,
  OVERLAY_TEMPLATES,
  TemplateMiniPreview,
  VISIBILITY_CONTROL_GROUPS,
  buildOverlayQueryParams,
  isValidOverlayTemplateId,
  normalizeOverlayThemeId,
  playOverlayCueSound,
  resolveEffectiveVisibility,
  resolveOverlayTemplate,
  resolveOverlayTheme,
  type OverlayAnimationEvent,
  type OverlayAnimationIntensity,
  type OverlayAnimationIntensityMode,
  type OverlayPlacement,
  type OverlayRenderData,
  type OverlaySizeMode,
  type OverlayTemplateDefinition,
  type OverlayTemplateId,
  type OverlayVisibilityConfig,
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

function normalizeVisibilityRecord(
  raw?: Record<string, boolean> | Partial<OverlayVisibilityConfig>
): Record<string, boolean> {
  const full = resolveEffectiveVisibility(raw as Partial<OverlayVisibilityConfig> | undefined);
  const out: Record<string, boolean> = {};
  for (const k of ALL_VISIBILITY_KEYS) {
    out[k] = full[k];
  }
  return out;
}

function hasSettingsDiff(a: BroadcastSettingsDoc, b: BroadcastSettingsDoc): boolean {
  if (a.layoutMode !== b.layoutMode) return true;
  if (a.activeOverlayGraphic !== b.activeOverlayGraphic) return true;
  if (a.showSponsorBanner !== b.showSponsorBanner) return true;
  if ((a.overlayTheme ?? DEFAULT_OVERLAY_THEME) !== (b.overlayTheme ?? DEFAULT_OVERLAY_THEME)) {
    return true;
  }
  if ((a.templateId ?? '') !== (b.templateId ?? '')) return true;
  if ((a.overlaySize ?? 'normal') !== (b.overlaySize ?? 'normal')) return true;
  if ((a.overlayPlacement ?? 'center') !== (b.overlayPlacement ?? 'center')) return true;
  if ((a.safeAreaPx ?? 40) !== (b.safeAreaPx ?? 40)) return true;
  if ((a.animationIntensity ?? 'standard') !== (b.animationIntensity ?? 'standard')) return true;
  if ((a.sponsorText ?? '') !== (b.sponsorText ?? '')) return true;
  if ((a.spotlightPlayerId ?? '') !== (b.spotlightPlayerId ?? '')) return true;
  if ((a.spotlightTeamId ?? '') !== (b.spotlightTeamId ?? '')) return true;
  const va = normalizeVisibilityRecord(a.visibilityFlags);
  const vb = normalizeVisibilityRecord(b.visibilityFlags);
  for (const k of ALL_VISIBILITY_KEYS) {
    if (va[k] !== vb[k]) return true;
  }
  return false;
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
  const [previewAspect, setPreviewAspect] = useState<'landscape' | 'vertical'>('landscape');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    identity: true,
    score: true,
    batters: false,
    bowler: false,
    recent: false,
    events: false,
    branding: false,
    layout: true,
  });
  const [activeSection, setActiveSection] = useState<'designs' | 'controls' | 'triggers'>('designs');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [previewSwapTick, setPreviewSwapTick] = useState(0);
  const [defaultThemePref, setDefaultThemePref] = useState<OverlayTemplateId>(() => {
    if (typeof window === 'undefined') return DEFAULT_TEMPLATE_ID;
    try {
      const saved = window.localStorage.getItem('vcl_default_overlay_theme');
      return isValidOverlayTemplateId(saved) ? saved : DEFAULT_TEMPLATE_ID;
    } catch {
      return DEFAULT_TEMPLATE_ID;
    }
  });

  const monitorContainerRef = useRef<HTMLDivElement | null>(null);
  const [monitorSize, setMonitorSize] = useState<{ w: number; h: number }>({ w: 480, h: 270 });
  const alertTimerRef = useRef<number | undefined>(undefined);
  const feedbackTimerRef = useRef<number | undefined>(undefined);

  const canControlBroadcast = session?.role === 'ADMIN' || session?.role === 'SCORER';

  const isDirty = useMemo(() => hasSettingsDiff(draftSettings, liveSettings), [draftSettings, liveSettings]);

  useEffect(() => {
    if (!previewMode && !isDirty) {
      setDraftSettings(liveSettings);
    }
  }, [liveSettings, previewMode, isDirty]);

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
  }, [previewAspect]);

  useEffect(() => {
    return () => {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  const displayedSettings = previewMode || isDirty ? draftSettings : liveSettings;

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
  const activeThemeDef = resolveOverlayTheme(activeThemeId);
  const activeTemplateId: OverlayTemplateId = isValidOverlayTemplateId(displayedSettings.templateId)
    ? displayedSettings.templateId
    : DEFAULT_TEMPLATE_ID;
  const activeTemplateDef = resolveOverlayTemplate(activeTemplateId);

  const effectiveVisibility = resolveEffectiveVisibility(
    displayedSettings.visibilityFlags as Partial<OverlayVisibilityConfig> | undefined
  );
  const effectiveIntensityMode: OverlayAnimationIntensityMode =
    displayedSettings.animationIntensity ?? 'standard';
  const legacyIntensity: OverlayAnimationIntensity =
    effectiveIntensityMode === 'standard' ? 'medium' : 'low';
  const effectiveSize: OverlaySizeMode = displayedSettings.overlaySize ?? 'normal';
  const effectivePlacement: OverlayPlacement = displayedSettings.overlayPlacement ?? 'center';
  const effectiveSafeArea = displayedSettings.safeAreaPx ?? 40;
  const effectiveSponsorText = displayedSettings.sponsorText ?? '';

  const layoutQuery =
    displayedSettings.layoutMode === 'LOWER_THIRD'
      ? 'lower-third'
      : displayedSettings.layoutMode;
  const baseQuery = buildOverlayQueryParams(layoutQuery, activeThemeId, {
    intensity: legacyIntensity,
    soundEnabled,
    showRunRate: effectiveVisibility.showCurrentRunRate || effectiveVisibility.showRequiredRunRate,
    showRecentBalls: effectiveVisibility.showLastSixBalls || effectiveVisibility.showCurrentOverBalls,
    showSponsorBug: displayedSettings.showSponsorBanner,
  });
  const overlayUrlPath = `/overlay/${encodeURIComponent(match.id)}?${baseQuery}${
    isValidOverlayTemplateId(displayedSettings.templateId)
      ? `&template=${encodeURIComponent(displayedSettings.templateId)}`
      : ''
  }`;
  const overlayUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${overlayUrlPath}`
      : overlayUrlPath;

  const obsCustomCss =
    'body { background-color: rgba(0, 0, 0, 0); margin: 0px auto; overflow: hidden; }';

  const flashFeedback = (kind: 'ok' | 'err', text: string) => {
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    setSaveFeedback({ kind, text });
    feedbackTimerRef.current = window.setTimeout(() => setSaveFeedback(null), 3200);
  };

  const showLocalMonitorAlert = (eventId: string, type: OverlayManualAnimationType) => {
    if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
    setPreviewAlert({ eventId, type });
    if (soundEnabled) {
      playOverlayCueSound(type);
    }
    alertTimerRef.current = window.setTimeout(() => {
      setPreviewAlert(null);
    }, effectiveIntensityMode === 'subtle' ? 2400 : 3800);
  };

  const handlePatch = (patch: Partial<BroadcastSettingsDoc>) => {
    setDraftSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectTemplate = (tpl: OverlayTemplateDefinition) => {
    handlePatch({
      templateId: tpl.id,
      overlayTheme: tpl.id,
    });
  };

  const handleToggleVisibilityField = (key: keyof OverlayVisibilityConfig, value: boolean) => {
    const nextFlags = {
      ...normalizeVisibilityRecord(displayedSettings.visibilityFlags),
      [key]: value,
    };
    handlePatch({ visibilityFlags: nextFlags });
  };

  const handleSetGroupVisibility = (
    keys: ReadonlyArray<keyof OverlayVisibilityConfig>,
    value: boolean
  ) => {
    const nextFlags = {
      ...normalizeVisibilityRecord(displayedSettings.visibilityFlags),
    };
    for (const k of keys) {
      nextFlags[k] = value;
    }
    handlePatch({ visibilityFlags: nextFlags });
  };

  const handleSaveToObs = async () => {
    setIsSaving(true);
    try {
      const safeTheme = normalizeOverlayThemeId(draftSettings.overlayTheme) ?? DEFAULT_OVERLAY_THEME;
      const safeTemplate = isValidOverlayTemplateId(draftSettings.templateId)
        ? draftSettings.templateId
        : safeTheme;
      await onPublishSettings({
        ...draftSettings,
        overlayTheme: safeTheme,
        templateId: safeTemplate,
        visibilityFlags: normalizeVisibilityRecord(draftSettings.visibilityFlags),
      });
      setPreviewMode(false);
      flashFeedback('ok', 'Saved & synced live to OBS overlay (সংরক্ষিত হয়েছে)।');
    } catch (err) {
      flashFeedback(
        'err',
        err instanceof Error ? err.message : 'Could not save overlay settings.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleSetDefaultTheme = (themeId: OverlayTemplateId) => {
    setDefaultThemePref(themeId);
    try {
      window.localStorage.setItem('vcl_default_overlay_theme', themeId);
    } catch {
      // Ignore storage failures in restricted browser contexts
    }
    const tpl = resolveOverlayTemplate(themeId);
    handleSelectTemplate(tpl);
    flashFeedback('ok', `${tpl.name} set as default theme (ডিফল্ট থিম সেট হয়েছে).`);
  };

  const handleDemoPreview = (kind: 'NORMAL' | 'FOUR' | 'SIX' | 'WICKET' | 'SWAP' | 'WINNER') => {
    if (kind === 'NORMAL') {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      setPreviewAlert(null);
      return;
    }
    if (kind === 'SWAP') {
      if (alertTimerRef.current) window.clearTimeout(alertTimerRef.current);
      setPreviewAlert(null);
      setPreviewSwapTick((n) => n + 1);
      return;
    }
    const map: Record<'FOUR' | 'SIX' | 'WICKET' | 'WINNER', OverlayManualAnimationType> = {
      FOUR: 'FOUR',
      SIX: 'SIX',
      WICKET: 'WICKET',
      WINNER: 'MATCH_RESULT',
    };
    const eventId = `demo-preview-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    showLocalMonitorAlert(eventId, map[kind]);
  };

  const handleRestoreDefaults = () => {
    const safeDefault = isValidOverlayTemplateId(defaultThemePref)
      ? defaultThemePref
      : DEFAULT_TEMPLATE_ID;
    setDraftSettings({
      ...draftSettings,
      layoutMode: '16:9',
      activeOverlayGraphic: 'NONE',
      showSponsorBanner: true,
      overlayTheme: safeDefault,
      templateId: safeDefault,
      overlaySize: 'normal',
      overlayPlacement: 'center',
      safeAreaPx: 40,
      animationIntensity: 'standard',
      sponsorText: '',
      visibilityFlags: { ...DEFAULT_OVERLAY_VISIBILITY },
    });
    setPreviewAspect('landscape');
    setPreviewAlert(null);
    flashFeedback('ok', 'Theme configuration reset. Click Save to push to OBS.');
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

  const handleTogglePreview = () => {
    if (!previewMode) {
      setPreviewMode(true);
    } else {
      setDraftSettings(liveSettings);
      setPreviewAlert(null);
      setPreviewMode(false);
    }
  };

  const handleImmediateGraphicOrSpotlight = (patch: Partial<BroadcastSettingsDoc>) => {
    handlePatch(patch);
    if (!previewMode) {
      void onPublishSettings({ ...draftSettings, ...patch });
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
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-white leading-tight truncate">
              {t('obsControls')}
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              PRIME BROADCAST 2.0 · 10 Broadcast Themes · Transparent OBS Output
            </p>
          </div>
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
            <span>{previewMode ? 'Previewing Draft' : 'Preview'}</span>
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

      {/* Scaled Broadcast Monitor with Checkerboard Transparency & Landscape/Vertical Toggle */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="font-semibold text-slate-200 flex items-center gap-1.5 min-w-0">
            <Radio
              className={`w-3.5 h-3.5 shrink-0 ${
                previewMode || isDirty ? 'text-[#FF8A24]' : 'text-[#00D9FF]'
              }`}
            />
            <span className="truncate">
              {previewMode || isDirty
                ? 'DRAFT PREVIEW (Not yet saved to OBS)'
                : 'LIVE PROGRAM MONITOR'}
            </span>
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex rounded-lg border border-white/15 bg-[#071426] p-0.5">
              <button
                type="button"
                data-testid="preview-aspect-landscape"
                onClick={() => setPreviewAspect('landscape')}
                className={`min-h-[26px] inline-flex items-center gap-1 px-2 rounded text-[10px] font-semibold cursor-pointer ${
                  previewAspect === 'landscape'
                    ? 'bg-[#00D9FF] text-[#071426]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Monitor className="w-3 h-3" />
                <span>1920×1080</span>
              </button>
              <button
                type="button"
                data-testid="preview-aspect-vertical"
                onClick={() => setPreviewAspect('vertical')}
                className={`min-h-[26px] inline-flex items-center gap-1 px-2 rounded text-[10px] font-semibold cursor-pointer ${
                  previewAspect === 'vertical'
                    ? 'bg-[#00D9FF] text-[#071426]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>1080×1920</span>
              </button>
            </div>
          </div>
        </div>

        <div
          className={`w-full flex justify-center rounded-xl bg-[#040B16] border p-2 ${
            previewMode || isDirty ? 'border-[#FF8A24]/80' : 'border-white/15'
          }`}
        >
          <div
            ref={monitorContainerRef}
            data-testid="obs-preview-monitor"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #0d1d34 25%, transparent 25%), linear-gradient(-45deg, #0d1d34 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #0d1d34 75%), linear-gradient(-45deg, transparent 75%, #0d1d34 75%)',
              backgroundSize: '18px 18px',
              backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0',
            }}
            className={`rounded-lg bg-[#060f1d] overflow-hidden flex items-center justify-center ${
              previewAspect === 'vertical'
                ? 'w-[216px] aspect-[9/16]'
                : 'w-full aspect-video'
            }`}
          >
            <ObsCanvasStage
              data={monitorData}
              activeAlert={previewAlert}
              themeOverride={activeThemeId}
              templateIdOverride={
                isValidOverlayTemplateId(displayedSettings.templateId)
                  ? displayedSettings.templateId
                  : undefined
              }
              visibilityOverride={effectiveVisibility}
              sizeOverride={effectiveSize}
              placementOverride={effectivePlacement}
              safeAreaOverride={effectiveSafeArea}
              animationIntensityModeOverride={effectiveIntensityMode}
              sponsorTextOverride={effectiveSponsorText}
              intensityOverride={legacyIntensity}
              showSponsorOverride={displayedSettings.showSponsorBanner}
              containerWidth={monitorSize.w}
              containerHeight={monitorSize.h}
              forceLandscape1920={previewAspect === 'landscape'}
              forcePortrait1080={previewAspect === 'vertical'}
              previewSwapTick={previewSwapTick}
            />
          </div>
        </div>

        {/* Safe Local Demo Animation Preview Strip (Never modifies Firestore or real scores) */}
        <div
          data-testid="demo-preview-bar"
          className="p-2.5 rounded-xl bg-[#071426] border border-white/10 space-y-2"
        >
          <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Demo Animation Preview (Local Only)</span>
            <span className="text-[#C7F36B]">Safe · No Score Change</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {(
              [
                ['NORMAL', 'Normal', 'border-white/15 text-slate-200 hover:border-white/40'],
                ['FOUR', 'Four (4)', 'border-[#20C9F2]/50 text-[#99E9FC] hover:bg-[#20C9F2]/15'],
                ['SIX', 'Six (6)', 'border-[#FFC857]/55 text-[#FFE8B0] hover:bg-[#FFC857]/15'],
                ['WICKET', 'Wicket', 'border-[#FF4D5D]/55 text-[#FFA8B1] hover:bg-[#FF4D5D]/15'],
                ['SWAP', 'Swap', 'border-[#C7F36B]/55 text-[#C7F36B] hover:bg-[#C7F36B]/15'],
                ['WINNER', 'Winner', 'border-amber-400/60 text-amber-200 hover:bg-amber-400/15'],
              ] as const
            ).map(([kind, label, tone]) => (
              <button
                key={kind}
                type="button"
                data-testid={`demo-preview-${kind.toLowerCase()}`}
                onClick={() => handleDemoPreview(kind)}
                className={`min-h-[32px] px-2 rounded-lg border bg-[#0B1220] text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${tone}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Preset Meta & Save / Apply / Restore Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-1">
          <span className="text-slate-300 truncate">
            Active: <strong className="text-white">{activeTemplateDef.name}</strong> ·{' '}
            <span className="text-[#00D9FF]">{activeThemeDef.name}</span>
          </span>
          {isDirty && (
            <span
              data-testid="unsaved-changes-badge"
              className="text-[10px] font-bold uppercase tracking-wider text-[#FF8A24]"
            >
              Unsaved changes
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="push-preview-live-btn"
            disabled={isSaving}
            onClick={() => void handleSaveToObs()}
            className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#00D9FF] text-[#071426] text-xs font-bold hover:bg-[#33E1FF] disabled:opacity-60 cursor-pointer"
          >
            {isDirty ? <Send className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>{isSaving ? 'Saving...' : isDirty ? 'Apply & Save to OBS' : 'Save Overlay Design'}</span>
          </button>
          <button
            type="button"
            data-testid="restore-overlay-defaults-btn"
            onClick={handleRestoreDefaults}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-white/15 bg-[#071426] text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Default</span>
          </button>
        </div>

        {saveFeedback && (
          <div
            role="status"
            data-testid="overlay-save-feedback"
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              saveFeedback.kind === 'ok'
                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                : 'bg-red-500/15 border-red-400/40 text-red-200'
            }`}
          >
            {saveFeedback.text}
          </div>
        )}
      </div>

      {/* Console Sub-Navigation: Design Library | Hide/Show & Layout | Cards & Stingers */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#071426] border border-white/10">
        {(
          [
            ['designs', 'Design Library', Layers],
            ['controls', 'Hide/Show (A–H)', SlidersHorizontal],
            ['triggers', 'Cards & Triggers', Sparkles],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            data-testid={`broadcast-tab-${id}`}
            onClick={() => setActiveSection(id)}
            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
              activeSection === id
                ? 'bg-[#163156] text-[#00D9FF] border border-[#00D9FF]/40'
                : 'text-slate-300 hover:text-white border border-transparent'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </div>

      {/* SECTION 1: PRIME BROADCAST 2.0 — 10 DISTINCT BROADCAST THEMES */}
      {activeSection === 'designs' && (
        <div className="space-y-3" data-testid="design-library-section">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200">
              <Palette className="w-3.5 h-3.5 text-[#20C9F2]" />
              <span>Broadcast Theme Studio (10 Designs)</span>
            </span>
            <span className="text-[10px] text-slate-400">1920×1080 · 1600×900 · 1280×720</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {OVERLAY_TEMPLATES.map((tpl) => {
              const isActive = activeThemeDef.id === tpl.id;
              const isDefault = defaultThemePref === tpl.id;
              return (
                <div
                  key={tpl.id}
                  data-testid={`theme-card-${tpl.id}`}
                  aria-pressed={isActive}
                  onClick={() => handleSelectTemplate(tpl)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectTemplate(tpl);
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex flex-col gap-2 ${
                    isActive
                      ? 'bg-[#122444] border-[#20C9F2]'
                      : 'bg-[#0B1220] border-white/12 hover:border-[#20C9F2]/50'
                  }`}
                >
                  <TemplateMiniPreview templateId={tpl.previewKind} />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white truncate">{tpl.name}</p>
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#C7F36B] uppercase shrink-0">
                          <Check className="w-3 h-3" /> Active
                        </span>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          {tpl.swatches.map((hex) => (
                            <span
                              key={hex}
                              style={{ backgroundColor: hex }}
                              className="w-2.5 h-2.5 rounded-full border border-white/20"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="text-[#20C9F2]/90 truncate">{tpl.bengaliName}</span>
                      <span className="font-mono-tabular text-[9px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                        {tpl.layoutTag}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-2 leading-snug">
                      {tpl.description}
                    </p>
                    <div className="pt-1 flex items-center justify-between gap-2 border-t border-white/10">
                      <button
                        type="button"
                        data-testid={`select-theme-${tpl.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTemplate(tpl);
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                          isActive
                            ? 'bg-[#176BEB] text-white'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {isActive ? 'Selected' : 'Select'}
                      </button>
                      <button
                        type="button"
                        data-testid={`set-default-theme-${tpl.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetDefaultTheme(tpl.id);
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                          isDefault
                            ? 'text-[#C7F36B] font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {isDefault ? '★ Default' : 'Set Default'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 2: GROUPED HIDE/SHOW CONTROLS (A–G) & LAYOUT/APPEARANCE (H) */}
      {activeSection === 'controls' && (
        <div className="space-y-2.5" data-testid="visibility-controls-section">
          {/* Group H: Layout & Appearance */}
          <div className="rounded-xl bg-[#071426] border border-[#00D9FF]/25 overflow-hidden">
            <button
              type="button"
              aria-expanded={Boolean(expandedGroups.layout)}
              onClick={() =>
                setExpandedGroups((prev) => ({ ...prev, layout: !prev.layout }))
              }
              className="w-full min-h-[46px] px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/5"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 h-5 rounded bg-[#00D9FF]/15 text-[#00D9FF] text-[10px] font-bold flex items-center justify-center shrink-0">
                  H
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    Layout & Appearance · লেআউট ও সাইজ
                  </p>
                  <p className="text-[10px] text-slate-400 truncate">
                    Canvas ratio, scale, alignment, safe margin, animation intensity & sponsor text.
                  </p>
                </div>
              </div>
              {expandedGroups.layout ? (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {expandedGroups.layout && (
              <div className="px-3 pb-3 pt-1 border-t border-white/10 space-y-3">
                {/* Legacy/Quick Aspect Mode */}
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-300">Canvas Aspect Ratio</p>
                  <div className="grid grid-cols-3 gap-1.5">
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
                        onClick={() => {
                          handlePatch({ layoutMode: mode });
                          setPreviewAspect(mode === '9:16' ? 'vertical' : 'landscape');
                        }}
                        className={`min-h-[36px] px-2 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                          displayedSettings.layoutMode === mode
                            ? 'bg-[#00D9FF] text-[#071426]'
                            : 'bg-[#10233D] border border-white/12 text-slate-300 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Size & Placement */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">Size (সাইজ)</p>
                    <div className="grid grid-cols-3 gap-1">
                      {(['compact', 'normal', 'large'] as const).map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          data-testid={`size-btn-${sz}`}
                          onClick={() => handlePatch({ overlaySize: sz })}
                          className={`min-h-[34px] rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                            effectiveSize === sz
                              ? 'bg-[#00D9FF] text-[#071426]'
                              : 'bg-[#10233D] border border-white/12 text-slate-300'
                          }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-300">Placement (অবস্থান)</p>
                    <div className="grid grid-cols-3 gap-1">
                      {(['left', 'center', 'right'] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          data-testid={`placement-btn-${pos}`}
                          onClick={() => handlePatch({ overlayPlacement: pos })}
                          className={`min-h-[34px] rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                            effectivePlacement === pos
                              ? 'bg-[#00D9FF] text-[#071426]'
                              : 'bg-[#10233D] border border-white/12 text-slate-300'
                          }`}
                        >
                          {pos}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Animation Intensity */}
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-300">
                    Animation Intensity (এনিমেশন মাত্রা)
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['off', 'subtle', 'standard'] as const).map((level) => (
                      <button
                        key={level}
                        type="button"
                        data-testid={`intensity-btn-${level}`}
                        onClick={() => handlePatch({ animationIntensity: level })}
                        className={`min-h-[34px] rounded-lg text-[11px] font-semibold capitalize cursor-pointer ${
                          effectiveIntensityMode === level
                            ? 'bg-[#FF8A24] text-[#071426]'
                            : 'bg-[#10233D] border border-white/12 text-slate-300'
                        }`}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Safe-area spacing */}
                <label className="block space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-300">Safe-Area Padding</span>
                    <span className="font-mono-tabular text-[#00D9FF]">{effectiveSafeArea}px</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={96}
                    step={4}
                    data-testid="safe-area-slider"
                    value={effectiveSafeArea}
                    onChange={(e) => handlePatch({ safeAreaPx: Number(e.target.value) })}
                    className="w-full accent-[#00D9FF]"
                  />
                </label>

                {/* Sponsor text */}
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-slate-300">
                    Sponsor Text / Banner (Optional)
                  </span>
                  <input
                    type="text"
                    maxLength={80}
                    data-testid="sponsor-text-input"
                    value={effectiveSponsorText}
                    onChange={(e) => handlePatch({ sponsorText: e.target.value })}
                    placeholder="e.g. Powered by Local Club Committee"
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#10233D] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D9FF]"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer min-h-[34px]">
                  <span>Show Top Tournament / Sponsor Bug</span>
                  <input
                    type="checkbox"
                    checked={displayedSettings.showSponsorBanner}
                    onChange={(e) => handlePatch({ showSponsorBanner: e.target.checked })}
                    className="w-5 h-5 accent-[#00D9FF]"
                  />
                </label>

                <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer min-h-[34px]">
                  <span>Optional Cue Sound (Default Off)</span>
                  <input
                    type="checkbox"
                    data-testid="obs-sound-toggle"
                    checked={soundEnabled}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setSoundEnabled(checked);
                      if (checked) playOverlayCueSound('FOUR');
                    }}
                    className="w-5 h-5 accent-[#00D9FF]"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Groups A–G: Collapsible Visibility Controls */}
          {VISIBILITY_CONTROL_GROUPS.map((group) => {
            const isOpen = Boolean(expandedGroups[group.id]);
            const keys = group.fields.map((f) => f.key);
            const onCount = keys.filter((k) => effectiveVisibility[k]).length;
            return (
              <div
                key={group.id}
                data-testid={`vis-group-${group.id}`}
                className="rounded-xl bg-[#071426] border border-white/12 overflow-hidden"
              >
                <div className="flex items-center gap-2 pr-2">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setExpandedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                    }
                    className="flex-1 min-h-[46px] px-3 py-2 flex items-center gap-2 text-left cursor-pointer hover:bg-white/5 min-w-0"
                  >
                    <span className="w-5 h-5 rounded bg-white/10 text-slate-100 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {group.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-white truncate">
                          {group.title} · {group.bengaliTitle}
                        </p>
                        <span className="text-[10px] font-mono-tabular text-[#00D9FF] shrink-0">
                          {onCount}/{keys.length}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 truncate">{group.description}</p>
                    </div>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                </div>

                {isOpen && (
                  <div className="px-3 pb-3 pt-2 border-t border-white/10 space-y-1.5">
                    <div className="flex items-center justify-end gap-2 pb-1">
                      <button
                        type="button"
                        data-testid={`vis-show-all-${group.id}`}
                        onClick={() => handleSetGroupVisibility(keys, true)}
                        className="text-[10px] font-bold text-[#00D9FF] hover:underline cursor-pointer"
                      >
                        Show all
                      </button>
                      <span className="text-slate-600">·</span>
                      <button
                        type="button"
                        data-testid={`vis-hide-all-${group.id}`}
                        onClick={() => handleSetGroupVisibility(keys, false)}
                        className="text-[10px] font-bold text-slate-400 hover:text-white cursor-pointer"
                      >
                        Hide all
                      </button>
                    </div>

                    {group.fields.map((field) => (
                      <label
                        key={field.key}
                        className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer min-h-[36px] px-2 rounded-lg hover:bg-white/5"
                      >
                        <span className="min-w-0">
                          <span className="font-medium">{field.label}</span>
                          <span className="text-[10px] text-slate-400 ml-1.5">
                            ({field.bengaliLabel})
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          data-testid={`vis-toggle-${field.key}`}
                          checked={effectiveVisibility[field.key]}
                          onChange={(e) => handleToggleVisibilityField(field.key, e.target.checked)}
                          className="w-4 h-4 accent-[#00D9FF] shrink-0"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* SECTION 3: CARDS, SPOTLIGHT & EVENT STINGERS */}
      {activeSection === 'triggers' && (
        <div className="space-y-4">
          {/* Card & Summary Overlays */}
          <div>
            <p className="text-xs text-slate-400 mb-2">Broadcast Graphic Card (Persistent)</p>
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
                  onClick={() => handleImmediateGraphicOrSpotlight({ activeOverlayGraphic: graphic })}
                  className={`min-h-[40px] py-2 px-2.5 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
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
                    handleImmediateGraphicOrSpotlight({ spotlightPlayerId: pid });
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
                  onClick={() => handleImmediateGraphicOrSpotlight({ activeOverlayGraphic: 'PLAYER_CARD' })}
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
                    handleImmediateGraphicOrSpotlight({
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
                    handleImmediateGraphicOrSpotlight({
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
        </div>
      )}

      {/* OBS URL Copy & Full HD Browser Source Guide (Always visible) */}
      <div className="pt-3 border-t border-white/10 space-y-2.5">
        <div className="p-2.5 rounded-xl bg-[#071426] border border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              OBS Browser Source ({previewAspect === 'vertical' ? '1080 × 1920' : '1920 × 1080'})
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
              <span className="font-mono-tabular font-bold text-white">
                {previewAspect === 'vertical' ? '1080' : '1920'}
              </span>
            </div>
            <div className="px-2 py-1.5 rounded-lg bg-[#10233D] border border-white/10 flex justify-between gap-2">
              <span className="text-slate-400">Height</span>
              <span className="font-mono-tabular font-bold text-white">
                {previewAspect === 'vertical' ? '1920' : '1080'}
              </span>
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
            OBS-এ Browser Source খুলে ডিফল্ট 800×600 বদলে 1920×1080 (ভার্টিকাল লাইভ হলে 1080×1920) দিন এবং “Use custom frame rate” চালু করে 60 দিন।
          </p>
        </div>
      </div>
    </section>
  );
};
