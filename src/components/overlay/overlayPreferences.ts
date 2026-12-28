import type { OverlayManualAnimationType } from '../../utils/firestoreService';

export type OverlayAnimationIntensity = 'low' | 'medium';

export interface OverlayClientOptions {
  intensity: OverlayAnimationIntensity;
  soundEnabled: boolean;
  showRunRate: boolean;
  showRecentBalls: boolean;
  showSponsorBug: boolean;
}

export const DEFAULT_OVERLAY_CLIENT_OPTIONS: OverlayClientOptions = {
  intensity: 'medium',
  soundEnabled: false,
  showRunRate: true,
  showRecentBalls: true,
  showSponsorBug: true,
};

/**
 * Parses safe, read-only OBS overlay display options from URL query parameters.
 * Never accepts or reads admin tokens or secrets from URL params.
 */
export function parseOverlayClientOptions(search: string): OverlayClientOptions {
  const params = new URLSearchParams(search);
  const rawIntensity = params.get('intensity');
  const intensity: OverlayAnimationIntensity = rawIntensity === 'low' ? 'low' : 'medium';

  return {
    intensity,
    soundEnabled: params.get('sound') === '1',
    showRunRate: params.get('hideRate') !== '1',
    showRecentBalls: params.get('hideRecent') !== '1',
    showSponsorBug: params.get('hideSponsor') !== '1',
  };
}

/**
 * Builds deterministic query params for the copyable OBS Browser Source URL.
 */
export function buildOverlayQueryParams(
  layoutQuery: string,
  themeId: string,
  opts: Partial<OverlayClientOptions>
): string {
  const params = new URLSearchParams();
  params.set('layout', layoutQuery);
  params.set('theme', themeId);
  if (opts.intensity === 'low') params.set('intensity', 'low');
  if (opts.soundEnabled) params.set('sound', '1');
  if (opts.showRunRate === false) params.set('hideRate', '1');
  if (opts.showRecentBalls === false) params.set('hideRecent', '1');
  if (opts.showSponsorBug === false) params.set('hideSponsor', '1');
  return params.toString();
}

/**
 * Plays a short, non-intrusive broadcast cue tone using Web Audio API.
 * Strictly requires an explicit user gesture / opt-in before sound is unlocked.
 */
export function playOverlayCueSound(type: OverlayManualAnimationType): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    const isWicket = type === 'WICKET';
    const isSix = type === 'SIX' || type === 'MATCH_RESULT';
    const isFour = type === 'FOUR';

    osc.type = isWicket ? 'sawtooth' : 'triangle';
    if (isWicket) {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.28);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (isSix) {
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (isFour) {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(587.33, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now);
      osc.stop(now + 0.28);
    } else {
      osc.frequency.setValueAtTime(392, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.18);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Audio playback blocked until user interaction
  }
}

/**
 * Returns calibrated broadcast stinger duration (ms) aligned with requested intensity.
 */
export function getOverlayAlertDurationMs(
  type: OverlayManualAnimationType,
  intensity: OverlayAnimationIntensity
): number {
  const isLow = intensity === 'low';
  if (type === 'MATCH_RESULT') return isLow ? 5500 : 8000;
  if (
    type === 'OVER_COMPLETE' ||
    type === 'NEW_BATTER' ||
    type === 'NEW_BOWLER' ||
    type === 'INNINGS_BREAK'
  ) {
    return isLow ? 3200 : 4800;
  }
  if (type === 'FOUR') return isLow ? 1100 : 1500;
  if (type === 'SIX' || type === 'WICKET') return isLow ? 1500 : 2000;
  return isLow ? 1300 : 1800;
}
