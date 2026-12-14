import { useEffect } from 'react';
import { X } from 'lucide-react';
import { POSTER_SHEET_URL, type PosterCardItem } from '../data/phosphorData';

interface PosterLightboxModalProps {
  poster: PosterCardItem | null;
  onClose: () => void;
  onRequestContact: (title: string) => void;
}

export function PosterLightboxModal({
  poster,
  onClose,
  onRequestContact,
}: PosterLightboxModalProps) {
  useEffect(() => {
    if (!poster) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [poster, onClose]);

  if (!poster) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="poster-modal-title"
      className="phosphor-section fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl rounded-[16px] border border-[rgba(255,138,61,0.5)] bg-[#101010] p-6 sm:p-8 text-[var(--text)] shadow-2xl my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="text-xs tracking-widest text-[var(--accent)]">
              {poster.crew}
            </span>
            <h3
              id="poster-modal-title"
              className="text-2xl sm:text-4xl font-bold tracking-tight text-[var(--text)] mt-1"
            >
              {poster.title}
            </h3>
          </div>

          <button
            type="button"
            aria-label="Close project preview"
            onClick={onClose}
            className="rounded-[10px] border border-[var(--line)] p-2.5 text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div
          className="w-full aspect-[960/590] rounded-[12px] border border-[rgba(255,138,61,0.35)] bg-[#1a1512] mb-5"
          style={{
            backgroundImage: `url(${POSTER_SHEET_URL})`,
            backgroundSize: '213.333% auto',
            backgroundPosition: poster.bgPos,
            backgroundRepeat: 'no-repeat',
          }}
        />

        <p className="text-sm sm:text-base text-[var(--dim)] leading-relaxed mb-6 normal-case">
          {poster.description}
        </p>

        <div className="flex flex-wrap items-center justify-end gap-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[10px] border border-[var(--line)] px-6 py-2.5 text-xs tracking-wider text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            CLOSE
          </button>
          <button
            type="button"
            onClick={() => onRequestContact(poster.title)}
            className="rounded-[10px] bg-[var(--accent)] px-6 py-2.5 text-xs font-bold tracking-wider text-[#101010] hover:brightness-110 transition-all cursor-pointer"
          >
            BUILD SIMILAR WORLD
          </button>
        </div>
      </div>
    </div>
  );
}
