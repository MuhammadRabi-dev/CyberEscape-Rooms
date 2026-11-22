import { useEffect, useState } from 'react';
import {
  Timer, Fingerprint, Zap, ShieldCheck
} from 'lucide-react';

import './MissionTelemetry.css';

interface Props {
  username: string;
  mode: string;
  startedAt: string;
  completedAt?: string;
  stoppedAt?: string;
  score: number;
  completedCount: number;
  clockOffsetMs?: number;
}

function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  const pad = (n: number) =>
    String(n).padStart(2, '0');

  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function MissionTelemetry({
  username,
  mode,
  startedAt,
  completedAt,
  stoppedAt,
  score,
  completedCount,
  clockOffsetMs = 0
}: Props) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (completedAt || stoppedAt) return;

    setNow(Date.now());

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => clearInterval(timer);
  }, [completedAt, stoppedAt, startedAt]);

  const start = Date.parse(startedAt);

  const end = completedAt
    ? Date.parse(completedAt)
    : stoppedAt
      ? Date.parse(stoppedAt)
      : now + clockOffsetMs;

  const elapsed = Number.isFinite(end - start)
    ? Math.max(0, end - start)
    : 0;

  return (
    <section
      className="mission-telemetry"
      aria-label="Mission statistics"
    >
      <div className="mt-identity">
        <Fingerprint size={22}/>

        <div>
          <small>
            {mode === 'multiplayer'
              ? 'ARENA OPERATIVE'
              : 'SOLO OPERATIVE'}
          </small>

          <strong>{username}</strong>
        </div>
      </div>

      <div className="mt-timer">
        <Timer size={20}/>

        <div>
          <small>
            {completedAt
              ? 'COMPLETION TIME'
              : stoppedAt ? 'FINAL ELAPSED TIME' : 'ELAPSED TIME'}
          </small>

          <strong>{formatTime(elapsed)}</strong>
        </div>
      </div>

      <div className="mt-score">
        <Zap size={19}/>

        <div>
          <small>MISSION XP</small>
          <strong>{score}</strong>
        </div>
      </div>

      <div className="mt-chambers">
        <ShieldCheck size={20}/>

        <div>
          <small>CHAMBERS</small>
          <strong>{completedCount}/3</strong>
        </div>
      </div>

      <span className={
        'mt-status' +
        (completedAt ? ' mt-finished' : '')
      }>
        {completedAt ? '✓ COMPLETE' : stoppedAt ? 'MISSION ENDED' : '● ACTIVE'}
      </span>

      <div className="mt-progress">
        <div style={{
          width: `${Math.min(100,
            completedCount / 3 * 100)}%`
        }}/>
      </div>
    </section>
  );
}
