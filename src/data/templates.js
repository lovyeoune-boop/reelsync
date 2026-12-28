/**
 * Pre-loaded trending Reel beat-map presets and client-side beat analyzer.
 */

export const TRENDING_TEMPLATES = [
  {
    id: 'flash-dump',
    name: 'Flash Cut Photo Dump',
    badge: 'Trending #1',
    vibe: 'High-BPM Montage',
    bpm: 150,
    audioStyle: 'trap',
    accent: 'from-violet-500 to-indigo-500',
    durations: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4, 0.4],
    defaultOverlays: {
      0: 'POV: Lately ✨',
      4: 'No skips',
      8: 'Core memories',
    },
    dropIndices: [0, 4, 8],
  },
  {
    id: 'beat-drop',
    name: 'Beat Drop Transition',
    badge: 'Viral Audio',
    vibe: 'Build → Snap',
    bpm: 128,
    audioStyle: 'house',
    accent: 'from-fuchsia-500 to-violet-600',
    durations: [1.0, 0.8, 0.6, 0.4, 0.4, 0.4, 0.5, 0.7],
    defaultOverlays: {
      0: 'Wait for the drop 👀',
      3: 'RIGHT HERE ⚡',
    },
    dropIndices: [3, 4, 5],
  },
  {
    id: 'travel-cinematic',
    name: 'Travel Cinematic',
    badge: 'Aesthetic',
    vibe: 'Smooth & Dreamy',
    bpm: 108,
    audioStyle: 'lofi',
    accent: 'from-indigo-500 to-cyan-500',
    durations: [1.2, 1.0, 1.1, 1.0, 1.1, 1.2],
    defaultOverlays: {
      0: 'Take me back 🌍',
      3: 'Golden hour hits different',
    },
    dropIndices: [0, 3],
  },
  {
    id: 'hyper-sync',
    name: '0.25s Hyper-Sync',
    badge: 'Fast Cuts',
    vibe: 'Strobe Recap',
    bpm: 160,
    audioStyle: 'hyper',
    accent: 'from-violet-600 to-purple-500',
    durations: Array.from({ length: 16 }, () => 0.25),
    defaultOverlays: {
      0: '16 frames in 4s 🔥',
      8: 'Keep watching',
    },
    dropIndices: [0, 4, 8, 12],
  },
  {
    id: 'story-arc',
    name: 'Day-in-the-Life Arc',
    badge: 'Creator Pick',
    vibe: 'Dynamic Pacing',
    bpm: 118,
    audioStyle: 'lofi',
    accent: 'from-indigo-500 to-violet-500',
    durations: [1.1, 0.7, 0.6, 0.5, 0.5, 0.9, 1.3],
    defaultOverlays: {
      0: 'Morning reset ☕',
      3: 'Deep work mode',
      6: 'Worth it.',
    },
    dropIndices: [1, 3, 6],
  },
];

export function formatTemplateStats(template) {
  const count = template.durations.length;
  const total = template.durations.reduce((sum, d) => sum + d, 0);
  const avg = total / count;
  return {
    count,
    totalDuration: Number(total.toFixed(2)),
    avgCut: Number(avg.toFixed(2)),
    summary: `${count} photos • ${avg.toFixed(avg < 0.3 ? 2 : 1)}s/cut`,
  };
}

export function buildSlotsFromTemplate(template, existingPhotos = []) {
  let cursor = 0;
  return template.durations.map((dur, index) => {
    const startTime = Number(cursor.toFixed(2));
    const endTime = Number((cursor + dur).toFixed(2));
    cursor = endTime;

    const preserved = existingPhotos[index];
    return {
      id: `slot-${template.id}-${index}-${Date.now()}`,
      index,
      startTime,
      endTime,
      duration: Number(dur.toFixed(2)),
      overlayText: template.defaultOverlays?.[index] || '',
      overlayPosition: 'bottom',
      isBeatDrop: Boolean(template.dropIndices?.includes(index)),
      photoUrl: preserved?.photoUrl || '',
      photoName: preserved?.photoName || '',
    };
  });
}

export function detectPlatform(url) {
  const lower = (url || '').toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) {
    return 'Instagram Reel';
  }
  if (lower.includes('tiktok.com')) {
    return 'TikTok';
  }
  if (lower.includes('youtube.com/shorts') || lower.includes('youtu.be')) {
    return 'YouTube Shorts';
  }
  return 'Reference Link';
}

/**
 * Simulates client-side cut & beat detection from either a pasted Reel/TikTok URL
 * or an uploaded local reference MP4 file's real duration.
 */
export function analyzeReferenceToTemplate({ url = '', videoDuration = 0, videoName = '' }) {
  if (videoDuration > 0) {
    // Clamp realistic reference slice between 3.0s and 14.0s for crisp photo reels
    const usableDuration = Math.min(14, Math.max(3.0, videoDuration));
    const targetSlots = Math.min(14, Math.max(6, Math.round(usableDuration / 0.55)));
    const rawWeights = Array.from({ length: targetSlots }, (_, idx) => {
      if (idx === 0) return 1.35;
      if (idx % 4 === 3) return 0.75;
      return idx % 2 === 0 ? 1.0 : 0.85;
    });
    const weightSum = rawWeights.reduce((a, b) => a + b, 0);
    const durations = rawWeights.map((w) =>
      Number(Math.max(0.25, (w / weightSum) * usableDuration).toFixed(2))
    );

    return {
      id: `video-ref-${Date.now()}`,
      name: videoName ? `Ref: ${videoName.replace(/\.[^.]+$/, '')}` : 'Uploaded Video Beat-Map',
      badge: 'Video Analyzed',
      vibe: 'Extracted Cut Rhythm',
      bpm: 132,
      audioStyle: 'house',
      accent: 'from-violet-500 to-fuchsia-500',
      durations,
      defaultOverlays: {
        0: 'Synced to reference 🎬',
        [Math.floor(targetSlots / 2)]: 'Beat matched ⚡',
      },
      dropIndices: durations
        .map((_, idx) => idx)
        .filter((idx) => idx === 0 || idx % 3 === 0),
    };
  }

  // Deterministic beat-map variation seeded from URL string
  const platform = detectPlatform(url);
  const hash = Array.from(url || 'reelsync').reduce(
    (acc, ch) => acc + ch.charCodeAt(0),
    0
  );
  const slotCounts = [8, 10, 12];
  const count = slotCounts[hash % slotCounts.length];
  const patterns = [
    [0.8, 0.5, 0.4, 0.4, 0.6, 0.4, 0.4, 0.7],
    [0.5, 0.5, 0.4, 0.4, 0.5, 0.5, 0.35, 0.35, 0.6, 0.7],
    [0.6, 0.4, 0.4, 0.35, 0.35, 0.5, 0.4, 0.4, 0.35, 0.35, 0.5, 0.6],
  ];
  const durations = patterns[hash % slotCounts.length].slice(0, count);

  return {
    id: `url-ref-${Date.now()}`,
    name: `${platform} Beat-Map`,
    badge: 'URL Analyzed',
    vibe: 'Detected Cut Timing',
    bpm: 126 + (hash % 24),
    audioStyle: hash % 2 === 0 ? 'trap' : 'house',
    accent: 'from-indigo-500 to-violet-500',
    durations,
    defaultOverlays: {
      0: 'Recreated in ReelSync ✨',
      [Math.floor(count / 2)]: 'On the beat 🔥',
    },
    dropIndices: [0, Math.floor(count / 2), count - 1],
  };
}
