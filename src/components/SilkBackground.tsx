import { useEffect, useRef } from 'react';

interface SilkBackgroundProps {
  intensity?: 'calm' | 'normal' | 'vivid';
}

export default function SilkBackground({ intensity = 'normal' }: SilkBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mouseRef = useRef({ x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId: number;
    let time = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const intensitySettings = {
      calm:   { speed: 0.0015, blobs: 4, baseAlpha: 0.05, scale: 0.45 },
      normal: { speed: 0.0028, blobs: 5, baseAlpha: 0.075, scale: 0.5 },
      vivid:  { speed: 0.0042, blobs: 6, baseAlpha: 0.1, scale: 0.55 },
    }[intensity];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current.tx = e.clientX / window.innerWidth;
      mouseRef.current.ty = e.clientY / window.innerHeight;
    };
    window.addEventListener('mousemove', onMouseMove);

    const draw = () => {
      if (!prefersReduced) time += intensitySettings.speed;

      // ease mouse
      mouseRef.current.x += (mouseRef.current.tx - mouseRef.current.x) * 0.04;
      mouseRef.current.y += (mouseRef.current.ty - mouseRef.current.y) * 0.04;
      const mx = (mouseRef.current.x - 0.5) * 2;
      const my = (mouseRef.current.y - 0.5) * 2;

      const w = window.innerWidth;
      const h = window.innerHeight;

      // base wash
      ctx.fillStyle = 'hsl(270, 30%, 98%)';
      ctx.fillRect(0, 0, w, h);

      // flowing silk blobs
      for (let i = 0; i < intensitySettings.blobs; i++) {
        const phase = i * 1.7;
        const baseX = w * 0.5 + Math.sin(time * 1.3 + phase) * w * 0.35;
        const baseY = h * 0.5 + Math.cos(time * 0.9 + phase * 1.4) * h * 0.32;
        // parallax: distant blobs move less
        const parallax = 0.4 + (i / intensitySettings.blobs) * 0.6;
        const x = baseX + mx * 40 * parallax;
        const y = baseY + my * 40 * parallax;

        const radius = Math.min(w, h) * (intensitySettings.scale + Math.sin(time * 0.8 + i) * 0.08);
        const hue = 258 + i * 8 + Math.sin(time + i) * 6;
        const alpha = intensitySettings.baseAlpha - i * 0.008;

        const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `hsla(${hue}, 90%, 65%, ${alpha + 0.03})`);
        gradient.addColorStop(0.4, `hsla(${hue + 10}, 80%, 55%, ${alpha * 0.6})`);
        gradient.addColorStop(1, `hsla(${hue + 20}, 70%, 45%, 0)`);

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
      }

      // subtle highlight band, silk shimmer
      const shimmerY = h * 0.5 + Math.sin(time * 0.6) * h * 0.25;
      const band = ctx.createLinearGradient(0, shimmerY - 200, 0, shimmerY + 200);
      band.addColorStop(0, 'hsla(280, 100%, 80%, 0)');
      band.addColorStop(0.5, `hsla(280, 100%, 80%, ${intensitySettings.baseAlpha * 0.5})`);
      band.addColorStop(1, 'hsla(280, 100%, 80%, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, w, h);

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, [intensity]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none"
        style={{ zIndex: 0 }}
        aria-hidden="true"
      />
      {/* grain + vignette overlay */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 1,
          background:
            'radial-gradient(ellipse at center, transparent 50%, hsla(270, 50%, 8%, 0.08) 100%)',
        }}
        aria-hidden="true"
      />
    </>
  );
}
