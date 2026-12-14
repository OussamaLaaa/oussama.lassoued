import { useState } from 'react';
import { type SatinadePrint } from '../../data/satinadeData';
import { SatinadeCropThumb } from './SatinadeCropThumb';

export interface SatinadeBagItem {
  key: string;
  print: SatinadePrint;
  size: string;
  paper: string;
  signature: string;
  frame: string;
  qty: number;
}

interface SatinadeBagDrawerProps {
  open: boolean;
  items: SatinadeBagItem[];
  freshItemKey: string | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
}

export function SatinadeBagDrawer({
  open,
  items,
  freshItemKey,
  onClose,
  onUpdateQty,
  onRemoveItem,
}: SatinadeBagDrawerProps) {
  const [checkedOut, setCheckedOut] = useState(false);

  const subtotal = items.reduce((sum, item) => sum + item.print.price * item.qty, 0);

  return (
    <aside
      data-testid="satinade-bag-drawer"
      aria-label="Shopping bag"
      aria-hidden={!open}
      className={`sat-drawer ${open ? 'is-open' : ''}`}
      style={{ pointerEvents: open ? 'auto' : 'none' }}
    >
      <div className="sat-drawer-header">
        <h2 className="sat-drawer-title">YOUR BAG</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close bag"
          className="inline-flex items-center justify-center min-w-[24px] min-h-[24px]"
          style={{ fontSize: 'max(18px, calc(20 * var(--w)))', lineHeight: 1 }}
        >
          ×
        </button>
      </div>

      <div className="sat-drawer-items">
        {items.length === 0 ? (
          <div className="sat-drawer-empty">YOUR BAG IS EMPTY</div>
        ) : (
          items.map((item) => (
            <div
              key={item.key}
              className={`sat-drawer-item flex gap-[calc(14*var(--w))] items-start ${
                freshItemKey === item.key ? 'is-fresh' : ''
              }`}
            >
              <SatinadeCropThumb printIdx={item.print.id} className="sat-drawer-thumb" />

              <div className="flex-1 min-w-0">
                <div
                  style={{
                    fontFamily: 'var(--sat-serif)',
                    fontWeight: 500,
                    fontSize: 'max(11px, calc(14 * var(--w)))',
                  }}
                >
                  {item.print.title}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--sat-serif)',
                    fontStyle: 'italic',
                    fontSize: 'max(11px, calc(13 * var(--w)))',
                    color: 'var(--ink-60)',
                  }}
                >
                  {item.print.artist}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--sat-mono)',
                    fontSize: 'max(11px, calc(11 * var(--w)))',
                    color: 'var(--ink-60)',
                    marginTop: 'calc(4 * var(--w))',
                  }}
                >
                  {item.size}
                </div>

                <div
                  className="flex items-center justify-between"
                  style={{ marginTop: 'calc(10 * var(--w))' }}
                >
                  <div
                    className="inline-flex items-center border border-[var(--ink-35)]"
                    style={{
                      fontFamily: 'var(--sat-mono)',
                      fontSize: 'max(11px, calc(11 * var(--w)))',
                      height: 'max(24px, calc(26 * var(--w)))',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, -1)}
                      aria-label={`Decrease quantity of ${item.print.title}`}
                      className="min-w-[24px] min-h-[24px] inline-flex items-center justify-center"
                    >
                      −
                    </button>
                    <span className="px-2">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.key, 1)}
                      aria-label={`Increase quantity of ${item.print.title}`}
                      className="min-w-[24px] min-h-[24px] inline-flex items-center justify-center"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.key)}
                    aria-label={`Remove ${item.print.title} from bag`}
                    className="min-w-[24px] min-h-[24px] inline-flex items-center justify-center opacity-70 hover:opacity-100"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="w-[15px] h-[15px]"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="sat-drawer-footer">
        <div
          className="flex items-center justify-between"
          style={{
            fontFamily: 'var(--sat-mono)',
            fontSize: 'max(11px, calc(12 * var(--w)))',
          }}
        >
          <span>Subtotal</span>
          <span data-testid="satinade-bag-subtotal">$ {subtotal.toFixed(2)}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (items.length > 0) {
              setCheckedOut(true);
              window.setTimeout(() => setCheckedOut(false), 2400);
            }
          }}
          className="sat-checkout-btn"
        >
          {checkedOut ? 'ARCHIVE ORDER PREPARED' : 'CHECKOUT →'}
        </button>
      </div>
    </aside>
  );
}
