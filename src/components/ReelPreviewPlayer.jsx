import {
  CheckCircle2,
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react';
import { useState } from 'react';
import { exportReelClientSide, getPreferredRecorderMime } from '../utils/reelExporter';

export function ReelPreviewPlayer({
  template,
  slots,
  currentTime,
  activeSlotIndex,
  isPlaying,
  kenBurns,
  muted,
  onTogglePlay,
  onRestart,
  onSeek,
  onToggleKenBurns,
  onToggleMute,
}) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportMessage, setExportMessage] = useState('');
  const [exportError, setExportError] = useState('');

  const totalDuration = slots.reduce((sum, s) => sum + s.duration, 0);
  const activeSlot = slots[activeSlotIndex] || slots[0];
  const filledCount = slots.filter((s) => Boolean(s.photoUrl)).length;

  // Compute Ken Burns zoom factor within the current slot
  const slotProgress = activeSlot
    ? Math.min(
        1,
        Math.max(0, (currentTime - activeSlot.startTime) / activeSlot.duration)
      )
    : 0;
  const zoomScale = kenBurns ? 1 + slotProgress * 0.08 : 1;

  const preferredMime = getPreferredRecorderMime();

  const handleDownloadReel = async () => {
    setExportError('');
    setExportMessage('');
    if (filledCount === 0) {
      setExportError('Add or load sample photos first to export your Reel.');
      return;
    }

    try {
      setIsExporting(true);
      setExportProgress(2);
      const result = await exportReelClientSide({
        slots,
        kenBurns,
        audioStyle: template.audioStyle || 'trap',
        muted,
        onProgress: setExportProgress,
      });

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setExportMessage(
        `Exported ${result.filename} (${result.ext.toUpperCase()}) via Canvas MediaRecorder.`
      );
    } catch (err) {
      setExportError(err.message || 'Could not export Reel in this browser.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <aside className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 space-y-4 lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">
            4. Live 9:16 Studio Preview
          </h2>
          <p className="text-xs text-slate-400">
            Beat-synced playback &amp; client-side export
          </p>
        </div>
        <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-violet-300">
          Slot {activeSlotIndex + 1}/{slots.length}
        </span>
      </div>

      {/* Phone 9:16 Vertical Frame */}
      <div className="mx-auto w-full max-w-[300px] rounded-[2rem] border-2 border-white/15 bg-[#05060A] p-2.5 shadow-2xl shadow-black/60">
        <div className="relative aspect-[9/16] w-full overflow-hidden rounded-[1.45rem] bg-[#0B0D14]">
          {/* Instagram-style Segmented Progress Bars */}
          <div className="absolute top-2.5 inset-x-2.5 z-20 flex gap-1">
            {slots.map((slot, idx) => {
              let fillPct = 0;
              if (idx < activeSlotIndex) fillPct = 100;
              else if (idx === activeSlotIndex) fillPct = slotProgress * 100;
              return (
                <div
                  key={slot.id}
                  style={{ flexGrow: slot.duration }}
                  className="h-1 overflow-hidden rounded-full bg-white/25"
                >
                  <div
                    className="h-full bg-white transition-none"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Active Photo or Placeholder */}
          {activeSlot?.photoUrl ? (
            <img
              src={activeSlot.photoUrl}
              alt={activeSlot.photoName || `Slot ${activeSlotIndex + 1}`}
              style={{
                transform: `scale(${zoomScale.toFixed(4)})`,
              }}
              className="h-full w-full object-cover object-center will-change-transform"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 mb-3">
                <Sparkles className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-white">
                Slot #{activeSlotIndex + 1} Empty
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Upload photos or click &ldquo;Load Sample Photos&rdquo; to preview live cuts.
              </p>
            </div>
          )}

          {/* Subtle gradient vignette */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/45" />

          {/* On-Screen Text Overlay */}
          {activeSlot?.overlayText && (
            <div
              className={`pointer-events-none absolute inset-x-4 z-10 flex justify-center ${
                activeSlot.overlayPosition === 'top'
                  ? 'top-12'
                  : activeSlot.overlayPosition === 'center'
                    ? 'top-1/2 -translate-y-1/2'
                    : 'bottom-12'
              }`}
            >
              <span className="rounded-xl border border-violet-400/50 bg-black/75 px-3.5 py-1.5 text-center text-sm font-bold text-white shadow-lg backdrop-blur-md">
                {activeSlot.overlayText}
              </span>
            </div>
          )}

          {/* Bottom Preview Watermark / Beat Indicator */}
          <div className="pointer-events-none absolute bottom-3 inset-x-3 z-10 flex items-center justify-between text-[10px] font-mono text-white/80">
            <span>@reelsync.studio</span>
            <span>{currentTime.toFixed(2)}s</span>
          </div>
        </div>
      </div>

      {/* Scrub Bar */}
      <div className="space-y-1.5">
        <input
          id="reel-scrub-slider"
          name="reelScrub"
          type="range"
          min="0"
          max={totalDuration || 1}
          step="0.01"
          value={currentTime}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Preview timeline scrubber"
          className="w-full accent-violet-500 cursor-pointer"
        />
        <div className="flex justify-between font-mono text-[11px] text-slate-400">
          <span>{currentTime.toFixed(2)}s</span>
          <span>{totalDuration.toFixed(2)}s</span>
        </div>
      </div>

      {/* Transport & Effect Toggles */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 transition-all cursor-pointer"
        >
          {isPlaying ? (
            <>
              <Pause className="h-4 w-4 fill-current" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-4 w-4 fill-current" />
              Play Preview
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-slate-200 hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Restart preview"
          title="Restart preview"
        >
          <RotateCcw className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className={`rounded-2xl border p-3 transition-colors cursor-pointer ${
            muted
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              : 'border-white/10 bg-white/[0.04] text-slate-200 hover:bg-white/10'
          }`}
          aria-label={muted ? 'Unmute beat audio' : 'Mute beat audio'}
          title={muted ? 'Unmute beat audio' : 'Mute beat audio'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      {/* Ken Burns Toggle */}
      <button
        type="button"
        onClick={onToggleKenBurns}
        aria-pressed={kenBurns}
        className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
          kenBurns
            ? 'border-violet-500/40 bg-violet-500/10 text-violet-200'
            : 'border-white/10 bg-black/25 text-slate-400'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <ZoomIn className="h-4 w-4 text-violet-400" />
          Ken Burns Motion (Subtle Zoom-In)
        </span>
        <span className="font-mono font-semibold">
          {kenBurns ? 'ON' : 'OFF'}
        </span>
      </button>

      {/* Download Reel CTA */}
      <div className="space-y-2 pt-1 border-t border-white/10">
        <button
          type="button"
          onClick={handleDownloadReel}
          disabled={isExporting}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-slate-950 hover:bg-slate-200 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isExporting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Rendering Reel ({exportProgress}%)...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Download Reel (MP4)
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-slate-500">
          Client-side 720×1280 export via Canvas MediaRecorder (
          {preferredMime?.ext === 'mp4'
            ? 'native MP4 supported'
            : 'WebM fallback in this browser; ffmpeg.wasm ready'}
          ).
        </p>

        {exportMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{exportMessage}</span>
          </div>
        )}

        {exportError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-300">
            {exportError}
          </div>
        )}
      </div>
    </aside>
  );
}
