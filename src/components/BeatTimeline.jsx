import { Activity, Music2, Sparkles, Type } from 'lucide-react';

export function BeatTimeline({
  template,
  slots,
  currentTime,
  activeSlotIndex,
  selectedSlotIndex,
  onSelectSlot,
}) {
  const totalDuration = slots.reduce((sum, s) => sum + s.duration, 0);
  const playheadPct =
    totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              2. Cut &amp; Beat-Map Timeline
            </h2>
            <p className="text-xs text-slate-400">
              {template.name} · {slots.length} cuts ·{' '}
              <span className="font-mono text-violet-300">
                {totalDuration.toFixed(2)}s
              </span>{' '}
              total
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 font-mono text-slate-300">
            <Music2 className="h-3.5 w-3.5 text-violet-400" />
            {template.bpm} BPM
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 font-mono text-violet-300">
            {currentTime.toFixed(2)}s / {totalDuration.toFixed(2)}s
          </span>
        </div>
      </div>

      {/* Visual Proportional Beat Bar */}
      <div className="relative rounded-2xl border border-white/10 bg-[#0A0B12] p-3 overflow-x-auto">
        <div className="relative flex min-w-[540px] gap-1.5 h-16">
          {/* Live Playhead */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)]"
            style={{ left: `${playheadPct}%` }}
          >
            <span className="absolute -top-1.5 -left-1.5 h-3 w-3 rounded-full bg-white" />
          </div>

          {slots.map((slot, idx) => {
            const isPlayingThis = idx === activeSlotIndex;
            const isSelected = idx === selectedSlotIndex;
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => onSelectSlot(idx)}
                style={{ flexGrow: slot.duration }}
                title={`Slot ${idx + 1}: ${slot.startTime.toFixed(2)}s–${slot.endTime.toFixed(2)}s (${slot.duration}s)`}
                className={`relative flex flex-col justify-between overflow-hidden rounded-xl border px-1.5 py-1.5 text-left transition-all cursor-pointer min-w-[46px] ${
                  isPlayingThis
                    ? 'border-white bg-violet-600/35 ring-2 ring-violet-400/50'
                    : isSelected
                      ? 'border-violet-400 bg-violet-500/20'
                      : slot.photoUrl
                        ? 'border-indigo-500/40 bg-indigo-500/15 hover:border-violet-400/70'
                        : 'border-white/10 bg-white/[0.04] hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] font-bold text-white">
                    #{idx + 1}
                  </span>
                  <div className="flex items-center gap-0.5">
                    {slot.isBeatDrop && (
                      <Sparkles className="h-2.5 w-2.5 text-amber-300" />
                    )}
                    {slot.overlayText && (
                      <Type className="h-2.5 w-2.5 text-violet-300" />
                    )}
                  </div>
                </div>
                <div className="font-mono text-[10px] text-slate-300 truncate">
                  {slot.duration}s
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Exact Timestamp Chips (scrollable row) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {slots.map((slot, idx) => {
          const isCurrent = idx === activeSlotIndex;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => onSelectSlot(idx)}
              className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                isCurrent
                  ? 'border-violet-400 bg-violet-500/20 text-white'
                  : 'border-white/10 bg-black/25 text-slate-400 hover:text-white'
              }`}
            >
              Slot {idx + 1}: {slot.startTime.toFixed(1)}s–{slot.endTime.toFixed(1)}s
              {slot.overlayText ? ' · 🔤' : ''}
            </button>
          );
        })}
      </div>
    </section>
  );
}
