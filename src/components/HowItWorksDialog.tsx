import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { motion } from 'framer-motion';
import { UserCheck, MessageSquare, Sparkles, Shield } from 'lucide-react';

interface HowItWorksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const steps = [
  { icon: UserCheck, title: 'Kies je rol', desc: 'Student of docent, de scan past zich aan op jouw context.' },
  { icon: MessageSquare, title: 'Beantwoord de vragen', desc: 'Eerlijk antwoorden geeft het scherpste inzicht. Duurt 3–8 minuten.' },
  { icon: Sparkles, title: 'Ontvang je rapport', desc: 'Direct een persoonlijk dossier met scores, inzichten en actieplan.' },
];

export default function HowItWorksDialog({ open, onOpenChange }: HowItWorksDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Hoe werkt het?</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 mt-2">
          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, duration: 0.4 }}
              className="flex gap-4"
            >
              <div className="flex-shrink-0 w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <s.icon className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <div className="font-display font-semibold text-foreground">{s.title}</div>
                <div className="text-sm text-muted-foreground">{s.desc}</div>
              </div>
            </motion.div>
          ))}
          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-4 border-t border-border">
            <Shield className="w-3.5 h-3.5 text-primary" />
            <span>100% anoniem · draait in je browser · geen account nodig</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
