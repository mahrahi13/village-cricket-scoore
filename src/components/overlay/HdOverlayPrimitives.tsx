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
    lg: 'w-[74px] h-[74px] text-xl rounded-xl',
    xl: 'w-24 h-24 text-2xl rounded-2xl',
  };

  const primary = team?.primaryColor || '#176BEB';
  const secondary = team?.secondaryColor || '#0B1220';
  const code = (team?.shortCode || fallbackCode).slice(0, 4).toUpperCase();
  const showImage = Boolean(team?.logoUrl && isSafeLogoUrl(team.logoUrl) && !failed);

  return (
    <div
      style={{
        background: `linear-gradient(145deg, ${secondary} 0%, #0B1220 100%)`,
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
        <span style={{ color: '#F8FAFC' }} className="leading-none">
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
 * Smooth compositor-only score ticker tuned to 280–340ms for clean TV broadcast updates.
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
          initial={{ opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -16, scale: 0.96 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="inline-block will-change-transform"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/**
 * Clean compositor-only accent sheen bar rendered across the top edge of broadcast cards.
 */
export const BroadcastAccentSweep: React.FC<{
  gradient: string;
  heightClass?: string;
}> = ({ gradient, heightClass = 'h-[4px]' }) => {
  return (
    <div className={`relative w-full ${heightClass} overflow-hidden shrink-0`}>
      <div className="absolute inset-0" style={{ background: gradient }} />
      <motion.div
        initial={{ x: '-110%' }}
        animate={{ x: '220%' }}
        transition={{
          duration: 3.2,
          repeat: Infinity,
          repeatDelay: 5.5,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="absolute inset-y-0 w-1/3 will-change-transform"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.68) 50%, rgba(255,255,255,0) 100%)',
        }}
      />
    </div>
  );
};

/**
 * Clean diagonal sweep and expanding perimeter rules for event stingers.
 */
export const StingerSweepOverlay: React.FC<{ color: string }> = ({ color }) => {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <motion.div
        initial={{ x: '-120%', opacity: 0 }}
        animate={{ x: '240%', opacity: [0, 0.45, 0] }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-y-8 w-44 skew-x-[-22deg] will-change-transform"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${color} 50%, transparent 100%)`,
        }}
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: color, transformOrigin: 'left center' }}
        className="absolute top-0 inset-x-0 h-[5px]"
      />
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: color, transformOrigin: 'right center' }}
        className="absolute bottom-0 inset-x-0 h-[5px]"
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

/**
 * PRIME BROADCAST 2.0 event color semantics:
 * FOUR #20C9F2 | SIX #FFC857 | WICKET #FF4D5D | WARNING/NO_BALL #FF9F43
 */
export function getEventFxPalette(
  eventType?: string | null,
  _themePrimary?: string
): EventFxPalette | null {
  if (eventType === 'FOUR') {
    return {
      label: 'BOUNDARY · FOUR (+4)',
      accent: '#20C9F2',
      accentLight: '#99E9FC',
      textColor: '#0B1220',
      gradient: 'linear-gradient(90deg, #176BEB 0%, #20C9F2 55%, #99E9FC 100%)',
    };
  }
  if (eventType === 'SIX') {
    return {
      label: 'MAXIMUM · SIX (+6)',
      accent: '#FFC857',
      accentLight: '#FFE5A3',
      textColor: '#0B1220',
      gradient: 'linear-gradient(90deg, #E5A00D 0%, #FFC857 55%, #FFE5A3 100%)',
    };
  }
  if (eventType === 'NO_BALL') {
    return {
      label: 'NO BALL · FREE HIT (+1)',
      accent: '#FF9F43',
      accentLight: '#FFD2A6',
      textColor: '#0B1220',
      gradient:
        'repeating-linear-gradient(-45deg, #FF9F43, #FF9F43 14px, #D97706 14px, #D97706 28px)',
    };
  }
  if (eventType === 'WICKET') {
    return {
      label: 'WICKET · OUT!',
      accent: '#FF4D5D',
      accentLight: '#FFA8B1',
      textColor: '#FFFFFF',
      gradient: 'linear-gradient(90deg, #B91C1C 0%, #FF4D5D 55%, #FB7185 100%)',
    };
  }
  if (eventType === 'MATCH_RESULT') {
    return {
      label: 'MATCH WINNER · CHAMPIONS',
      accent: '#FFC857',
      accentLight: '#FEF3C7',
      textColor: '#0B1220',
      gradient: 'linear-gradient(90deg, #D97706 0%, #FFE5A3 50%, #FFC857 100%)',
    };
  }
  return null;
}

/**
 * Restrained glossy sweep wave projected across the scoreboard bar during active events.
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
      <motion.div
        initial={{ opacity: 0.34 }}
        animate={{ opacity: [0.34, 0.12, 0] }}
        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
        style={{
          background: `linear-gradient(90deg, ${palette.accent}44 0%, ${palette.accentLight}33 50%, ${palette.accent}44 100%)`,
        }}
        className="absolute inset-0 will-change-transform"
      />
      <motion.div
        initial={{ x: '-120%', opacity: 0.85 }}
        animate={{ x: '260%', opacity: [0.85, 0.85, 0] }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="absolute -inset-y-6 w-64 skew-x-[-22deg] will-change-transform"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${palette.accentLight} 48%, ${palette.accent} 62%, transparent 100%)`,
        }}
      />
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: palette.gradient, transformOrigin: 'left center' }}
        className="absolute top-0 inset-x-0 h-[4px]"
      />
      <motion.div
        initial={{ scaleX: 0, opacity: 1 }}
        animate={{ scaleX: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        style={{ background: palette.gradient, transformOrigin: 'right center' }}
        className="absolute bottom-0 inset-x-0 h-[4px]"
      />
    </div>
  );
};

/**
 * Crisp floating event ribbon integrated along the upper edge of the scoreboard.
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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      style={{
        background: palette.gradient,
        color: palette.textColor,
      }}
      className="px-5 py-1 font-display text-sm font-extrabold tracking-[0.2em] uppercase inline-flex items-center gap-2 select-none"
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: palette.textColor }}
        aria-hidden="true"
      />
      <span>{palette.label}</span>
    </motion.div>
  );
};
