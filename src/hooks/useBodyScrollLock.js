import { useEffect } from 'react';

// iOS Safari ignores `overflow: hidden` on <body> for touch scrolling, so the page
// behind a modal keeps scrolling. Pinning the body with position:fixed is the
// reliable fix; the scroll offset is restored on unlock. Ref-counted so stacked
// overlays (e.g. cart -> login modal) don't unlock each other.
let lockCount = 0;
let savedScrollY = 0;

const lock = () => {
  if (lockCount++ > 0) return;
  savedScrollY = window.scrollY;
  const { style } = document.body;
  style.position = 'fixed';
  style.top = `-${savedScrollY}px`;
  style.left = '0';
  style.right = '0';
  style.width = '100%';
  style.overflow = 'hidden';
};

const unlock = () => {
  if (lockCount === 0 || --lockCount > 0) return;
  const { style } = document.body;
  style.position = '';
  style.top = '';
  style.left = '';
  style.right = '';
  style.width = '';
  style.overflow = '';
  window.scrollTo(0, savedScrollY);
};

export const isScrollLocked = () => lockCount > 0;

export default function useBodyScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;
    lock();
    return unlock;
  }, [active]);
}
