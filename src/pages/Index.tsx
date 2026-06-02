import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Role, ScanLength, Answer, ScanResult } from '@/data/types';
import { computeResults } from '@/data/scoring';
import LandingPage from '@/components/LandingPage';
import SetupScreen from '@/components/SetupScreen';
import SurveyFlow from '@/components/SurveyFlow';
import ResultsPage from '@/components/ResultsPage';
import ResumeDialog from '@/components/ResumeDialog';
import { pageVariants } from '@/lib/motion';
import { loadState, saveState, clearState, PersistedState } from '@/hooks/useScanPersistence';

type AppStep = 'landing' | 'setup' | 'survey' | 'results';

const Index = () => {
  const [step, setStep] = useState<AppStep>('landing');
  const [role, setRole] = useState<Role>('student');
  const [scanLength, setScanLength] = useState<ScanLength>('quick');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [resumeState, setResumeState] = useState<PersistedState | null>(null);
  const [resumeAnswers, setResumeAnswers] = useState<Answer[] | undefined>(undefined);
  const [resumeIndex, setResumeIndex] = useState<number | undefined>(undefined);

  // Detect resumable session on mount
  useEffect(() => {
    const s = loadState();
    if (s && (s.step === 'survey' || s.step === 'results')) {
      setResumeState(s);
    }
  }, []);

  const handleStartSetup = useCallback(() => {
    setStep('setup');
  }, []);

  const handleStartSurvey = useCallback((r: Role, sl: ScanLength) => {
    setRole(r);
    setScanLength(sl);
    setResumeAnswers(undefined);
    setResumeIndex(undefined);
    setStep('survey');
    saveState({ step: 'survey', role: r, scanLength: sl, answers: [], currentIndex: 0 });
  }, []);

  const handleProgress = useCallback(
    (currentIndex: number, answers: Answer[]) => {
      saveState({ step: 'survey', role, scanLength, answers, currentIndex });
    },
    [role, scanLength],
  );

  const handleComplete = useCallback(
    (answers: Answer[]) => {
      const res = computeResults(role, scanLength, answers);
      setResult(res);
      setStep('results');
      saveState({ step: 'results', role, scanLength, answers, result: res });
    },
    [role, scanLength],
  );

  const handleRestart = useCallback(() => {
    clearState();
    setStep('landing');
    setResult(null);
    setResumeState(null);
    setResumeAnswers(undefined);
    setResumeIndex(undefined);
  }, []);

  const handleResume = useCallback(() => {
    if (!resumeState) return;
    if (resumeState.role) setRole(resumeState.role);
    if (resumeState.scanLength) setScanLength(resumeState.scanLength);
    if (resumeState.step === 'results' && resumeState.result) {
      setResult(resumeState.result);
      setStep('results');
    } else {
      setResumeAnswers(resumeState.answers);
      setResumeIndex(resumeState.currentIndex);
      setStep('survey');
    }
    setResumeState(null);
  }, [resumeState]);

  const handleResumeDecline = useCallback(() => {
    clearState();
    setResumeState(null);
  }, []);

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          variants={pageVariants}
          initial="initial"
          animate="enter"
          exit="exit"
        >
          {step === 'landing' && <LandingPage onStart={handleStartSetup} />}
          {step === 'setup' && <SetupScreen onStart={handleStartSurvey} />}
          {step === 'survey' && (
            <SurveyFlow
              role={role}
              scanLength={scanLength}
              initialAnswers={resumeAnswers}
              initialIndex={resumeIndex}
              onProgress={handleProgress}
              onComplete={handleComplete}
            />
          )}
          {step === 'results' && result && (
            <ResultsPage result={result} role={role} onRestart={handleRestart} />
          )}
        </motion.div>
      </AnimatePresence>

      <ResumeDialog
        open={!!resumeState && step === 'landing'}
        step={resumeState?.step === 'results' ? 'results' : 'survey'}
        progressText={
          resumeState?.step === 'survey' && resumeState.currentIndex !== undefined
            ? `vraag ${resumeState.currentIndex + 1}`
            : undefined
        }
        onResume={handleResume}
        onRestart={handleResumeDecline}
      />
    </>
  );
};

export default Index;
