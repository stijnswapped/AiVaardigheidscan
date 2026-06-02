import { Role, ScanLength } from '@/data/types';
import { Button } from '@/components/ui/button';
import { GraduationCap, BookOpen, Zap, ClipboardList, ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SilkBackground from '@/components/SilkBackground';
import { getQuestionsForScan } from '@/data/scoring';

interface SetupScreenProps {
  onStart: (role: Role, scanLength: ScanLength) => void;
}

export default function SetupScreen({ onStart }: SetupScreenProps) {
  const [role, setRole] = useState<Role | null>(null);
  const [scanLength, setScanLength] = useState<ScanLength | null>(null);

  const quickCount = role ? getQuestionsForScan(role, 'quick').length : 8;
  const fullCount = role ? getQuestionsForScan(role, 'full').length : 24;

  return (
    <div className="relative min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden">
      <SilkBackground intensity="calm" />
      <div className="relative z-10 w-full max-w-xl space-y-10">
        {/* Role selection */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="text-xs font-medium text-primary uppercase tracking-wider mb-2">Stap 1 van 2</div>
          <h2 className="font-display text-3xl font-bold mb-2 text-foreground">Wat is je rol?</h2>
          <p className="text-muted-foreground mb-6">De scan past zich aan op basis van je antwoord.</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { value: 'student' as Role, label: 'Student', icon: GraduationCap, desc: 'Ik studeer of leer' },
              { value: 'docent' as Role, label: 'Docent', icon: BookOpen, desc: 'Ik geef les' },
            ].map((opt, i) => (
              <motion.button
                key={opt.value}
                onClick={() => setRole(opt.value)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.4 }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                className={`p-6 rounded-2xl border-2 text-left transition-colors duration-200 ${
                  role === opt.value
                    ? 'border-primary bg-primary/5 glow-sm'
                    : 'border-border bg-card/80 backdrop-blur hover:border-primary/40'
                }`}
              >
                <opt.icon
                  className={`w-8 h-8 mb-3 transition-colors ${role === opt.value ? 'text-primary' : 'text-muted-foreground'}`}
                />
                <div className="font-display font-semibold text-foreground">{opt.label}</div>
                <div className="text-sm text-muted-foreground mt-1">{opt.desc}</div>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* Scan length */}
        <AnimatePresence>
          {role && (
            <motion.div
              key="scan-length"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.5 }}
            >
              <div className="text-xs font-medium text-primary uppercase tracking-wider mb-2">Stap 2 van 2</div>
              <h2 className="font-display text-3xl font-bold mb-2 text-foreground">Hoe uitgebreid?</h2>
              <p className="text-muted-foreground mb-6">Kies de lengte van je scan.</p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { value: 'quick' as ScanLength, label: 'Quick scan', icon: Zap, count: quickCount, time: '±3 min' },
                  { value: 'full' as ScanLength, label: 'Volledige scan', icon: ClipboardList, count: fullCount, time: '±8 min' },
                ].map((opt, i) => (
                  <motion.button
                    key={opt.value}
                    onClick={() => setScanLength(opt.value)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.4 }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className={`p-6 rounded-2xl border-2 text-left transition-colors duration-200 ${
                      scanLength === opt.value
                        ? 'border-primary bg-primary/5 glow-sm'
                        : 'border-border bg-card/80 backdrop-blur hover:border-primary/40'
                    }`}
                  >
                    <opt.icon
                      className={`w-8 h-8 mb-3 transition-colors ${scanLength === opt.value ? 'text-primary' : 'text-muted-foreground'}`}
                    />
                    <div className="font-display font-semibold text-foreground">{opt.label}</div>
                    <div className="text-sm text-muted-foreground mt-1">{opt.count} vragen · {opt.time}</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Start button */}
        <AnimatePresence>
          {role && scanLength && (
            <motion.div
              key="start"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className="text-center"
            >
              <Button
                onClick={() => onStart(role, scanLength)}
                size="lg"
                className="gradient-primary text-primary-foreground border-0 hover:opacity-90 text-lg px-10 py-6 rounded-xl glow-md transition-all duration-300 hover:scale-[1.03]"
              >
                Start de scan
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
