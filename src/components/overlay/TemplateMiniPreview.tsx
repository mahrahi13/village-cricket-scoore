import React from 'react';
import type { OverlayTemplateId } from './overlayDesignSystem';
import { OVERLAY_THEMES } from './overlayThemes';

/**
 * Distinct schematic miniature layout preview reflecting each of the 10
 * PRIME BROADCAST 2.0 scoreboard geometries.
 */
export const TemplateMiniPreview: React.FC<{
  templateId: OverlayTemplateId;
}> = ({ templateId }) => {
  const theme = OVERLAY_THEMES[templateId] ?? OVERLAY_THEMES['prime-broadcast'];
  const [bg, primary, secondary] = theme.swatches;

  // Royal Championship: centered metallic gold hero score flanked by batters & bowler
  if (theme.layoutVariant === 'royal-centerpiece') {
    return (
      <div
        style={{ backgroundColor: bg, borderColor: `${primary}99` }}
        className="w-full h-16 rounded-md border p-1.5 flex flex-col justify-between overflow-hidden"
      >
        <div
          style={{ background: theme.accentLineStyle }}
          className="h-[3px] w-full"
        />
        <div className="flex items-center justify-between gap-1.5 flex-1 pt-1">
          <div className="flex-1 space-y-1">
            <div className="h-2 w-10 rounded-[2px] bg-white/85" />
            <div className="h-1.5 w-8 rounded-[2px] bg-white/40" />
          </div>
          <div
            style={{
              background: `linear-gradient(180deg, #F9E7A2 0%, ${primary} 100%)`,
            }}
            className="h-9 w-16 rounded-[3px] flex flex-col items-center justify-center shrink-0"
          >
            <span className="font-mono-tabular text-[10px] font-black text-[#09090D] leading-none">
              148/4
            </span>
            <span className="font-mono-tabular text-[7px] font-bold text-[#09090D]/80 leading-none mt-0.5">
              16.2 OV
            </span>
          </div>
          <div className="flex-1 flex flex-col items-end gap-1">
            <div className="h-1.5 w-10 rounded-[2px] bg-white/75" />
            <div className="flex gap-0.5">
              {[primary, '#20C9F2', '#FF4D5D'].map((c, idx) => (
                <span key={idx} style={{ backgroundColor: c }} className="w-2 h-2 rounded-[2px]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Scoreline Ultra: ultra-slim single-row minimalist broadcast strip
  if (theme.layoutVariant === 'ultra-compact') {
    return (
      <div
        style={{ backgroundColor: bg }}
        className="w-full h-16 rounded-md border border-white/15 p-2 flex items-end overflow-hidden"
      >
        <div className="w-full h-6 rounded bg-[#171E2A] border border-white/15 flex items-center justify-between px-1.5 gap-1.5">
          <div className="flex items-center gap-1">
            <span style={{ backgroundColor: primary }} className="w-1 h-4 rounded-full" />
            <span className="h-2 w-7 rounded-sm bg-white/90" />
          </div>
          <span
            style={{ backgroundColor: primary }}
            className="px-1.5 py-0.5 rounded font-mono-tabular text-[8px] font-black text-white leading-none"
          >
            148/4
          </span>
          <span className="h-1.5 w-8 rounded-sm bg-white/45" />
          <div className="flex gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20C9F2]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFC857]" />
          </div>
        </div>
      </div>
    );
  }

  // Data Grid Pro: crisp tabular analytics cells with orange highlight column
  if (theme.layoutVariant === 'analytics-grid') {
    return (
      <div
        style={{ backgroundColor: bg, borderColor: `${primary}80` }}
        className="w-full h-16 rounded border p-1.5 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex h-[3px] w-full">
          <span style={{ backgroundColor: primary }} className="flex-1" />
          <span style={{ backgroundColor: secondary }} className="w-10" />
        </div>
        <div className="grid grid-cols-12 gap-1 flex-1 pt-1">
          <div
            style={{ borderLeftColor: secondary }}
            className="col-span-4 bg-[#1E293B] border-l-2 rounded-[2px] flex items-center justify-center"
          >
            <span className="font-mono-tabular text-[9px] font-black text-white">148/4</span>
          </div>
          <div className="col-span-4 bg-[#1B2230] rounded-[2px] p-1 flex flex-col justify-center gap-0.5">
            <div className="flex justify-between gap-1">
              <span className="h-1 w-6 bg-white/80" />
              <span style={{ backgroundColor: secondary }} className="h-1 w-2.5" />
            </div>
            <div className="flex justify-between gap-1">
              <span className="h-1 w-5 bg-white/45" />
              <span className="h-1 w-2 bg-white/30" />
            </div>
          </div>
          <div className="col-span-4 bg-[#1B2230] rounded-[2px] p-1 flex flex-col justify-center items-end gap-0.5">
            <span className="h-1 w-8 bg-white/75" />
            <div className="flex gap-0.5">
              {[primary, secondary, '#20C9F2'].map((c, idx) => (
                <span key={idx} style={{ backgroundColor: c }} className="w-2 h-2 rounded-[1px]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Retro Modern: pavilion LED digital bordered score box
  if (theme.layoutVariant === 'digital-board') {
    return (
      <div
        style={{ backgroundColor: bg, borderColor: `${primary}99` }}
        className="w-full h-16 rounded-md border-2 p-1.5 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex items-center justify-between text-[7px] font-mono-tabular font-bold">
          <span style={{ color: secondary }}>● LIVE</span>
          <span style={{ color: primary }}>T20 · 16.2</span>
        </div>
        <div className="flex items-center gap-1.5 flex-1 pt-0.5">
          <div
            style={{ borderColor: `${primary}88` }}
            className="h-8 px-2 bg-[#080B0F] border rounded-[3px] flex items-center justify-center"
          >
            <span style={{ color: primary }} className="font-mono-tabular text-[10px] font-black">
              148-4
            </span>
          </div>
          <div className="flex-1 space-y-1">
            <div className="h-1.5 w-full rounded-[2px] bg-[#080B0F] border border-[#3FB950]/35" />
            <div className="flex gap-1">
              {[secondary, '#20C9F2', primary, '#FF4D5D'].map((c, idx) => (
                <span key={idx} style={{ backgroundColor: c }} className="w-2.5 h-2.5 rounded-[2px]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Kinetic Skew / Angled Bevel: bold diagonal score plate
  if (theme.layoutVariant === 'kinetic-skew' || theme.layoutVariant === 'angled-bevel') {
    return (
      <div
        style={{ backgroundColor: bg, borderColor: `${primary}80` }}
        className="w-full h-16 rounded-md border p-1.5 flex flex-col justify-between overflow-hidden"
      >
        <div style={{ background: theme.accentLineStyle }} className="h-[3px] w-full rounded-full" />
        <div className="flex items-center gap-1.5 flex-1 pt-1">
          <div className="flex-1 space-y-1">
            <div className="h-2 w-10 rounded-[2px] bg-white/90" />
            <div className="h-1.5 w-7 rounded-[2px] bg-white/45" />
          </div>
          <div
            style={{
              background: `linear-gradient(135deg, ${secondary} 0%, ${primary} 100%)`,
              clipPath: 'polygon(12% 0, 100% 0, 88% 100%, 0 100%)',
            }}
            className="h-8 w-16 flex items-center justify-center shrink-0"
          >
            <span className="font-mono-tabular text-[9px] font-black text-[#08111F]">148/4</span>
          </div>
          <div className="flex-1 flex flex-col items-end gap-1">
            <div className="h-1.5 w-9 rounded-[2px] bg-white/80" />
            <div className="flex gap-0.5">
              {['#20C9F2', '#FFC857', '#FF4D5D'].map((c, idx) => (
                <span
                  key={idx}
                  style={{ backgroundColor: c }}
                  className="w-2.5 h-2 rounded-[1px] -skew-x-12"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Dual Rail (Neon Pulse) — sharp-cornered dual neon rail
  if (theme.layoutVariant === 'dual-rail') {
    return (
      <div
        style={{ backgroundColor: bg, borderColor: `${secondary}99` }}
        className="w-full h-16 border p-1.5 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex items-center gap-1 h-[3px]">
          <span style={{ backgroundColor: primary }} className="h-full w-1/2" />
          <span style={{ backgroundColor: secondary }} className="h-full w-1/2" />
        </div>
        <div className="flex items-center gap-1.5 flex-1 pt-1">
          <div className="w-1.5 h-7" style={{ backgroundColor: primary }} />
          <div className="flex-1 space-y-1">
            <div className="h-2 w-10 bg-white/90" />
            <div className="h-1.5 w-8" style={{ backgroundColor: `${primary}66` }} />
          </div>
          <div
            style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
            className="h-7 px-2 flex items-center justify-center"
          >
            <span className="font-mono-tabular text-[9px] font-black text-[#06070B]">148/4</span>
          </div>
          <div className="w-1.5 h-7" style={{ backgroundColor: secondary }} />
        </div>
      </div>
    );
  }

  // Glass Studio — translucent floating studio chips
  if (theme.layoutVariant === 'frosted-float') {
    return (
      <div
        style={{
          background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)',
        }}
        className="w-full h-16 rounded-lg border border-white/25 p-1.5 flex items-end gap-1 overflow-hidden"
      >
        <div className="flex-1 h-10 rounded-lg bg-white/12 border border-white/25 px-1.5 flex items-center justify-between gap-1">
          <div className="space-y-1">
            <div className="h-1.5 w-7 rounded-full bg-white/85" />
            <div className="h-1.5 w-5 rounded-full bg-white/40" />
          </div>
          <div className="h-7 px-1.5 rounded-md bg-white/20 border border-white/35 flex items-center">
            <span className="font-mono-tabular text-[9px] font-black text-white">148/4</span>
          </div>
        </div>
        <div className="w-11 h-10 rounded-lg bg-white/10 border border-white/20 flex flex-col items-center justify-center gap-1">
          <div className="h-1 w-7 rounded-full bg-[#BAE6FD]" />
          <div className="flex gap-0.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#20C9F2]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#C7F36B]" />
          </div>
        </div>
      </div>
    );
  }

  // Prime Broadcast 2.0 (default) & Emerald League framed crest
  return (
    <div
      style={{
        backgroundColor: bg,
        borderColor: theme.layoutVariant === 'framed-crest' ? `${secondary}99` : `${primary}88`,
      }}
      className={`w-full h-16 ${
        theme.layoutVariant === 'framed-crest' ? 'rounded-xl border-2' : 'rounded-lg border'
      } p-1.5 flex flex-col justify-between overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-1 pb-0.5 border-b border-white/10">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF4D5D]" />
          <span className="h-1 w-10 rounded-full bg-white/50" />
        </div>
        <span style={{ color: secondary }} className="font-mono-tabular text-[7px] font-bold">
          LIVE
        </span>
      </div>
      <div className="flex items-center gap-1.5 flex-1 pt-0.5">
        <div
          style={{ borderColor: primary }}
          className="w-5 h-5 rounded-md border bg-white/10 shrink-0"
        />
        <div
          style={{ backgroundColor: theme.layoutVariant === 'framed-crest' ? secondary : primary }}
          className="h-7 px-2 rounded flex items-center justify-center shrink-0"
        >
          <span
            className={`font-mono-tabular text-[9px] font-black ${
              theme.layoutVariant === 'framed-crest' ? 'text-[#04150F]' : 'text-white'
            }`}
          >
            148/4
          </span>
        </div>
        <div className="flex-1 space-y-1 min-w-0">
          <div className="flex items-center gap-1">
            <span style={{ backgroundColor: secondary }} className="w-1 h-2 rounded-full" />
            <span className="h-1.5 w-10 rounded-sm bg-white/85" />
          </div>
          <div className="flex gap-0.5">
            {['#20C9F2', '#FFC857', '#FF4D5D', 'rgba(255,255,255,0.22)'].map((c, idx) => (
              <span key={idx} style={{ backgroundColor: c }} className="w-2.5 h-2 rounded-[2px]" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
