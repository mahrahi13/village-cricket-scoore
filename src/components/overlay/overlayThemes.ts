import type { OverlayThemeId } from '../../utils/firestoreService';

export type OverlayLayoutVariant =
  | 'prime-segmented'
  | 'angled-bevel'
  | 'framed-crest'
  | 'dual-rail'
  | 'frosted-float'
  | 'royal-centerpiece'
  | 'ultra-compact'
  | 'analytics-grid'
  | 'kinetic-skew'
  | 'digital-board';

export type OverlayBallShapeVariant =
  | 'pill'
  | 'circle'
  | 'diamond'
  | 'hex'
  | 'square-chamfer'
  | 'dot-bar'
  | 'tile'
  | 'skew-chip'
  | 'led-cell';

export type OverlayEventAnimVariant =
  | 'broadcast-sweep'
  | 'laser-edge'
  | 'gold-wave'
  | 'pulse-ring'
  | 'glass-shimmer'
  | 'royal-flare'
  | 'minimal-flash'
  | 'grid-tick'
  | 'impact-burst'
  | 'led-cascade';

export type OverlayWinnerVariant =
  | 'prime-gold'
  | 'cyan-spotlight'
  | 'championship-crest'
  | 'cyber-prism'
  | 'studio-glass'
  | 'obsidian-gold'
  | 'minimal-clean'
  | 'analytics-board'
  | 'burst-confetti'
  | 'pavilion-board';

export interface OverlayThemeDefinition {
  id: OverlayThemeId;
  name: string;
  bengaliName: string;
  tagline: string;
  swatches: [string, string, string];
  layoutVariant: OverlayLayoutVariant;
  ballShapeVariant: OverlayBallShapeVariant;
  eventAnimVariant: OverlayEventAnimVariant;
  winnerVariant: OverlayWinnerVariant;
  /** Primary scoreboard container styling */
  shellClass: string;
  /** Top ribbon / header strip */
  headerBarClass: string;
  /** Accent gradient line along top or bottom of scoreboard */
  accentLineStyle: string;
  /** Secondary panel / nested stat box inside cards */
  insetPanelClass: string;
  /** Card primary border color (for stingers & modals) */
  cardBorderColor: string;
  /** Primary accent color (hex) */
  primaryAccent: string;
  /** Secondary accent color (hex) */
  secondaryAccent: string;
  /** Tertiary highlight color (hex) */
  highlightAccent: string;
  /** Main score text color */
  scoreTextClass: string;
  /** Team / batter primary text color */
  titleTextClass: string;
  /** Secondary/muted text color */
  mutedTextClass: string;
  /** Label/kicker text color */
  labelTextClass: string;
  /** Divider border class between columns */
  dividerClass: string;
  /** Score hero block background */
  scoreBlockClass: string;
  /** Optional score block clip path */
  scoreBlockClip?: string;
  /** Top-left tournament bug & top-right format badge */
  bugSurfaceClass: string;
  /** Ball indicator chip overrides */
  ballDefaultClass: string;
  ballFourClass: string;
  ballSixClass: string;
  ballWicketClass: string;
  ballExtraClass: string;
  /** Whether the theme uses a bright/light main bar */
  isLight: boolean;
  /** Outer corner clipping style */
  shapeClass: string;
  /** Card header glow gradient */
  headerGlowStyle: string;
  /** Stinger ribbon background classes */
  fourBannerClass: string;
  sixBannerClass: string;
  wicketBannerClass: string;
  /** Highlight border for target strip */
  targetStripClass: string;
  /** Background surface hex for stingers and cards */
  surfaceBg: string;
  /** Striker indicator badge color */
  strikerAccent: string;
}

/**
 * PRIME BROADCAST 2.0 core semantic palette:
 * Navy #0B1220 | Electric Blue #176BEB | Lime #C7F36B | White #F8FAFC | Muted #A7B3C8
 * Events: FOUR #20C9F2 | SIX #FFC857 | WICKET #FF4D5D | WARNING #FF9F43
 */
export const PRIME_BROADCAST_COLORS = {
  navy: '#0B1220',
  blue: '#176BEB',
  lime: '#C7F36B',
  white: '#F8FAFC',
  muted: '#A7B3C8',
  four: '#20C9F2',
  six: '#FFC857',
  wicket: '#FF4D5D',
  warning: '#FF9F43',
} as const;

export const DEFAULT_OVERLAY_THEME: OverlayThemeId = 'prime-broadcast';

export const OVERLAY_THEMES: Record<OverlayThemeId, OverlayThemeDefinition> = {
  'prime-broadcast': {
    id: 'prime-broadcast',
    name: 'Prime Broadcast 2.0',
    bengaliName: 'প্রাইম ব্রডকাস্ট ২.০',
    tagline: 'Deep navy, electric blue, and crisp lime flagship TV dock',
    swatches: ['#0B1220', '#176BEB', '#C7F36B'],
    layoutVariant: 'prime-segmented',
    ballShapeVariant: 'pill',
    eventAnimVariant: 'broadcast-sweep',
    winnerVariant: 'prime-gold',
    shellClass:
      'bg-[#0B1220]/96 border border-[#176BEB]/45 shadow-[0_18px_48px_rgba(0,0,0,0.78)]',
    headerBarClass: 'bg-[#080E1A] border-b border-white/10',
    accentLineStyle: 'linear-gradient(90deg, #176BEB 0%, #20C9F2 55%, #C7F36B 100%)',
    insetPanelClass: 'bg-[#101A2E] border border-white/10',
    cardBorderColor: '#176BEB',
    primaryAccent: '#176BEB',
    secondaryAccent: '#C7F36B',
    highlightAccent: '#20C9F2',
    scoreTextClass: 'text-[#F8FAFC]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#A7B3C8]',
    labelTextClass: 'text-[#C7F36B]',
    dividerClass: 'border-white/10',
    scoreBlockClass: 'bg-gradient-to-br from-[#176BEB] via-[#1359CC] to-[#0C3C91]',
    bugSurfaceClass:
      'bg-[#0B1220]/95 border border-[#176BEB]/45 shadow-[0_10px_28px_rgba(0,0,0,0.68)]',
    ballDefaultClass: 'bg-[#142036] border-white/18 text-[#F8FAFC]',
    ballFourClass: 'bg-[#20C9F2] border-[#99E9FC] text-[#0B1220]',
    ballSixClass: 'bg-[#FFC857] border-[#FFE3A3] text-[#0B1220]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FFA6AF] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FFD0A1] text-[#0B1220]',
    isLight: false,
    shapeClass: 'rounded-xl',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(23,107,235,0.28) 0%, rgba(199,243,107,0.12) 100%)',
    fourBannerClass:
      'bg-[#0B1220] border-2 border-[#20C9F2] shadow-[0_20px_54px_rgba(0,0,0,0.85)]',
    sixBannerClass:
      'bg-[#0B1220] border-2 border-[#FFC857] shadow-[0_20px_54px_rgba(0,0,0,0.85)]',
    wicketBannerClass:
      'bg-[#1B0A10] border-2 border-[#FF4D5D] shadow-[0_20px_54px_rgba(0,0,0,0.85)]',
    targetStripClass: 'bg-[#176BEB]/20 border border-[#20C9F2]/40 text-[#F8FAFC]',
    surfaceBg: '#0B1220',
    strikerAccent: '#C7F36B',
  },

  'midnight-pro': {
    id: 'midnight-pro',
    name: 'Midnight Pro',
    bengaliName: 'মিডনাইট প্রো',
    tagline: 'Sleek dark navy with angled cyan score bevel',
    swatches: ['#08111F', '#20C9F2', '#F1F5F9'],
    layoutVariant: 'angled-bevel',
    ballShapeVariant: 'circle',
    eventAnimVariant: 'laser-edge',
    winnerVariant: 'cyan-spotlight',
    shellClass:
      'bg-[#08111F]/96 border border-[#20C9F2]/40 shadow-[0_18px_46px_rgba(0,0,0,0.8)]',
    headerBarClass: 'bg-[#050B16] border-b border-[#20C9F2]/20',
    accentLineStyle: 'linear-gradient(90deg, #20C9F2 0%, #38BDF8 65%, #0EA5E9 100%)',
    insetPanelClass: 'bg-[#0C1B30] border border-[#20C9F2]/18',
    cardBorderColor: '#20C9F2',
    primaryAccent: '#20C9F2',
    secondaryAccent: '#F1F5F9',
    highlightAccent: '#7DD3FC',
    scoreTextClass: 'text-[#051120]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#A7B3C8]',
    labelTextClass: 'text-[#20C9F2]',
    dividerClass: 'border-[#20C9F2]/18',
    scoreBlockClass: 'bg-gradient-to-br from-[#67E8F9] via-[#20C9F2] to-[#0284C7]',
    scoreBlockClip: 'polygon(10% 0, 100% 0, 92% 100%, 0 100%)',
    bugSurfaceClass:
      'bg-[#08111F]/95 border border-[#20C9F2]/40 shadow-[0_10px_24px_rgba(0,0,0,0.68)]',
    ballDefaultClass: 'bg-[#0F2036] border-white/20 text-white',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#051120]',
    ballSixClass: 'bg-[#FFC857] border-[#FDE68A] text-[#051120]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FED7AA] text-[#051120]',
    isLight: false,
    shapeClass: 'rounded-lg',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(32,201,242,0.22) 0%, rgba(255,255,255,0.05) 100%)',
    fourBannerClass:
      'bg-[#08111F] border-2 border-[#20C9F2] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    sixBannerClass:
      'bg-[#08111F] border-2 border-[#FFC857] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    wicketBannerClass:
      'bg-[#200810] border-2 border-[#FF4D5D] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    targetStripClass: 'bg-[#20C9F2]/16 border border-[#20C9F2]/40 text-[#E0F2FE]',
    surfaceBg: '#08111F',
    strikerAccent: '#20C9F2',
  },

  'emerald-league': {
    id: 'emerald-league',
    name: 'Emerald League',
    bengaliName: 'এমেরাল্ড লিগ',
    tagline: 'Framed tournament green & gold crest ribbon',
    swatches: ['#071A14', '#10B981', '#E6B84C'],
    layoutVariant: 'framed-crest',
    ballShapeVariant: 'diamond',
    eventAnimVariant: 'gold-wave',
    winnerVariant: 'championship-crest',
    shellClass:
      'bg-[#071A14]/96 border-2 border-[#E6B84C]/55 shadow-[0_18px_46px_rgba(0,0,0,0.82)]',
    headerBarClass: 'bg-[#04120D] border-b border-[#E6B84C]/30',
    accentLineStyle: 'linear-gradient(90deg, #10B981 0%, #34D399 45%, #E6B84C 100%)',
    insetPanelClass: 'bg-[#0B261D] border border-[#10B981]/28',
    cardBorderColor: '#E6B84C',
    primaryAccent: '#10B981',
    secondaryAccent: '#E6B84C',
    highlightAccent: '#34D399',
    scoreTextClass: 'text-[#04150F]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#B5CFC4]',
    labelTextClass: 'text-[#E6B84C]',
    dividerClass: 'border-[#E6B84C]/22',
    scoreBlockClass: 'bg-gradient-to-br from-[#F3D27A] via-[#E6B84C] to-[#B88A23]',
    bugSurfaceClass:
      'bg-[#071A14]/95 border border-[#E6B84C]/55 shadow-[0_10px_24px_rgba(0,0,0,0.7)]',
    ballDefaultClass: 'bg-[#0E3125] border-emerald-200/25 text-white',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#04150F]',
    ballSixClass: 'bg-[#FFC857] border-[#FEF08A] text-[#04150F]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FED7AA] text-[#04150F]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(16,185,129,0.24) 0%, rgba(230,184,76,0.18) 100%)',
    fourBannerClass:
      'bg-[#071A14] border-2 border-[#20C9F2] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    sixBannerClass:
      'bg-[#071A14] border-2 border-[#E6B84C] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    wicketBannerClass:
      'bg-[#21070C] border-2 border-[#FF4D5D] shadow-[0_18px_48px_rgba(0,0,0,0.85)]',
    targetStripClass: 'bg-[#E6B84C]/18 border border-[#E6B84C]/45 text-[#FEF3C7]',
    surfaceBg: '#071A14',
    strikerAccent: '#E6B84C',
  },

  'neon-pulse': {
    id: 'neon-pulse',
    name: 'Neon Pulse',
    bengaliName: 'নিয়ন পালস',
    tagline: 'Futuristic dual-rail black, cyan, and purple graphics',
    swatches: ['#06070B', '#00E5FF', '#A855F7'],
    layoutVariant: 'dual-rail',
    ballShapeVariant: 'hex',
    eventAnimVariant: 'pulse-ring',
    winnerVariant: 'cyber-prism',
    shellClass:
      'bg-[#06070B]/96 border border-[#A855F7]/55 shadow-[0_18px_50px_rgba(0,0,0,0.86)]',
    headerBarClass: 'bg-[#0C0D16] border-b border-[#00E5FF]/25',
    accentLineStyle: 'linear-gradient(90deg, #00E5FF 0%, #A855F7 55%, #EC4899 100%)',
    insetPanelClass: 'bg-[#101220] border border-[#A855F7]/28',
    cardBorderColor: '#00E5FF',
    primaryAccent: '#00E5FF',
    secondaryAccent: '#A855F7',
    highlightAccent: '#C084FC',
    scoreTextClass: 'text-[#050810]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#A8B1CE]',
    labelTextClass: 'text-[#00E5FF]',
    dividerClass: 'border-[#A855F7]/25',
    scoreBlockClass: 'bg-gradient-to-br from-[#00E5FF] via-[#38BDF8] to-[#A855F7]',
    bugSurfaceClass:
      'bg-[#06070B]/95 border border-[#00E5FF]/45 shadow-[0_10px_28px_rgba(0,0,0,0.74)]',
    ballDefaultClass: 'bg-[#131628] border-[#A855F7]/35 text-white',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#050810]',
    ballSixClass: 'bg-[#FFC857] border-[#FEF08A] text-[#050810]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FED7AA] text-[#050810]',
    isLight: false,
    shapeClass: 'rounded-none',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(0,229,255,0.22) 0%, rgba(168,85,247,0.22) 100%)',
    fourBannerClass:
      'bg-[#06070B] border-2 border-[#00E5FF] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    sixBannerClass:
      'bg-[#06070B] border-2 border-[#FFC857] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    wicketBannerClass:
      'bg-[#1F0610] border-2 border-[#FF4D5D] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    targetStripClass: 'bg-[#A855F7]/22 border border-[#A855F7]/50 text-[#F3E8FF]',
    surfaceBg: '#06070B',
    strikerAccent: '#00E5FF',
  },

  'glass-studio': {
    id: 'glass-studio',
    name: 'Glass Studio',
    bengaliName: 'গ্লাস স্টুডিও',
    tagline: 'Frosted transparent panels with subtle studio depth',
    swatches: ['#10192B', '#60A5FA', '#C7F36B'],
    layoutVariant: 'frosted-float',
    ballShapeVariant: 'circle',
    eventAnimVariant: 'glass-shimmer',
    winnerVariant: 'studio-glass',
    shellClass:
      'bg-[#0D1628]/72 backdrop-blur-xl border border-white/25 shadow-[0_18px_50px_rgba(0,0,0,0.52)]',
    headerBarClass: 'bg-white/8 border-b border-white/15',
    accentLineStyle: 'linear-gradient(90deg, rgba(96,165,250,0.9) 0%, rgba(255,255,255,0.75) 50%, rgba(199,243,107,0.9) 100%)',
    insetPanelClass: 'bg-white/10 backdrop-blur-md border border-white/18',
    cardBorderColor: '#93C5FD',
    primaryAccent: '#60A5FA',
    secondaryAccent: '#C7F36B',
    highlightAccent: '#E2E8F0',
    scoreTextClass: 'text-[#F8FAFC]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#D0DAEA]',
    labelTextClass: 'text-[#BAE6FD]',
    dividerClass: 'border-white/16',
    scoreBlockClass:
      'bg-white/16 backdrop-blur-lg border border-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]',
    bugSurfaceClass:
      'bg-[#0D1628]/70 backdrop-blur-xl border border-white/25 shadow-[0_10px_28px_rgba(0,0,0,0.42)]',
    ballDefaultClass: 'bg-white/12 border-white/28 text-white',
    ballFourClass: 'bg-[#20C9F2] border-white/70 text-[#0B1220]',
    ballSixClass: 'bg-[#FFC857] border-white/70 text-[#0B1220]',
    ballWicketClass: 'bg-[#FF4D5D] border-white/60 text-white',
    ballExtraClass: 'bg-[#FF9F43] border-white/60 text-[#0B1220]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(96,165,250,0.16) 100%)',
    fourBannerClass:
      'bg-[#0D1628]/82 backdrop-blur-xl border border-[#20C9F2]/75 shadow-[0_20px_54px_rgba(0,0,0,0.65)]',
    sixBannerClass:
      'bg-[#0D1628]/82 backdrop-blur-xl border border-[#FFC857]/75 shadow-[0_20px_54px_rgba(0,0,0,0.65)]',
    wicketBannerClass:
      'bg-[#220B12]/86 backdrop-blur-xl border border-[#FF4D5D]/80 shadow-[0_20px_54px_rgba(0,0,0,0.68)]',
    targetStripClass: 'bg-white/12 border border-white/25 text-white',
    surfaceBg: '#0D1628',
    strikerAccent: '#C7F36B',
  },

  'royal-championship': {
    id: 'royal-championship',
    name: 'Royal Championship',
    bengaliName: 'রয়্যাল চ্যাম্পিয়নশিপ',
    tagline: 'Black, metallic gold, and silver centered finals board',
    swatches: ['#09090D', '#D4AF37', '#CBD5E1'],
    layoutVariant: 'royal-centerpiece',
    ballShapeVariant: 'square-chamfer',
    eventAnimVariant: 'royal-flare',
    winnerVariant: 'obsidian-gold',
    shellClass:
      'bg-[#09090D]/97 border border-[#D4AF37]/65 shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    headerBarClass: 'bg-[#121117] border-b border-[#D4AF37]/30',
    accentLineStyle: 'linear-gradient(90deg, #8B6914 0%, #F5DC87 50%, #D4AF37 100%)',
    insetPanelClass: 'bg-[#13131A] border border-[#D4AF37]/25',
    cardBorderColor: '#D4AF37',
    primaryAccent: '#D4AF37',
    secondaryAccent: '#CBD5E1',
    highlightAccent: '#F5DC87',
    scoreTextClass: 'text-[#09090D]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#C2C8D4]',
    labelTextClass: 'text-[#F5DC87]',
    dividerClass: 'border-[#D4AF37]/24',
    scoreBlockClass: 'bg-gradient-to-b from-[#F9E7A2] via-[#D4AF37] to-[#9B751B]',
    bugSurfaceClass:
      'bg-[#09090D]/96 border border-[#D4AF37]/65 shadow-[0_10px_28px_rgba(0,0,0,0.78)]',
    ballDefaultClass: 'bg-[#1B1B24] border-[#CBD5E1]/28 text-[#F8FAFC]',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#09090D]',
    ballSixClass: 'bg-[#F5DC87] border-white/70 text-[#09090D]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FED7AA] text-[#09090D]',
    isLight: false,
    shapeClass: 'rounded-lg',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(212,175,55,0.28) 0%, rgba(203,213,225,0.1) 100%)',
    fourBannerClass:
      'bg-[#09090D] border-2 border-[#20C9F2] shadow-[0_22px_58px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#09090D] border-2 border-[#D4AF37] shadow-[0_22px_58px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#1D0609] border-2 border-[#FF4D5D] shadow-[0_22px_58px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#FEF3C7]',
    surfaceBg: '#09090D',
    strikerAccent: '#F5DC87',
  },

  'scoreline-ultra': {
    id: 'scoreline-ultra',
    name: 'Scoreline Ultra',
    bengaliName: 'স্কোরলাইন আল্ট্রা',
    tagline: 'Minimal low-profile broadcast ribbon for maximum pitch view',
    swatches: ['#0E131B', '#176BEB', '#FFFFFF'],
    layoutVariant: 'ultra-compact',
    ballShapeVariant: 'dot-bar',
    eventAnimVariant: 'minimal-flash',
    winnerVariant: 'minimal-clean',
    shellClass:
      'bg-[#0E131B]/95 border border-white/16 shadow-[0_12px_34px_rgba(0,0,0,0.72)]',
    headerBarClass: 'bg-[#090D13] border-b border-white/10',
    accentLineStyle: 'linear-gradient(90deg, #176BEB 0%, #FFFFFF 100%)',
    insetPanelClass: 'bg-[#171E2A] border border-white/10',
    cardBorderColor: '#FFFFFF',
    primaryAccent: '#176BEB',
    secondaryAccent: '#FFFFFF',
    highlightAccent: '#20C9F2',
    scoreTextClass: 'text-[#FFFFFF]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#A7B3C8]',
    labelTextClass: 'text-[#93C5FD]',
    dividerClass: 'border-white/12',
    scoreBlockClass: 'bg-[#176BEB]',
    bugSurfaceClass:
      'bg-[#0E131B]/95 border border-white/16 shadow-[0_8px_20px_rgba(0,0,0,0.62)]',
    ballDefaultClass: 'bg-[#1A2230] border-white/18 text-white',
    ballFourClass: 'bg-[#20C9F2] border-[#99E9FC] text-[#0B1220]',
    ballSixClass: 'bg-[#FFC857] border-[#FFE3A3] text-[#0B1220]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FFA6AF] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FFD0A1] text-[#0B1220]',
    isLight: false,
    shapeClass: 'rounded-lg',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(23,107,235,0.2) 0%, rgba(255,255,255,0.08) 100%)',
    fourBannerClass:
      'bg-[#0E131B] border-2 border-[#20C9F2] shadow-[0_16px_44px_rgba(0,0,0,0.8)]',
    sixBannerClass:
      'bg-[#0E131B] border-2 border-[#FFC857] shadow-[0_16px_44px_rgba(0,0,0,0.8)]',
    wicketBannerClass:
      'bg-[#1D090D] border-2 border-[#FF4D5D] shadow-[0_16px_44px_rgba(0,0,0,0.8)]',
    targetStripClass: 'bg-[#176BEB]/22 border border-[#176BEB]/45 text-white',
    surfaceBg: '#0E131B',
    strikerAccent: '#FFFFFF',
  },

  'data-grid-pro': {
    id: 'data-grid-pro',
    name: 'Data Grid Pro',
    bengaliName: 'ডাটা গ্রিড প্রো',
    tagline: 'Graphite, blue, and orange analytics scoreboard grid',
    swatches: ['#141923', '#3B82F6', '#FF9F43'],
    layoutVariant: 'analytics-grid',
    ballShapeVariant: 'tile',
    eventAnimVariant: 'grid-tick',
    winnerVariant: 'analytics-board',
    shellClass:
      'bg-[#141923]/97 border border-[#3B82F6]/45 shadow-[0_18px_46px_rgba(0,0,0,0.8)]',
    headerBarClass: 'bg-[#0E121A] border-b border-white/12',
    accentLineStyle: 'linear-gradient(90deg, #3B82F6 0%, #3B82F6 70%, #FF9F43 70%, #FF9F43 100%)',
    insetPanelClass: 'bg-[#1B2230] border border-white/10',
    cardBorderColor: '#3B82F6',
    primaryAccent: '#3B82F6',
    secondaryAccent: '#FF9F43',
    highlightAccent: '#20C9F2',
    scoreTextClass: 'text-[#FFFFFF]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#9DA9BE]',
    labelTextClass: 'text-[#FF9F43]',
    dividerClass: 'border-white/12',
    scoreBlockClass: 'bg-[#1E293B] border-l-4 border-[#FF9F43]',
    bugSurfaceClass:
      'bg-[#141923]/96 border border-[#3B82F6]/45 shadow-[0_10px_24px_rgba(0,0,0,0.68)]',
    ballDefaultClass: 'bg-[#1E2636] border-white/16 text-[#F8FAFC]',
    ballFourClass: 'bg-[#20C9F2] border-[#99E9FC] text-[#0B1220]',
    ballSixClass: 'bg-[#FFC857] border-[#FFE3A3] text-[#0B1220]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FFA6AF] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FFD0A1] text-[#0B1220]',
    isLight: false,
    shapeClass: 'rounded-md',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(59,130,246,0.22) 0%, rgba(255,159,67,0.18) 100%)',
    fourBannerClass:
      'bg-[#141923] border-2 border-[#20C9F2] shadow-[0_18px_48px_rgba(0,0,0,0.84)]',
    sixBannerClass:
      'bg-[#141923] border-2 border-[#FFC857] shadow-[0_18px_48px_rgba(0,0,0,0.84)]',
    wicketBannerClass:
      'bg-[#220B0F] border-2 border-[#FF4D5D] shadow-[0_18px_48px_rgba(0,0,0,0.84)]',
    targetStripClass: 'bg-[#FF9F43]/18 border border-[#FF9F43]/50 text-[#FFEDD5]',
    surfaceBg: '#141923',
    strikerAccent: '#FF9F43',
  },

  'boundary-burst': {
    id: 'boundary-burst',
    name: 'Boundary Burst',
    bengaliName: 'বাউন্ডারি বার্স্ট',
    tagline: 'Energetic slanted broadcast deck built for big hits',
    swatches: ['#0A0F1E', '#FF6B2B', '#FFC857'],
    layoutVariant: 'kinetic-skew',
    ballShapeVariant: 'skew-chip',
    eventAnimVariant: 'impact-burst',
    winnerVariant: 'burst-confetti',
    shellClass:
      'bg-[#0A0F1E]/96 border border-[#FF6B2B]/55 shadow-[0_20px_50px_rgba(0,0,0,0.84)]',
    headerBarClass: 'bg-[#11172D] border-b border-[#FF6B2B]/30',
    accentLineStyle: 'linear-gradient(90deg, #FF6B2B 0%, #FFC857 50%, #20C9F2 100%)',
    insetPanelClass: 'bg-[#121933] border border-[#FF6B2B]/24',
    cardBorderColor: '#FF6B2B',
    primaryAccent: '#FF6B2B',
    secondaryAccent: '#FFC857',
    highlightAccent: '#20C9F2',
    scoreTextClass: 'text-[#0A0F1E]',
    titleTextClass: 'text-[#F8FAFC]',
    mutedTextClass: 'text-[#B2BBD6]',
    labelTextClass: 'text-[#FFC857]',
    dividerClass: 'border-[#FF6B2B]/24',
    scoreBlockClass: 'bg-gradient-to-br from-[#FFC857] via-[#FF9F43] to-[#FF6B2B]',
    scoreBlockClip: 'polygon(8% 0, 100% 0, 92% 100%, 0 100%)',
    bugSurfaceClass:
      'bg-[#0A0F1E]/95 border border-[#FF6B2B]/55 shadow-[0_10px_24px_rgba(0,0,0,0.72)]',
    ballDefaultClass: 'bg-[#182040] border-white/22 text-white',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#0A0F1E]',
    ballSixClass: 'bg-[#FFC857] border-[#FEF08A] text-[#0A0F1E]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF6B2B] border-[#FDBA74] text-white',
    isLight: false,
    shapeClass: 'rounded-xl',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(255,107,43,0.28) 0%, rgba(255,200,87,0.16) 100%)',
    fourBannerClass:
      'bg-[#0A0F1E] border-2 border-[#20C9F2] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    sixBannerClass:
      'bg-[#0A0F1E] border-2 border-[#FFC857] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    wicketBannerClass:
      'bg-[#25070B] border-2 border-[#FF4D5D] shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    targetStripClass: 'bg-[#FF6B2B]/22 border border-[#FFC857]/55 text-[#FEF3C7]',
    surfaceBg: '#0A0F1E',
    strikerAccent: '#FFC857',
  },

  'retro-modern': {
    id: 'retro-modern',
    name: 'Retro Modern',
    bengaliName: 'রেট্রো মডার্ন',
    tagline: 'Heritage pavilion digital LED board with crisp modern clarity',
    swatches: ['#11161C', '#F5B73B', '#3FB950'],
    layoutVariant: 'digital-board',
    ballShapeVariant: 'led-cell',
    eventAnimVariant: 'led-cascade',
    winnerVariant: 'pavilion-board',
    shellClass:
      'bg-[#11161C]/97 border-2 border-[#F5B73B]/55 shadow-[0_18px_46px_rgba(0,0,0,0.84)]',
    headerBarClass: 'bg-[#0C1015] border-b border-[#F5B73B]/28',
    accentLineStyle: 'linear-gradient(90deg, #3FB950 0%, #F5B73B 50%, #F5EFE0 100%)',
    insetPanelClass: 'bg-[#090D11] border border-[#F5B73B]/30',
    cardBorderColor: '#F5B73B',
    primaryAccent: '#F5B73B',
    secondaryAccent: '#3FB950',
    highlightAccent: '#F5EFE0',
    scoreTextClass: 'text-[#F5B73B]',
    titleTextClass: 'text-[#F5EFE0]',
    mutedTextClass: 'text-[#B5AEA0]',
    labelTextClass: 'text-[#3FB950]',
    dividerClass: 'border-[#F5B73B]/24',
    scoreBlockClass: 'bg-[#080B0F] border-2 border-[#F5B73B]/60',
    bugSurfaceClass:
      'bg-[#11161C]/96 border-2 border-[#F5B73B]/55 shadow-[0_10px_24px_rgba(0,0,0,0.74)]',
    ballDefaultClass: 'bg-[#0A0E12] border-[#3FB950]/38 text-[#F5EFE0]',
    ballFourClass: 'bg-[#20C9F2] border-[#A5F3FC] text-[#080B0F]',
    ballSixClass: 'bg-[#F5B73B] border-[#FEF08A] text-[#080B0F]',
    ballWicketClass: 'bg-[#FF4D5D] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FF9F43] border-[#FED7AA] text-[#080B0F]',
    isLight: false,
    shapeClass: 'rounded-lg',
    headerGlowStyle:
      'linear-gradient(90deg, rgba(63,185,80,0.2) 0%, rgba(245,183,59,0.2) 100%)',
    fourBannerClass:
      'bg-[#11161C] border-2 border-[#20C9F2] shadow-[0_18px_48px_rgba(0,0,0,0.86)]',
    sixBannerClass:
      'bg-[#11161C] border-2 border-[#F5B73B] shadow-[0_18px_48px_rgba(0,0,0,0.86)]',
    wicketBannerClass:
      'bg-[#23080B] border-2 border-[#FF4D5D] shadow-[0_18px_48px_rgba(0,0,0,0.86)]',
    targetStripClass: 'bg-[#3FB950]/18 border border-[#3FB950]/48 text-[#F5EFE0]',
    surfaceBg: '#11161C',
    strikerAccent: '#3FB950',
  },
};

export const OVERLAY_THEME_LIST: OverlayThemeDefinition[] = [
  OVERLAY_THEMES['prime-broadcast'],
  OVERLAY_THEMES['midnight-pro'],
  OVERLAY_THEMES['emerald-league'],
  OVERLAY_THEMES['neon-pulse'],
  OVERLAY_THEMES['glass-studio'],
  OVERLAY_THEMES['royal-championship'],
  OVERLAY_THEMES['scoreline-ultra'],
  OVERLAY_THEMES['data-grid-pro'],
  OVERLAY_THEMES['boundary-burst'],
  OVERLAY_THEMES['retro-modern'],
];

const ALL_THEME_IDS = new Set<OverlayThemeId>(OVERLAY_THEME_LIST.map((t) => t.id));

export function resolveOverlayTheme(themeId?: string): OverlayThemeDefinition {
  if (themeId && ALL_THEME_IDS.has(themeId as OverlayThemeId)) {
    return OVERLAY_THEMES[themeId as OverlayThemeId];
  }
  return OVERLAY_THEMES[DEFAULT_OVERLAY_THEME];
}

export function normalizeOverlayThemeId(raw?: string | null): OverlayThemeId | null {
  if (raw && ALL_THEME_IDS.has(raw as OverlayThemeId)) {
    return raw as OverlayThemeId;
  }
  return null;
}

export function getThemedBallBadgeTone(ball: string, theme: OverlayThemeDefinition): string {
  if (ball.includes('W') && !ball.includes('Wd')) {
    return theme.ballWicketClass;
  }
  if (ball === '6') {
    return theme.ballSixClass;
  }
  if (ball === '4') {
    return theme.ballFourClass;
  }
  if (ball.includes('Wd') || ball.includes('Nb') || ball.includes('Pen')) {
    return theme.ballExtraClass;
  }
  return theme.ballDefaultClass;
}

export function getBallShapeClass(variant: OverlayBallShapeVariant, compact = false): string {
  switch (variant) {
    case 'pill':
      return compact ? 'rounded-md min-w-7 h-7 px-1.5' : 'rounded-md min-w-8 h-8 px-2';
    case 'diamond':
      return compact ? 'rounded-sm rotate-0 min-w-7 h-7 px-1.5' : 'rounded-sm min-w-8 h-8 px-2';
    case 'hex':
      return compact ? 'rounded-sm min-w-7 h-7 px-1.5' : 'rounded-sm min-w-8 h-8 px-2';
    case 'square-chamfer':
      return compact ? 'rounded-[3px] min-w-7 h-7 px-1.5' : 'rounded-[3px] min-w-8 h-8 px-2';
    case 'dot-bar':
      return compact ? 'rounded-full min-w-6 h-6 px-1.5' : 'rounded-full min-w-7 h-7 px-1.5';
    case 'tile':
      return compact ? 'rounded min-w-7 h-7 px-1.5' : 'rounded min-w-8 h-8 px-2';
    case 'skew-chip':
      return compact
        ? 'rounded-sm -skew-x-12 min-w-7 h-7 px-1.5'
        : 'rounded-sm -skew-x-12 min-w-8 h-8 px-2';
    case 'led-cell':
      return compact ? 'rounded-[4px] min-w-7 h-7 px-1.5' : 'rounded-[4px] min-w-8 h-8 px-2';
    default:
      return compact ? 'rounded-full min-w-7 h-7 px-1.5' : 'rounded-full min-w-8 h-8 px-2';
  }
}
