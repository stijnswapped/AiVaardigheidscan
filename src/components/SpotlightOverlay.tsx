import { useEffect, useRef } from 'react';
import { subscribePointer, useIsFinePointer, usePrefersReducedMotion } from '@/hooks/usePointer';

export default function SpotlightOverlay() {
  const fine = useIsFinePointer();
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fine || reduced) return;
    const unsub = subscribePointer((x, y) => {
      if (ref.current) {
        ref.current.style.background = `radial-gradient(600px circle at ${x}px ${y}px, hsla(280, 100%, 75%, 0.12), transparent 60%)`;
      }
    });
    return unsub;
  }, [fine, reduced]);

  if (!fine || reduced) return null;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[3] mix-blend-screen"
    />
  );
}
