import { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Question, Role, ScanLength, Answer, CATEGORY_LABELS, CATEGORY_ICONS } from '@/data/types';
import { getQuestionsForScan } from '@/data/scoring';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import SilkBackground from '@/components/SilkBackground';
import RankingQuestion from '@/components/RankingQuestion';

interface AnswerInternal extends Answer {
  optionIndex: number;
}

interface SurveyFlowProps {
  role: Role;
  scanLength: ScanLength;
  initialAnswers?: Answer[];
  initialIndex?: number;
  onProgress?: (currentIndex: number, answers: Answer[]) => void;
  onComplete: (answers: Answer[]) => void;
}

export default function SurveyFlow({
  role,
  scanLength,
  initialAnswers,
  initialIndex,
  onProgress,
  onComplete,
}: SurveyFlowProps) {
  const questions = useMemo(() => getQuestionsForScan(role, scanLength), [role, scanLength]);
  const [currentIndex, setCurrentIndex] = useState(() => Math.min(initialIndex ?? 0, questions.length - 1));
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Map<string, AnswerInternal>>(() => {
    const m = new Map<string, AnswerInternal>();
    initialAnswers?.forEach((a) => {
      m.set(a.questionId, {
        questionId: a.questionId,
        value: a.value as number | number[],
        optionIndex: -1,
      });
    });
    return m;
  });
  const question = questions[currentIndex];
  const currentAnswer = answers.get(question.id);
  const progress = ((currentIndex + 1) / questions.length) * 100;

  const setAnswer = useCallback(
    (value: number, optionIndex: number) => {
      setAnswers((prev) => {
        const next = new Map(prev);
        next.set(question.id, { questionId: question.id, value, optionIndex });
        return next;
      });
    },
    [question.id],
  );

  const setRankingAnswer = useCallback(
    (order: string[]) => {
      setAnswers((prev) => {
        const next = new Map(prev);
        next.set(question.id, {
          questionId: question.id,
          value: order as unknown as number[],
          optionIndex: -1,
        });
        return next;
      });
    },
    [question.id],
  );

  const next = useCallback(() => {
    const flat = Array.from(answers.values()).map(({ questionId, value }) => ({ questionId, value }));
    if (currentIndex < questions.length - 1) {
      setDirection(1);
      setCurrentIndex((i) => i + 1);
      onProgress?.(currentIndex + 1, flat);
    } else {
      onComplete(flat);
    }
  }, [answers, currentIndex, questions.length, onComplete, onProgress]);

  const prev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection(-1);
      setCurrentIndex((i) => i - 1);
    }
  }, [currentIndex]);

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '9') {
        const idx = parseInt(e.key, 10) - 1;
        const opt = question.options[idx];
        if (opt) setAnswer(opt.value, idx);
      } else if (e.key === 'Enter' && currentAnswer) {
        next();
      } else if (e.key === 'ArrowLeft') {
        prev();
      } else if (e.key === 'ArrowRight' && currentAnswer) {
        next();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [question, currentAnswer, next, prev, setAnswer]);

  const prompt = role === 'docent' && question.promptDocent ? question.promptDocent : question.prompt;
  const context = role === 'docent' && question.contextDocent ? question.contextDocent : question.context;

  return (
    <div className="relative min-h-screen flex flex-col px-4 sm:px-6 py-8 overflow-hidden">
      <SilkBackground intensity="calm" />

      <div className="relative z-10 flex flex-col flex-1 w-full max-w-2xl mx-auto">
        {/* Progress */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Vraag {currentIndex + 1} van {questions.length}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
            <motion.div
              className="h-full rounded-full gradient-primary"
              initial={false}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="flex gap-1 mt-3">
            {questions.map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                  i < currentIndex
                    ? 'bg-primary'
                    : i === currentIndex
                    ? 'bg-primary/70 animate-pulse-soft'
                    : 'bg-border'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Question card */}
        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={question.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40, filter: 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, x: direction * -40, filter: 'blur(6px)' }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl p-6 sm:p-8 glow-sm"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-3 uppercase tracking-wider">
                <span className="text-base leading-none">{CATEGORY_ICONS[question.category]}</span>
                {CATEGORY_LABELS[question.category]}
              </div>

              {context && (
                <div className="text-sm text-muted-foreground italic mb-3 border-l-2 border-primary/40 pl-3">
                  {context}
                </div>
              )}

              <h2 className="font-display text-2xl sm:text-[28px] font-bold mb-6 text-foreground leading-snug">
                {prompt}
              </h2>

              {question.type === 'ranking' && question.items ? (
                <RankingQuestion
                  questionId={question.id}
                  items={question.items}
                  value={
                    Array.isArray(currentAnswer?.value)
                      ? (currentAnswer!.value as unknown as string[])
                      : undefined
                  }
                  onChange={setRankingAnswer}
                />
              ) : (
                <motion.div
                  className="space-y-2.5"
                  initial="hidden"
                  animate="show"
                  variants={{
                    hidden: {},
                    show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
                  }}
                >
                  {question.options.map((opt, i) => {
                    const isSelected = currentAnswer?.optionIndex === i;
                    return (
                      <motion.button
                        key={i}
                        variants={{
                          hidden: { opacity: 0, y: 10 },
                          show: { opacity: 1, y: 0 },
                        }}
                        onClick={() => setAnswer(opt.value, i)}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.99 }}
                        className={`relative w-full text-left p-4 rounded-xl border-2 transition-colors duration-200 flex items-start gap-3 ${
                          isSelected
                            ? 'border-primary bg-primary/[0.06] glow-sm'
                            : 'border-border bg-background/60 hover:border-primary/40 hover:bg-background/80'
                        }`}
                      >
                        <span
                          className={`flex-shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                            isSelected ? 'border-primary bg-primary' : 'border-border'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 text-primary-foreground" />}
                        </span>
                        <span className="flex-1">
                          <span
                            className={`block text-base ${
                              isSelected ? 'text-foreground font-medium' : 'text-foreground/85'
                            }`}
                          >
                            {opt.label}
                          </span>
                        </span>

                        <span className="flex-shrink-0 hidden sm:inline-flex text-[10px] text-muted-foreground/70 font-mono mt-1">
                          {i + 1}
                        </span>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-border">
          <Button
            variant="ghost"
            onClick={prev}
            disabled={currentIndex === 0}
            className="text-muted-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Vorige
          </Button>
          <Button
            onClick={next}
            disabled={!currentAnswer}
            className="gradient-primary text-primary-foreground border-0 hover:opacity-90"
          >
            {currentIndex === questions.length - 1 ? 'Bekijk rapport' : 'Volgende'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
        <div className="text-center text-[11px] text-muted-foreground mt-2">
          {question.type === 'ranking' ? (
            <>Tip: sleep de items om ze te ordenen, of gebruik <kbd className="px-1 py-0.5 rounded bg-secondary border border-border">Tab</kbd> + pijltjes.</>
          ) : (
            <>Tip: gebruik <kbd className="px-1 py-0.5 rounded bg-secondary border border-border">1</kbd>, <kbd className="px-1 py-0.5 rounded bg-secondary border border-border">5</kbd> om te kiezen en <kbd className="px-1 py-0.5 rounded bg-secondary border border-border">Enter</kbd> om door te gaan.</>
          )}
        </div>
      </div>
    </div>
  );
}
