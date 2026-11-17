import { useEffect, useState } from 'react';
import { Fingerprint, ShieldCheck, Radio } from 'lucide-react';
import './FacilityAccess.css';

interface Props {
  onComplete: () => void;
}

export function FacilityAccess({ onComplete }: Props) {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const a = window.setTimeout(() => setStage(1), 850);
    const b = window.setTimeout(() => setStage(2), 1650);
    const c = window.setTimeout(onComplete, 2650);

    return () => {
      clearTimeout(a);
      clearTimeout(b);
      clearTimeout(c);
    };
  }, [onComplete]);

  return (
    <div className={`facility-access facility-stage-${stage}`}
      role="status" aria-live="polite">

      <div className="facility-grid" />
      <div className="facility-sweep" />

      <div className="facility-content">
        <div className="facility-kicker">
          <Radio size={14} />
          BLACKSITE // RESTRICTED FACILITY
        </div>

        <div className="facility-scanner">
          <div className="facility-orbit facility-orbit-one" />
          <div className="facility-orbit facility-orbit-two" />
          <div className="facility-scanner-core">
            {stage === 0
              ? <Fingerprint size={70} strokeWidth={1.1} />
              : <ShieldCheck size={70} strokeWidth={1.1} />}
          </div>
          <div className="facility-scanner-line" />
        </div>

        <div className="facility-status-code">
          SECURITY PROTOCOL // 07
        </div>

        <h1>
          {stage === 0 && <>IDENTITY <span>SCAN</span></>}
          {stage === 1 && <>CLEARANCE <span>VERIFIED</span></>}
          {stage === 2 && <>FACILITY <span>UNLOCKED</span></>}
        </h1>

        <p>
          {stage === 0 && 'VERIFYING OPERATOR CREDENTIALS...'}
          {stage === 1 && 'ENCRYPTED ACCESS CHANNEL ESTABLISHED'}
          {stage === 2 && 'INITIALIZING SURVEILLANCE GRID'}
        </p>

        <div className="facility-loading">
          <div className="facility-loading-fill" />
        </div>

        <div className="facility-footer">
          <span>SECTOR 07 // BLACKSITE</span>
          <span>AUTHORIZED CONNECTION</span>
        </div>
      </div>
    </div>
  );
}
