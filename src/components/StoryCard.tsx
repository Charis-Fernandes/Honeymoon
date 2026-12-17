import { ChevronLeft, ChevronRight, Heart, MapPin, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

export interface StoryCardItem {
  id: string;
  badge: string;
  title: string;
  body: string;
  photo: string;
}

interface StoryCardProps {
  open: boolean;
  items: StoryCardItem[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

export function StoryCard({
  open,
  items,
  activeIndex,
  onChangeIndex,
  onClose,
}: StoryCardProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const current = items[activeIndex];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!current) return null;

  const hasMultiple = items.length > 1;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-[28px] border-2 border-[#e9dfc9] bg-[#fffaf0] p-0 text-[#1f2740] shadow-[0_24px_60px_rgba(31,39,64,0.22)]"
    >
      <div className="relative flex flex-col overflow-hidden rounded-[26px] p-3.5 sm:p-4">
        {/* Polaroid Photo Frame */}
        <div className="relative aspect-[3/2] w-full overflow-hidden rounded-2xl border border-[#e9dfc9] bg-[#f7ece6]">
          <img
            src={current.photo}
            alt={current.title}
            className="h-full w-full object-cover"
          />

          <button
            type="button"
            onClick={onClose}
            autoFocus
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-[#e9dfc9] bg-[#fffaf0]/90 text-[#1f2740] shadow-sm transition hover:bg-[#f7ece6]"
            aria-label="Close memory card"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-full border border-[#e9dfc9] bg-[#fffaf0]/95 px-3 py-1 text-[11px] font-bold text-[#1f2740] shadow-sm">
            <MapPin className="h-3 w-3 text-[#c44b55]" />
            <span>{current.badge}</span>
          </div>
        </div>

        {/* Copy */}
        <div className="space-y-2.5 px-2 pb-2 pt-4">
          <h2 id={titleId} className="font-display text-xl font-bold leading-snug text-[#1f2740] sm:text-2xl">
            {current.title}
          </h2>
          <p className="text-sm leading-relaxed text-[#4a5372] sm:text-base">
            {current.body}
          </p>

          <div className="flex items-center justify-between pt-3">
            {hasMultiple ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeIndex((activeIndex - 1 + items.length) % items.length)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e4bdb3] bg-[#f7ece6] text-[#1f2740] transition hover:bg-[#f1ddd6]"
                  aria-label="Previous card"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-bold text-[#4a5372]">
                  {activeIndex + 1} / {items.length}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeIndex((activeIndex + 1) % items.length)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e4bdb3] bg-[#f7ece6] text-[#1f2740] transition hover:bg-[#f1ddd6]"
                  aria-label="Next card"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#c44b55]">
                <Heart className="h-3.5 w-3.5 fill-[#c44b55]" />
                <span>Saved in our trip</span>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-full border-b-4 border-[#87322b] bg-[#c44b55] px-5 py-2 text-xs font-extrabold text-[#fffaf0] shadow-sm transition hover:bg-[#a23740] active:translate-y-0.5"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
