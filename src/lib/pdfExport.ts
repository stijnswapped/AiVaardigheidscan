import jsPDF from 'jspdf';
import type { ScanResult, Role } from '@/data/types';

/**
 * Brand palette (RGB). Kept close to the in-app HSL purple theme.
 */
const PURPLE: readonly [number, number, number] = [124, 58, 237];
const PURPLE_DEEP: readonly [number, number, number] = [60, 22, 132];
const PURPLE_LIGHT: readonly [number, number, number] = [196, 181, 253];
const INK: readonly [number, number, number] = [22, 16, 42];
const INK_SOFT: readonly [number, number, number] = [70, 62, 96];
const MUTED: readonly [number, number, number] = [120, 115, 140];
const BORDER: readonly [number, number, number] = [230, 226, 244];
const BG_SOFT: readonly [number, number, number] = [250, 248, 254];
const ACCENT: readonly [number, number, number] = [236, 72, 153];

const LEVELS = ['Starter', 'Beginner', 'Gemiddeld', 'Gevorderd', 'Expert'];

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------
function setFill(doc: jsPDF, rgb: readonly [number, number, number]) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}
function setText(doc: jsPDF, rgb: readonly [number, number, number]) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}
function setDraw(doc: jsPDF, rgb: readonly [number, number, number]) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}
function setOpacity(doc: jsPDF, value: number) {
  // GState in jspdf isn't typed; cast narrowly.
  const GState = (doc as unknown as { GState: new (o: Record<string, unknown>) => unknown }).GState;
  doc.setGState(new GState({ opacity: value }) as never);
}
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}
function lerpRgb(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): [number, number, number] {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}

function gradientBand(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  from: readonly [number, number, number],
  to: readonly [number, number, number],
) {
  const steps = 80;
  const stepH = h / steps;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    setFill(doc, lerpRgb(from, to, t));
    doc.rect(x, y + i * stepH, w, stepH + 0.6, 'F');
  }
}

function categoryLevel(score: number): string {
  if (score >= 80) return 'Expert';
  if (score >= 60) return 'Gevorderd';
  if (score >= 40) return 'Gemiddeld';
  if (score >= 20) return 'Beginner';
  return 'Starter';
}

// ---------------------------------------------------------------------------
// Reusable building blocks
// ---------------------------------------------------------------------------

interface PageCtx {
  doc: jsPDF;
  pageW: number;
  pageH: number;
  margin: number;
  date: string;
}

function pageChrome(ctx: PageCtx, title: string, eyebrow = 'AI VAARDIGHEIDSSCAN') {
  const { doc, pageW, margin } = ctx;
  // Thin brand bar
  setFill(doc, PURPLE);
  doc.rect(0, 0, pageW, 3, 'F');

  setText(doc, MUTED);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(eyebrow, margin, 30);

  setText(doc, INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(title, margin, 64);

  setDraw(doc, BORDER);
  doc.setLineWidth(0.5);
  doc.line(margin, 80, pageW - margin, 80);
}

function drawRadar(
  doc: jsPDF,
  cx: number,
  cy: number,
  radius: number,
  scores: number[],
  labels: string[],
) {
  const n = scores.length;
  setDraw(doc, BORDER);
  doc.setLineWidth(0.5);
  for (let r = 1; r <= 4; r++) {
    doc.circle(cx, cy, (radius * r) / 4, 'S');
  }
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    doc.line(cx, cy, cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
  }
  const pts: [number, number][] = scores.map((s, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const rr = (radius * Math.max(2, s)) / 100;
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  });

  setFill(doc, PURPLE);
  setOpacity(doc, 0.22);
  doc.lines(
    pts.map((p, i) => {
      const next = pts[(i + 1) % n];
      return [next[0] - p[0], next[1] - p[1]];
    }),
    pts[0][0],
    pts[0][1],
    [1, 1],
    'F',
    true,
  );
  setOpacity(doc, 1);

  setDraw(doc, PURPLE);
  doc.setLineWidth(1.4);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    doc.line(p[0], p[1], q[0], q[1]);
  }
  setFill(doc, PURPLE_DEEP);
  for (const p of pts) doc.circle(p[0], p[1], 2.4, 'F');

  setText(doc, INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const lx = cx + Math.cos(a) * (radius + 18);
    const ly = cy + Math.sin(a) * (radius + 18) + 3;
    const align: 'left' | 'right' | 'center' =
      Math.abs(Math.cos(a)) < 0.3 ? 'center' : Math.cos(a) > 0 ? 'left' : 'right';
    doc.text(labels[i], lx, ly, { align });
    setText(doc, MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${scores[i]}`, lx, ly + 11, { align });
    setText(doc, INK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
  }
}

function drawHighlightCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  label: string,
  value: string,
  score: number,
  accent: readonly [number, number, number],
) {
  const h = 104;
  setFill(doc, BG_SOFT);
  setDraw(doc, BORDER);
  doc.roundedRect(x, y, w, h, 12, 12, 'FD');
  setFill(doc, accent);
  doc.rect(x, y, w, 3, 'F');
  setText(doc, accent);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(label, x + 16, y + 22);
  setText(doc, INK);
  doc.setFontSize(14);
  doc.text(value, x + 16, y + 44);
  setText(doc, MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${score} / 100  ·  ${categoryLevel(score)}`, x + 16, y + 62);
  setFill(doc, BORDER);
  doc.roundedRect(x + 16, y + 76, w - 32, 6, 3, 3, 'F');
  setFill(doc, accent);
  doc.roundedRect(x + 16, y + 76, Math.max(4, ((w - 32) * score) / 100), 6, 3, 3, 'F');
}

function drawCategoryBar(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  label: string,
  score: number,
) {
  setText(doc, INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(label, x, y);
  setText(doc, MUTED);
  doc.setFont('helvetica', 'normal');
  doc.text(`${score} / 100  ·  ${categoryLevel(score)}`, x + w, y, { align: 'right' });

  const trackY = y + 10;
  const trackH = 10;
  const segGap = 2;
  const segW = (w - segGap * 4) / 5;
  for (let i = 0; i < 5; i++) {
    setFill(doc, BORDER);
    doc.roundedRect(x + i * (segW + segGap), trackY, segW, trackH, 3, 3, 'F');
  }
  const fillW = (w * score) / 100;
  let remaining = fillW;
  for (let i = 0; i < 5 && remaining > 0; i++) {
    const segX = x + i * (segW + segGap);
    const drawW = Math.min(segW, remaining);
    const t = i / 4;
    setFill(doc, lerpRgb(PURPLE_LIGHT, PURPLE_DEEP, t));
    doc.roundedRect(segX, trackY, drawW, trackH, 3, 3, 'F');
    remaining -= segW + segGap;
  }
  // Marker line at exact score
  const markerX = x + Math.min(w - 0.5, Math.max(0.5, (w * score) / 100));
  setDraw(doc, INK);
  doc.setLineWidth(1.2);
  doc.line(markerX, trackY - 2, markerX, trackY + trackH + 2);

  setText(doc, MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  for (let i = 0; i < 5; i++) {
    const segX = x + i * (segW + segGap) + segW / 2;
    doc.text(LEVELS[i].toUpperCase(), segX, trackY + trackH + 12, { align: 'center' });
  }
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------
export async function generatePdfReport(result: ScanResult, role: Role) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 44;
  const date = new Date().toLocaleDateString('nl-NL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const ctx: PageCtx = { doc, pageW, pageH, margin, date };

  // ============ PAGE 1 — COVER ============
  gradientBand(doc, 0, 0, pageW, pageH, PURPLE_DEEP, PURPLE);
  setFill(doc, PURPLE_LIGHT);
  setOpacity(doc, 0.15);
  doc.circle(pageW - 40, 80, 150, 'F');
  doc.circle(20, pageH - 100, 200, 'F');
  setOpacity(doc, 1);

  setText(doc, [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('AI  ·  VAARDIGHEIDSSCAN', margin, 64);

  // Title block
  doc.setFontSize(40);
  doc.text('Jouw persoonlijke', margin, pageH / 2 - 70);
  doc.text('AI-rapport.', margin, pageH / 2 - 24);

  // Verdict
  setText(doc, [255, 255, 255]);
  setOpacity(doc, 0.92);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(13);
  const verdictLines = doc.splitTextToSize(result.verdict, pageW - margin * 2 - 200);
  doc.text(verdictLines, margin, pageH / 2 + 8);
  setOpacity(doc, 1);

  // Score circle (right)
  const cx = pageW - 130;
  const cy = pageH / 2 - 40;
  setFill(doc, [255, 255, 255]);
  setOpacity(doc, 0.14);
  doc.circle(cx, cy, 92, 'F');
  setOpacity(doc, 1);
  setDraw(doc, [255, 255, 255]);
  doc.setLineWidth(1.5);
  doc.circle(cx, cy, 92, 'S');
  setText(doc, [255, 255, 255]);
  doc.setFontSize(54);
  doc.setFont('helvetica', 'bold');
  doc.text(`${result.overallScore}`, cx, cy + 10, { align: 'center' });
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('van 100', cx, cy + 28, { align: 'center' });

  // Level pill bottom-left
  const pillY = pageH - 110;
  setFill(doc, [255, 255, 255]);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  const pillText = result.level.label.toUpperCase();
  const pillW = doc.getTextWidth(pillText) + 28;
  doc.roundedRect(margin, pillY, pillW, 24, 12, 12, 'F');
  setText(doc, PURPLE_DEEP);
  doc.text(pillText, margin + 14, pillY + 16);

  setText(doc, [255, 255, 255]);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${role === 'docent' ? 'Docent' : 'Student'}  ·  ${date}`, margin, pageH - 58);

  // ============ PAGE 2 — PROFIEL (RADAR) ============
  doc.addPage();
  pageChrome(ctx, 'Jouw profiel');

  const radarCx = pageW / 2;
  const radarCy = 270;
  drawRadar(
    doc,
    radarCx,
    radarCy,
    140,
    result.categoryScores.map((c) => c.score),
    result.categoryScores.map((c) => c.label),
  );

  // Sterkste / Groei
  let y = 460;
  const colW = (pageW - margin * 2 - 16) / 2;
  drawHighlightCard(doc, margin, y, colW, 'STERKSTE PUNT', result.strongest.label, result.strongest.score, PURPLE);
  drawHighlightCard(doc, margin + colW + 16, y, colW, 'MEESTE GROEI', result.weakest.label, result.weakest.score, ACCENT);

  // Samenvatting
  y += 124;
  setText(doc, INK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Samenvatting', margin, y);
  y += 14;
  setText(doc, INK_SOFT);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const sumLines = doc.splitTextToSize(result.summary, pageW - margin * 2);
  doc.text(sumLines, margin, y, { lineHeightFactor: 1.45 });

  // ============ PAGE 3 — SCORES ============
  doc.addPage();
  pageChrome(ctx, 'Scores per competentie');
  y = 110;
  setText(doc, MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'Elke balk toont je positie op een schaal van Starter tot Expert. De markering geeft je exacte score.',
    margin,
    y,
  );
  y += 24;
  for (const cat of result.categoryScores) {
    if (y > pageH - 100) {
      doc.addPage();
      pageChrome(ctx, 'Scores per competentie');
      y = 110;
    }
    drawCategoryBar(doc, margin, y, pageW - margin * 2, cat.label, cat.score);
    y += 60;
  }

  // ============ PAGE 4 — INZICHTEN ============
  doc.addPage();
  pageChrome(ctx, 'Inzichten');
  y = 110;
  for (const ins of result.insights) {
    const titleLines = doc.splitTextToSize(ins.title, pageW - margin * 2 - 24);
    const bodyLines = doc.splitTextToSize(ins.description, pageW - margin * 2 - 24);
    const cardH = 24 + titleLines.length * 14 + bodyLines.length * 13 + 22;
    if (y + cardH > pageH - 60) {
      doc.addPage();
      pageChrome(ctx, 'Inzichten');
      y = 110;
    }
    const tone = ins.tone === 'attention' ? ACCENT : ins.tone === 'positive' ? PURPLE : MUTED;
    setFill(doc, BG_SOFT);
    setDraw(doc, BORDER);
    doc.roundedRect(margin, y, pageW - margin * 2, cardH, 10, 10, 'FD');
    setFill(doc, tone);
    doc.rect(margin, y, 4, cardH, 'F');
    setText(doc, INK);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(titleLines, margin + 18, y + 22);
    setText(doc, INK_SOFT);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(bodyLines, margin + 18, y + 22 + titleLines.length * 14 + 6, { lineHeightFactor: 1.4 });
    y += cardH + 12;
  }

  // ============ PAGE 5 — ACTIEPLAN ============
  doc.addPage();
  pageChrome(ctx, 'Jouw actieplan');
  y = 110;
  setText(doc, MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Drie concrete stappen voor de komende weken, op volgorde van impact.', margin, y);
  y += 22;

  result.actionPlan.forEach((a, i) => {
    const stepLines = doc.splitTextToSize(a.step, pageW - margin * 2 - 60);
    const cardH = 28 + stepLines.length * 13 + 22;
    if (y + cardH > pageH - 120) {
      doc.addPage();
      pageChrome(ctx, 'Jouw actieplan');
      y = 110;
    }
    setFill(doc, BG_SOFT);
    setDraw(doc, BORDER);
    doc.roundedRect(margin, y, pageW - margin * 2, cardH, 12, 12, 'FD');
    setFill(doc, PURPLE);
    doc.circle(margin + 26, y + cardH / 2, 15, 'F');
    setText(doc, [255, 255, 255]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`${i + 1}`, margin + 26, y + cardH / 2 + 5, { align: 'center' });
    setText(doc, INK);
    doc.setFontSize(12);
    doc.text(a.title, margin + 54, y + 24);
    setText(doc, INK_SOFT);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(stepLines, margin + 54, y + 24 + 16, { lineHeightFactor: 1.4 });
    y += cardH + 12;
  });

  // Volgende stap CTA
  y += 8;
  if (y + 100 > pageH - 60) {
    doc.addPage();
    pageChrome(ctx, 'Jouw actieplan');
    y = 110;
  }
  gradientBand(doc, margin, y, pageW - margin * 2, 90, PURPLE, PURPLE_DEEP);
  // Soft rounded corners trick: overlay rounded rect border
  setText(doc, [255, 255, 255]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('JOUW VOLGENDE STAP', margin + 22, y + 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Begin hier vandaag nog mee.', margin + 22, y + 46);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const nextLines = doc.splitTextToSize(result.nextStep, pageW - margin * 2 - 44);
  doc.text(nextLines, margin + 22, y + 64, { lineHeightFactor: 1.4 });

  // ============ WATERMARK + FOOTER op alle pagina's ============
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);

    // Diagonal watermark across the page
    setText(doc, p === 1 ? [255, 255, 255] : PURPLE_DEEP);
    setOpacity(doc, p === 1 ? 0.12 : 0.07);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(72);
    doc.text('Jimmy & Stijn', pageW / 2, pageH / 2, {
      align: 'center',
      angle: 30,
    });
    setOpacity(doc, 1);

    if (p > 1) {
      setDraw(doc, BORDER);
      doc.setLineWidth(0.4);
      doc.line(margin, pageH - 32, pageW - margin, pageH - 32);
      setText(doc, MUTED);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(`AI Vaardigheidsscan  ·  Jimmy & Stijn  ·  ${date}`, margin, pageH - 18);
      doc.text(`${p} / ${totalPages}`, pageW - margin, pageH - 18, { align: 'right' });
    }
  }


  doc.save(`ai-vaardigheidsscan-${new Date().toISOString().slice(0, 10)}.pdf`);
}
