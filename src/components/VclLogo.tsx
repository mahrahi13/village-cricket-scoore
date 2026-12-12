import React from 'react';

interface VclLogoProps {
  size?: number;
  showWordmark?: boolean;
  compact?: boolean;
}

export const VclLogo: React.FC<VclLogoProps> = ({
  size = 32,
  showWordmark = true,
  compact = false,
}) => {
  return (
    <span className="inline-flex items-center gap-3 select-none whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="8"
          fill="#10233D"
          stroke="#00D9FF"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        {/* Three cricket stumps */}
        <line x1="14" y1="13" x2="14" y2="29" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="20" y1="11" x2="20" y2="29" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="26" y1="13" x2="26" y2="29" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        {/* Bails */}
        <line x1="13" y1="12" x2="19" y2="11" stroke="#FF8A24" strokeWidth="2" strokeLinecap="round" />
        <line x1="21" y1="11" x2="27" y2="12" stroke="#FF8A24" strokeWidth="2" strokeLinecap="round" />
        {/* Broadcast arc */}
        <path
          d="M10 9.5C15.5 6.5 24.5 6.5 30 9.5"
          stroke="#00D9FF"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Seam ball accent */}
        <circle cx="30" cy="26" r="4" fill="#FF8A24" />
      </svg>
      {showWordmark && (
        <span className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          {compact ? 'VCL' : 'Village Cricket Live'}
        </span>
      )}
    </span>
  );
};

interface TeamCrestProps {
  shortCode: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

function isSafeImageUrl(url?: string): boolean {
  if (!url) return false;
  return url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/');
}

export const TeamCrest: React.FC<TeamCrestProps> = ({
  shortCode,
  primaryColor,
  secondaryColor,
  logoUrl,
  size = 'md',
}) => {
  const dimensions =
    size === 'sm' ? 'w-8 h-8 text-[11px]' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-10 h-10 text-xs';

  return (
    <div
      className={`${dimensions} rounded-lg flex items-center justify-center font-display font-bold tracking-wider text-white shrink-0 border border-white/15 overflow-hidden`}
      style={{
        background: `linear-gradient(145deg, ${secondaryColor} 0%, #071426 100%)`,
        boxShadow: `inset 0 0 0 1px ${primaryColor}40`,
      }}
      aria-hidden="true"
    >
      {isSafeImageUrl(logoUrl) ? (
        <img src={logoUrl} alt={`${shortCode} crest`} className="w-full h-full object-cover" />
      ) : (
        <span style={{ color: primaryColor }}>{shortCode}</span>
      )}
    </div>
  );
};

