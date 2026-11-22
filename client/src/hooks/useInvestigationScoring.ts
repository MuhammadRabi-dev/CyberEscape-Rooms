import { useRef, useState } from 'react';
import {
  isArenaSession,
  submitArenaPuzzle,
  requestArenaHint
} from '../services/arenaApi';

export function useInvestigationScoring(
  sessionId: string,
  puzzleId: string
) {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);

  async function verify(
    answers: string[],
    localCorrect: boolean
  ): Promise<boolean> {
    if (lock.current) return false;

    lock.current = true;
    setBusy(true);

    try {
      if (!isArenaSession(sessionId)) {
        return localCorrect;
      }

      const result = await submitArenaPuzzle(
        sessionId,
        puzzleId,
        answers
      );

      return result.correct === true;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function revealHint(
    current: number
  ): Promise<number> {
    if (lock.current || current >= 3) return current;

    lock.current = true;
    setBusy(true);

    try {
      if (!isArenaSession(sessionId)) {
        return Math.min(3, current + 1);
      }

      const result = await requestArenaHint(
        sessionId,
        puzzleId
      );

      return result.record.hints;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return { verify, revealHint, busy };
}
