import { useEffect, useState } from 'react';

let listeners: Array<(x: number, y: number) => void> = [];
let initialized = false;
let lastX = 0;
let lastY = 0;
let rafId: number | null = null;
let targetX = 0;
let targetY = 0;

function ensureInit() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  lastX = window.innerWidth / 2;
  lastY = window.innerHeight / 2;
  targetX = lastX;
  targetY = lastY;
  window.addEventListener(
    'pointermove',
    (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (rafId == null) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          lastX = targetX;
          lastY = targetY;
          for (const fn of listeners) fn(lastX, lastY);
        });
      }
    },
    { passive: true },
  );
}

export function subscribePointer(fn: (x: number, y: number) => void) {
  ensureInit();
  listeners.push(fn);
  fn(lastX, lastY);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

export function useIsFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(pointer: fine)');
    const update = () => setFine(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return fine;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}
