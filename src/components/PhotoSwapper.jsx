import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  Images,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useState } from 'react';

const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|bmp|avif|svg|heic|heif)$/i;

function extractImageFiles(fileList) {
  return Array.from(fileList || []).filter(
    (file) =>
      (file.type && file.type.startsWith('image/')) ||
      IMAGE_EXT_RE.test(file.name || '')
  );
}

export function PhotoSwapper({
  slots,
  selectedSlotIndex,
  onSelectSlot,
  onBatchUploadFiles,
  onUploadSingleSlot,
  onSwapSlots,
  onClearSlot,
  onClearAllSlots,
  onLoadSamplePhotos,
  onUpdateSlotOverlay,
  onInvalidFileNotice,
}) {
  const [draggedSlotIndex, setDraggedSlotIndex] = useState(null);
  const [dragOverSlotIndex, setDragOverSlotIndex] = useState(null);
  const [isBatchDragOver, setIsBatchDragOver] = useState(false);

  const filledCount = slots.filter((s) => Boolean(s.photoUrl)).length;
  const selectedSlot = slots[selectedSlotIndex] || slots[0];

  const handleBatchDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsBatchDragOver(false);
    const files = extractImageFiles(e.dataTransfer.files);
    if (files.length > 0) {
      onBatchUploadFiles(files);
    } else if (e.dataTransfer.files?.length > 0 && onInvalidFileNotice) {
      onInvalidFileNotice('Please drop image files (JPG, PNG, WebP).');
    }
  };

  const handleSlotDragStart = (e, idx) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
    setDraggedSlotIndex(idx);
  };

  const handleSlotDrop = (e, targetIdx) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverSlotIndex(null);

    // Check if user dropped image file(s) from desktop/gallery onto this slot
    const droppedFiles = e.dataTransfer.files;
    if (droppedFiles && droppedFiles.length > 0) {
      const images = extractImageFiles(droppedFiles);
      if (images.length === 1) {
        onUploadSingleSlot(targetIdx, images[0]);
      } else if (images.length > 1) {
        onBatchUploadFiles(images, targetIdx);
      } else if (onInvalidFileNotice) {
        onInvalidFileNotice('Please drop image files (JPG, PNG, WebP).');
      }
      setDraggedSlotIndex(null);
      return;
    }

    // Otherwise reorder/swap slots
    if (draggedSlotIndex !== null && draggedSlotIndex !== targetIdx) {
      onSwapSlots(draggedSlotIndex, targetIdx);
    }
    setDraggedSlotIndex(null);
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5 space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            3. Photo Gallery Swapper (9:16 Auto Center-Crop)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Drag &amp; drop photos, tap any slot on mobile, or drag slots to reorder.{' '}
            <span className="font-mono text-violet-300">
              {filledCount}/{slots.length} filled
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSamplePhotos}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-300 hover:border-violet-400/50 hover:text-white transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-400" />
            Try Demo Photos
          </button>

          {filledCount > 0 && (
            <button
              type="button"
              onClick={onClearAllSlots}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-500/40 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Batch Dropzone */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setIsBatchDragOver(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          setIsBatchDragOver(true);
        }}
        onDragLeave={() => setIsBatchDragOver(false)}
        onDrop={handleBatchDrop}
        className={`flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-dashed p-4 transition-all ${
          isBatchDragOver
            ? 'border-violet-400 bg-violet-500/15'
            : 'border-white/15 bg-black/25 hover:border-white/30'
        }`}
      >
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 shrink-0">
            <Images className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-medium text-white">
              Batch fill {slots.length} photo slots at once
            </div>
            <div className="text-xs text-slate-400">
              Drop multiple JPG/PNG/WebP images here or tap to pick from your gallery.
            </div>
          </div>
        </div>

        <input
          id="batch-photo-upload"
          name="batchPhotoUpload"
          type="file"
          accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.heic,.avif"
          multiple
          onChange={(e) => {
            const files = extractImageFiles(e.target.files);
            if (files.length > 0) {
              onBatchUploadFiles(files);
            } else if (e.target.files?.length > 0 && onInvalidFileNotice) {
              onInvalidFileNotice('Please select image files (JPG, PNG, WebP).');
            }
            e.target.value = '';
          }}
          className="sr-only"
        />
        <label
          htmlFor="batch-photo-upload"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 px-4 py-2.5 text-xs font-semibold text-white transition-all cursor-pointer shrink-0 shadow-lg shadow-violet-600/25"
        >
          <Upload className="h-3.5 w-3.5" />
          Select Photos from Gallery
        </label>
      </div>

      {/* Selected Slot Text Overlay Editor */}
      {selectedSlot && (
        <div className="rounded-2xl border border-white/10 bg-[#0B0D14] p-3.5 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <Type className="h-4 w-4 text-violet-400" />
            <span className="font-mono text-xs font-semibold text-white">
              Slot #{selectedSlotIndex + 1} Text
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              ({selectedSlot.startTime.toFixed(1)}s–{selectedSlot.endTime.toFixed(1)}s)
            </span>
          </div>

          <input
            id="selected-slot-overlay-input"
            name="selectedSlotOverlay"
            type="text"
            maxLength={48}
            value={selectedSlot.overlayText || ''}
            onChange={(e) =>
              onUpdateSlotOverlay(selectedSlotIndex, {
                overlayText: e.target.value,
              })
            }
            placeholder="Optional on-screen text overlay for this cut..."
            aria-label="Selected slot on-screen text overlay"
            className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
          />

          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1 self-start md:self-auto">
            {['top', 'center', 'bottom'].map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() =>
                  onUpdateSlotOverlay(selectedSlotIndex, { overlayPosition: pos })
                }
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                  (selectedSlot.overlayPosition || 'bottom') === pos
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 9:16 Slots Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 gap-3">
        {slots.map((slot, idx) => {
          const isSelected = idx === selectedSlotIndex;
          const isDragTarget = dragOverSlotIndex === idx;
          return (
            <div
              key={slot.id}
              onDragEnter={(e) => {
                e.preventDefault();
                setDragOverSlotIndex(idx);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverSlotIndex(idx);
              }}
              onDragLeave={() => setDragOverSlotIndex(null)}
              onDrop={(e) => handleSlotDrop(e, idx)}
              onClick={() => onSelectSlot(idx)}
              className={`group relative rounded-2xl border p-2 transition-all cursor-pointer ${
                isDragTarget
                  ? 'border-violet-400 bg-violet-500/20 scale-[1.02]'
                  : isSelected
                    ? 'border-violet-500 bg-violet-500/10 ring-2 ring-violet-500/30'
                    : 'border-white/10 bg-black/30 hover:border-white/25'
              }`}
            >
              {/* Top Slot Bar (drag handle for slot reordering) */}
              <div
                draggable
                onDragStart={(e) => handleSlotDragStart(e, idx)}
                onDragEnd={() => {
                  setDraggedSlotIndex(null);
                  setDragOverSlotIndex(null);
                }}
                className="mb-1.5 flex items-center justify-between gap-1 px-0.5 cursor-grab active:cursor-grabbing"
                title="Drag to reorder slot"
              >
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-300">
                  <GripVertical className="h-3 w-3 text-slate-400" />
                  <span className="font-semibold text-white">#{idx + 1}</span>
                  <span className="text-slate-400">{slot.duration}s</span>
                </div>
                {slot.photoUrl && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClearSlot(idx);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
                    aria-label={`Remove photo from slot ${idx + 1}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* 9:16 Auto Center-Cropped Frame */}
              <div className="relative aspect-[9/16] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0D0F17]">
                <input
                  id={`slot-upload-${idx}`}
                  name={`slotUpload_${idx}`}
                  type="file"
                  accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.heic,.avif"
                  onChange={(e) => {
                    const files = extractImageFiles(e.target.files);
                    if (files.length > 0) {
                      onUploadSingleSlot(idx, files[0]);
                    } else if (e.target.files?.length > 0 && onInvalidFileNotice) {
                      onInvalidFileNotice('Please select an image file (JPG, PNG, WebP).');
                    }
                    e.target.value = '';
                  }}
                  className="sr-only"
                />

                {slot.photoUrl ? (
                  <>
                    <img
                      src={slot.photoUrl}
                      alt={slot.photoName || `Slot ${idx + 1}`}
                      className="h-full w-full object-cover object-center"
                    />
                    <label
                      htmlFor={`slot-upload-${idx}`}
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-1.5 right-1.5 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      Swap
                    </label>
                  </>
                ) : (
                  <label
                    htmlFor={`slot-upload-${idx}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectSlot(idx);
                    }}
                    className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center text-slate-400 hover:text-violet-300 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-6 w-6 text-slate-400" />
                    <span className="text-[11px] font-medium">
                      Tap or Drop Photo
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      9:16 crop
                    </span>
                  </label>
                )}

                {slot.overlayText && (
                  <div
                    className={`pointer-events-none absolute inset-x-1.5 flex justify-center ${
                      slot.overlayPosition === 'top'
                        ? 'top-8'
                        : slot.overlayPosition === 'center'
                          ? 'top-1/2 -translate-y-1/2'
                          : 'bottom-2'
                    }`}
                  >
                    <span className="max-w-full truncate rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-white border border-violet-500/40">
                      {slot.overlayText}
                    </span>
                  </div>
                )}
              </div>

              {/* Mobile-friendly Reorder Strip */}
              <div className="mt-1.5 flex items-center justify-between gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwapSlots(idx, idx - 1);
                  }}
                  className="flex-1 inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] py-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  aria-label={`Move slot ${idx + 1} left`}
                >
                  <ArrowLeft className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === slots.length - 1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwapSlots(idx, idx + 1);
                  }}
                  className="flex-1 inline-flex items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] py-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                  aria-label={`Move slot ${idx + 1} right`}
                >
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
