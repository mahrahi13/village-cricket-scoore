import type { OverlayThemeId } from '../../utils/firestoreService';

export interface OverlayThemeDefinition {
  id: OverlayThemeId;
  name: string;
  bengaliName: string;
  tagline: string;
  swatches: [string, string, string];
  /** Primary scoreboard container styling */
  shellClass: string;
  /** Top ribbon / header strip */
  headerBarClass: string;
  /** Accent gradient line along top or bottom of scoreboard */
  accentLineStyle: string;
  /** Secondary panel / nested stat pill inside cards */
  insetPanelClass: string;
  /** Card primary border color (for stingers & modals) */
  cardBorderColor: string;
  /** Primary accent text/element color */
  primaryAccent: string;
  /** Secondary accent text/element color */
  secondaryAccent: string;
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
  /** Score hero block background (for split broadcast bars) */
  scoreBlockClass: string;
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
  /** Optional diagonal clip-path for score block */
  scoreBlockClip?: string;
  /** Card header glow gradient */
  headerGlowStyle: string;
  /** Stinger ribbon background class for FOUR / SIX / WICKET */
  fourBannerClass: string;
  sixBannerClass: string;
  wicketBannerClass: string;
  /** Highlight border for target strip */
  targetStripClass: string;
}

export const DEFAULT_OVERLAY_THEME: OverlayThemeId = 'vcl-pro';

export const OVERLAY_THEMES: Record<OverlayThemeId, OverlayThemeDefinition> = {
  'vcl-pro': {
    id: 'vcl-pro',
    name: 'VCL Broadcast Pro',
    bengaliName: 'ভিসিএল প্রো (নেভি-সায়ান)',
    tagline: 'Signature deep navy with crisp cyan & orange accents',
    swatches: ['#071426', '#00D9FF', '#FF8A24'],
    shellClass:
      'bg-[#061222] border-2 border-[#00D9FF]/45 shadow-[0_18px_48px_rgba(0,0,0,0.82)]',
    headerBarClass: 'bg-[#0C213D] border-b border-white/15',
    accentLineStyle: 'linear-gradient(90deg, #00D9FF 0%, #0EA5E9 52%, #FF8A24 100%)',
    insetPanelClass: 'bg-[#0C213D] border border-[#00D9FF]/30',
    cardBorderColor: '#00D9FF',
    primaryAccent: '#00D9FF',
    secondaryAccent: '#FF8A24',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-slate-200',
    labelTextClass: 'text-[#7CEBFF]',
    dividerClass: 'border-white/15',
    scoreBlockClass:
      'bg-gradient-to-br from-[#0F2C52] via-[#0B203B] to-[#071426]',
    bugSurfaceClass: 'bg-[#061222] border-2 border-[#00D9FF]/45 shadow-[0_10px_28px_rgba(0,0,0,0.72)]',
    ballDefaultClass: 'bg-[#102642] border-white/25 text-white',
    ballFourClass: 'bg-[#00D9FF] border-[#99F0FF] text-[#051120]',
    ballSixClass: 'bg-[#FF8A24] border-[#FFC288] text-[#051120]',
    ballWicketClass: 'bg-[#DC2626] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#F59E0B] border-[#FDE68A] text-[#051120]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 94% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(0,217,255,0.22) 0%, rgba(255,138,36,0.12) 100%)',
    fourBannerClass:
      'bg-[#061222] border-2 border-[#00D9FF] shadow-[0_20px_56px_rgba(0,0,0,0.85)]',
    sixBannerClass:
      'bg-[#061222] border-2 border-[#FF8A24] shadow-[0_20px_56px_rgba(0,0,0,0.85)]',
    wicketBannerClass:
      'bg-[#26070B] border-2 border-[#F87171] shadow-[0_20px_56px_rgba(0,0,0,0.85)]',
    targetStripClass: 'bg-[#FF8A24]/18 border border-[#FF8A24]/55 text-[#FFD1A1]',
  },

  'ipl-gold': {
    id: 'ipl-gold',
    name: 'Premier Stadium Gold',
    bengaliName: 'প্রিমিয়ার গোল্ড (টিভি স্টাইল)',
    tagline: 'Royal midnight & championship gold broadcast bar',
    swatches: ['#0B1330', '#F5C451', '#FFFFFF'],
    shellClass:
      'bg-[#0B122B] border-2 border-[#F5C451]/70 shadow-[0_18px_50px_rgba(0,0,0,0.85)]',
    headerBarClass: 'bg-[#172350] border-b border-[#F5C451]/40',
    accentLineStyle: 'linear-gradient(90deg, #F5C451 0%, #FFE08A 50%, #D99B16 100%)',
    insetPanelClass: 'bg-[#14204A] border border-[#F5C451]/40',
    cardBorderColor: '#F5C451',
    primaryAccent: '#F5C451',
    secondaryAccent: '#38BDF8',
    scoreTextClass: 'text-[#0B122B]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-slate-200',
    labelTextClass: 'text-[#FDE08B]',
    dividerClass: 'border-[#F5C451]/25',
    scoreBlockClass:
      'bg-gradient-to-br from-[#FFE082] via-[#F5C451] to-[#D99B16]',
    bugSurfaceClass: 'bg-[#0B122B] border-2 border-[#F5C451]/70 shadow-[0_10px_28px_rgba(0,0,0,0.75)]',
    ballDefaultClass: 'bg-[#172350] border-[#F5C451]/35 text-white',
    ballFourClass: 'bg-[#38BDF8] border-[#BAE6FD] text-[#061222]',
    ballSixClass: 'bg-[#F5C451] border-[#FEF08A] text-[#0B122B]',
    ballWicketClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballExtraClass: 'bg-[#FBBF24] border-[#FEF08A] text-[#0B122B]',
    isLight: false,
    shapeClass: 'rounded-xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 92% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(245,196,81,0.28) 0%, rgba(56,189,248,0.12) 100%)',
    fourBannerClass:
      'bg-[#0B122B] border-2 border-[#38BDF8] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    sixBannerClass:
      'bg-[#0B122B] border-2 border-[#F5C451] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    wicketBannerClass:
      'bg-[#2B0714] border-2 border-[#FB7185] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    targetStripClass: 'bg-[#F5C451]/20 border border-[#F5C451]/60 text-[#FDE68A]',
  },

  'glass-broadcast': {
    id: 'glass-broadcast',
    name: 'Crystal White TV',
    bengaliName: 'ক্রিস্টাল হোয়াইট (আইসিসি লুক)',
    tagline: 'High-contrast crisp white TV ribbon for daylight streams',
    swatches: ['#F8FAFC', '#0B1D3A', '#0284C7'],
    shellClass:
      'bg-[#F8FAFC] border-2 border-[#0B1D3A] shadow-[0_18px_48px_rgba(0,0,0,0.58)]',
    headerBarClass: 'bg-[#0B1D3A] border-b border-[#0284C7]',
    accentLineStyle: 'linear-gradient(90deg, #0284C7 0%, #0EA5E9 55%, #E11D48 100%)',
    insetPanelClass: 'bg-[#E2E8F0] border border-[#0B1D3A]/20',
    cardBorderColor: '#0284C7',
    primaryAccent: '#0284C7',
    secondaryAccent: '#E11D48',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-[#0B1D3A]',
    mutedTextClass: 'text-[#334155]',
    labelTextClass: 'text-[#0369A1]',
    dividerClass: 'border-[#CBD5E1]',
    scoreBlockClass:
      'bg-gradient-to-br from-[#0B1D3A] via-[#0F2A54] to-[#0284C7]',
    bugSurfaceClass: 'bg-[#F8FAFC] border-2 border-[#0B1D3A] shadow-[0_10px_28px_rgba(0,0,0,0.5)]',
    ballDefaultClass: 'bg-[#E2E8F0] border-[#94A3B8] text-[#0B1D3A]',
    ballFourClass: 'bg-[#0284C7] border-[#7DD3FC] text-white',
    ballSixClass: 'bg-[#EA580C] border-[#FDBA74] text-white',
    ballWicketClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballExtraClass: 'bg-[#F59E0B] border-[#FDE68A] text-[#0B1D3A]',
    isLight: true,
    shapeClass: 'rounded-xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 93% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(2,132,199,0.18) 0%, rgba(225,29,72,0.14) 100%)',
    fourBannerClass:
      'bg-[#F8FAFC] border-2 border-[#0284C7] shadow-[0_20px_56px_rgba(0,0,0,0.65)]',
    sixBannerClass:
      'bg-[#F8FAFC] border-2 border-[#EA580C] shadow-[0_20px_56px_rgba(0,0,0,0.65)]',
    wicketBannerClass:
      'bg-[#FFF1F2] border-2 border-[#E11D48] shadow-[0_20px_56px_rgba(0,0,0,0.65)]',
    targetStripClass: 'bg-[#0284C7] border border-[#0369A1] text-white',
  },

  'esports-slate': {
    id: 'esports-slate',
    name: 'Floodlight Carbon',
    bengaliName: 'নাইট ফ্লাডলাইট (কার্বন-এমেরাল্ড)',
    tagline: 'Razor-sharp matte carbon with emerald & amber energy',
    swatches: ['#0B0F14', '#10B981', '#F59E0B'],
    shellClass:
      'bg-[#0B0F14] border-2 border-[#10B981]/60 shadow-[0_18px_50px_rgba(0,0,0,0.88)]',
    headerBarClass: 'bg-[#121922] border-b border-[#10B981]/35',
    accentLineStyle: 'linear-gradient(90deg, #10B981 0%, #34D399 50%, #F59E0B 100%)',
    insetPanelClass: 'bg-[#141D28] border border-[#10B981]/35',
    cardBorderColor: '#10B981',
    primaryAccent: '#10B981',
    secondaryAccent: '#F59E0B',
    scoreTextClass: 'text-[#04130D]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-slate-200',
    labelTextClass: 'text-[#6EE7B7]',
    dividerClass: 'border-white/15',
    scoreBlockClass:
      'bg-gradient-to-br from-[#34D399] via-[#10B981] to-[#059669]',
    bugSurfaceClass: 'bg-[#0B0F14] border-2 border-[#10B981]/60 shadow-[0_10px_28px_rgba(0,0,0,0.78)]',
    ballDefaultClass: 'bg-[#1A2431] border-white/25 text-white',
    ballFourClass: 'bg-[#10B981] border-[#6EE7B7] text-[#04130D]',
    ballSixClass: 'bg-[#F59E0B] border-[#FDE68A] text-[#0B0F14]',
    ballWicketClass: 'bg-[#EF4444] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#38BDF8] border-[#BAE6FD] text-[#0B0F14]',
    isLight: false,
    shapeClass: 'rounded-lg',
    scoreBlockClip: 'polygon(0 0, 100% 0, 91% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(16,185,129,0.24) 0%, rgba(245,158,11,0.14) 100%)',
    fourBannerClass:
      'bg-[#0B0F14] border-2 border-[#10B981] shadow-[0_20px_56px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#0B0F14] border-2 border-[#F59E0B] shadow-[0_20px_56px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#220709] border-2 border-[#EF4444] shadow-[0_20px_56px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#F59E0B]/20 border border-[#F59E0B]/60 text-[#FDE68A]',
  },

  'bengal-tiger': {
    id: 'bengal-tiger',
    name: 'Bengal Heritage',
    bengaliName: 'বেঙ্গল হেরিটেজ (সবুজ-লাল)',
    tagline: 'Deep stadium green, crimson highlights & gold trim',
    swatches: ['#052E22', '#E11D48', '#FBBF24'],
    shellClass:
      'bg-[#05241B] border-2 border-[#FBBF24]/65 shadow-[0_18px_50px_rgba(0,0,0,0.86)]',
    headerBarClass: 'bg-[#09382B] border-b border-[#FBBF24]/35',
    accentLineStyle: 'linear-gradient(90deg, #10B981 0%, #FBBF24 50%, #E11D48 100%)',
    insetPanelClass: 'bg-[#0A3A2D] border border-[#FBBF24]/35',
    cardBorderColor: '#FBBF24',
    primaryAccent: '#FBBF24',
    secondaryAccent: '#FB7185',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-emerald-50',
    labelTextClass: 'text-[#FDE68A]',
    dividerClass: 'border-emerald-200/20',
    scoreBlockClass:
      'bg-gradient-to-br from-[#E11D48] via-[#BE123C] to-[#881337]',
    bugSurfaceClass: 'bg-[#05241B] border-2 border-[#FBBF24]/65 shadow-[0_10px_28px_rgba(0,0,0,0.78)]',
    ballDefaultClass: 'bg-[#0D4435] border-emerald-200/30 text-white',
    ballFourClass: 'bg-[#10B981] border-[#6EE7B7] text-[#05241B]',
    ballSixClass: 'bg-[#FBBF24] border-[#FEF08A] text-[#05241B]',
    ballWicketClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballExtraClass: 'bg-[#38BDF8] border-[#BAE6FD] text-[#05241B]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 93% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(225,29,72,0.26) 0%, rgba(251,191,36,0.18) 100%)',
    fourBannerClass:
      'bg-[#05241B] border-2 border-[#10B981] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    sixBannerClass:
      'bg-[#05241B] border-2 border-[#FBBF24] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    wicketBannerClass:
      'bg-[#330613] border-2 border-[#FB7185] shadow-[0_20px_56px_rgba(0,0,0,0.88)]',
    targetStripClass: 'bg-[#FBBF24]/20 border border-[#FBBF24]/60 text-[#FEF08A]',
  },

  'obsidian-rose': {
    id: 'obsidian-rose',
    name: 'Obsidian Rose TV',
    bengaliName: 'অবসিডিয়ান রোজ (প্রিমিয়াম)',
    tagline: 'Deep velvet obsidian with champagne rose-gold highlights',
    swatches: ['#0D0B12', '#FB7185', '#FDE68A'],
    shellClass:
      'bg-[#0D0B12] border-2 border-[#FB7185]/60 shadow-[0_20px_56px_rgba(0,0,0,0.9)]',
    headerBarClass: 'bg-[#191321] border-b border-[#FB7185]/35',
    accentLineStyle: 'linear-gradient(90deg, #FB7185 0%, #FDE68A 52%, #F43F5E 100%)',
    insetPanelClass: 'bg-[#181322] border border-[#FB7185]/30',
    cardBorderColor: '#FB7185',
    primaryAccent: '#FB7185',
    secondaryAccent: '#FDE68A',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-rose-100/85',
    labelTextClass: 'text-[#FDA4AF]',
    dividerClass: 'border-white/15',
    scoreBlockClass:
      'bg-gradient-to-br from-[#BE123C] via-[#9F1239] to-[#4C0519]',
    bugSurfaceClass: 'bg-[#0D0B12] border-2 border-[#FB7185]/60 shadow-[0_10px_28px_rgba(0,0,0,0.82)]',
    ballDefaultClass: 'bg-[#1E1728] border-rose-200/25 text-white',
    ballFourClass: 'bg-[#FDE68A] border-[#FEF3C7] text-[#1A0B12]',
    ballSixClass: 'bg-[#FB7185] border-[#FECDD3] text-[#1A0B12]',
    ballWicketClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballExtraClass: 'bg-[#38BDF8] border-[#BAE6FD] text-[#0B122B]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 93% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(251,113,133,0.28) 0%, rgba(253,230,138,0.16) 100%)',
    fourBannerClass:
      'bg-[#0D0B12] border-2 border-[#FDE68A] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#0D0B12] border-2 border-[#FB7185] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#2C0612] border-2 border-[#FDA4AF] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#FDE68A]/18 border border-[#FDE68A]/55 text-[#FEF3C7]',
  },

  'royal-emerald': {
    id: 'royal-emerald',
    name: 'Royal Lords Emerald',
    bengaliName: 'রয়্যাল লর্ডস (ক্লাসিক সবুজ-সোনা)',
    tagline: 'Heritage stadium green & brushed antique brass',
    swatches: ['#061E18', '#D4AF37', '#F5F0E1'],
    shellClass:
      'bg-[#061E18] border-2 border-[#D4AF37]/70 shadow-[0_20px_54px_rgba(0,0,0,0.88)]',
    headerBarClass: 'bg-[#0B3027] border-b border-[#D4AF37]/40',
    accentLineStyle: 'linear-gradient(90deg, #D4AF37 0%, #F5E6A3 50%, #A67C00 100%)',
    insetPanelClass: 'bg-[#0B2D24] border border-[#D4AF37]/35',
    cardBorderColor: '#D4AF37',
    primaryAccent: '#E7C85A',
    secondaryAccent: '#6EE7B7',
    scoreTextClass: 'text-[#051B15]',
    titleTextClass: 'text-[#FBF7EB]',
    mutedTextClass: 'text-emerald-100/85',
    labelTextClass: 'text-[#F5E6A3]',
    dividerClass: 'border-[#D4AF37]/25',
    scoreBlockClass:
      'bg-gradient-to-br from-[#F5E6A3] via-[#D4AF37] to-[#9E7B12]',
    bugSurfaceClass: 'bg-[#061E18] border-2 border-[#D4AF37]/70 shadow-[0_10px_28px_rgba(0,0,0,0.8)]',
    ballDefaultClass: 'bg-[#0E3A2F] border-[#D4AF37]/35 text-[#FBF7EB]',
    ballFourClass: 'bg-[#34D399] border-[#A7F3D0] text-[#051B15]',
    ballSixClass: 'bg-[#E7C85A] border-[#FEF08A] text-[#051B15]',
    ballWicketClass: 'bg-[#DC2626] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#F59E0B] border-[#FDE68A] text-[#051B15]',
    isLight: false,
    shapeClass: 'rounded-xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 91% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(212,175,55,0.28) 0%, rgba(16,185,129,0.16) 100%)',
    fourBannerClass:
      'bg-[#061E18] border-2 border-[#34D399] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#061E18] border-2 border-[#E7C85A] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#280808] border-2 border-[#F87171] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#D4AF37]/22 border border-[#D4AF37]/65 text-[#F5E6A3]',
  },

  'arctic-glass': {
    id: 'arctic-glass',
    name: 'Arctic Frost Glass',
    bengaliName: 'আর্কটিক ফ্রস্ট (হালকা গ্লাস)',
    tagline: 'Ultra-clean frosted ice ribbon with deep royal indigo',
    swatches: ['#EBF4FC', '#1E3A8A', '#E11D48'],
    shellClass:
      'bg-[#EFF6FD]/95 border-2 border-[#1E3A8A]/85 shadow-[0_18px_50px_rgba(0,0,0,0.48)]',
    headerBarClass: 'bg-[#172554] border-b border-[#3B82F6]',
    accentLineStyle: 'linear-gradient(90deg, #1E3A8A 0%, #0EA5E9 52%, #E11D48 100%)',
    insetPanelClass: 'bg-[#DCEBFB] border border-[#1E3A8A]/20',
    cardBorderColor: '#1E3A8A',
    primaryAccent: '#1D4ED8',
    secondaryAccent: '#E11D48',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-[#0F172A]',
    mutedTextClass: 'text-[#334155]',
    labelTextClass: 'text-[#1E40AF]',
    dividerClass: 'border-[#BFDBFE]',
    scoreBlockClass:
      'bg-gradient-to-br from-[#172554] via-[#1E3A8A] to-[#0284C7]',
    bugSurfaceClass: 'bg-[#EFF6FD]/95 border-2 border-[#1E3A8A]/85 shadow-[0_10px_28px_rgba(0,0,0,0.4)]',
    ballDefaultClass: 'bg-[#DBEAFE] border-[#60A5FA] text-[#0F172A]',
    ballFourClass: 'bg-[#0284C7] border-[#7DD3FC] text-white',
    ballSixClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballWicketClass: 'bg-[#991B1B] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#F59E0B] border-[#FDE68A] text-[#0F172A]',
    isLight: true,
    shapeClass: 'rounded-2xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 93% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(29,78,216,0.18) 0%, rgba(225,29,72,0.14) 100%)',
    fourBannerClass:
      'bg-[#EFF6FD] border-2 border-[#0284C7] shadow-[0_22px_58px_rgba(0,0,0,0.58)]',
    sixBannerClass:
      'bg-[#EFF6FD] border-2 border-[#E11D48] shadow-[0_22px_58px_rgba(0,0,0,0.58)]',
    wicketBannerClass:
      'bg-[#FFF1F2] border-2 border-[#991B1B] shadow-[0_22px_58px_rgba(0,0,0,0.58)]',
    targetStripClass: 'bg-[#1D4ED8] border border-[#1E3A8A] text-white',
  },

  'copper-stadium': {
    id: 'copper-stadium',
    name: 'Stadium Copper Dusk',
    bengaliName: 'কপার ডাস্ক (ব্রোঞ্জ-কমলা)',
    tagline: 'Warm charcoal espresso with metallic copper glow',
    swatches: ['#140F0D', '#F97316', '#FDBA74'],
    shellClass:
      'bg-[#140F0D] border-2 border-[#F97316]/65 shadow-[0_20px_54px_rgba(0,0,0,0.9)]',
    headerBarClass: 'bg-[#231915] border-b border-[#F97316]/35',
    accentLineStyle: 'linear-gradient(90deg, #EA580C 0%, #FDBA74 52%, #F97316 100%)',
    insetPanelClass: 'bg-[#211713] border border-[#F97316]/35',
    cardBorderColor: '#F97316',
    primaryAccent: '#FB923C',
    secondaryAccent: '#FDE047',
    scoreTextClass: 'text-[#140F0D]',
    titleTextClass: 'text-[#FFF7ED]',
    mutedTextClass: 'text-orange-100/85',
    labelTextClass: 'text-[#FDBA74]',
    dividerClass: 'border-[#FDBA74]/20',
    scoreBlockClass:
      'bg-gradient-to-br from-[#FDBA74] via-[#F97316] to-[#C2410C]',
    bugSurfaceClass: 'bg-[#140F0D] border-2 border-[#F97316]/65 shadow-[0_10px_28px_rgba(0,0,0,0.82)]',
    ballDefaultClass: 'bg-[#291D18] border-[#FDBA74]/30 text-[#FFF7ED]',
    ballFourClass: 'bg-[#38BDF8] border-[#BAE6FD] text-[#071426]',
    ballSixClass: 'bg-[#F97316] border-[#FED7AA] text-[#140F0D]',
    ballWicketClass: 'bg-[#DC2626] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#FACC15] border-[#FEF08A] text-[#140F0D]',
    isLight: false,
    shapeClass: 'rounded-lg',
    scoreBlockClip: 'polygon(0 0, 100% 0, 92% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(249,115,22,0.28) 0%, rgba(253,224,71,0.14) 100%)',
    fourBannerClass:
      'bg-[#140F0D] border-2 border-[#38BDF8] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#140F0D] border-2 border-[#F97316] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#2A0909] border-2 border-[#F87171] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#F97316]/22 border border-[#F97316]/60 text-[#FED7AA]',
  },

  'midnight-sapphire': {
    id: 'midnight-sapphire',
    name: 'Champion Sapphire',
    bengaliName: 'চ্যাম্পিয়ন স্যাফায়ার (ব্লু-সিলভার)',
    tagline: 'Electric stadium sapphire & metallic broadcast silver',
    swatches: ['#06122E', '#38BDF8', '#E2E8F0'],
    shellClass:
      'bg-[#06122E] border-2 border-[#38BDF8]/65 shadow-[0_20px_56px_rgba(0,0,0,0.9)]',
    headerBarClass: 'bg-[#0C2152] border-b border-[#38BDF8]/40',
    accentLineStyle: 'linear-gradient(90deg, #E2E8F0 0%, #38BDF8 45%, #2563EB 100%)',
    insetPanelClass: 'bg-[#0D2356] border border-[#38BDF8]/35',
    cardBorderColor: '#38BDF8',
    primaryAccent: '#7DD3FC',
    secondaryAccent: '#F8FAFC',
    scoreTextClass: 'text-white',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-sky-100/85',
    labelTextClass: 'text-[#BAE6FD]',
    dividerClass: 'border-sky-200/20',
    scoreBlockClass:
      'bg-gradient-to-br from-[#0284C7] via-[#1D4ED8] to-[#0B1D4F]',
    bugSurfaceClass: 'bg-[#06122E] border-2 border-[#38BDF8]/65 shadow-[0_10px_28px_rgba(0,0,0,0.82)]',
    ballDefaultClass: 'bg-[#102A66] border-sky-200/30 text-white',
    ballFourClass: 'bg-[#38BDF8] border-[#E0F2FE] text-[#041024]',
    ballSixClass: 'bg-[#FDE047] border-[#FEF9C3] text-[#041024]',
    ballWicketClass: 'bg-[#E11D48] border-[#FDA4AF] text-white',
    ballExtraClass: 'bg-[#FB923C] border-[#FED7AA] text-[#041024]',
    isLight: false,
    shapeClass: 'rounded-2xl',
    scoreBlockClip: 'polygon(0 0, 100% 0, 94% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(56,189,248,0.28) 0%, rgba(226,232,240,0.16) 100%)',
    fourBannerClass:
      'bg-[#06122E] border-2 border-[#38BDF8] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    sixBannerClass:
      'bg-[#06122E] border-2 border-[#FDE047] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    wicketBannerClass:
      'bg-[#2B0613] border-2 border-[#FDA4AF] shadow-[0_22px_60px_rgba(0,0,0,0.9)]',
    targetStripClass: 'bg-[#38BDF8]/20 border border-[#38BDF8]/60 text-[#E0F2FE]',
  },

  'monochrome-hc': {
    id: 'monochrome-hc',
    name: 'High-Contrast Monochrome',
    bengaliName: 'হাই-কনট্রাস্ট মনোক্রোম',
    tagline: 'Pure broadcast obsidian & crisp chalk white for peak legibility',
    swatches: ['#0A0A0A', '#FFFFFF', '#A1A1AA'],
    shellClass:
      'bg-[#0A0A0A] border-2 border-white/85 shadow-[0_18px_48px_rgba(0,0,0,0.9)]',
    headerBarClass: 'bg-[#171717] border-b border-white/30',
    accentLineStyle: 'linear-gradient(90deg, #FFFFFF 0%, #D4D4D8 55%, #FFFFFF 100%)',
    insetPanelClass: 'bg-[#171717] border border-white/25',
    cardBorderColor: '#FFFFFF',
    primaryAccent: '#FFFFFF',
    secondaryAccent: '#E4E4E7',
    scoreTextClass: 'text-[#0A0A0A]',
    titleTextClass: 'text-white',
    mutedTextClass: 'text-zinc-200',
    labelTextClass: 'text-zinc-100',
    dividerClass: 'border-white/25',
    scoreBlockClass: 'bg-gradient-to-br from-[#FFFFFF] via-[#F4F4F5] to-[#D4D4D8]',
    bugSurfaceClass: 'bg-[#0A0A0A] border-2 border-white/85 shadow-[0_10px_28px_rgba(0,0,0,0.85)]',
    ballDefaultClass: 'bg-[#262626] border-white/35 text-white',
    ballFourClass: 'bg-white border-zinc-200 text-[#0A0A0A]',
    ballSixClass: 'bg-zinc-200 border-white text-[#0A0A0A]',
    ballWicketClass: 'bg-[#DC2626] border-[#FCA5A5] text-white',
    ballExtraClass: 'bg-[#52525B] border-white/60 text-white',
    isLight: false,
    shapeClass: 'rounded-lg',
    scoreBlockClip: 'polygon(0 0, 100% 0, 93% 100%, 0% 100%)',
    headerGlowStyle: 'linear-gradient(90deg, rgba(255,255,255,0.18) 0%, rgba(161,161,170,0.12) 100%)',
    fourBannerClass: 'bg-[#0A0A0A] border-2 border-white shadow-[0_20px_56px_rgba(0,0,0,0.92)]',
    sixBannerClass: 'bg-[#0A0A0A] border-2 border-zinc-200 shadow-[0_20px_56px_rgba(0,0,0,0.92)]',
    wicketBannerClass: 'bg-[#240606] border-2 border-[#F87171] shadow-[0_20px_56px_rgba(0,0,0,0.92)]',
    targetStripClass: 'bg-white/15 border border-white/65 text-white',
  },
};

export const OVERLAY_THEME_LIST: OverlayThemeDefinition[] = [
  OVERLAY_THEMES['vcl-pro'],
  OVERLAY_THEMES['ipl-gold'],
  OVERLAY_THEMES['glass-broadcast'],
  OVERLAY_THEMES['esports-slate'],
  OVERLAY_THEMES['bengal-tiger'],
  OVERLAY_THEMES['obsidian-rose'],
  OVERLAY_THEMES['royal-emerald'],
  OVERLAY_THEMES['arctic-glass'],
  OVERLAY_THEMES['copper-stadium'],
  OVERLAY_THEMES['midnight-sapphire'],
  OVERLAY_THEMES['monochrome-hc'],
];

const ALL_THEME_IDS = new Set<OverlayThemeId>([
  'vcl-pro',
  'ipl-gold',
  'glass-broadcast',
  'esports-slate',
  'bengal-tiger',
  'obsidian-rose',
  'royal-emerald',
  'arctic-glass',
  'copper-stadium',
  'midnight-sapphire',
  'monochrome-hc',
]);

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
  if (ball.includes('Wd') || ball.includes('Nb')) {
    return theme.ballExtraClass;
  }
  return theme.ballDefaultClass;
}
