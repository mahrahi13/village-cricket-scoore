import type { OverlayManualAnimationType } from '../../utils/firestoreService';

export type OverlayTemplateId =
  | 'prime-broadcast'
  | 'midnight-pro'
  | 'emerald-league'
  | 'neon-pulse'
  | 'glass-studio'
  | 'royal-championship'
  | 'scoreline-ultra'
  | 'data-grid-pro'
  | 'boundary-burst'
  | 'retro-modern';

export type OverlaySizeMode = 'compact' | 'normal' | 'large';
export type OverlayPlacement = 'left' | 'center' | 'right';
export type OverlayAnimationIntensityMode = 'off' | 'subtle' | 'standard';

export interface OverlayVisibilityConfig {
  // A. Match Identity
  showTournamentName: boolean;
  showTeamFullNames: boolean;
  showTeamAbbreviations: boolean;
  showTeamLogos: boolean;
  showVenue: boolean;
  showMatchStatus: boolean;
  // B. Main Score
  showRunsWickets: boolean;
  showOvers: boolean;
  showInningsLabel: boolean;
  showTarget: boolean;
  showCurrentRunRate: boolean;
  showRequiredRunRate: boolean;
  // C. Batters
  showStriker: boolean;
  showNonStriker: boolean;
  showBatterRunsBalls: boolean;
  showStrikerIndicator: boolean;
  showBatterBoundaries: boolean;
  // D. Bowler
  showBowlerName: boolean;
  showBowlerFigures: boolean;
  showCurrentOverBalls: boolean;
  // E. Recent Deliveries
  showLastSixBalls: boolean;
  showDeliveryMarkers: boolean;
  showOverSummary: boolean;
  // F. Event Cards
  showFourAnim: boolean;
  showSixAnim: boolean;
  showWicketAnim: boolean;
  showOverCompleteCard: boolean;
  showInningsBreakCard: boolean;
  showMatchResultCard: boolean;
  // G. Branding
  showVclLogo: boolean;
  showTournamentLogo: boolean;
  showSponsorText: boolean;
  showWatermark: boolean;
}

export const ALL_VISIBILITY_KEYS: ReadonlyArray<keyof OverlayVisibilityConfig> = [
  'showTournamentName',
  'showTeamFullNames',
  'showTeamAbbreviations',
  'showTeamLogos',
  'showVenue',
  'showMatchStatus',
  'showRunsWickets',
  'showOvers',
  'showInningsLabel',
  'showTarget',
  'showCurrentRunRate',
  'showRequiredRunRate',
  'showStriker',
  'showNonStriker',
  'showBatterRunsBalls',
  'showStrikerIndicator',
  'showBatterBoundaries',
  'showBowlerName',
  'showBowlerFigures',
  'showCurrentOverBalls',
  'showLastSixBalls',
  'showDeliveryMarkers',
  'showOverSummary',
  'showFourAnim',
  'showSixAnim',
  'showWicketAnim',
  'showOverCompleteCard',
  'showInningsBreakCard',
  'showMatchResultCard',
  'showVclLogo',
  'showTournamentLogo',
  'showSponsorText',
  'showWatermark',
];

export const DEFAULT_OVERLAY_VISIBILITY: OverlayVisibilityConfig = {
  // A. Match Identity
  showTournamentName: true,
  showTeamFullNames: true,
  showTeamAbbreviations: true,
  showTeamLogos: true,
  showVenue: false,
  showMatchStatus: true,
  // B. Main Score
  showRunsWickets: true,
  showOvers: true,
  showInningsLabel: true,
  showTarget: true,
  showCurrentRunRate: true,
  showRequiredRunRate: true,
  // C. Batters
  showStriker: true,
  showNonStriker: true,
  showBatterRunsBalls: true,
  showStrikerIndicator: true,
  showBatterBoundaries: true,
  // D. Bowler
  showBowlerName: true,
  showBowlerFigures: true,
  showCurrentOverBalls: true,
  // E. Recent Deliveries
  showLastSixBalls: true,
  showDeliveryMarkers: true,
  showOverSummary: true,
  // F. Event Cards
  showFourAnim: true,
  showSixAnim: true,
  showWicketAnim: true,
  showOverCompleteCard: true,
  showInningsBreakCard: true,
  showMatchResultCard: true,
  // G. Branding
  showVclLogo: true,
  showTournamentLogo: true,
  showSponsorText: true,
  showWatermark: false,
};

export interface VisibilityFieldMeta {
  key: keyof OverlayVisibilityConfig;
  label: string;
  bengaliLabel: string;
}

export interface VisibilityGroupMeta {
  id: 'identity' | 'score' | 'batters' | 'bowler' | 'recent' | 'events' | 'branding';
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  title: string;
  bengaliTitle: string;
  description: string;
  fields: VisibilityFieldMeta[];
}

export const VISIBILITY_CONTROL_GROUPS: VisibilityGroupMeta[] = [
  {
    id: 'identity',
    code: 'A',
    title: 'Match Identity',
    bengaliTitle: 'ম্যাচ পরিচিতি',
    description: 'Tournament title, team names/codes, crests, venue, and live status label.',
    fields: [
      { key: 'showTournamentName', label: 'Tournament / match name', bengaliLabel: 'টুর্নামেন্ট নাম' },
      { key: 'showTeamFullNames', label: 'Team full names', bengaliLabel: 'দলের পুরো নাম' },
      { key: 'showTeamAbbreviations', label: 'Team abbreviations', bengaliLabel: 'সংক্ষিপ্ত কোড' },
      { key: 'showTeamLogos', label: 'Team logos or initials', bengaliLabel: 'দলের লোগো' },
      { key: 'showVenue', label: 'Venue / ground', bengaliLabel: 'মাঠের নাম' },
      { key: 'showMatchStatus', label: 'Match status (LIVE/BREAK)', bengaliLabel: 'ম্যাচ স্ট্যাটাস' },
    ],
  },
  {
    id: 'score',
    code: 'B',
    title: 'Main Score',
    bengaliTitle: 'মূল স্কোর',
    description: 'Total runs, wickets, overs, innings label, target, CRR, and RRR.',
    fields: [
      { key: 'showRunsWickets', label: 'Runs and wickets', bengaliLabel: 'রান ও উইকেট' },
      { key: 'showOvers', label: 'Overs / balls', bengaliLabel: 'ওভার / বল' },
      { key: 'showInningsLabel', label: 'Innings label', bengaliLabel: 'ইনিংস লেবেল' },
      { key: 'showTarget', label: 'Target / runs needed', bengaliLabel: 'টার্গেট' },
      { key: 'showCurrentRunRate', label: 'Current run rate (CRR)', bengaliLabel: 'সিআরআর' },
      { key: 'showRequiredRunRate', label: 'Required run rate (RRR)', bengaliLabel: 'আরআরআর' },
    ],
  },
  {
    id: 'batters',
    code: 'C',
    title: 'Batters',
    bengaliTitle: 'ব্যাটার তথ্য',
    description: 'Striker, non-striker, runs/balls faced, strike arrow, and boundary stats.',
    fields: [
      { key: 'showStriker', label: 'Striker name', bengaliLabel: 'স্ট্রাইকার' },
      { key: 'showNonStriker', label: 'Non-striker name', bengaliLabel: 'নন-স্ট্রাইকার' },
      { key: 'showBatterRunsBalls', label: 'Runs and balls faced', bengaliLabel: 'রান ও বল' },
      { key: 'showStrikerIndicator', label: 'Striker indicator icon', bengaliLabel: 'স্ট্রাইক চিহ্ন' },
      { key: 'showBatterBoundaries', label: 'Optional 4s / 6s / SR stats', bengaliLabel: '৪/৬ ও স্ট্রাইক রেট' },
    ],
  },
  {
    id: 'bowler',
    code: 'D',
    title: 'Bowler',
    bengaliTitle: 'বোলার তথ্য',
    description: 'Current bowler name, bowling figures, and current-over progress.',
    fields: [
      { key: 'showBowlerName', label: 'Bowler name', bengaliLabel: 'বোলারের নাম' },
      { key: 'showBowlerFigures', label: 'Overs, runs, and wickets', bengaliLabel: 'ওভার, রান, উইকেট' },
      { key: 'showCurrentOverBalls', label: 'Current-over balls', bengaliLabel: 'চলতি ওভারের বল' },
    ],
  },
  {
    id: 'recent',
    code: 'E',
    title: 'Recent Deliveries',
    bengaliTitle: 'সাম্প্রতিক বল',
    description: 'Last six deliveries, extra/wicket color markers, and over summary text.',
    fields: [
      { key: 'showLastSixBalls', label: 'Last six balls strip', bengaliLabel: 'শেষ ৬ বল' },
      { key: 'showDeliveryMarkers', label: 'Run / wicket / extra markers', bengaliLabel: 'বল মার্কার' },
      { key: 'showOverSummary', label: 'Optional over summary', bengaliLabel: 'ওভার সামারি' },
    ],
  },
  {
    id: 'events',
    code: 'F',
    title: 'Event Cards',
    bengaliTitle: 'ইভেন্ট এনিমেশন',
    description: 'Enable or mute individual temporary animations without affecting scoring.',
    fields: [
      { key: 'showFourAnim', label: 'FOUR animation', bengaliLabel: 'চার (৪)' },
      { key: 'showSixAnim', label: 'SIX animation', bengaliLabel: 'ছয় (৬)' },
      { key: 'showWicketAnim', label: 'WICKET animation', bengaliLabel: 'উইকেট' },
      { key: 'showOverCompleteCard', label: 'Over-complete card', bengaliLabel: 'ওভার শেষ' },
      { key: 'showInningsBreakCard', label: 'Innings-break card', bengaliLabel: 'ইনিংস বিরতি' },
      { key: 'showMatchResultCard', label: 'Match-result card', bengaliLabel: 'ম্যাচ ফলাফল' },
    ],
  },
  {
    id: 'branding',
    code: 'G',
    title: 'Branding',
    bengaliTitle: 'ব্র্যান্ডিং ও স্পন্সর',
    description: 'Village Cricket Live mark, tournament badge, sponsor text, and watermark.',
    fields: [
      { key: 'showVclLogo', label: 'Village Cricket Live mark', bengaliLabel: 'ভিসিএল লোগো' },
      { key: 'showTournamentLogo', label: 'Tournament header badge', bengaliLabel: 'টুর্নামেন্ট ব্যাজ' },
      { key: 'showSponsorText', label: 'Sponsor text / banner', bengaliLabel: 'স্পন্সর টেক্সট' },
      { key: 'showWatermark', label: 'Subtle corner watermark', bengaliLabel: 'ওয়াটারমার্ক' },
    ],
  },
];

export interface OverlayTemplateDefinition {
  id: OverlayTemplateId;
  name: string;
  bengaliName: string;
  description: string;
  layoutTag: string;
  swatches: [string, string, string];
  aspect: '16:9' | '9:16';
  recommendedLayout: '16:9' | 'LOWER_THIRD' | '9:16';
  previewKind: OverlayTemplateId;
}

export const OVERLAY_TEMPLATES: OverlayTemplateDefinition[] = [
  {
    id: 'prime-broadcast',
    name: 'Prime Broadcast 2.0',
    bengaliName: 'প্রাইম ব্রডকাস্ট ২.০',
    description: 'Flagship deep navy, electric blue, and lime segmented international TV scoreboard.',
    layoutTag: 'DEFAULT · TV DOCK',
    swatches: ['#0B1220', '#176BEB', '#C7F36B'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'prime-broadcast',
  },
  {
    id: 'midnight-pro',
    name: 'Midnight Pro',
    bengaliName: 'মিডনাইট প্রো',
    description: 'Dark navy with angled cyan score bevel and sleek modern sports typography.',
    layoutTag: 'ANGLED BEVEL',
    swatches: ['#08111F', '#20C9F2', '#F1F5F9'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'midnight-pro',
  },
  {
    id: 'emerald-league',
    name: 'Emerald League',
    bengaliName: 'এমেরাল্ড লিগ',
    description: 'Emerald green & gold double-framed tournament ribbon with diamond ball chips.',
    layoutTag: 'FRAMED CREST',
    swatches: ['#071A14', '#10B981', '#E6B84C'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'emerald-league',
  },
  {
    id: 'neon-pulse',
    name: 'Neon Pulse',
    bengaliName: 'নিয়ন পালস',
    description: 'Futuristic black, cyan, and purple sharp-edged dual-rail broadcast graphics.',
    layoutTag: 'DUAL RAIL',
    swatches: ['#06070B', '#00E5FF', '#A855F7'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'neon-pulse',
  },
  {
    id: 'glass-studio',
    name: 'Glass Studio',
    bengaliName: 'গ্লাস স্টুডিও',
    description: 'Frosted translucent glass studio panels with soft depth and floating score pill.',
    layoutTag: 'FROSTED GLASS',
    swatches: ['#10192B', '#60A5FA', '#C7F36B'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'glass-studio',
  },
  {
    id: 'royal-championship',
    name: 'Royal Championship',
    bengaliName: 'রয়্যাল চ্যাম্পিয়নশিপ',
    description: 'Black, metallic gold, and silver finals presentation with centered hero score.',
    layoutTag: 'CENTER HERO',
    swatches: ['#09090D', '#D4AF37', '#CBD5E1'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'royal-championship',
  },
  {
    id: 'scoreline-ultra',
    name: 'Scoreline Ultra',
    bengaliName: 'স্কোরলাইন আল্ট্রা',
    description: 'Minimal, compact, razor-sharp lower-third ribbon keeping the match wide open.',
    layoutTag: 'COMPACT BAR',
    swatches: ['#0E131B', '#176BEB', '#FFFFFF'],
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'scoreline-ultra',
  },
  {
    id: 'data-grid-pro',
    name: 'Data Grid Pro',
    bengaliName: 'ডাটা গ্রিড প্রো',
    description: 'Graphite, blue, and orange analytics grid showing SR, boundaries, and economy.',
    layoutTag: 'ANALYTICS GRID',
    swatches: ['#141923', '#3B82F6', '#FF9F43'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'data-grid-pro',
  },
  {
    id: 'boundary-burst',
    name: 'Boundary Burst',
    bengaliName: 'বাউন্ডারি বার্স্ট',
    description: 'High-energy skewed broadcast deck with assertive orange & gold boundary plates.',
    layoutTag: 'KINETIC SKEW',
    swatches: ['#0A0F1E', '#FF6B2B', '#FFC857'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'boundary-burst',
  },
  {
    id: 'retro-modern',
    name: 'Retro Modern',
    bengaliName: 'রেট্রো মডার্ন',
    description: 'Modern digital LED scoreboard echoing classic cricket pavilion styling.',
    layoutTag: 'LED PAVILION',
    swatches: ['#11161C', '#F5B73B', '#3FB950'],
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'retro-modern',
  },
];

export const DEFAULT_TEMPLATE_ID: OverlayTemplateId = 'prime-broadcast';

const TEMPLATE_BY_ID = new Map<OverlayTemplateId, OverlayTemplateDefinition>(
  OVERLAY_TEMPLATES.map((tpl) => [tpl.id, tpl])
);

export const ALL_TEMPLATE_IDS = new Set<OverlayTemplateId>(
  OVERLAY_TEMPLATES.map((tpl) => tpl.id)
);

export function resolveOverlayTemplate(id?: string | null): OverlayTemplateDefinition {
  if (id && TEMPLATE_BY_ID.has(id as OverlayTemplateId)) {
    return TEMPLATE_BY_ID.get(id as OverlayTemplateId)!;
  }
  return TEMPLATE_BY_ID.get(DEFAULT_TEMPLATE_ID)!;
}

export function isValidOverlayTemplateId(id?: string | null): id is OverlayTemplateId {
  return Boolean(id && ALL_TEMPLATE_IDS.has(id as OverlayTemplateId));
}

export function resolveEffectiveVisibility(
  raw?: Partial<OverlayVisibilityConfig> | null
): OverlayVisibilityConfig {
  if (!raw) return { ...DEFAULT_OVERLAY_VISIBILITY };
  const result: OverlayVisibilityConfig = { ...DEFAULT_OVERLAY_VISIBILITY };
  for (const key of ALL_VISIBILITY_KEYS) {
    if (typeof raw[key] === 'boolean') {
      result[key] = raw[key] as boolean;
    }
  }
  return result;
}

/**
 * Checks whether a live event animation is enabled under Group F visibility settings
 * and animation intensity preference.
 */
export function isEventAnimationAllowed(
  type: OverlayManualAnimationType,
  visibility: OverlayVisibilityConfig,
  intensity: OverlayAnimationIntensityMode
): boolean {
  if (intensity === 'off') return false;
  switch (type) {
    case 'FOUR':
      return visibility.showFourAnim;
    case 'SIX':
      return visibility.showSixAnim;
    case 'WICKET':
      return visibility.showWicketAnim;
    case 'OVER_COMPLETE':
      return visibility.showOverCompleteCard;
    case 'INNINGS_BREAK':
      return visibility.showInningsBreakCard;
    case 'MATCH_RESULT':
      return visibility.showMatchResultCard;
    default:
      return true;
  }
}

/**
 * Event duration budgets tuned for PRIME BROADCAST 2.0:
 * FOUR: 900-1400ms subtle/quick or 1400-1650ms standard hold
 * SIX: 1200-1800ms
 * WICKET: 1000-1600ms
 * Winner celebration: stays long enough for trophy + margin + POTM reveal
 */
export function getEventDurationByMode(
  type: OverlayManualAnimationType,
  intensity: OverlayAnimationIntensityMode
): number {
  if (intensity === 'off') return 0;
  const subtle = intensity === 'subtle';
  if (type === 'MATCH_RESULT') return subtle ? 5500 : 8500;
  if (
    type === 'OVER_COMPLETE' ||
    type === 'NEW_BATTER' ||
    type === 'NEW_BOWLER' ||
    type === 'INNINGS_BREAK'
  ) {
    return subtle ? 3000 : 4800;
  }
  if (type === 'FOUR') return subtle ? 1050 : 1400;
  if (type === 'SIX') return subtle ? 1350 : 1800;
  if (type === 'WICKET') return subtle ? 1200 : 1600;
  return subtle ? 1100 : 1500;
}

/**
 * Returns a clean CSS transform/scale factor for Compact / Normal / Large overlay size mode.
 */
export function getOverlaySizeScale(size?: OverlaySizeMode): number {
  switch (size) {
    case 'compact':
      return 0.88;
    case 'large':
      return 1.06;
    default:
      return 1;
  }
}

/**
 * Computes safe alignment classes for placement (Left / Center / Right).
 */
export function getPlacementAlignClass(placement?: OverlayPlacement): string {
  switch (placement) {
    case 'left':
      return 'mr-auto ml-0';
    case 'right':
      return 'ml-auto mr-0';
    default:
      return 'mx-auto';
  }
}
