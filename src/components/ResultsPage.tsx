import { ScanResult, Role } from '@/data/types';
import CapabilityBuddy from '@/components/CapabilityBuddy';
import { Button } from '@/components/ui/button';
import { RotateCcw, Star, TrendingUp, Lightbulb, Share2, FileDown, AlertCircle, ArrowRight, Sparkles, Loader2, Wand2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import SilkBackground from '@/components/SilkBackground';
import { fadeUp, stagger } from '@/lib/motion';
import { toast } from '@/hooks/use-toast';
import { generatePdfReport } from '@/lib/pdfExport';
import { openChatGptWithPlan, buildChatGptPlanPrompt } from '@/lib/chatgptPlan';

interface ResultsPageProps {
  result: ScanResult;
  role: Role;
  onRestart: () => void;
}

const LEVELS = ['Starter', 'Beginner', 'Gemiddeld', 'Gevorderd', 'Expert'];

function categoryLevel(score: number): string {
  if (score >= 80) return 'Expert';
  if (score >= 60) return 'Gevorderd';
  if (score >= 40) return 'Gemiddeld';
  if (score >= 20) return 'Beginner';
  return 'Starter';
}

export default function ResultsPage({ result, role, onRestart }: ResultsPageProps) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    let frame: number;
    const duration = 1600;
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(eased * result.overallScore));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [result.overallScore]);

  const handleShare = async () => {
    const text = `Ik scoor ${result.overallScore}/100 op de AI Vaardigheidsscan (niveau "${result.level.label}"). Test jezelf ook!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'AI Vaardigheidsscan', text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast({ title: 'Gekopieerd', description: 'Je resultaat staat in je klembord.' });
    } catch {
      toast({ title: 'Kopiëren mislukt', description: text });
    }
  };

  const handlePlan = async () => {
    const { opened, prompt } = openChatGptWithPlan(result, role);
    if (!opened) {
      try {
        await navigator.clipboard.writeText(prompt);
        toast({ title: 'Prompt gekopieerd', description: 'Plak hem in ChatGPT om je plan te genereren.' });
      } catch {
        toast({ title: 'Kopiëren mislukt', description: 'Probeer het opnieuw.' });
      }
    }
  };

  const handleDownload = async () => {
    setPdfLoading(true);
    try {
      await generatePdfReport(result, role);
      toast({ title: 'PDF gedownload', description: 'Je rapport is opgeslagen.' });
    } catch (e) {
      toast({ title: 'Download mislukt', description: 'Probeer het opnieuw.' });
    } finally {
      setPdfLoading(false);
    }
  };


  return (
    <div className="relative min-h-screen overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[5] flex items-center justify-center select-none"
      >
        <span
          className="font-display font-black text-foreground/[0.06] whitespace-nowrap"
          style={{ transform: 'rotate(-30deg)', fontSize: 'clamp(3rem, 12vw, 10rem)' }}
        >
          Jimmy &amp; Stijn
        </span>
      </div>

      <SilkBackground intensity="normal" />

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-12 pb-32">
        {/* Hero */}
        <motion.div variants={stagger} initial="hidden" animate="show" className="mb-14">
          <motion.div variants={fadeUp} className="text-xs font-medium text-primary uppercase tracking-wider mb-3">
            Je persoonlijke rapport
          </motion.div>

          <div className="relative rounded-3xl border border-border/60 bg-card/60 backdrop-blur-xl p-6 sm:p-10 lg:p-12 glow-md overflow-visible">
            <div className="grid lg:grid-cols-[1.1fr_1fr] gap-10 lg:gap-14 items-center">
              <div className="min-w-0">
                <motion.h1 variants={fadeUp} className="font-display text-5xl sm:text-6xl font-extrabold leading-[1.05] tracking-tight mb-4 text-foreground">
                  <span className="gradient-text">{animatedScore}</span>
                  <span className="text-muted-foreground text-3xl font-bold"> / 100</span>
                </motion.h1>

                <motion.div variants={fadeUp} className="flex items-center gap-3 mb-4 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full gradient-primary text-primary-foreground font-display font-semibold text-sm glow-sm">
                    <Sparkles className="w-3.5 h-3.5" />
                    {result.level.label}
                  </span>
                  <span className="text-sm text-muted-foreground">{result.level.description}</span>
                </motion.div>

                <motion.p variants={fadeUp} className="font-display text-xl sm:text-2xl text-foreground leading-snug">
                  {result.verdict}
                </motion.p>

                {result.confidenceAdjusted && (
                  <motion.div
                    variants={fadeUp}
                    className="mt-5 flex gap-3 p-4 rounded-xl bg-accent/10 border border-accent/30"
                  >
                    <AlertCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-foreground">
                      <strong className="font-semibold">Confidence-correctie toegepast.</strong>{' '}
                      Je schatte jezelf hoog in, maar bij de praktijkvragen bleef ruimte voor groei. Geen oordeel, juist nuttig om te weten.
                    </div>
                  </motion.div>
                )}
              </div>

              <motion.div
                variants={fadeUp}
                className="flex justify-center items-center py-4 lg:py-0 overflow-visible"
              >
                <CapabilityBuddy
                  size={340}
                  scores={result.categoryScores.map((c) => c.score)}
                  labels={result.categoryScores.map((c) => c.label)}
                  icons={result.categoryScores.map((c) => c.icon)}
                  strongestIndex={Math.max(0, result.categoryScores.findIndex((c) => c.category === result.strongest.category))}
                  weakestIndex={Math.max(0, result.categoryScores.findIndex((c) => c.category === result.weakest.category))}
                  level={result.level.label}
                />
              </motion.div>
            </div>
          </div>
        </motion.div>

        {/* Strongest vs weakest */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          className="grid sm:grid-cols-2 gap-4 mb-12"
        >
          <div className="relative p-6 rounded-2xl bg-card/80 backdrop-blur border border-border overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 gradient-primary" />
            <div className="flex items-center gap-2 mb-3 text-primary">
              <Star className="w-5 h-5" />
              <h4 className="font-display font-semibold text-sm uppercase tracking-wider">Sterkste punt</h4>
            </div>
            <div className="text-3xl mb-2">{result.strongest.icon}</div>
            <div className="font-display text-xl font-bold text-foreground">{result.strongest.label}</div>
            <div className="text-sm text-muted-foreground mt-1 mb-3">{result.strongest.score}/100 · {categoryLevel(result.strongest.score)}</div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${result.strongest.score}%` }} transition={{ duration: 1.2, delay: 0.4 }} className="h-full gradient-primary" />
            </div>
          </div>
          <div className="relative p-6 rounded-2xl bg-card/80 backdrop-blur border border-border overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-1 bg-accent" />
            <div className="flex items-center gap-2 mb-3 text-accent">
              <TrendingUp className="w-5 h-5" />
              <h4 className="font-display font-semibold text-sm uppercase tracking-wider">Meeste groei</h4>
            </div>
            <div className="text-3xl mb-2">{result.weakest.icon}</div>
            <div className="font-display text-xl font-bold text-foreground">{result.weakest.label}</div>
            <div className="text-sm text-muted-foreground mt-1 mb-3">{result.weakest.score}/100 · {categoryLevel(result.weakest.score)}</div>
            <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${result.weakest.score}%` }} transition={{ duration: 1.2, delay: 0.4 }} className="h-full bg-accent" />
            </div>
          </div>
        </motion.div>

        {/* Categorie-uitsplitsing */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <h3 className="font-display text-2xl font-bold mb-6 text-foreground">Scores per competentie</h3>
          <div className="space-y-3">
            {result.categoryScores.map((cat, i) => (
              <CategoryRow key={cat.category} cat={cat} delay={i * 80} />
            ))}
          </div>
        </motion.section>

        {/* Insights */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <h3 className="font-display text-2xl font-bold mb-6 text-foreground">
            <Lightbulb className="inline w-5 h-5 mr-2 text-primary" />
            Inzichten
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.insights.map((ins, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className={`relative p-5 rounded-2xl bg-card/80 backdrop-blur border overflow-hidden ${
                  ins.tone === 'attention'
                    ? 'border-accent/40'
                    : ins.tone === 'positive'
                    ? 'border-primary/40'
                    : 'border-border'
                }`}
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                  ins.tone === 'attention' ? 'bg-accent' : ins.tone === 'positive' ? 'bg-primary' : 'bg-border'
                }`} />
                <div className="font-display font-semibold text-foreground mb-2">{ins.title}</div>
                <p className="text-sm text-muted-foreground leading-relaxed">{ins.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Action plan, timeline */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <h3 className="font-display text-2xl font-bold mb-6 text-foreground">Jouw actieplan</h3>
          <div className="relative space-y-3 pl-2">
            <div className="absolute left-7 top-2 bottom-2 w-px bg-gradient-to-b from-primary/60 via-primary/30 to-transparent" />
            {result.actionPlan.map((a, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -16 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="relative flex gap-4 p-5 rounded-2xl bg-card/80 backdrop-blur border border-border ml-2"
              >
                <div className="flex-shrink-0 -ml-9 w-10 h-10 rounded-full gradient-primary flex items-center justify-center font-display font-bold text-primary-foreground glow-sm">
                  {i + 1}
                </div>
                <div>
                  <div className="font-display font-semibold text-foreground">{a.title}</div>
                  <div className="text-sm text-muted-foreground mt-1">{a.step}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Next step CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="p-7 rounded-2xl gradient-primary text-primary-foreground mb-8 glow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div>
            <h3 className="font-display text-xl font-bold mb-1">Jouw volgende stap</h3>
            <p className="opacity-95">{result.nextStep}</p>
          </div>
          <ArrowRight className="w-6 h-6 flex-shrink-0 hidden sm:block" />
        </motion.div>
      </div>

      {/* Sticky action bar */}
      <div className="fixed bottom-0 inset-x-0 z-20 px-4 pb-4 pointer-events-none">
        <div className="max-w-3xl mx-auto pointer-events-auto rounded-2xl border border-border/60 bg-card/90 backdrop-blur-xl shadow-2xl p-3 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={onRestart} variant="ghost" size="sm">
            <RotateCcw className="w-4 h-4 mr-2" />
            Opnieuw
          </Button>
          <Button onClick={handleShare} variant="ghost" size="sm">
            <Share2 className="w-4 h-4 mr-2" />
            Deel
          </Button>
          <Button
            onClick={handlePlan}
            size="sm"
            variant="outline"
            className="border-primary/40 text-foreground hover:bg-primary/10"
          >
            <Wand2 className="w-4 h-4 mr-2 text-primary" />
            Plan via ChatGPT
          </Button>
          <Button
            onClick={handleDownload}
            disabled={pdfLoading}
            size="sm"
            className="gradient-primary text-primary-foreground border-0 hover:opacity-90"
          >
            {pdfLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileDown className="w-4 h-4 mr-2" />}
            {pdfLoading ? 'PDF wordt gemaakt...' : 'Download PDF'}
          </Button>

        </div>
      </div>
    </div>
  );
}

function CategoryRow({ cat, delay }: { cat: { icon: string; label: string; score: number }; delay: number }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => setWidth(cat.score), 400 + delay);
    return () => clearTimeout(timer);
  }, [cat.score, delay]);

  return (
    <div className="p-4 rounded-xl bg-card/80 backdrop-blur border border-border">
      <div className="flex items-center justify-between mb-3 gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl flex-shrink-0">{cat.icon}</span>
          <span className="text-sm font-medium text-foreground truncate">{cat.label}</span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-xs text-muted-foreground uppercase tracking-wider hidden sm:inline">
            {categoryLevel(cat.score)}
          </span>
          <span className="text-base font-bold text-foreground tabular-nums">{cat.score}</span>
        </div>
      </div>
      {/* Level-segmented bar */}
      <div className="relative">
        <div className="grid grid-cols-5 gap-0.5 h-2 rounded-full overflow-hidden bg-secondary">
          {LEVELS.map((_, i) => (
            <div key={i} className="bg-secondary" />
          ))}
        </div>
        <div
          className="absolute inset-y-0 left-0 rounded-full gradient-primary transition-all duration-[1400ms] ease-out"
          style={{ width: `${width}%` }}
        />
        {/* Marker */}
        <div
          className="absolute -top-1 w-1 h-4 bg-foreground rounded-full transition-all duration-[1400ms] ease-out shadow"
          style={{ left: `calc(${width}% - 2px)` }}
        />
      </div>
      <div className="grid grid-cols-5 mt-1.5 text-[10px] text-muted-foreground/70 uppercase tracking-wider">
        {LEVELS.map((l) => (
          <div key={l} className="text-center first:text-left last:text-right">{l}</div>
        ))}
      </div>
    </div>
  );
}
