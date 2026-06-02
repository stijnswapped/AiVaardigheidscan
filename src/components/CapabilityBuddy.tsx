import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

interface CapabilityBuddyProps {
  scores: number[];
  labels?: string[];
  icons?: string[];
  strongestIndex: number;
  weakestIndex: number;
  level: string;
  size?: number;
}

const DEFAULT_LABELS = ['Basis', 'Prompts', 'Kritisch', 'Praktijk', 'Ethiek', 'Integratie'];
const DEFAULT_ICONS = ['🧠', '💬', '🔍', '🛠️', '🛡️', '🎓'];

// Fixed internal coordinate space so the mascot always renders identical proportions
// regardless of `size`. We scale via viewBox.
const VB = 400;
const CENTER = VB / 2;

type Mood = 'curious' | 'neutral' | 'confident';
function levelMood(level: string): Mood {
  const l = level.toLowerCase();
  if (l.includes('starter') || l.includes('ontdekker')) return 'curious';
  if (l.includes('strategisch') || l.includes('slimme')) return 'confident';
  return 'neutral';
}

/**
 * "Lumi" capability buddy: a single coherent SVG mascot that points at
 * the user's strongest and weakest competencies. Designed so nothing can
 * phase through anything else: arms are length-clamped before they reach
 * the badges, and the whole figure lives in one transform group.
 */
export default function CapabilityBuddy({
  scores,
  labels = DEFAULT_LABELS,
  icons = DEFAULT_ICONS,
  strongestIndex,
  weakestIndex,
  level,
  size = 380,
}: CapabilityBuddyProps) {
  const reduced = useReducedMotion();
  const mood = levelMood(level);

  // Badge layout — fixed positions on a circle around the buddy.
  const badgeR = VB * 0.4;
  const badgeHalf = VB * 0.13; // fixed badge footprint, used for arm collision padding
  const badgeWidthRatio = 0.25;
  const badgeHeightRatio = 0.2;

  const positions = useMemo(
    () =>
      labels.map((_, i) => {
        const a = (i / labels.length) * Math.PI * 2 - Math.PI / 2;
        return {
          a,
          x: CENTER + Math.cos(a) * badgeR,
          y: CENTER + Math.sin(a) * badgeR,
        };
      }),
    [labels.length, badgeR]
  );

  // Body anchor (shoulders) — arms emerge from the sides of the orb body.
  // Body is centered exactly on (CENTER, CENTER) so it sits in the middle of the badge ring.
  const shoulderL = { x: CENTER - VB * 0.085, y: CENTER + VB * 0.02 };
  const shoulderR = { x: CENTER + VB * 0.085, y: CENTER + VB * 0.02 };

  // Compute a hand position that points toward the target badge but stops
  // well before it, with a curved bezier path for an organic arm.
  function arm(shoulder: { x: number; y: number }, target: { x: number; y: number }, side: 'L' | 'R') {
    const dx = target.x - shoulder.x;
    const dy = target.y - shoulder.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;
    // Clamp hand to stop short of the badge.
    const handDist = Math.max(VB * 0.12, dist - badgeHalf - VB * 0.04);
    const hand = { x: shoulder.x + ux * handDist, y: shoulder.y + uy * handDist };
    // Perpendicular offset for a gentle curve (arms bow outward from body).
    const perpSign = side === 'L' ? 1 : -1;
    // Outward perpendicular to (ux,uy): (-uy, ux) or (uy,-ux).
    const px = -uy * perpSign;
    const py = ux * perpSign;
    const bow = handDist * 0.18;
    const ctrl = {
      x: (shoulder.x + hand.x) / 2 + px * bow,
      y: (shoulder.y + hand.y) / 2 + py * bow,
    };
    return { hand, ctrl };
  }

  const strong = positions[strongestIndex] ?? positions[0];
  const weak = positions[weakestIndex] ?? positions[1];
  const leftArm = arm(shoulderL, strong, 'L');
  const rightArm = arm(shoulderR, weak, 'R');

  const leftPath = `M ${shoulderL.x} ${shoulderL.y} Q ${leftArm.ctrl.x} ${leftArm.ctrl.y} ${leftArm.hand.x} ${leftArm.hand.y}`;
  const rightPath = `M ${shoulderR.x} ${shoulderR.y} Q ${rightArm.ctrl.x} ${rightArm.ctrl.y} ${rightArm.hand.x} ${rightArm.hand.y}`;

  const ariaLabel = `Lumi wijst naar je sterkste punt ${labels[strongestIndex]} en je grootste groeikans ${labels[weakestIndex]}.`;

  // Outer container is `size`; SVG renders into a viewBox so everything scales together.
  return (
    <div
      className="relative mx-auto w-full max-w-full"
      style={{ maxWidth: size, aspectRatio: '1 / 1', overflow: 'visible' }}
    >
      {/* Ambient halo (decorative, below the SVG) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full blur-3xl opacity-70 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, hsla(265, 90%, 60%, 0.5), hsla(265, 85%, 55%, 0) 65%)',
        }}
      />

      <svg
        viewBox={`0 0 ${VB} ${VB}`}
        width="100%"
        height="100%"
        role="img"
        aria-label={ariaLabel}
        preserveAspectRatio="xMidYMid meet"
        className="absolute inset-0 overflow-visible"
      >
        <defs>
          <radialGradient id="lumiBody" cx="38%" cy="32%" r="75%">
            <stop offset="0%" stopColor="hsl(280, 100%, 88%)" />
            <stop offset="45%" stopColor="hsl(270, 90%, 68%)" />
            <stop offset="100%" stopColor="hsl(260, 75%, 42%)" />
          </radialGradient>
          <radialGradient id="lumiHighlight" cx="35%" cy="25%" r="35%">
            <stop offset="0%" stopColor="hsla(0, 0%, 100%, 0.85)" />
            <stop offset="100%" stopColor="hsla(0, 0%, 100%, 0)" />
          </radialGradient>
          <radialGradient id="lumiInner" cx="50%" cy="100%" r="80%">
            <stop offset="0%" stopColor="hsla(260, 80%, 30%, 0.6)" />
            <stop offset="100%" stopColor="hsla(260, 80%, 30%, 0)" />
          </radialGradient>
          <linearGradient id="armStrong" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="hsl(265, 90%, 70%)" />
            <stop offset="100%" stopColor="hsl(280, 95%, 78%)" />
          </linearGradient>
          <linearGradient id="armWeak" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="hsl(20, 95%, 65%)" />
            <stop offset="100%" stopColor="hsl(35, 95%, 70%)" />
          </linearGradient>
          <filter id="lumiSoft" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.2" />
          </filter>
        </defs>

        <motion.ellipse
          cx={CENTER}
          cy={CENTER + VB * 0.2}
          rx={VB * 0.13}
          ry={VB * 0.022}
          fill="hsla(260, 80%, 20%, 0.45)"
          animate={reduced ? {} : { rx: [VB * 0.13, VB * 0.115, VB * 0.13] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          filter="url(#lumiSoft)"
        />

        {/* Connection lines (under badges, over background) */}
        <motion.path
          d={`M ${leftArm.hand.x} ${leftArm.hand.y} L ${strong.x} ${strong.y}`}
          stroke="hsla(265, 90%, 75%, 0.55)"
          strokeWidth={1.4}
          strokeDasharray="3 5"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.8 }}
          transition={{ delay: 1.0, duration: 0.7 }}
        />
        <motion.path
          d={`M ${rightArm.hand.x} ${rightArm.hand.y} L ${weak.x} ${weak.y}`}
          stroke="hsla(25, 95%, 70%, 0.55)"
          strokeWidth={1.4}
          strokeDasharray="3 5"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.8 }}
          transition={{ delay: 1.1, duration: 0.7 }}
        />

        {/* BUDDY BODY — one cohesive group with shared transform */}
        <motion.g
          initial={{ opacity: 0, scale: 0.86, y: 8 }}
          animate={
            reduced
              ? { opacity: 1, scale: 1, y: 0 }
              : {
                  opacity: 1,
                  scale: [1, 1.015, 1],
                  y: 0,
                }
          }
          transition={
            reduced
              ? { duration: 0.6 }
              : {
                  opacity: { duration: 0.6 },
                  scale: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
                  y: { duration: 0.6 },
                }
          }
          style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}
        >
          {/* Antenna stalk */}
          <path
            d={`M ${CENTER} ${CENTER - VB * 0.13} Q ${CENTER + 2} ${CENTER - VB * 0.17} ${CENTER} ${CENTER - VB * 0.2}`}
            stroke="hsla(280, 90%, 80%, 0.85)"
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
          {/* Antenna bulb */}
          <motion.circle
            cx={CENTER}
            cy={CENTER - VB * 0.205}
            r={VB * 0.018}
            fill="hsl(285, 100%, 88%)"
            animate={reduced ? {} : { opacity: [0.7, 1, 0.7], r: [VB * 0.018, VB * 0.022, VB * 0.018] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            style={{ filter: 'drop-shadow(0 0 8px hsla(285, 100%, 75%, 0.9))' }}
          />

          {/* MAIN BODY — one rounded blob (head+body merged) */}
          {/* The shape: a soft squircle, taller than wide, rounded everywhere. */}
          <path
            d={blobPath(CENTER, CENTER, VB * 0.17, VB * 0.2)}
            fill="url(#lumiBody)"
          />
          {/* Inner shadow (under) */}
          <path
            d={blobPath(CENTER, CENTER, VB * 0.17, VB * 0.2)}
            fill="url(#lumiInner)"
          />
          {/* Glass highlight (upper-left) */}
          <ellipse
            cx={CENTER - VB * 0.06}
            cy={CENTER - VB * 0.07}
            rx={VB * 0.07}
            ry={VB * 0.05}
            fill="url(#lumiHighlight)"
            opacity={0.9}
          />
          {/* Crisp rim light */}
          <path
            d={blobPath(CENTER, CENTER, VB * 0.17, VB * 0.2)}
            fill="none"
            stroke="hsla(280, 100%, 92%, 0.4)"
            strokeWidth={1}
          />

          {/* FACE */}
          <BuddyFace cx={CENTER} cy={CENTER} vb={VB} mood={mood} reduced={reduced} />
        </motion.g>


        {/* ARMS — separate group so they can spring into pose independently */}
        <motion.path
          d={leftPath}
          stroke="url(#armStrong)"
          strokeWidth={VB * 0.022}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        <motion.path
          d={rightPath}
          stroke="url(#armWeak)"
          strokeWidth={VB * 0.022}
          strokeLinecap="round"
          fill="none"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.55, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Hands (small orbs at fingertips) */}
        <motion.circle
          cx={leftArm.hand.x}
          cy={leftArm.hand.y}
          r={VB * 0.022}
          fill="hsl(280, 100%, 85%)"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.15, type: 'spring', stiffness: 220, damping: 18 }}
          style={{ filter: 'drop-shadow(0 0 6px hsla(280, 100%, 75%, 0.8))', transformOrigin: `${leftArm.hand.x}px ${leftArm.hand.y}px` }}
        />
        <motion.circle
          cx={rightArm.hand.x}
          cy={rightArm.hand.y}
          r={VB * 0.022}
          fill="hsl(30, 100%, 72%)"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.2, type: 'spring', stiffness: 220, damping: 18 }}
          style={{ filter: 'drop-shadow(0 0 6px hsla(30, 100%, 70%, 0.8))', transformOrigin: `${rightArm.hand.x}px ${rightArm.hand.y}px` }}
        />

        {/* Sparkles near the strongest hand */}
        {!reduced && (
          <g>
            {[0, 1, 2].map((i) => (
              <motion.path
                key={i}
                d={sparklePath(
                  leftArm.hand.x + (i - 1) * VB * 0.022,
                  leftArm.hand.y - VB * 0.035 - i * VB * 0.01,
                  VB * 0.012
                )}
                fill="hsl(280, 100%, 90%)"
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.4] }}
                transition={{ duration: 2.4, repeat: Infinity, delay: 1.3 + i * 0.4 }}
              />
            ))}
          </g>
        )}
      </svg>

      {/* BADGES — HTML layer above the SVG for crisp text/emoji + reliable z-order */}
        {labels.map((label, i) => {
        const pos = positions[i];
          // Convert from viewBox coords to exact container percentages.
          // Do not rely on translate(-50%) here: Framer Motion owns `transform`
          // while scaling badges, so centering must be done through layout math.
          const leftPct = ((pos.x / VB) - badgeWidthRatio / 2) * 100;
          const topPct = ((pos.y / VB) - badgeHeightRatio / 2) * 100;
        const isStrong = i === strongestIndex;
        const isWeak = i === weakestIndex;
        const score = Math.round(scores[i] ?? 0);
        return (
          <motion.div
            key={label}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 + i * 0.06, type: 'spring', stiffness: 200, damping: 20 }}
            className="absolute select-none"
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              width: `${badgeWidthRatio * 100}%`,
              height: `${badgeHeightRatio * 100}%`,
              transformOrigin: 'center',
            }}
          >
            <motion.div
              animate={
                reduced
                  ? {}
                  : isStrong
                  ? { scale: [1, 1.06, 1], boxShadow: [
                      '0 0 0 0 hsla(265, 85%, 60%, 0.0)',
                      '0 0 24px 4px hsla(265, 85%, 60%, 0.45)',
                      '0 0 0 0 hsla(265, 85%, 60%, 0.0)',
                    ] }
                  : isWeak
                  ? { scale: [1, 1.04, 1] }
                  : {}
              }
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className={[
                'relative flex flex-col items-center justify-center gap-0.5 rounded-2xl backdrop-blur border text-center',
                isStrong
                  ? 'bg-primary/15 border-primary/70'
                  : isWeak
                  ? 'bg-accent/15 border-accent/70'
                  : 'bg-card/75 border-border/70',
              ].join(' ')}
              style={{ width: '100%', height: '100%' }}
              aria-label={`${label}, score ${score} van 100${isStrong ? ', sterkste' : isWeak ? ', meeste groei' : ''}`}
            >
              {(isStrong || isWeak) && (
                <div
                  className={[
                    'absolute right-1 top-1 h-2 w-2 rounded-full',
                    isStrong ? 'bg-primary' : 'bg-accent',
                  ].join(' ')}
                  aria-hidden="true"
                />
              )}
              <div className="text-lg leading-none">{icons[i]}</div>
              <div className="px-1 text-[9px] font-semibold leading-tight text-foreground tracking-wide">
                {compactLabel(label)}
              </div>
              <div className="text-[10px] tabular-nums text-muted-foreground">{score}</div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

/**
 * Smooth blob (squircle-ish) path centered at (cx, cy), with semi-axes (rx, ry).
 * Uses 4 cubic beziers to produce a soft, slightly egg-shaped silhouette.
 */
function blobPath(cx: number, cy: number, rx: number, ry: number): string {
  // Control offsets — k > 0.55 yields a softer, "squished" round.
  const kx = rx * 0.6;
  const ky = ry * 0.6;
  const top = { x: cx, y: cy - ry };
  const right = { x: cx + rx, y: cy + ry * 0.04 };
  const bottom = { x: cx, y: cy + ry };
  const left = { x: cx - rx, y: cy + ry * 0.04 };

  return [
    `M ${top.x} ${top.y}`,
    // top -> right
    `C ${cx + kx} ${cy - ry}, ${cx + rx} ${cy - ky}, ${right.x} ${right.y}`,
    // right -> bottom
    `C ${cx + rx} ${cy + ky}, ${cx + kx} ${cy + ry}, ${bottom.x} ${bottom.y}`,
    // bottom -> left
    `C ${cx - kx} ${cy + ry}, ${cx - rx} ${cy + ky}, ${left.x} ${left.y}`,
    // left -> top
    `C ${cx - rx} ${cy - ky}, ${cx - kx} ${cy - ry}, ${top.x} ${top.y}`,
    'Z',
  ].join(' ');
}

function sparklePath(cx: number, cy: number, r: number): string {
  const r2 = r * 0.32;
  return [
    `M ${cx} ${cy - r}`,
    `Q ${cx + r2} ${cy - r2} ${cx + r} ${cy}`,
    `Q ${cx + r2} ${cy + r2} ${cx} ${cy + r}`,
    `Q ${cx - r2} ${cy + r2} ${cx - r} ${cy}`,
    `Q ${cx - r2} ${cy - r2} ${cx} ${cy - r}`,
    'Z',
  ].join(' ');
}

function compactLabel(label: string): string {
  return label
    .replace('Basiskennis', 'Basis')
    .replace('Kritisch beoordelen', 'Kritisch')
    .replace('Praktische toepassing', 'Praktijk')
    .replace('Ethiek & privacy', 'Ethiek')
    .replace('Integratie', 'Integratie');
}

function BuddyFace({
  cx,
  cy,
  vb,
  mood,
  reduced,
}: {
  cx: number;
  cy: number;
  vb: number;
  mood: Mood;
  reduced: boolean;
}) {
  const eyeDx = vb * 0.045;
  const eyeY = cy - vb * 0.01;
  const eyeRx = vb * 0.018;
  const eyeRy = vb * 0.022;
  const mouthY = cy + vb * 0.045;
  const mouthW = vb * 0.04;

  const mouthPath =
    mood === 'confident'
      ? `M ${cx - mouthW} ${mouthY} Q ${cx} ${mouthY + vb * 0.025} ${cx + mouthW} ${mouthY}`
      : mood === 'curious'
      ? `M ${cx - mouthW * 0.6} ${mouthY} Q ${cx} ${mouthY + vb * 0.012} ${cx + mouthW * 0.6} ${mouthY}`
      : `M ${cx - mouthW} ${mouthY} Q ${cx} ${mouthY + vb * 0.018} ${cx + mouthW} ${mouthY}`;

  return (
    <g>
      {/* Eye whites */}
      <motion.ellipse
        cx={cx - eyeDx}
        cy={eyeY}
        rx={eyeRx}
        ry={eyeRy}
        fill="hsl(0, 0%, 100%)"
        animate={reduced ? {} : { ry: [eyeRy, eyeRy * 0.12, eyeRy] }}
        transition={{ duration: 0.22, repeat: Infinity, repeatDelay: 4 }}
      />
      <motion.ellipse
        cx={cx + eyeDx}
        cy={eyeY}
        rx={eyeRx}
        ry={eyeRy}
        fill="hsl(0, 0%, 100%)"
        animate={reduced ? {} : { ry: [eyeRy, eyeRy * 0.12, eyeRy] }}
        transition={{ duration: 0.22, repeat: Infinity, repeatDelay: 4 }}
      />
      {/* Pupils */}
      <circle cx={cx - eyeDx + 1} cy={eyeY + 1} r={vb * 0.009} fill="hsl(260, 50%, 18%)" />
      <circle cx={cx + eyeDx + 1} cy={eyeY + 1} r={vb * 0.009} fill="hsl(260, 50%, 18%)" />
      {/* Catchlights */}
      <circle cx={cx - eyeDx - vb * 0.005} cy={eyeY - vb * 0.006} r={vb * 0.004} fill="hsl(0, 0%, 100%)" />
      <circle cx={cx + eyeDx - vb * 0.005} cy={eyeY - vb * 0.006} r={vb * 0.004} fill="hsl(0, 0%, 100%)" />

      {/* Cheeks (confident) */}
      {mood === 'confident' && (
        <>
          <ellipse cx={cx - vb * 0.075} cy={cy + vb * 0.025} rx={vb * 0.012} ry={vb * 0.008} fill="hsla(340, 90%, 75%, 0.55)" />
          <ellipse cx={cx + vb * 0.075} cy={cy + vb * 0.025} rx={vb * 0.012} ry={vb * 0.008} fill="hsla(340, 90%, 75%, 0.55)" />
        </>
      )}

      {/* Mouth */}
      <path d={mouthPath} stroke="hsl(0, 0%, 100%)" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </g>
  );
}
