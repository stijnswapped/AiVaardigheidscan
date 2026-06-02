import { useEffect, useRef } from 'react';
import { CategoryScore } from '@/data/types';

interface CapabilityMapProps {
  scores: CategoryScore[];
}

export default function CapabilityMap({ scores }: CapabilityMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 400;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const maxRadius = 150;

    let progress = 0;
    let animationId: number;

    const draw = () => {
      progress = Math.min(1, progress + 0.02);
      ctx.clearRect(0, 0, size, size);

      // Draw concentric rings
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, (maxRadius / 4) * r, 0, Math.PI * 2);
        ctx.strokeStyle = `hsla(265, 30%, 70%, ${0.12})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw spokes and data points
      const n = scores.length;
      const points: { x: number; y: number; score: number }[] = [];

      scores.forEach((s, i) => {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        const scoreRadius = (s.score / 100) * maxRadius * progress;

        // Spoke line
        const spokeX = cx + Math.cos(angle) * maxRadius;
        const spokeY = cy + Math.sin(angle) * maxRadius;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(spokeX, spokeY);
        ctx.strokeStyle = `hsla(265, 30%, 70%, 0.1)`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Data point
        const px = cx + Math.cos(angle) * scoreRadius;
        const py = cy + Math.sin(angle) * scoreRadius;
        points.push({ x: px, y: py, score: s.score });

        // Glow dot
        const gradient = ctx.createRadialGradient(px, py, 0, px, py, 12);
        gradient.addColorStop(0, `hsla(265, 85%, 65%, ${0.8 * progress})`);
        gradient.addColorStop(1, `hsla(265, 85%, 65%, 0)`);
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();

        // Inner dot
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(265, 85%, 60%, ${progress})`;
        ctx.fill();

        // Label
        const labelRadius = maxRadius + 25;
        const lx = cx + Math.cos(angle) * labelRadius;
        const ly = cy + Math.sin(angle) * labelRadius;
        ctx.fillStyle = `hsla(270, 20%, 35%, ${progress})`;
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${s.icon} ${Math.round(s.score * progress)}`, lx, ly);
      });

      // Draw filled shape
      if (points.length > 0) {
        ctx.beginPath();
        points.forEach((p, i) => {
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fillStyle = `hsla(265, 85%, 55%, ${0.08 * progress})`;
        ctx.fill();
        ctx.strokeStyle = `hsla(265, 85%, 55%, ${0.4 * progress})`;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Center label
      ctx.fillStyle = `hsla(270, 50%, 20%, ${progress})`;
      ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('AI Skills', cx, cy - 4);
      ctx.font = '11px Inter, sans-serif';
      ctx.fillStyle = `hsla(270, 20%, 45%, ${progress})`;
      ctx.fillText('Competentiemap', cx, cy + 12);

      if (progress < 1) {
        animationId = requestAnimationFrame(draw);
      }
    };

    // Slight delay to feel intentional
    const timer = setTimeout(() => {
      draw();
    }, 300);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animationId);
    };
  }, [scores]);

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        className="max-w-full"
        style={{ width: 400, height: 400 }}
        role="img"
        aria-label="AI competentiemap visualisatie"
      />
    </div>
  );
}
