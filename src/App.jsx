import { Clapperboard, GitBranch, Layers, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BeatTimeline } from './components/BeatTimeline';
import { PhotoSwapper } from './components/PhotoSwapper';
import { ReelPreviewPlayer } from './components/ReelPreviewPlayer';
import { TemplateIntake } from './components/TemplateIntake';
import {
  analyzeReferenceToTemplate,
  buildSlotsFromTemplate,
  TRENDING_TEMPLATES,
} from './data/templates';
import { beatAudio } from './utils/beatAudio';
import { generateSampleGallery } from './utils/samplePhotos';

function createPhotoEntry(file) {
  return {
    photoUrl: URL.createObjectURL(file),
    photoName: file.name || 'gallery-photo.jpg',
    isObjectUrl: true,
  };
}

export default function App() {
  const [activeTemplate, setActiveTemplate] = useState(TRENDING_TEMPLATES[0]);
  const [slots, setSlots] = useState(() =>
    buildSlotsFromTemplate(TRENDING_TEMPLATES[0])
  );
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [referenceVideoInfo, setReferenceVideoInfo] = useState(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [kenBurns, setKenBurns] = useState(true);
  const [muted, setMuted] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  const lastSlotTriggeredRef = useRef(-1);
  const noticeTimeoutRef = useRef(null);
  const playbackOriginRef = useRef(0);
  const currentTimeRef = useRef(0);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  const showNotice = (msg) => {
    setStatusNotice(msg);
    if (noticeTimeoutRef.current) clearTimeout(noticeTimeoutRef.current);
    noticeTimeoutRef.current = setTimeout(() => setStatusNotice(''), 3200);
  };

  const totalDuration = useMemo(
    () => slots.reduce((sum, s) => sum + s.duration, 0),
    [slots]
  );

  const activeSlotIndex = useMemo(() => {
    const idx = slots.findIndex(
      (s) => currentTime >= s.startTime && currentTime < s.endTime
    );
    return idx >= 0 ? idx : Math.max(0, slots.length - 1);
  }, [slots, currentTime]);

  // Sync audio mute state
  useEffect(() => {
    beatAudio.setMuted(muted);
  }, [muted]);

  // Prevent browser from navigating away if user drops a photo slightly outside a slot
  useEffect(() => {
    const preventWindowDrop = (e) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', preventWindowDrop);
    window.addEventListener('drop', preventWindowDrop);
    return () => {
      window.removeEventListener('dragover', preventWindowDrop);
      window.removeEventListener('drop', preventWindowDrop);
    };
  }, []);

  // Smooth requestAnimationFrame loop for exact beat-map timing
  useEffect(() => {
    if (!isPlaying || totalDuration <= 0) return undefined;

    let rafId;
    playbackOriginRef.current = performance.now() - currentTimeRef.current * 1000;

    const tick = (now) => {
      let nextTime = (now - playbackOriginRef.current) / 1000;
      if (nextTime >= totalDuration) {
        // Loop seamlessly from 0.00s
        playbackOriginRef.current = now;
        nextTime = 0;
        lastSlotTriggeredRef.current = -1;
      }

      const idx = slots.findIndex(
        (s) => nextTime >= s.startTime && nextTime < s.endTime
      );
      if (idx >= 0 && idx !== lastSlotTriggeredRef.current) {
        lastSlotTriggeredRef.current = idx;
        beatAudio.triggerCutHit(
          idx,
          Boolean(slots[idx]?.isBeatDrop),
          activeTemplate.audioStyle
        );
      }

      currentTimeRef.current = nextTime;
      setCurrentTime(nextTime);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDuration, slots, activeTemplate.audioStyle]);

  const applyTemplate = (tpl, noticeText) => {
    setIsPlaying(false);
    setCurrentTime(0);
    lastSlotTriggeredRef.current = -1;
    setActiveTemplate(tpl);
    setSlots((prev) => buildSlotsFromTemplate(tpl, prev));
    setSelectedSlotIndex(0);
    if (noticeText) showNotice(noticeText);
  };

  const handleAnalyzeUrl = (url) => {
    const analyzed = analyzeReferenceToTemplate({ url });
    setReferenceVideoInfo(null);
    applyTemplate(analyzed, `Extracted ${analyzed.durations.length}-cut beat-map from link`);
  };

  const handleUploadReferenceVideo = (file) => {
    const objectUrl = URL.createObjectURL(file);
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';
    videoEl.onloadedmetadata = () => {
      const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 5.2;
      URL.revokeObjectURL(objectUrl);
      const analyzed = analyzeReferenceToTemplate({
        videoDuration: dur,
        videoName: file.name,
      });
      setReferenceVideoInfo({ name: file.name, duration: dur });
      applyTemplate(
        analyzed,
        `Analyzed ${file.name} (${dur.toFixed(1)}s) → ${analyzed.durations.length} beat cuts`
      );
    };
    videoEl.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const fallback = analyzeReferenceToTemplate({
        videoDuration: 5.2,
        videoName: file.name,
      });
      setReferenceVideoInfo({ name: file.name, duration: 5.2 });
      applyTemplate(fallback, `Loaded ${file.name} beat-map`);
    };
    videoEl.src = objectUrl;
  };

  const handleBatchUploadFiles = (files, startIndex = 0) => {
    const loaded = files.map((f) => createPhotoEntry(f));

    setSlots((prev) => {
      const next = [...prev];
      let fileIdx = 0;
      // Fill empty slots starting from startIndex first
      for (let i = startIndex; i < next.length && fileIdx < loaded.length; i += 1) {
        if (!next[i].photoUrl) {
          next[i] = { ...next[i], ...loaded[fileIdx] };
          fileIdx += 1;
        }
      }
      // Wrap around to earlier empty slots if startIndex > 0
      for (let i = 0; i < startIndex && fileIdx < loaded.length; i += 1) {
        if (!next[i].photoUrl) {
          next[i] = { ...next[i], ...loaded[fileIdx] };
          fileIdx += 1;
        }
      }
      // If extra files remain, overwrite starting from startIndex
      for (let i = startIndex; i < next.length && fileIdx < loaded.length; i += 1) {
        next[i] = { ...next[i], ...loaded[fileIdx] };
        fileIdx += 1;
      }
      return next;
    });
    showNotice(`Loaded ${loaded.length} gallery photo${loaded.length === 1 ? '' : 's'} into slots`);
  };

  const handleUploadSingleSlot = (idx, file) => {
    const entry = createPhotoEntry(file);
    setSlots((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, ...entry } : slot))
    );
    setSelectedSlotIndex(idx);
    showNotice(`Added "${entry.photoName}" to Slot #${idx + 1}`);
  };

  const handleSwapSlots = (fromIdx, toIdx) => {
    if (fromIdx === toIdx || toIdx < 0 || toIdx >= slots.length) return;
    setSlots((prev) => {
      const next = [...prev];
      const a = next[fromIdx];
      const b = next[toIdx];
      next[fromIdx] = {
        ...a,
        photoUrl: b.photoUrl,
        photoName: b.photoName,
      };
      next[toIdx] = {
        ...b,
        photoUrl: a.photoUrl,
        photoName: a.photoName,
      };
      return next;
    });
    setSelectedSlotIndex(toIdx);
    const target = slots[toIdx];
    if (target) {
      currentTimeRef.current = target.startTime;
      playbackOriginRef.current = performance.now() - target.startTime * 1000;
      setCurrentTime(target.startTime);
      lastSlotTriggeredRef.current = toIdx;
    }
  };

  const handleClearSlot = (idx) => {
    setSlots((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, photoUrl: '', photoName: '' } : s))
    );
  };

  const handleClearAllSlots = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    setSlots((prev) => prev.map((s) => ({ ...s, photoUrl: '', photoName: '' })));
    showNotice('Cleared all photo slots');
  };

  const handleLoadSamplePhotos = () => {
    const samples = generateSampleGallery(slots.length);
    setSlots((prev) =>
      prev.map((slot, i) => ({
        ...slot,
        photoUrl: samples[i].photoUrl,
        photoName: samples[i].photoName,
      }))
    );
    showNotice(`Loaded ${slots.length} sample 9:16 photos — press Play Preview!`);
  };

  const handleUpdateSlotOverlay = (idx, patch) => {
    setSlots((prev) =>
      prev.map((slot, i) => (i === idx ? { ...slot, ...patch } : slot))
    );
  };

  const handleSelectSlot = (idx) => {
    setSelectedSlotIndex(idx);
    const target = slots[idx];
    if (target) {
      currentTimeRef.current = target.startTime;
      playbackOriginRef.current = performance.now() - target.startTime * 1000;
      setCurrentTime(target.startTime);
      lastSlotTriggeredRef.current = idx;
    }
  };

  const handleTogglePlay = () => {
    if (!isPlaying) {
      beatAudio.ensureContext();
      const idx = slots.findIndex(
        (s) => currentTime >= s.startTime && currentTime < s.endTime
      );
      const safeIdx = idx >= 0 ? idx : 0;
      lastSlotTriggeredRef.current = safeIdx;
      beatAudio.triggerCutHit(
        safeIdx,
        Boolean(slots[safeIdx]?.isBeatDrop),
        activeTemplate.audioStyle
      );
    }
    setIsPlaying((p) => !p);
  };

  const handleRestart = () => {
    currentTimeRef.current = 0;
    playbackOriginRef.current = performance.now();
    setCurrentTime(0);
    lastSlotTriggeredRef.current = 0;
    if (isPlaying) {
      beatAudio.triggerCutHit(
        0,
        Boolean(slots[0]?.isBeatDrop),
        activeTemplate.audioStyle
      );
    }
  };

  const handleSeek = (time) => {
    currentTimeRef.current = time;
    playbackOriginRef.current = performance.now() - time * 1000;
    setCurrentTime(time);
    const idx = slots.findIndex(
      (s) => time >= s.startTime && time < s.endTime
    );
    lastSlotTriggeredRef.current = idx;
  };

  return (
    <div className="min-h-screen bg-[#08090E] text-slate-100 relative overflow-x-hidden">
      {/* Ambient studio glow */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.18),transparent_65%)]" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#08090E]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/30">
              <Clapperboard className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white">
                  ReelSync
                </span>
                <span className="rounded-md border border-violet-500/30 bg-violet-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-violet-300">
                  STUDIO
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-400">
                Beat-synced photo Reels in your browser
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300">
              <Layers className="h-3.5 w-3.5 text-violet-400" />
              {slots.filter((s) => s.photoUrl).length}/{slots.length} photos ready
            </span>
            <a
              href="https://github.com/lovyeoune-boop/reelsync"
              target="_blank"
              rel="noreferrer"
              aria-label="Open ReelSync GitHub repository"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-400/50 hover:text-white transition-colors"
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Creator Studio */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <TemplateIntake
          activeTemplate={activeTemplate}
          onSelectTemplate={(tpl) =>
            applyTemplate(tpl, `Switched template to ${tpl.name}`)
          }
          onAnalyzeUrl={handleAnalyzeUrl}
          onUploadReferenceVideo={handleUploadReferenceVideo}
          referenceVideoInfo={referenceVideoInfo}
        />

        <BeatTimeline
          template={activeTemplate}
          slots={slots}
          currentTime={currentTime}
          activeSlotIndex={activeSlotIndex}
          selectedSlotIndex={selectedSlotIndex}
          onSelectSlot={handleSelectSlot}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8">
            <PhotoSwapper
              slots={slots}
              selectedSlotIndex={selectedSlotIndex}
              onSelectSlot={handleSelectSlot}
              onBatchUploadFiles={handleBatchUploadFiles}
              onUploadSingleSlot={handleUploadSingleSlot}
              onSwapSlots={handleSwapSlots}
              onClearSlot={handleClearSlot}
              onClearAllSlots={handleClearAllSlots}
              onLoadSamplePhotos={handleLoadSamplePhotos}
              onUpdateSlotOverlay={handleUpdateSlotOverlay}
              onInvalidFileNotice={showNotice}
            />
          </div>

          <div className="lg:col-span-5 xl:col-span-4">
            <ReelPreviewPlayer
              template={activeTemplate}
              slots={slots}
              currentTime={currentTime}
              activeSlotIndex={activeSlotIndex}
              isPlaying={isPlaying}
              kenBurns={kenBurns}
              muted={muted}
              onTogglePlay={handleTogglePlay}
              onRestart={handleRestart}
              onSeek={handleSeek}
              onToggleKenBurns={() => setKenBurns((k) => !k)}
              onToggleMute={() => setMuted((m) => !m)}
            />
          </div>
        </div>
      </main>

      {/* Floating Status Toast */}
      {statusNotice && (
        <div
          role="status"
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-5 sm:max-w-md z-50 flex items-center gap-2 rounded-2xl border border-violet-500/40 bg-[#0F111A]/95 px-4 py-2.5 text-xs font-medium text-violet-200 shadow-2xl backdrop-blur-xl"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-violet-400" />
          <span className="truncate">{statusNotice}</span>
        </div>
      )}
    </div>
  );
}
