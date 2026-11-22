import React from 'react';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import './RecoverySequence.css';

interface RecoverySequenceProps {
  roomId: string;
  arenaMode?: boolean;
  completedCount: number;
  onContinue: () => void;
}

const roomNames: Record<string, string> = {
  'x-ray': 'DIGITAL FOOTPRINT X-RAY',
  'code-breaker': 'CIPHER VAULT',
  'spot-the-scam': 'DECEPTION PROTOCOL',
};

export const RecoverySequence: React.FC<RecoverySequenceProps> = ({
  roomId,
  arenaMode = false,
  completedCount,
  onContinue,
}) => {
  const previousIntegrity = [17, 17, 44, 72][Math.min(completedCount, 3)];
  const currentIntegrity = [17, 44, 72, 100][Math.min(completedCount, 3)];
  const finalRecovery = completedCount === 3;

  return (
    <div className={`recovery-overlay recovery-${roomId}${finalRecovery ? " recovery-final" : ""}`} role="dialog" aria-modal="true" aria-labelledby="recovery-title">
      <div className="recovery-backdrop" />

      <div className="recovery-content">
        <div className="recovery-eyebrow">
          BLACKSITE // RECOVERY PROTOCOL
        </div>

        <div className="recovery-emblem">
          <div className="recovery-ring ring-outer" />
          <div className="recovery-ring ring-inner" />
          <ShieldCheck size={42} strokeWidth={1.5} />
        </div>

        <div className="recovery-status">
          SIGNAL RESTORED // CHAMBER {String(completedCount).padStart(2, '0')}
        </div>

        <h2 id="recovery-title">
          {finalRecovery ? 'FACILITY SECURED' : 'CHAMBER RECOVERED'}
        </h2>

        <p className="recovery-room-name">
          {roomNames[roomId] || 'MISSION COMPLETE'}
        </p>

        <div className="recovery-confirmation">
          <span>{arenaMode ? '✓ SERVER VERIFIED' : '✓ CHAMBER CLEARED'}</span>
          <span>{finalRecovery ? '+150 XP' : '+50 XP'}</span>
          <span>{completedCount}/3 RECOVERED</span>
        </div>

        <div className="recovery-integrity">
          <span>{previousIntegrity}%</span>
          <ArrowRight size={24} />
          <strong>{currentIntegrity}%</strong>
        </div>

        <div className="recovery-progress-track">
          <div
            className="recovery-progress-fill"
            style={{ width: `${currentIntegrity}%` }}
          />
        </div>

        <div className="recovery-footer">
          <span>CORE INTEGRITY RESTORED</span>
          <span>{finalRecovery
          ? '+50 CHAMBER / +100 MISSION BONUS'
          : '+50 BONUS POINTS'}</span>
        </div>

        <button
          type="button"
          className="recovery-continue"
          onClick={onContinue}
          autoFocus
        >
          {finalRecovery ? 'VIEW FINAL DEBRIEF' : 'CONTINUE OPERATION'}
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
};
