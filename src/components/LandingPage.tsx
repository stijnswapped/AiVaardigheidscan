import { useState } from 'react';
import { motion } from 'framer-motion';
import SilkBackground from '@/components/SilkBackground';
import HowItWorksDialog from '@/components/HowItWorksDialog';
import AmbientParticles from '@/components/AmbientParticles';
import SpotlightOverlay from '@/components/SpotlightOverlay';
import MagneticButton from '@/components/MagneticButton';
import TiltCard from '@/components/TiltCard';
import { ArrowRight, Shield, Clock, Check } from 'lucide-react';
import { easeOut } from '@/lib/motion';

interface LandingPageProps {
  onStart: () => void;
}

const LINE_1 = 'Meet jouw';
const LINE_2 = 'AI-vaardigheid.';
const WORDS = ['PROMPTS', 'KRITISCH', 'ETHIEK', 'INTEGRATIE', 'BASIS', 'PRAKTIJK'];

function Reveal({ text, delay = 0 }: { text: string; delay?: number }) {
  return (
    <span className="inline-block whitespace-nowrap">
      {text.split('').map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block transition-all duration-300 hover:text-primary hover:-translate-y-1"
          style={{ textShadow: '0 0 0 transparent' }}
          initial={{ opacity: 0, y: '0.5em', filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: delay + i * 0.028, ease: easeOut }}
        >
          {ch === ' ' ? '\u00A0' : ch}
        </motion.span>
      ))}
    </span>
  );
}

export default function LandingPage({ onStart }: LandingPageProps) {
  const [howOpen, setHowOpen] = useState(false);

  return (
    <div className="relative h-[100svh] overflow-hidden flex flex-col">
      <SilkBackground intensity="vivid" />
      <AmbientParticles count={8} />
      <SpotlightOverlay />

      {/* Floating gradient orbs with parallax feel */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-[2] overflow-hidden">
        <div className="absolute -top-32 -left-24 w-[42vmax] h-[42vmax] rounded-full bg-primary/20 blur-3xl animate-float" />
        <div
          className="absolute -bottom-32 -right-24 w-[38vmax] h-[38vmax] rounded-full bg-accent/20 blur-3xl animate-float"
          style={{ animationDelay: '-3s' }}
        />
      </div>

      {/* Background living wordmark (decorative) */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-0 pointer-events-none select-none overflow-hidden mask-fade-x"
      >
        <div className="flex gap-12 animate-marquee whitespace-nowrap will-change-transform">
          {[...WORDS, ...WORDS, ...WORDS].map((w, i) => (
            <span
              key={i}
              className="font-display font-extrabold tracking-tighter text-[18vw] sm:text-[14vw] lg:text-[11vw] leading-none text-primary/[0.05]"
            >
              {w}
              <span className="text-primary/[0.08] ml-12">·</span>
            </span>
          ))}
        </div>
      </div>

      {/* Top bar */}
      <nav className="relative z-10 flex items-center justify-between px-5 sm:px-10 py-5 sm:py-6 max-w-7xl mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: easeOut }}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-card/60 backdrop-blur border border-border/60 text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-muted-foreground"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse-soft" />
          Gratis · Anoniem · ±5 min
        </motion.div>
        <MagneticButton strength={0.15} radius={80}>
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: easeOut }}
            className="relative w-10 h-10 rounded-full gradient-primary glow-sm flex items-center justify-center"
            aria-label="AI Vaardigheidsscan"
          >
            <span className="absolute inset-0 rounded-full bg-primary/40 blur-md animate-pulse-soft" />
            <span className="relative w-2 h-2 rounded-full bg-primary-foreground" />
          </motion.div>
        </MagneticButton>
      </nav>

      {/* Hero */}
      <main className="relative z-10 flex-1 max-w-6xl mx-auto px-5 sm:px-8 w-full flex flex-col items-center justify-center text-center pb-10">
        <TiltCard max={5} className="w-full">
          <h1
            className="font-display font-extrabold leading-[0.95] tracking-tight text-foreground mb-6"
            style={{ fontSize: 'clamp(2.4rem, 9.2vw, 7.5rem)' }}
          >
            <span className="block">
              <Reveal text={LINE_1} delay={0.1} />
            </span>
            <span className="block">
              <Reveal text={LINE_2.replace('.', '')} delay={0.45} />
              <motion.span
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8, delay: 1.2, ease: easeOut }}
                className="inline-block w-[0.45em] h-[0.45em] rounded-full bg-primary align-baseline ml-1 glow-md animate-pulse-soft"
                style={{ transform: 'translateY(0.02em)' }}
              />
            </span>
          </h1>
        </TiltCard>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.1, ease: easeOut }}
          className="text-base sm:text-lg text-muted-foreground mb-9 max-w-xl"
        >
          Ontdek in vijf minuten hoe je ervoor staat. Eerlijk, persoonlijk, zonder oordeel.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.25, ease: easeOut }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto justify-center"
        >
          <MagneticButton strength={0.12} radius={120}>
            <button
              onClick={onStart}
              className="relative overflow-hidden gradient-primary text-primary-foreground text-base px-8 h-14 rounded-xl glow-md transition-transform duration-300 hover:scale-[1.02] group inline-flex items-center justify-center font-medium"
            >
              <span className="relative z-10 inline-flex items-center">
                Start de scan
                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                style={{ animation: 'sheen 3.5s ease-in-out infinite' }}
              />
            </button>
          </MagneticButton>
          <MagneticButton strength={0.1} radius={120}>
            <button
              onClick={() => setHowOpen(true)}
              className="text-base px-6 h-14 rounded-xl text-foreground hover:bg-secondary/60 transition-colors inline-flex items-center justify-center font-medium"
            >
              Hoe werkt het?
            </button>
          </MagneticButton>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 1.5 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
        >
          {[
            { icon: Shield, label: '100% anoniem' },
            { icon: Clock, label: '±5 minuten' },
            { icon: Check, label: 'Geen account' },
          ].map(({ icon: Icon, label }, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <Icon className="w-3.5 h-3.5 text-primary" />
              <span>{label}</span>
            </div>
          ))}
        </motion.div>
      </main>

      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, delay: 1.7 }}
        className="relative z-10 text-center pb-4 text-[11px] text-muted-foreground"
      >
        © 2026 AI Vaardigheidsscan · Jimmy & Stijn
      </motion.footer>

      <HowItWorksDialog open={howOpen} onOpenChange={setHowOpen} />
    </div>
  );
}
