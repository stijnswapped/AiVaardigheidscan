import { useEffect, useRef, useState } from 'react';
import { subscribePointer, useIsFinePointer, usePrefersReducedMotion } from '@/hooks/usePointer';

interface TrailDot {
  x: number;
  y: number;
  life: number;
}

export default function CustomCursor() {
  const fine = useIsFinePointer();
  const reduced = usePrefersReducedMotion();
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    if (!fine) return;
    document.documentElement.classList.add('cursor-none');
    return () => document.documentElement.classList.remove('cursor-none');
  }, [fine]);

  useEffect(() => {
    if (!fine) return;
    const onOver = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      setHovering(!!t.closest('button, a, [data-magnetic], [role="button"]'));
    };
    window.addEventListener('mouseover', onOver);
    return () => window.removeEventListener('mouseover', onOver);
  }, [fine]);

  useEffect(() => {
    if (!fine) return;
    let rx = window.innerWidth / 2;
    let ry = window.innerHeight / 2;
    let tx = rx;
    let ty = ry;
    const trail: TrailDot[] = [];
    let last = performance.now();
    let raf = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sizeCanvas = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);

    const unsub = subscribePointer((x, y) => {
      tx = x;
      ty = y;
      if (!reduced) trail.push({ x, y, life: 1 });
      if (trail.length > 30) trail.shift();
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${x - 4}px, ${y - 4}px, 0)`;
      }
    });

    const loop = (now: number) => {
      const dt = Math.min(64, now - last) / 16;
      last = now;
      rx += (tx - rx) * Math.min(1, 0.18 * dt);
      ry += (ty - ry) * Math.min(1, 0.18 * dt);
      if (ringRef.current) {
        const s = hovering ? 1.8 : 1;
        ringRef.current.style.transform = `translate3d(${rx - 18}px, ${ry - 18}px, 0) scale(${s})`;
      }
      if (ctx && canvas) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        ctx.globalCompositeOperation = 'lighter';
        for (const d of trail) {
          d.life -= 0.035 * dt;
          if (d.life <= 0) continue;
          const r = 14 * d.life + 2;
          const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, r);
          g.addColorStop(0, `hsla(265, 90%, 65%, ${0.35 * d.life})`);
          g.addColorStop(1, 'hsla(265, 90%, 65%, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        while (trail.length && trail[0].life <= 0) trail.shift();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', sizeCanvas);
      unsub();
    };
  }, [fine, reduced, hovering]);

  if (!fine) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[60]"
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className="fixed left-0 top-0 w-9 h-9 rounded-full border border-primary/60 pointer-events-none z-[61] transition-[width,height,opacity] duration-200 mix-blend-difference"
        style={{ willChange: 'transform' }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="fixed left-0 top-0 w-2 h-2 rounded-full bg-primary pointer-events-none z-[62]"
        style={{ willChange: 'transform' }}
      />
    </>
  );
}
