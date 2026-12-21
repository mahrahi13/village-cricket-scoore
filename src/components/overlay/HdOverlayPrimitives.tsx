import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Team } from '../../types/vcl';

function isSafeLogoUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

interface HdTeamEmblemProps {
  team?: Team;
  fallbackCode?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Crisp high-resolution team emblem tailored for 1920x1080 broadcast canvases.
 * Renders vector-sharp borders and safely falls back to bold shortCode when no logo or broken URL.
 */
export const HdTeamEmblem: React.FC<HdTeamEmblemProps> = ({
  team,
  fallbackCode = 'VCL',
  size = 'lg',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [team?.logoUrl]);

  const sizeMap = {
    sm: 'w-11 h-11 text-sm rounded-lg',
    md: 'w-14 h-14 text-base rounded-xl',
    lg: 'w-[76px] h-[76px] text-xl rounded-xl',
    xl: 'w-24 h-24 text-2xl rounded-2xl',
  };

  const primary = team?.primaryColor || '#00D9FF';
  const secondary = team?.secondaryColor || '#10233D';
  const code = (team?.shortCode || fallbackCode).slice(0, 4).toUpperCase();
  const showImage = Boolean(team?.logoUrl && isSafeLogoUrl(team.logoUrl) && !failed);

  return (
    <div
      style={{
        background: `linear-gradient(145deg, ${secondary} 0%, #071426 100%)`,
        borderColor: primary,
        boxShadow: '0 6px 18px rgba(0,0,0,0.45)',
      }}
      className={`${sizeMap[size]} border-2 flex items-center justify-center font-display font-extrabold tracking-wide text-white shrink-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {showImage ? (
        <img
          src={team!.logoUrl}
          alt={`${team?.name ?? code} crest`}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span style={{ color: primary }} className="leading-none">
          {code}
        </span>
      )}
    </div>
  );
};

interface AnimatedScoreTickerProps {
  value: string | number;
  className?: string;
}

/**
 * Smooth compositor-only ticker that slides/pops sharply whenever runs or wickets change.
 */
export const AnimatedScoreTicker: React.FC<AnimatedScoreTickerProps> = ({
  value,
  className = '',
}) => {
  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={String(value)}
          initial={{ opacity: 0, y: 18, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.94 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="inline-block will-change-transform"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/**
 * Sharp compositor-only sheen sweep bar rendered across the top edge of HD broadcast cards.
 */
export const BroadcastAccentSweep: React.FC<{
  gradient: string;
  heightClass?: string;
}> = ({ gradient, heightClass = 'h-[5px]' }) => {
  return (
    <div className={`relative w-full ${heightClass} overflow-hidden shrink-0`}>
      <div className="absolute inset-0" style={{ background: gradient }} />
      <motion.div
        initial={{ x: '-110%' }}
        animate={{ x: '220%' }}
        transition={{
          duration: 3.4,
          repeat: Infinity,
          repeatDelay: 4.5,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute inset-y-0 w-1/3 will-change-transform"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.75) 50%, rgba(255,255,255,0) 100%)',
        }}
      />
    </div>
  );
};

/**
 * Animated radial/diagonal burst beams used inside 1920x1080 FOUR/SIX/WICKET stingers.
 */
export const StingerSweepOverlay: React.FC<{ color: string }> = ({ color }) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.div
        initial={{ x: '-120%', opacity: 0 }}
        animate={{ x: '240%', opacity: [0, 0.55, 0] }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-y-8 w-44 skew-x-[-24deg] will-change-transform"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
        }}
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: color, transformOrigin: 'left center' }}
        className="absolute top-0 inset-x-0 h-[6px]"
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: color, transformOrigin: 'right center' }}
        className="absolute bottom-0 inset-x-0 h-[6px]"
      />
    </div>
  );
};

export type ScoreboardFxEvent = 'FOUR' | 'SIX' | 'NO_BALL' | 'WICKET' | 'MATCH_RESULT';

export interface EventFxPalette {
  label: string;
  accent: string;
  accentLight: string;
  textColor: string;
  gradient: string;
}

export function getEventFxPalette(
  eventType?: string | null,
  themePrimary?: string
): EventFxPalette | null {
  if (eventType === 'FOUR') {
    const c = themePrimary || '#00D9FF';
    return {
      label: 'BOUNDARY · FOUR (+4)',
      accent: c,
      accentLight: '#BAE6FD',
      textColor: '#041221',
      gradient: `linear-gradient(90deg, ${c} 0%, #38BDF8 50%, #E0F2FE 100%)`,
    };
  }
  if (eventType === 'SIX') {
    return {
      label: 'MAXIMUM · SIX (+6)',
      accent: '#FF8A24',
      accentLight: '#FFE08A',
      textColor: '#1A0B02',
      gradient: 'linear-gradient(90deg, #F59E0B 0%, #FFE08A 50%, #FF8A24 100%)',
    };
  }
  if (eventType === 'NO_BALL') {
    return {
      label: 'NO BALL · FREE HIT (+1)',
      accent: '#F59E0B',
      accentLight: '#FDE68A',
      textColor: '#1F0B04',
      gradient:
        'repeating-linear-gradient(-45deg, #F59E0B, #F59E0B 14px, #EF4444 14px, #EF4444 28px)',
    };
  }
  if (eventType === 'WICKET') {
    return {
      label: 'WICKET · OUT!',
      accent: '#EF4444',
      accentLight: '#FCA5A5',
      textColor: '#FFFFFF',
      gradient: 'linear-gradient(90deg, #991B1B 0%, #EF4444 50%, #F87171 100%)',
    };
  }
  if (eventType === 'MATCH_RESULT') {
    return {
      label: 'MATCH WINNER · CHAMPIONS',
      accent: '#F5C451',
      accentLight: '#FEF3C7',
      textColor: '#1A1102',
      gradient: 'linear-gradient(90deg, #D97706 0%, #FDE68A 48%, #F59E0B 100%)',
    };
  }
  return null;
}

/**
 * Glossy sweep wave + shimmering edge glow projected directly across the bottom scoreboard bar
 * whenever a 4, 6, No Ball, or Wicket event plays simultaneously center-stage.
 */
export const ScoreboardEventWave: React.FC<{
  eventId: string;
  eventType?: string | null;
  themePrimary?: string;
}> = ({ eventId, eventType, themePrimary }) => {
  const palette = getEventFxPalette(eventType, themePrimary);
  if (!palette) return null;

  return (
    <div
      key={`sb-wave-${eventId}`}
      data-testid="scoreboard-event-wave"
      data-event-type={eventType}
      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
      aria-hidden="true"
    >
      {/* Full-bar luminous flash */}
      <motion.div
        initial={{ opacity: 0.45 }}
        animate={{ opacity: [0.45, 0.14, 0.28, 0] }}
        transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: `linear-gradient(90deg, ${palette.accent}55 0%, ${palette.accentLight}44 50%, ${palette.accent}55 100%)`,
        }}
        className="absolute inset-0 will-change-transform"
      />
      {/* Double diagonal specular energy beams racing left-to-right */}
      <motion.div
        initial={{ x: '-120%', opacity: 0.9 }}
        animate={{ x: '260%', opacity: [0.9, 0.95, 0] }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-y-6 w-72 skew-x-[-24deg] will-change-transform"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${palette.accentLight} 45%, ${palette.accent} 60%, transparent 100%)`,
        }}
      />
      <motion.div
        initial={{ x: '-120%', opacity: 0.7 }}
        animate={{ x: '260%', opacity: [0.7, 0.8, 0] }}
        transition={{ duration: 0.95, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-y-6 w-48 skew-x-[-24deg] will-change-transform"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.75) 50%, transparent 100%)',
        }}
      />
      {/* Animated glowing top & bottom perimeter rim */}
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: palette.gradient, transformOrigin: 'left center' }}
        className="absolute top-0 inset-x-0 h-[5px]"
      />
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: palette.gradient, transformOrigin: 'right center' }}
        className="absolute bottom-0 inset-x-0 h-[5px]"
      />
    </div>
  );
};

/**
 * Compact floating ribbon anchored right above the bottom scoreboard during 4, 6, No Ball, or Wicket.
 */
export const ScoreboardEventRibbon: React.FC<{
  eventId: string;
  eventType?: string | null;
  themePrimary?: string;
}> = ({ eventId, eventType, themePrimary }) => {
  const palette = getEventFxPalette(eventType, themePrimary);
  if (!palette) return null;

  return (
    <motion.div
      key={`sb-ribbon-${eventId}`}
      data-testid="scoreboard-event-ribbon"
      data-event-type={eventType}
      initial={{ opacity: 0, y: 18, scale: 0.88 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.9 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      style={{
        background: palette.gradient,
        color: palette.textColor,
        boxShadow: `0 10px 28px ${palette.accent}66, inset 0 1px 0 rgba(255,255,255,0.65)`,
      }}
      className="px-6 py-1.5 rounded-t-xl font-display text-base font-extrabold tracking-[0.2em] uppercase inline-flex items-center gap-2.5 ml-8 select-none"
    >
      <span>{palette.label}</span>
    </motion.div>
  );
};
