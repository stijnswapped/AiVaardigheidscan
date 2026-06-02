import { useEffect, useRef } from 'react';

interface CapabilityOrbProps {
  /** 0..100 values, length 6 */
  scores?: number[];
  /** outer radius in px (defaults responsive) */
  size?: number;
  /** ambient mode: gentle rotation, glyph orbit */
  ambient?: boolean;
  labels?: string[];
  icons?: string[];
}

const DEFAULT_LABELS = ['Basis', 'Prompts', 'Kritisch', 'Praktijk', 'Ethiek', 'Integratie'];
const DEFAULT_ICONS = ['🧠', '💬', '🔍', '🛠️', '🛡️', '🎓'];

export default function CapabilityOrb({
  scores,
  size = 360,
  ambient = false,
  labels = DEFAULT_LABELS,
  icons = DEFAULT_ICONS,
}: CapabilityOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas is larger than the orb itself so the glow/blur can breathe.
    const pad = Math.round(size * 0.22);
    const cw = size + pad * 2;
    const ch = size + pad * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = cw * dpr;
    canvas.height = ch * dpr;
    canvas.style.width = `${cw}px`;
    canvas.style.height = `${ch}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = cw / 2;
    const cy = ch / 2;
    const maxR = size * 0.36;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf: number;
    let t = 0;
    const targets =
      scores && scores.length === 6 ? scores.map((s) => Math.max(0, Math.min(100, s))) : [60, 55, 65, 50, 70, 58];
    // Start near 70% of target so the intro feels soft, not a "pop from zero".
    const current = targets.map((v) => (ambient ? 50 : v * 0.7));
    let intro = 0; // 0..1 opacity ramp for the polygon

    const draw = () => {
      if (!prefersReduced) t += 0.006;
      intro = Math.min(1, intro + 0.04);
      ctx.clearRect(0, 0, cw, ch);

      for (let i = 0; i < 6; i++) {
        current[i] += (targets[i] - current[i]) * 0.08;
      }

      // background glow (now fully inside the padded canvas)
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR * 1.9);
      glow.addColorStop(0, 'hsla(265, 85%, 65%, 0.28)');
      glow.addColorStop(0.6, 'hsla(265, 85%, 55%, 0.08)');
      glow.addColorStop(1, 'hsla(265, 85%, 55%, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, cw, ch);

      // concentric rings
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxR * r) / 4, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(265, 30%, 55%, ${0.08 + r * 0.02})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // axis lines
      const rotation = ambient ? t * 0.5 : 0;
      for (let i = 0; i < 6; i++) {
        const a = rotation + (i / 6) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
        ctx.strokeStyle = 'hsla(265, 30%, 55%, 0.12)';
        ctx.stroke();
      }

      // polygon with intro fade
      ctx.save();
      ctx.globalAlpha = intro;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = rotation + (i / 6) * Math.PI * 2 - Math.PI / 2;
        const v = current[i] / 100;
        const r = maxR * v;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, 'hsla(265, 85%, 60%, 0.45)');
      grad.addColorStop(1, 'hsla(285, 75%, 65%, 0.45)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = 'hsla(265, 85%, 65%, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const a = rotation + (i / 6) * Math.PI * 2 - Math.PI / 2;
        const r = maxR * (current[i] / 100);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        const pulse = 1 + Math.sin(t * 2 + i) * 0.15;
        ctx.beginPath();
        ctx.arc(px, py, 4 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'hsl(265, 90%, 60%)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px, py, 8 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'hsla(265, 90%, 70%, 0.25)';
        ctx.fill();
      }
      ctx.restore();

      // core
      const corePulse = 1 + Math.sin(t * 1.5) * 0.08;
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18 * corePulse);
      coreGrad.addColorStop(0, 'hsla(280, 100%, 85%, 0.9)');
      coreGrad.addColorStop(1, 'hsla(265, 85%, 55%, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, 18 * corePulse, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [scores, size, ambient]);

  const pad = Math.round(size * 0.22);
  return (
    <div
      className="relative mx-auto"
      style={{ width: size, height: size, overflow: 'visible' }}
    >
      {/* Oversized canvas centered around the orb so the glow/blur is never clipped. */}
      <canvas
        ref={canvasRef}
        className="absolute pointer-events-none"
        style={{ left: -pad, top: -pad }}
        aria-hidden="true"
      />
      {labels.map((label, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const r = size * 0.44;
        const x = size / 2 + Math.cos(a) * r;
        const y = size / 2 + Math.sin(a) * r;
        return (
          <div
            key={label}
            className="absolute flex flex-col items-center -translate-x-1/2 -translate-y-1/2 select-none"
            style={{ left: x, top: y }}
          >
            <div className="text-xl leading-none mb-1 animate-float" style={{ animationDelay: `${i * 0.4}s` }}>
              {icons[i]}
            </div>
            <div className="text-[10px] font-medium text-muted-foreground tracking-wide uppercase whitespace-nowrap">
              {label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
