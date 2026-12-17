import { Camera, Download, Heart, LayoutGrid, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { tripData } from '../config/tripData';

export interface CapturedPhoto {
  id: string;
  dataUrl: string;
  sceneLabel: string;
  takenAt: string;
}

type CollageStyle = 'polaroid' | 'postcard' | 'scrapbook';

interface PhotoGalleryProps {
  open: boolean;
  photos: CapturedPhoto[];
  onDeletePhoto: (id: string) => void;
  onClose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  // Cover-fit crop
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

async function buildCollageDataUrl(
  photos: CapturedPhoto[],
  style: CollageStyle
): Promise<string> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const loaded = await Promise.all(photos.map((p) => loadImage(p.dataUrl)));

  const cols = photos.length === 1 ? 1 : style === 'polaroid' && photos.length <= 3 ? 1 : 2;
  const rows = Math.ceil(photos.length / cols);

  const cellW = cols === 1 ? 640 : 460;
  const cellH = Math.round(cellW * 0.72);
  const padX = 56;
  const gap = 34;
  const headerH = 140;
  const footerH = 90;
  const captionH = 54;

  const totalW = padX * 2 + cols * cellW + (cols - 1) * gap;
  const totalH = headerH + rows * (cellH + captionH) + (rows - 1) * gap + footerH;

  canvas.width = totalW;
  canvas.height = totalH;

  // Background per style
  if (style === 'polaroid') {
    ctx.fillStyle = '#f6efe1';
  } else if (style === 'postcard') {
    ctx.fillStyle = '#fffaf0';
  } else {
    ctx.fillStyle = '#f7ece6';
  }
  ctx.fillRect(0, 0, totalW, totalH);

  // Decorative outer frame for postcard/scrapbook
  if (style !== 'polaroid') {
    ctx.strokeStyle = '#e4bdb3';
    ctx.lineWidth = 4;
    ctx.setLineDash(style === 'scrapbook' ? [12, 8] : []);
    ctx.strokeRect(24, 24, totalW - 48, totalH - 48);
    ctx.setLineDash([]);
  }

  // Header
  ctx.fillStyle = '#1f2740';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Hanoi → Turkey', totalW / 2, 74);

  ctx.fillStyle = '#c44b55';
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(
    `${tripData.yourName} & ${tripData.herName} • ${tripData.flight.dateLabel}`,
    totalW / 2,
    110
  );

  // Draw each photo card
  for (let i = 0; i < photos.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = padX + col * (cellW + gap);
    const y = headerH + row * (cellH + captionH + gap);

    ctx.save();
    if (style === 'scrapbook') {
      const tilt = (i % 2 === 0 ? -1 : 1) * 0.02;
      ctx.translate(x + cellW / 2, y + (cellH + captionH) / 2);
      ctx.rotate(tilt);
      ctx.translate(-(x + cellW / 2), -(y + (cellH + captionH) / 2));
    }

    // Polaroid card shadow & paper
    ctx.shadowColor = 'rgba(31, 39, 64, 0.14)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.roundRect(x - 12, y - 12, cellW + 24, cellH + captionH + 16, 18);
    ctx.fill();
    ctx.shadowColor = 'transparent';

    ctx.strokeStyle = '#e9dfc9';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cute pastel tape strip on scrapbook
    if (style === 'scrapbook') {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 107, 112, 0.45)' : 'rgba(167, 139, 250, 0.45)';
      ctx.fillRect(x + cellW / 2 - 48, y - 22, 96, 20);
    }

    drawRoundedImage(ctx, loaded[i], x, y, cellW, cellH, 10);

    // Scene label caption
    ctx.fillStyle = '#4a5372';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(photos[i].sceneLabel, x + cellW / 2, y + cellH + 34);
    ctx.restore();
  }

  // Footer
  ctx.fillStyle = '#7a829e';
  ctx.textAlign = 'center';
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText('Made with love • Our Little Turkey Journey ♥', totalW / 2, totalH - 36);

  return canvas.toDataURL('image/png');
}

export function PhotoGallery({
  open,
  photos,
  onDeletePhoto,
  onClose,
}: PhotoGalleryProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [collageStyle, setCollageStyle] = useState<CollageStyle>('scrapbook');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      setPreviewUrl(null);
    }
  }, [open]);

  // Regenerate live collage preview when style or photos change while open
  useEffect(() => {
    if (!open || photos.length === 0) {
      setPreviewUrl(null);
      return;
    }
    let active = true;
    setGenerating(true);
    buildCollageDataUrl(photos, collageStyle)
      .then((url) => {
        if (active) setPreviewUrl(url);
      })
      .finally(() => {
        if (active) setGenerating(false);
      });
    return () => {
      active = false;
    };
  }, [open, photos, collageStyle]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `turkey-trip-${collageStyle}.png`;
    a.click();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto max-h-[88vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto rounded-[28px] border-2 border-[#e9dfc9] bg-[#fffaf0] p-0 text-[#1f2740] shadow-[0_24px_60px_rgba(31,39,64,0.25)]"
    >
      <div className="space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f7ece6] text-[#c44b55]">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h2 id={titleId} className="font-display text-xl font-bold text-[#1f2740]">
                Our Trip Photo Gallery
              </h2>
              <p className="text-xs font-semibold text-[#4a5372]">
                {photos.length} {photos.length === 1 ? 'snapshot' : 'snapshots'} saved
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e9dfc9] bg-[#f6efe1] text-[#1f2740] transition hover:bg-[#f1ddd6]"
            aria-label="Close gallery"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {photos.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#e4bdb3] bg-[#f6efe1]/70 px-6 py-10 text-center">
            <Camera className="mx-auto h-8 w-8 text-[#c44b55]" />
            <p className="mt-2 font-display text-lg font-bold text-[#1f2740]">
              No photos snapped yet!
            </p>
            <p className="mt-1 text-xs font-semibold text-[#4a5372]">
              Tap the camera button in the top bar during any scene to capture cute moments together.
            </p>
          </div>
        ) : (
          <>
            {/* Individual Snapshots Strip */}
            <div className="flex gap-3 overflow-x-auto pb-2">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative w-36 shrink-0 rounded-2xl border border-[#e9dfc9] bg-[#f6efe1] p-1.5 shadow-xs"
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.sceneLabel}
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                  <div className="mt-1.5 flex items-center justify-between px-1">
                    <span className="truncate text-[10px] font-bold text-[#4a5372]">
                      {photo.sceneLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePhoto(photo.id)}
                      className="text-[#7a829e] transition hover:text-[#c44b55]"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Collage Style Picker */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4a5372]">
                  <LayoutGrid className="h-3.5 w-3.5 text-[#c44b55]" />
                  <span>Collage Format</span>
                </span>

                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'scrapbook', label: 'Scrapbook' },
                      { id: 'polaroid', label: 'Polaroid' },
                      { id: 'postcard', label: 'Postcard' },
                    ] as Array<{ id: CollageStyle; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCollageStyle(opt.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        collageStyle === opt.id
                          ? 'bg-[#c44b55] text-[#fffaf0] shadow-xs'
                          : 'border border-[#e9dfc9] bg-[#f6efe1] text-[#4a5372] hover:bg-[#f1ddd6]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Collage Preview */}
              <div className="overflow-hidden rounded-2xl border-2 border-[#e9dfc9] bg-[#f6efe1] p-2">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Collage preview"
                    className={`mx-auto max-h-72 w-auto rounded-xl object-contain transition-opacity ${
                      generating ? 'opacity-60' : 'opacity-100'
                    }`}
                  />
                ) : (
                  <div className="flex h-48 items-center justify-center text-xs font-bold text-[#4a5372]">
                    <Sparkles className="mr-1.5 h-4 w-4 text-[#c44b55]" />
                    Creating collage…
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center gap-1 text-xs font-bold text-[#c44b55]">
                <Heart className="h-3.5 w-3.5 fill-[#c44b55]" />
                <span>Ready to save</span>
              </span>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!previewUrl}
                className="flex items-center gap-2 rounded-full border-b-4 border-[#87322b] bg-[#c44b55] px-5 py-2.5 text-xs font-extrabold text-[#fffaf0] shadow-md transition hover:bg-[#a23740] active:translate-y-0.5 disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                <span>Download Collage</span>
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
