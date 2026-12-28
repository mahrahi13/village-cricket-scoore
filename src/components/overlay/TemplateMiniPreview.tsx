import React from 'react';
import type { OverlayTemplateId } from './overlayDesignSystem';

/**
 * Crisp schematic miniature preview thumbnail for each of the 25 overlay templates.
 * Shows actual structural layout differences (center vs corner, split vs tower, ticker vs event card).
 */
export const TemplateMiniPreview: React.FC<{
  templateId: OverlayTemplateId;
  accent?: string;
  secondary?: string;
}> = ({ templateId, accent = '#00D9FF', secondary = '#FF8A24' }) => {
  const bar = 'bg-slate-200/85 rounded-sm';
  const dim = 'bg-slate-500/45 rounded-sm';
  const box = 'bg-[#0C213D] border border-white/15 rounded';

  switch (templateId) {
    // Group 1 — Landscape Broadcast
    case 'classic-tv-lt':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-7 ${box} p-1 grid grid-cols-12 gap-1 items-center`}>
            <div className="col-span-4 space-y-0.5"><div className={`h-1.5 w-3/4 ${bar}`} /><div className={`h-1 w-1/2 ${dim}`} /></div>
            <div style={{ backgroundColor: accent }} className="col-span-4 h-5 rounded-sm flex items-center justify-center"><div className="h-2 w-8 bg-[#071426]/80 rounded-sm" /></div>
            <div className="col-span-4 space-y-0.5 flex flex-col items-end"><div className={`h-1.5 w-3/4 ${bar}`} /><div className="flex gap-0.5"><span className={`w-1.5 h-1.5 rounded-full ${dim}`} /><span className={`w-1.5 h-1.5 rounded-full ${dim}`} /><span style={{ backgroundColor: secondary }} className="w-1.5 h-1.5 rounded-full" /></div></div>
          </div>
        </div>
      );
    case 'split-team-bar':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className="w-full h-7 grid grid-cols-12 gap-0.5 items-stretch">
            <div className={`col-span-4 ${box} p-1 flex items-center gap-1`}><div style={{ borderColor: accent }} className="w-3 h-3 rounded-sm border" /><div className={`h-1.5 flex-1 ${bar}`} /></div>
            <div style={{ backgroundColor: secondary }} className="col-span-4 rounded flex items-center justify-center"><div className="h-2.5 w-9 bg-[#071426]/85 rounded-sm" /></div>
            <div className={`col-span-4 ${box} p-1 flex items-center gap-1`}><div className={`h-1.5 flex-1 ${bar}`} /><div style={{ borderColor: secondary }} className="w-3 h-3 rounded-sm border" /></div>
          </div>
        </div>
      );
    case 'centered-capsule':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end justify-center">
          <div className={`w-[88%] h-6 rounded-full ${box} px-1.5 flex items-center gap-1.5`}>
            <div className={`h-1.5 flex-1 ${dim}`} />
            <div style={{ backgroundColor: accent }} className="h-4 w-10 rounded-full" />
            <div className={`h-1.5 flex-1 ${dim}`} />
          </div>
        </div>
      );
    case 'angled-ribbon':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div
            style={{ clipPath: 'polygon(4% 0%, 100% 0%, 96% 100%, 0% 100%)' }}
            className="w-full h-7 bg-[#0C213D] border border-white/15 flex overflow-hidden"
          >
            <div style={{ backgroundColor: accent, clipPath: 'polygon(0 0, 100% 0, 82% 100%, 0 100%)' }} className="w-1/3 h-full" />
            <div className="flex-1 p-1.5 flex items-center justify-between gap-1">
              <div className={`h-1.5 w-10 ${bar}`} />
              <div className={`h-1.5 w-6 ${dim}`} />
            </div>
          </div>
        </div>
      );
    case 'corner-score-bug':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end justify-start">
          <div className={`w-16 h-10 ${box} overflow-hidden flex flex-col`}>
            <div style={{ backgroundColor: accent }} className="h-3.5 w-full" />
            <div className="p-1 space-y-1"><div className={`h-1.5 w-full ${bar}`} /><div className={`h-1 w-2/3 ${dim}`} /></div>
          </div>
        </div>
      );

    // Group 2 — Compact Scorebars
    case 'slim-ticker':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-3.5 ${box} px-1.5 flex items-center gap-1.5`}>
            <div style={{ backgroundColor: accent }} className="w-5 h-1.5 rounded-sm" />
            <div className={`h-1 flex-1 ${bar}`} />
            <div style={{ backgroundColor: secondary }} className="w-4 h-1 rounded-sm" />
          </div>
        </div>
      );
    case 'two-row-compact':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-6 ${box} overflow-hidden flex flex-col`}>
            <div className="h-2 bg-white/10 px-1 flex items-center justify-between"><div className={`h-1 w-8 ${dim}`} /><div style={{ backgroundColor: secondary }} className="h-1 w-5 rounded-sm" /></div>
            <div className="flex-1 px-1 flex items-center gap-1"><div style={{ backgroundColor: accent }} className="h-2 w-6 rounded-sm" /><div className={`h-1 flex-1 ${bar}`} /></div>
          </div>
        </div>
      );
    case 'corner-badge':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end justify-start">
          <div className={`w-11 h-7 ${box} p-1 space-y-1`}>
            <div style={{ backgroundColor: accent }} className="h-1.5 w-5 rounded-sm" />
            <div className={`h-2.5 w-full ${bar}`} />
          </div>
        </div>
      );
    case 'floating-pill':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-2 flex items-end justify-center">
          <div className={`w-2/3 h-5 rounded-full ${box} px-1.5 flex items-center justify-between gap-1`}>
            <div className={`w-2 h-2 rounded-full ${bar}`} />
            <div style={{ backgroundColor: accent }} className="h-3 w-8 rounded-full" />
            <div className={`h-1 w-4 ${dim}`} />
          </div>
        </div>
      );
    case 'minimal-strip':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end justify-center">
          <div className={`w-1/2 h-4 ${box} px-1.5 flex items-center justify-between`}>
            <div className={`h-1.5 w-6 ${bar}`} />
            <div style={{ backgroundColor: accent }} className="h-2 w-7 rounded-sm" />
          </div>
        </div>
      );

    // Group 3 — Stats-Focused
    case 'batter-bowler-split':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-8 ${box} grid grid-cols-12 overflow-hidden`}>
            <div className="col-span-5 p-1 space-y-1"><div className={`h-1.5 w-4/5 ${bar}`} /><div className={`h-1 w-3/5 ${dim}`} /></div>
            <div style={{ backgroundColor: accent }} className="col-span-2" />
            <div className="col-span-5 p-1 space-y-1"><div className={`h-1.5 w-4/5 ${bar}`} /><div className="flex gap-0.5"><span style={{ backgroundColor: secondary }} className="w-1.5 h-1.5 rounded-full" /><span className={`w-1.5 h-1.5 rounded-full ${dim}`} /></div></div>
          </div>
        </div>
      );
    case 'striker-spotlight':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-8 ${box} grid grid-cols-12 overflow-hidden`}>
            <div className="col-span-6 p-1 bg-white/10 flex items-center justify-between"><div className="space-y-0.5 w-2/3"><div style={{ backgroundColor: secondary }} className="h-1 w-6 rounded-sm" /><div className={`h-2 w-full ${bar}`} /></div><div style={{ backgroundColor: secondary }} className="w-3 h-4 rounded-sm" /></div>
            <div style={{ backgroundColor: accent }} className="col-span-3" />
            <div className="col-span-3 p-1"><div className={`h-1.5 w-full ${dim}`} /></div>
          </div>
        </div>
      );
    case 'recent-balls-rail':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-7 ${box} p-1 flex items-center gap-1.5`}>
            <div style={{ backgroundColor: accent }} className="w-6 h-5 rounded-sm" />
            <div className="flex-1 h-5 bg-white/10 rounded-sm flex items-center justify-center gap-1">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <span key={i} style={{ backgroundColor: i === 2 ? accent : i === 4 ? secondary : '#475569' }} className="w-2 h-2 rounded-full" />
              ))}
            </div>
          </div>
        </div>
      );
    case 'chase-pressure':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-8 ${box} grid grid-cols-12 overflow-hidden`}>
            <div style={{ backgroundColor: accent }} className="col-span-4" />
            <div className="col-span-8 p-1 flex flex-col justify-center items-center gap-0.5">
              <div style={{ backgroundColor: secondary }} className="h-1 w-10 rounded-sm" />
              <div className={`h-2.5 w-16 ${bar}`} />
            </div>
          </div>
        </div>
      );
    case 'partnership-panel':
      return (
        <div className="w-full h-14 rounded bg-[#071426] p-1.5 flex items-end">
          <div className={`w-full h-8 ${box} p-1 flex flex-col justify-between`}>
            <div className="flex items-center justify-between gap-1">
              <div className={`h-3 w-8 ${bar}`} />
              <div style={{ backgroundColor: accent }} className="h-3 w-10 rounded-sm" />
              <div className={`h-2 w-8 ${dim}`} />
            </div>
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div style={{ backgroundColor: secondary }} className="h-full w-2/3 rounded-full" />
            </div>
          </div>
        </div>
      );

    // Group 4 — Vertical 9:16
    case 'v-stacked-cards':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center">
          <div className="w-9 h-12 flex flex-col gap-0.5 justify-center">
            <div className={`h-2.5 ${box}`} />
            <div style={{ backgroundColor: accent }} className="h-4 rounded-sm" />
            <div className={`h-2.5 ${box}`} />
          </div>
        </div>
      );
    case 'v-score-tower':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center">
          <div className={`w-8 h-12 ${box} p-1 flex flex-col justify-between`}>
            <div className={`h-1 w-full ${dim}`} />
            <div style={{ backgroundColor: accent }} className="h-3 w-full rounded-sm" />
            <div className="space-y-0.5"><div className={`h-1 w-full ${bar}`} /><div className={`h-1 w-2/3 ${dim}`} /></div>
          </div>
        </div>
      );
    case 'v-header-center-bottom':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center">
          <div className={`w-9 h-12 ${box} overflow-hidden flex flex-col`}>
            <div className="h-2.5 bg-white/15" />
            <div style={{ backgroundColor: secondary }} className="h-5" />
            <div className="flex-1 p-1 space-y-0.5"><div className={`h-1 w-full ${bar}`} /></div>
          </div>
        </div>
      );
    case 'v-split-panels':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center">
          <div className="w-10 h-11 flex flex-col gap-1 justify-end">
            <div className="grid grid-cols-2 gap-0.5 flex-1">
              <div style={{ backgroundColor: accent }} className="rounded-sm" />
              <div className={box} />
            </div>
            <div className={`h-2.5 ${box}`} />
          </div>
        </div>
      );
    case 'v-social-short':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center">
          <div className={`w-9 h-12 ${box} rounded-lg p-1 flex flex-col items-center justify-center gap-1`}>
            <div className={`h-1 w-5 ${dim}`} />
            <div style={{ backgroundColor: accent }} className="h-3.5 w-6 rounded-sm" />
            <div className="flex gap-0.5"><span className={`w-1 h-1 rounded-full ${bar}`} /><span style={{ backgroundColor: secondary }} className="w-1 h-1 rounded-full" /><span className={`w-1 h-1 rounded-full ${bar}`} /></div>
          </div>
        </div>
      );

    // Group 5 — Match Event & Transition Cards
    case 'event-boundary-card':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center p-2">
          <div style={{ borderColor: secondary }} className="w-full h-8 rounded bg-[#0C213D] border-2 flex items-center justify-center gap-2">
            <span style={{ color: secondary }} className="font-display text-sm font-black">6</span>
            <div className="space-y-0.5"><div className={`h-1.5 w-12 ${bar}`} /><div className={`h-1 w-8 ${dim}`} /></div>
          </div>
        </div>
      );
    case 'event-wicket-card':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center p-2">
          <div className="w-full h-8 rounded bg-[#2A080C] border-2 border-red-500 flex items-center justify-center gap-2">
            <span className="font-display text-xs font-black text-red-400">WKT</span>
            <div className={`h-1.5 w-12 ${bar}`} />
          </div>
        </div>
      );
    case 'event-over-card':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center p-2">
          <div style={{ borderColor: accent }} className="w-full h-8 rounded bg-[#0C213D] border p-1 flex flex-col justify-center items-center gap-1">
            <div className={`h-1 w-10 ${bar}`} />
            <div className="flex gap-0.5">{[0, 1, 2, 3, 4, 5].map((k) => <span key={k} className={`w-1.5 h-1.5 rounded-full ${dim}`} />)}</div>
          </div>
        </div>
      );
    case 'event-break-card':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center p-2">
          <div style={{ borderColor: secondary }} className="w-full h-9 rounded bg-[#0C213D] border p-1 flex flex-col items-center justify-center gap-1">
            <div style={{ backgroundColor: secondary }} className="h-1 w-12 rounded-sm" />
            <div className={`h-2.5 w-10 ${bar}`} />
          </div>
        </div>
      );
    case 'event-result-card':
      return (
        <div className="w-full h-14 rounded bg-[#071426] flex items-center justify-center p-2">
          <div className="w-full h-9 rounded bg-[#0C213D] border-2 border-amber-400/80 p-1 flex flex-col items-center justify-center gap-1">
            <div className="h-2 w-2 rounded-full bg-amber-400" />
            <div className={`h-1.5 w-14 ${bar}`} />
          </div>
        </div>
      );
  }
};
