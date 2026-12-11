import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { PopupProps } from './Popup';

export type { Anchor } from './Popup';

const WIDTH = 320;
const GAP = 8;

// Floats beside the item; on narrow screens it sits at the bottom instead.
export default function Popup({ anchor, onClose, onEnter, onLeave, children }: PopupProps) {
  const box = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);

  useLayoutEffect(() => setHeight(box.current?.offsetHeight ?? 0), [anchor]);

  useEffect(() => {
    const outside = (e: Event) => !box.current?.contains(e.target as Node) && onClose();
    const escape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('pointerdown', outside);
    document.addEventListener('scroll', outside, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('scroll', outside, true);
      document.removeEventListener('keydown', escape);
    };
  }, [onClose]);

  const narrow = window.innerWidth < 640;
  const rightSide = anchor.x + anchor.width + GAP;
  const left = rightSide + WIDTH <= window.innerWidth ? rightSide : Math.max(GAP, anchor.x - WIDTH - GAP);
  const top = Math.max(GAP, Math.min(anchor.y, window.innerHeight - height - GAP));

  return createPortal(
    <div
      ref={box}
      role="dialog"
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{
        position: 'fixed',
        zIndex: 1000,
        overflowY: 'auto',
        fontFamily: 'system-ui, sans-serif',
        boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
        ...(narrow
          ? { left: GAP, right: GAP, bottom: GAP, maxHeight: '70vh' }
          : { left, top, width: WIDTH, maxHeight: `calc(100vh - ${GAP * 2}px)` }),
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
