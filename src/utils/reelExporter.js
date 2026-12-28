import { scheduleHit } from './beatAudio';

/**
 * Picks the best supported MediaRecorder MIME type, preferring MP4 when available
 * in the browser and falling back cleanly to WebM.
 */
export function getPreferredRecorderMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const item of candidates) {
    if (MediaRecorder.isTypeSupported(item.mime)) {
      return item;
    }
  }
  return { mime: '', ext: 'webm' };
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load slot image for export.'));
    img.src = src;
  });
}

/**
 * Draws an image center-cropped to 9:16 (cover) with optional Ken Burns zoom factor.
 */
function drawCenterCroppedFrame(ctx, img, width, height, zoom = 1) {
  const imgRatio = img.width / img.height;
  const canvasRatio = width / height;

  let drawW;
  let drawH;
  if (imgRatio > canvasRatio) {
    drawH = height * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = width * zoom;
    drawH = drawW / imgRatio;
  }

  const dx = (width - drawW) / 2;
  const dy = (height - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function drawOverlayText(ctx, text, position, width, height) {
  if (!text || !text.trim()) return;
  const clean = text.trim();
  ctx.save();
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(clean);
  const padX = 28;
  const boxW = Math.min(width - 64, metrics.width + padX * 2);
  const boxH = 58;
  const x = width / 2;
  const y =
    position === 'top'
      ? height * 0.16
      : position === 'center'
        ? height * 0.5
        : height * 0.8;

  // Pill backdrop
  ctx.fillStyle = 'rgba(9, 10, 15, 0.72)';
  ctx.beginPath();
  ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 18);
  ctx.fill();

  ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(clean, x, y + 1, width - 96);
  ctx.restore();
}

/**
 * Optional ffmpeg.wasm adapter stub for environments with SharedArrayBuffer / COOP+COEP.
 * Falls back to fast Canvas + MediaRecorder output so client-side export always succeeds.
 */
export async function transcodeBlobWithFfmpegIfSupported(blob, currentExt) {
  // Structured integration point for @ffmpeg/ffmpeg when COOP/COEP headers are enabled.
  return { blob, ext: currentExt, usedFfmpeg: false };
}

/**
 * Renders the beat-synced 9:16 Reel onto an offscreen 720x1280 Canvas with Web Audio
 * beat synthesis and records it via MediaRecorder.
 */
export async function exportReelClientSide({
  slots,
  kenBurns = true,
  audioStyle = 'trap',
  muted = false,
  onProgress,
}) {
  const filledSlots = slots.filter((s) => Boolean(s.photoUrl));
  if (filledSlots.length === 0) {
    throw new Error('Upload at least one photo before exporting.');
  }

  const width = 720;
  const height = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Preload all images in parallel
  const loadedImages = await Promise.all(
    slots.map((slot) => (slot.photoUrl ? loadImage(slot.photoUrl) : Promise.resolve(null)))
  );

  const totalDuration = slots.reduce((sum, s) => sum + s.duration, 0);
  const recorderChoice = getPreferredRecorderMime();
  if (!recorderChoice) {
    throw new Error('MediaRecorder is not supported in this browser.');
  }

  const videoStream = canvas.captureStream(30);

  // Attach synthesized beat audio stream if not muted
  let audioCtx = null;
  let combinedStream = videoStream;
  if (!muted && typeof window !== 'undefined') {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.65;
      masterGain.connect(dest);

      const audioStart = audioCtx.currentTime + 0.08;
      slots.forEach((slot, idx) => {
        scheduleHit(
          audioCtx,
          masterGain,
          audioStart + slot.startTime,
          idx,
          slot.isBeatDrop,
          audioStyle
        );
      });

      const audioTracks = dest.stream.getAudioTracks();
      if (audioTracks.length > 0) {
        combinedStream = new MediaStream([
          ...videoStream.getVideoTracks(),
          ...audioTracks,
        ]);
      }
    }
  }

  const recorderOptions = recorderChoice.mime
    ? { mimeType: recorderChoice.mime, videoBitsPerSecond: 5_000_000 }
    : { videoBitsPerSecond: 5_000_000 };

  const recorder = new MediaRecorder(combinedStream, recorderOptions);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const recordingDone = new Promise((resolve) => {
    recorder.onstop = () => {
      const rawBlob = new Blob(chunks, {
        type: recorderChoice.mime || 'video/webm',
      });
      resolve(rawBlob);
    };
  });

  recorder.start(100);

  const startMs = performance.now();
  await new Promise((resolve) => {
    function renderTick(now) {
      const elapsedSec = (now - startMs) / 1000;
      const pct = Math.min(99, Math.round((elapsedSec / totalDuration) * 100));
      if (onProgress) onProgress(pct);

      const activeIdx = slots.findIndex(
        (s) => elapsedSec >= s.startTime && elapsedSec < s.endTime
      );
      const slotIdx = activeIdx >= 0 ? activeIdx : slots.length - 1;
      const slot = slots[slotIdx];
      const img = loadedImages[slotIdx];

      ctx.fillStyle = '#08090E';
      ctx.fillRect(0, 0, width, height);

      if (img) {
        const localProgress = Math.min(
          1,
          Math.max(0, (elapsedSec - slot.startTime) / slot.duration)
        );
        const zoom = kenBurns ? 1 + localProgress * 0.08 : 1;
        drawCenterCroppedFrame(ctx, img, width, height, zoom);
      } else {
        ctx.fillStyle = '#18181B';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#94A3B8';
        ctx.font = '600 26px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Slot ${slotIdx + 1} (Empty)`, width / 2, height / 2);
      }

      drawOverlayText(ctx, slot.overlayText, slot.overlayPosition, width, height);

      if (elapsedSec < totalDuration) {
        requestAnimationFrame(renderTick);
      } else {
        resolve();
      }
    }

    requestAnimationFrame(renderTick);
  });

  recorder.stop();
  const rawBlob = await recordingDone;
  if (audioCtx) {
    audioCtx.close().catch(() => {});
  }

  const finalResult = await transcodeBlobWithFfmpegIfSupported(
    rawBlob,
    recorderChoice.ext
  );
  if (onProgress) onProgress(100);

  return {
    blob: finalResult.blob,
    ext: finalResult.ext,
    filename: `reelsync-export-${Date.now()}.${finalResult.ext}`,
  };
}
