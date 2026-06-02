import { useEffect, useState, useCallback } from 'react';
import type { Role, ScanLength, Answer, ScanResult } from '@/data/types';

const KEY = 'ai-scan-progress-v1';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type PersistedStep = 'landing' | 'setup' | 'survey' | 'results';

export interface PersistedState {
  step: PersistedStep;
  role?: Role;
  scanLength?: ScanLength;
  answers?: Answer[];
  currentIndex?: number;
  result?: ScanResult;
  timestamp: number;
}

export function loadState(): PersistedState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed.timestamp || Date.now() - parsed.timestamp > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state: Omit<PersistedState, 'timestamp'>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, timestamp: Date.now() }));
  } catch {
    /* quota or disabled */
  }
}

export function clearState() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* noop */
  }
}

export function useScanPersistence() {
  const [persisted, setPersisted] = useState<PersistedState | null>(null);

  useEffect(() => {
    setPersisted(loadState());
  }, []);

  const save = useCallback((s: Omit<PersistedState, 'timestamp'>) => {
    saveState(s);
  }, []);

  const clear = useCallback(() => {
    clearState();
    setPersisted(null);
  }, []);

  return { persisted, save, clear };
}
