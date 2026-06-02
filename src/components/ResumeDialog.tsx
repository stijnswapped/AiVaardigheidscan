import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Play, RotateCcw } from 'lucide-react';

interface ResumeDialogProps {
  open: boolean;
  step: 'survey' | 'results';
  progressText?: string;
  onResume: () => void;
  onRestart: () => void;
}

export default function ResumeDialog({ open, step, progressText, onResume, onRestart }: ResumeDialogProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Verder waar je bleef?</DialogTitle>
          <DialogDescription>
            {step === 'results'
              ? 'We hebben je laatste rapport bewaard in deze browser.'
              : `Je was bezig met de scan${progressText ? `, ${progressText}` : ''}.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" onClick={onRestart}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Opnieuw beginnen
          </Button>
          <Button onClick={onResume} className="gradient-primary text-primary-foreground border-0">
            <Play className="w-4 h-4 mr-2" />
            Doorgaan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
