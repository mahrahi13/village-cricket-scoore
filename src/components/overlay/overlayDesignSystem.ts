import type { OverlayManualAnimationType } from '../../utils/firestoreService';

export type OverlayTemplateGroupId =
  | 'landscape'
  | 'compact'
  | 'stats'
  | 'vertical'
  | 'events';

export type OverlayTemplateId =
  // Group 1 — Landscape Broadcast Scoreboards (5)
  | 'classic-tv-lt'
  | 'split-team-bar'
  | 'centered-capsule'
  | 'angled-ribbon'
  | 'corner-score-bug'
  // Group 2 — Compact Scorebars (5)
  | 'slim-ticker'
  | 'two-row-compact'
  | 'corner-badge'
  | 'floating-pill'
  | 'minimal-strip'
  // Group 3 — Stats-Focused Designs (5)
  | 'batter-bowler-split'
  | 'striker-spotlight'
  | 'recent-balls-rail'
  | 'chase-pressure'
  | 'partnership-panel'
  // Group 4 — Vertical 9:16 Designs (5)
  | 'v-stacked-cards'
  | 'v-score-tower'
  | 'v-header-center-bottom'
  | 'v-split-panels'
  | 'v-social-short'
  // Group 5 — Match Event & Transition Cards (5)
  | 'event-boundary-card'
  | 'event-wicket-card'
  | 'event-over-card'
  | 'event-break-card'
  | 'event-result-card';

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

export interface OverlayTemplateGroupMeta {
  id: OverlayTemplateGroupId;
  name: string;
  bengaliName: string;
  description: string;
  recommendedLayout: '16:9' | 'LOWER_THIRD' | '9:16';
  isEventGroup?: boolean;
}

export const OVERLAY_TEMPLATE_GROUPS: OverlayTemplateGroupMeta[] = [
  {
    id: 'landscape',
    name: 'Landscape Broadcast',
    bengaliName: 'ল্যান্ডস্কেপ ব্রডকাস্ট',
    description: 'Full 1920×1080 TV scoreboards with varied team & score hierarchies.',
    recommendedLayout: '16:9',
  },
  {
    id: 'compact',
    name: 'Compact Scorebars',
    bengaliName: 'কমপ্যাক্ট স্কোরবার',
    description: 'Slim tickers, corner bugs, and floating score pills that leave maximum pitch view.',
    recommendedLayout: 'LOWER_THIRD',
  },
  {
    id: 'stats',
    name: 'Stats-Focused',
    bengaliName: 'পরিসংখ্যান কেন্দ্রিক',
    description: 'Highlights striker matchups, recent deliveries, chase pressure, or partnership.',
    recommendedLayout: '16:9',
  },
  {
    id: 'vertical',
    name: 'Vertical 9:16',
    bengaliName: 'ভার্টিকাল ৯:১৬',
    description: 'Native 1080×1920 portrait designs for Facebook/YouTube Shorts and Reels live.',
    recommendedLayout: '9:16',
  },
  {
    id: 'events',
    name: 'Event & Transition Cards',
    bengaliName: 'ইভেন্ট ও ট্রানজিশন কার্ড',
    description: 'Temporary full-width stingers that auto-hide back to your persistent scoreboard.',
    recommendedLayout: '16:9',
    isEventGroup: true,
  },
];

export interface OverlayTemplateDefinition {
  id: OverlayTemplateId;
  groupId: OverlayTemplateGroupId;
  name: string;
  bengaliName: string;
  description: string;
  aspect: '16:9' | '9:16';
  recommendedLayout: '16:9' | 'LOWER_THIRD' | '9:16';
  /** For Group 5 event cards, indicates which live event triggers this card */
  matchingEvent?: 'FOUR' | 'SIX' | 'WICKET' | 'OVER_COMPLETE' | 'INNINGS_BREAK' | 'MATCH_RESULT';
  /** Schematic code for crisp mini-preview rendering */
  previewKind: OverlayTemplateId;
}

export const OVERLAY_TEMPLATES: OverlayTemplateDefinition[] = [
  // --- GROUP 1: LANDSCAPE BROADCAST SCOREBOARDS (5) ---
  {
    id: 'classic-tv-lt',
    groupId: 'landscape',
    name: 'Classic TV Lower-Third',
    bengaliName: 'ক্লাসিক টিভি লোয়ার-থার্ড',
    description: 'Teams flank left and right with the hero score anchored in the center.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'classic-tv-lt',
  },
  {
    id: 'split-team-bar',
    groupId: 'landscape',
    name: 'Split-Team Broadcast Bar',
    bengaliName: 'স্প্লিট-টিম ব্রডকাস্ট বার',
    description: 'Each club sits in its own framed panel with the live score prominent between them.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'split-team-bar',
  },
  {
    id: 'centered-capsule',
    groupId: 'landscape',
    name: 'Centered Score Capsule',
    bengaliName: 'সেন্টার্ড স্কোর ক্যাপসুল',
    description: 'Compact floating center score capsule flanked symmetrically by batters and bowler.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'centered-capsule',
  },
  {
    id: 'angled-ribbon',
    groupId: 'landscape',
    name: 'Angled Stadium Ribbon',
    bengaliName: 'অ্যাঙ্গেলড স্টেডিয়াম রিবন',
    description: 'Crisp diagonal stadium cuts with high-contrast broadcast typography.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'angled-ribbon',
  },
  {
    id: 'corner-score-bug',
    groupId: 'landscape',
    name: 'Corner Score Bug',
    bengaliName: 'কর্নার স্কোর বাগ',
    description: 'Broadcast-network corner scoreboard keeping almost the entire ground unobstructed.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'corner-score-bug',
  },

  // --- GROUP 2: COMPACT SCOREBARS (5) ---
  {
    id: 'slim-ticker',
    groupId: 'compact',
    name: 'Slim Single-Line Ticker',
    bengaliName: 'স্লিম সিঙ্গেল-লাইন টিকার',
    description: 'Ultra-thin single-row match strip for wide ground camera angles.',
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'slim-ticker',
  },
  {
    id: 'two-row-compact',
    groupId: 'compact',
    name: 'Compact Two-Row Bar',
    bengaliName: 'কমপ্যাক্ট দুই-সারির বার',
    description: 'Clean top match/chase row paired with a tight score-and-players strip below.',
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'two-row-compact',
  },
  {
    id: 'corner-badge',
    groupId: 'compact',
    name: 'Corner Score & Overs Badge',
    bengaliName: 'কর্নার স্কোর ব্যাজ',
    description: 'Tiny corner box showing club code, score, overs, and optional recent balls.',
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'corner-badge',
  },
  {
    id: 'floating-pill',
    groupId: 'compact',
    name: 'Floating Pill Scorebar',
    bengaliName: 'ফ্লোটিং পিল স্কোরবার',
    description: 'Centered rounded broadcast capsule elevated cleanly off the bottom edge.',
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'floating-pill',
  },
  {
    id: 'minimal-strip',
    groupId: 'compact',
    name: 'Minimal Team & Score Strip',
    bengaliName: 'মিনিমাল স্কোর স্ট্রিপ',
    description: 'Essential abbreviations, runs/wickets, and overs with zero extra clutter.',
    aspect: '16:9',
    recommendedLayout: 'LOWER_THIRD',
    previewKind: 'minimal-strip',
  },

  // --- GROUP 3: STATS-FOCUSED DESIGNS (5) ---
  {
    id: 'batter-bowler-split',
    groupId: 'stats',
    name: 'Batter vs Bowler Split',
    bengaliName: 'ব্যাটার বনাম বোলার',
    description: 'Gives batting pair and bowler figures equal side-by-side broadcast emphasis.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'batter-bowler-split',
  },
  {
    id: 'striker-spotlight',
    groupId: 'stats',
    name: 'Striker Spotlight',
    bengaliName: 'স্ট্রাইকার স্পটলাইট',
    description: 'Elevates the on-strike batter with runs, balls, strike rate, and boundaries.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'striker-spotlight',
  },
  {
    id: 'recent-balls-rail',
    groupId: 'stats',
    name: 'Recent-Balls Rail',
    bengaliName: 'সাম্প্রতিক বল রেল',
    description: 'Dedicated bold rail highlighting the last six deliveries alongside live score.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'recent-balls-rail',
  },
  {
    id: 'chase-pressure',
    groupId: 'stats',
    name: 'Chase Pressure Panel',
    bengaliName: 'চেজ প্রেশার প্যানেল',
    description: 'Makes target, runs needed, balls remaining, and RRR unmistakable during a chase.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'chase-pressure',
  },
  {
    id: 'partnership-panel',
    groupId: 'stats',
    name: 'Partnership & Innings Bar',
    bengaliName: 'পার্টনারশিপ ও ইনিংস বার',
    description: 'Visualizes current partnership stand and innings overs progress bar.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    previewKind: 'partnership-panel',
  },

  // --- GROUP 4: VERTICAL 9:16 DESIGNS (5) ---
  {
    id: 'v-stacked-cards',
    groupId: 'vertical',
    name: 'Stacked Team Cards',
    bengaliName: 'স্ট্যাকড টিম কার্ড',
    description: 'Top/bottom team cards framing a bold central live score for portrait streams.',
    aspect: '9:16',
    recommendedLayout: '9:16',
    previewKind: 'v-stacked-cards',
  },
  {
    id: 'v-score-tower',
    groupId: 'vertical',
    name: 'Vertical Score Tower',
    bengaliName: 'ভার্টিকাল স্কোর টাওয়ার',
    description: 'Compact portrait tower with innings info above and batter/bowler details below.',
    aspect: '9:16',
    recommendedLayout: '9:16',
    previewKind: 'v-score-tower',
  },
  {
    id: 'v-header-center-bottom',
    groupId: 'vertical',
    name: 'Header · Hero · Details',
    bengaliName: 'হেডার · স্কোর · ডিটেইলস',
    description: 'Balanced 3-tier vertical graphic: match header, oversized score, bottom stats.',
    aspect: '9:16',
    recommendedLayout: '9:16',
    previewKind: 'v-header-center-bottom',
  },
  {
    id: 'v-split-panels',
    groupId: 'vertical',
    name: 'Vertical Team Split Panels',
    bengaliName: 'ভার্টিকাল স্প্লিট প্যানেল',
    description: 'Side-by-side club comparison blocks paired with chase/over bar underneath.',
    aspect: '9:16',
    recommendedLayout: '9:16',
    previewKind: 'v-split-panels',
  },
  {
    id: 'v-social-short',
    groupId: 'vertical',
    name: 'Social Short Layout',
    bengaliName: 'সোশ্যাল শর্ট লেআউট',
    description: 'Punchy Reels/Shorts ticker with oversized score and crisp ball markers.',
    aspect: '9:16',
    recommendedLayout: '9:16',
    previewKind: 'v-social-short',
  },

  // --- GROUP 5: MATCH EVENT & TRANSITION CARDS (5) ---
  {
    id: 'event-boundary-card',
    groupId: 'events',
    name: 'FOUR / SIX Celebration Card',
    bengaliName: 'চার / ছয় সেলিব্রেশন কার্ড',
    description: 'Temporary boundary banner showing batter name, shot impact, and updated score.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    matchingEvent: 'SIX',
    previewKind: 'event-boundary-card',
  },
  {
    id: 'event-wicket-card',
    groupId: 'events',
    name: 'WICKET Event Card',
    bengaliName: 'উইকেট ইভেন্ট কার্ড',
    description: 'Focused red dismissal alert returning promptly to the active scoreboard.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    matchingEvent: 'WICKET',
    previewKind: 'event-wicket-card',
  },
  {
    id: 'event-over-card',
    groupId: 'events',
    name: 'End-of-Over Summary Card',
    bengaliName: 'ওভার শেষ সামারি কার্ড',
    description: 'Recaps the completed over runs, wickets, bowler, and ball sequence briefly.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    matchingEvent: 'OVER_COMPLETE',
    previewKind: 'event-over-card',
  },
  {
    id: 'event-break-card',
    groupId: 'events',
    name: 'Innings Break & Target Card',
    bengaliName: 'ইনিংস বিরতি ও টার্গেট কার্ড',
    description: 'Displays completed 1st innings total and 2nd innings target during the break.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    matchingEvent: 'INNINGS_BREAK',
    previewKind: 'event-break-card',
  },
  {
    id: 'event-result-card',
    groupId: 'events',
    name: 'Final Match Result Card',
    bengaliName: 'চূড়ান্ত ফলাফল কার্ড',
    description: 'Highlights winner, margin, innings scores, and Player of the Match cleanly.',
    aspect: '16:9',
    recommendedLayout: '16:9',
    matchingEvent: 'MATCH_RESULT',
    previewKind: 'event-result-card',
  },
];

export const DEFAULT_TEMPLATE_ID: OverlayTemplateId = 'classic-tv-lt';

const TEMPLATE_BY_ID = new Map<OverlayTemplateId, OverlayTemplateDefinition>(
  OVERLAY_TEMPLATES.map((tpl) => [tpl.id, tpl])
);

export const ALL_TEMPLATE_IDS = new Set<OverlayTemplateId>(
  OVERLAY_TEMPLATES.map((tpl) => tpl.id)
);

export function getTemplatesByGroup(groupId: OverlayTemplateGroupId): OverlayTemplateDefinition[] {
  return OVERLAY_TEMPLATES.filter((t) => t.groupId === groupId);
}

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

export function getEventDurationByMode(
  type: OverlayManualAnimationType,
  intensity: OverlayAnimationIntensityMode
): number {
  if (intensity === 'off') return 0;
  const subtle = intensity === 'subtle';
  if (type === 'MATCH_RESULT') return subtle ? 5500 : 8000;
  if (
    type === 'OVER_COMPLETE' ||
    type === 'NEW_BATTER' ||
    type === 'NEW_BOWLER' ||
    type === 'INNINGS_BREAK'
  ) {
    return subtle ? 3000 : 4800;
  }
  if (type === 'FOUR') return subtle ? 1100 : 1600;
  if (type === 'SIX' || type === 'WICKET') return subtle ? 1400 : 2100;
  return subtle ? 1200 : 1800;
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
