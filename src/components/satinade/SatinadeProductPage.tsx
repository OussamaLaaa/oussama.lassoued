import { useEffect, useRef, useState } from 'react';
import {
  SATINADE_ACCORDIONS,
  SATINADE_FRAME_OPTIONS,
  SATINADE_PAPER_OPTIONS,
  SATINADE_PRINTS,
  SATINADE_SIGNATURE_OPTIONS,
  SATINADE_SIZE_OPTIONS,
  type SatinadePrint,
} from '../../data/satinadeData';
import { SatinadeCropThumb } from './SatinadeCropThumb';

export interface SelectedPrintOptions {
  paper: string;
  size: string;
  signature: string;
  frame: string;
  qty: number;
}

interface SatinadeProductPageProps {
  open: boolean;
  print: SatinadePrint;
  artworkHidden: boolean;
  detailsVisible: boolean;
  artworkTargetRef: React.RefObject<HTMLDivElement | null>;
  pageScrollRef: React.RefObject<HTMLElement | null>;
  bagCount?: number;
  onOpenBag?: () => void;
  onAddToBag: (print: SatinadePrint, options: SelectedPrintOptions) => void;
  onSelectCollectionPrint: (printId: number, cardArtEl: HTMLDivElement | null) => void;
  onBackToRoom: () => void;
}

export function SatinadeProductPage({
  open,
  print,
  artworkHidden,
  detailsVisible,
  artworkTargetRef,
  pageScrollRef,
  bagCount = 0,
  onOpenBag,
  onAddToBag,
  onSelectCollectionPrint,
  onBackToRoom,
}: SatinadeProductPageProps) {
  const [paper, setPaper] = useState<string>(SATINADE_PAPER_OPTIONS[0]);
  const [size, setSize] = useState<string>(SATINADE_SIZE_OPTIONS[1]);
  const [signature, setSignature] = useState<string>(SATINADE_SIGNATURE_OPTIONS[0]);
  const [frame, setFrame] = useState<string>(SATINADE_FRAME_OPTIONS[0].id);
  const [qty, setQty] = useState<number>(1);
  const [openAcc, setOpenAcc] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState(false);

  const cardRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    setQty(1);
    setSaved(false);
  }, [print.id]);

  const collectionPrints = [0, 1, 2, 3].map(
    (offset) => SATINADE_PRINTS[(print.id + offset) % SATINADE_PRINTS.length]
  );

  const detailsStyle: React.CSSProperties = {
    opacity: detailsVisible ? 1 : 0,
    transition: 'opacity 0.25s ease',
  };

  return (
    <section
      id="page"
      ref={pageScrollRef}
      data-testid="satinade-product-page"
      aria-hidden={!open}
      className="sat-page"
      style={{
        opacity: open ? 1 : 0,
        pointerEvents: open ? 'auto' : 'none',
        visibility: open ? 'visible' : 'hidden',
      }}
    >
      <div className="sat-page-wrap">
        {/* Left sticky artwork column */}
        <div className="sat-page-left">
          <div className="sat-page-sticky">
            <div
              className="flex items-center justify-between"
              style={{
                width: 'min(100%, calc(360 * var(--w)))',
                marginBottom: 'max(16px, calc(20 * var(--w)))',
                opacity: detailsVisible ? 0.9 : 0,
                transition: 'opacity 0.25s ease',
              }}
            >
              <button
                type="button"
                onClick={onBackToRoom}
                style={{
                  fontFamily: 'var(--sat-mono)',
                  fontSize: 'max(11px, calc(11 * var(--w)))',
                  letterSpacing: '0.12em',
                  minHeight: '24px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  borderBottom: '1px solid var(--ink-35)',
                  paddingBottom: '2px',
                }}
              >
                ← BACK TO GALLERY
              </button>

              {bagCount > 0 && onOpenBag && (
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="sat-bag-shortcut"
                >
                  BAG ({bagCount})
                </button>
              )}
            </div>

            <SatinadeCropThumb
              innerRef={artworkTargetRef}
              printIdx={print.id}
              ariaLabel={`${print.title} by ${print.artist}`}
              className="sat-page-artwork"
              style={{
                opacity: artworkHidden ? 0 : 1,
              }}
            />

            <div className="sat-page-meta" style={detailsStyle}>
              <span>1/1</span>
              <button
                type="button"
                onClick={onBackToRoom}
                className="inline-flex items-center gap-2 min-h-[24px] opacity-85 hover:opacity-100"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  style={{ width: 'max(14px, calc(17 * var(--w)))', height: 'max(14px, calc(17 * var(--w)))' }}
                  aria-hidden="true"
                >
                  <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
                  <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
                </svg>
                <span>View in room</span>
              </button>
              <button
                type="button"
                onClick={() => setSaved((s) => !s)}
                aria-label={saved ? 'Remove bookmark' : 'Bookmark print'}
                aria-pressed={saved}
                className="inline-flex items-center justify-center min-w-[24px] min-h-[24px]"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill={saved ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  style={{ width: 'max(14px, calc(17 * var(--w)))', height: 'max(14px, calc(17 * var(--w)))' }}
                  aria-hidden="true"
                >
                  <path d="M6 3h12v18l-6-4-6 4V3z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Right product options & accordions column */}
        <div className="sat-page-right" style={detailsStyle}>
          <h2 className="sat-page-title">{print.title}</h2>
          <p className="sat-page-artist">{print.artist}</p>
          <p className="sat-page-desc">{print.description}</p>
          <p className="sat-page-price">$ {print.price.toFixed(2)}</p>
          <p className="sat-page-tax">
            Prices include VAT. Shipping calculated at checkout.
          </p>

          <div className="sat-opt-groups">
            {/* Paper */}
            <div>
              <div className="sat-opt-label">
                Paper <span className="sat-opt-val">{paper}</span>
              </div>
              <div className="sat-chips">
                {SATINADE_PAPER_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setPaper(opt)}
                    className={`sat-chip ${paper === opt ? 'is-selected' : ''}`}
                    aria-pressed={paper === opt}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Size */}
            <div>
              <div className="sat-opt-label">
                Size <span className="sat-opt-val">{size}</span>
              </div>
              <div className="sat-chips">
                {SATINADE_SIZE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSize(opt)}
                    className={`sat-chip ${size === opt ? 'is-selected' : ''}`}
                    aria-pressed={size === opt}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Signature */}
            <div>
              <div className="sat-opt-label">
                Signature <span className="sat-opt-val">{signature}</span>
              </div>
              <div className="sat-chips">
                {SATINADE_SIGNATURE_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSignature(opt)}
                    className={`sat-chip ${signature === opt ? 'is-selected' : ''}`}
                    aria-pressed={signature === opt}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Frame */}
            <div>
              <div className="sat-opt-label">
                Frame <span className="sat-opt-val">{frame}</span>
              </div>
              <div className="sat-chips">
                {SATINADE_FRAME_OPTIONS.map((opt) => {
                  const frameShadow =
                    opt.kind === 'oak'
                      ? '0 0 0 calc(4 * var(--w)) #C99A63'
                      : opt.kind === 'lacquer'
                      ? '0 0 0 calc(5 * var(--w)) #1d1b24'
                      : 'none';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setFrame(opt.id)}
                      className={`sat-frame-chip ${frame === opt.id ? 'is-selected' : ''}`}
                      aria-pressed={frame === opt.id}
                    >
                      <SatinadeCropThumb
                        printIdx={print.id}
                        className="sat-frame-thumb"
                        style={{ boxShadow: frameShadow }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Buy row */}
          <div className="sat-buy-row">
            <div className="sat-qty-stepper" aria-label="Quantity">
              <button
                type="button"
                className="sat-qty-btn"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span data-testid="satinade-qty-value">{qty}</span>
              <button
                type="button"
                className="sat-qty-btn"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(9, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              data-testid="satinade-add-to-bag"
              onClick={() => onAddToBag(print, { paper, size, signature, frame, qty })}
              className="sat-add-btn"
            >
              ADD TO BAG
            </button>
          </div>

          {/* Accordions */}
          <div className="sat-accordions">
            {SATINADE_ACCORDIONS.map((item) => {
              const isOpen = !!openAcc[item.id];
              return (
                <div
                  key={item.id}
                  className={`sat-acc-item ${isOpen ? 'is-open' : ''}`}
                >
                  <button
                    type="button"
                    className="sat-acc-btn"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenAcc((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                    }
                  >
                    <span>{item.title}</span>
                    <span className="sat-acc-plus" aria-hidden="true">
                      +
                    </span>
                  </button>
                  <div
                    className="sat-acc-body"
                    style={{
                      maxHeight: isOpen ? '200px' : '0px',
                      opacity: isOpen ? 1 : 0,
                    }}
                  >
                    <p
                      style={{
                        fontFamily: 'var(--sat-serif)',
                        fontSize: 'max(11px, calc(13.5 * var(--w)))',
                        lineHeight: 1.55,
                        color: 'var(--ink-60)',
                        paddingBottom: 'max(12px, calc(14 * var(--w)))',
                      }}
                    >
                      {item.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Collection band */}
      <div className="sat-collection-band" style={detailsStyle}>
        <h3 className="sat-collection-heading">GET THE COLLECTION</h3>
        <div className="sat-collection-row">
          {collectionPrints.map((item) => (
            <button
              key={item.id}
              type="button"
              className="sat-card"
              onClick={() => onSelectCollectionPrint(item.id, cardRefs.current[item.id] ?? null)}
            >
              <SatinadeCropThumb
                innerRef={{
                  get current() {
                    return cardRefs.current[item.id] ?? null;
                  },
                  set current(node: HTMLDivElement | null) {
                    cardRefs.current[item.id] = node;
                  },
                } as React.RefObject<HTMLDivElement | null>}
                printIdx={item.id}
                className="sat-card-art"
              />
              <div className="sat-card-title">{item.title}</div>
              <div className="sat-card-artist">{item.artist}</div>
              <div className="sat-card-price">$ {item.price.toFixed(2)}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
