import {
  CheckCircle2,
  Film,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { formatTemplateStats, TRENDING_TEMPLATES } from '../data/templates';

export function TemplateIntake({
  activeTemplate,
  onSelectTemplate,
  onAnalyzeUrl,
  onUploadReferenceVideo,
  referenceVideoInfo,
}) {
  const [urlInput, setUrlInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const videoInputRef = useRef(null);

  const handleAnalyzeSubmit = (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setIsAnalyzing(true);
    setTimeout(() => {
      onAnalyzeUrl(urlInput.trim());
      setIsAnalyzing(false);
    }, 450);
  };

  const handleVideoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onUploadReferenceVideo(file);
    e.target.value = '';
  };

  return (
    <section className="space-y-6">
      {/* URL + Reference Video Analyzer Card */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 sm:p-6 shadow-2xl shadow-black/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300 mb-2.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Beat-Synced Reel Recreator</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              1. Pick a viral cut rhythm or analyze a Reel
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Paste an Instagram Reel / TikTok link, drop a reference <code className="font-mono text-xs text-violet-300">.mp4</code>, or pick a trending beat-map below.
            </p>
          </div>
          {referenceVideoInfo && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-300 shrink-0">
              <Film className="h-4 w-4" />
              <span className="max-w-[200px] truncate">{referenceVideoInfo.name}</span>
              <span className="font-mono">({referenceVideoInfo.duration.toFixed(1)}s)</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <form onSubmit={handleAnalyzeSubmit} className="lg:col-span-8 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="reel-url-input"
                name="reelUrl"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Paste Instagram Reel or TikTok URL (e.g., https://www.instagram.com/reel/...)"
                aria-label="Instagram Reel or TikTok URL"
                className="w-full rounded-2xl border border-white/10 bg-[#0D0F17] pl-10 pr-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isAnalyzing || !urlInput.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 transition-all cursor-pointer shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  Analyze Beat-Map
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-4">
            <input
              ref={videoInputRef}
              id="reference-video-upload"
              name="referenceVideo"
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              onChange={handleVideoPick}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => videoInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-white/20 bg-white/[0.02] px-4 py-3 text-sm font-medium text-slate-200 hover:border-violet-400 hover:bg-violet-500/10 transition-all cursor-pointer"
            >
              <Upload className="h-4 w-4 text-violet-400" />
              Upload Reference .MP4
            </button>
          </div>
        </div>
      </div>

      {/* Trending Templates Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Trending Templates
          </h3>
          <span className="font-mono text-xs text-slate-400">
            5 beat-synced presets
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {TRENDING_TEMPLATES.map((tpl) => {
            const stats = formatTemplateStats(tpl);
            const isSelected = activeTemplate.id === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onSelectTemplate(tpl)}
                className={`group relative flex flex-col justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'border-violet-500 bg-violet-500/15 shadow-lg shadow-violet-500/15'
                    : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex rounded-full bg-gradient-to-r ${tpl.accent} px-2.5 py-0.5 text-[10px] font-semibold text-white`}
                    >
                      {tpl.badge}
                    </span>
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 text-violet-400 shrink-0" />
                    )}
                  </div>

                  <div className="mt-3 text-sm font-semibold text-white">
                    {tpl.name}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">{tpl.vibe}</div>
                </div>

                {/* Mini proportional beat-bar visualizer */}
                <div className="mt-4 space-y-2">
                  <div className="flex h-2 w-full items-center gap-0.5 overflow-hidden rounded-full bg-black/40 p-0.5">
                    {tpl.durations.map((dur, idx) => (
                      <span
                        key={idx}
                        style={{ flexGrow: dur }}
                        className={`h-full rounded-full transition-colors ${
                          tpl.dropIndices?.includes(idx)
                            ? 'bg-violet-400'
                            : 'bg-indigo-500/55'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                    <span>{stats.summary}</span>
                    <span className="text-slate-500">{stats.totalDuration}s</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
