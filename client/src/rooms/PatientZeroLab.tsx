import { useInvestigationScoring } from '../hooks/useInvestigationScoring';
import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './PatientZeroLab.css';

type Phase = 'bunker' | 'footage' | 'evidence' | 'contain' | 'done';

const clips = [
  '/assets/patient-zero/patient-zero-01.mp4',
  '/assets/patient-zero/patient-zero-02.mp4',
  '/assets/patient-zero/patient-zero-03.mp4'
];

const clipNames = [
  'DEVICE DISCOVERY',
  'SYSTEM ANOMALY',
  'FORENSIC AFTERMATH'
];

const evidence = [
  {
    id: 'usb',
    name: 'UNKNOWN USB',
    code: 'EVIDENCE // 01',
    detail: 'Unregistered removable device observed at Workstation 07.'
  },
  {
    id: 'alert',
    name: 'SYSTEM ALERT',
    code: 'EVIDENCE // 02',
    detail: 'Unexpected security activity recorded after the device appeared.'
  },
  {
    id: 'light',
    name: 'LIGHT FLICKER',
    code: 'EVIDENCE // 03',
    detail: 'A corridor light briefly flickered during the recording.'
  }
];

export function PatientZeroLab({ onComplete, sessionId }: {
  onComplete: () => void;
  sessionId: string;
}) {
  const scoring = useInvestigationScoring(sessionId, 'deception-patient');
  const [phase, setPhase] = useState<Phase>('bunker');
  const [immersive, setImmersive] = useState(true);
  const [clip, setClip] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const completedRef = useRef(false);
  const playerRef = useRef<HTMLVideoElement>(null);

  const openTerminal = () => {
    setFeedback('');
    setPhase('footage');
  };

  const nextClip = () => {
    setFeedback('');
    setVideoError(false);
    if (clip < 2) {
      setClip(value => value + 1);
      setPlaying(false);
    } else {
      setPhase('evidence');
    }
  };

  const verifyEvidence = () => {
    if (
      selected.length === 2 &&
      selected.includes('usb') &&
      selected.includes('alert')
    ) {
      setFeedback('');
      setPhase('contain');
    } else {
      setFeedback('CORRELATION FAILED // Focus on the device and the recorded security anomaly.');
    }
  };


  const decide = async (choice: string) => {
    if (completedRef.current || scoring.busy) return;

    try {
      const correct = await scoring.verify(
        [...selected].sort().concat(choice),
        selected.length === 2 &&
        selected.includes('usb') &&
        selected.includes('alert') &&
        choice === 'isolate'
      );

      if (!correct) {
        setFeedback('RESPONSE REJECTED // Preserve evidence and reconsider your decision.');
        return;
      }

      completedRef.current = true;
      setFeedback('');
      setPhase('done');
      onComplete();
    } catch {
      setFeedback('CONNECTION ERROR // Retry containment.');
    }
  };

  return immersive ? createPortal(
    <section className="hz-world hz-fullscreen">
      <button
        type="button"
        className="hz-exit-scene"
        onClick={() => setImmersive(false)}
        aria-label="Exit immersive Patient Zero scene"
      >
        ✕ EXIT SCENE
      </button>
      <video
        className="hz-background"
        src="/assets/patient-zero/bunker-background.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
      />

      <div className="hz-vignette" aria-hidden="true" />

      <div className="hz-topbar">
        <span>BLACKSITE / CHAMBER 03</span>
        <span className="hz-red">● INCIDENT 07</span>
      </div>

      {phase === 'bunker' && (
        <div className="hz-explore">
          <div className="hz-intro">
            <span className="hz-eyebrow">UNAUTHORIZED DEVICE DETECTED</span>
            <h2>PATIENT <span>ZERO</span></h2>
            <p>
              Workstation 07 recorded an unexplained anomaly.
              Find the terminal. Examine the evidence.
            </p>
          </div>

          <button
            className="hz-hotspot"
            type="button"
            onClick={openTerminal}
            aria-label="Investigate Workstation 07"
          >
            <span className="hz-target">+</span>
            <span className="hz-hotspot-label">
              <strong>WORKSTATION 07</strong>
              <small>CLICK TO INVESTIGATE</small>
            </span>
          </button>

          <div className="hz-bottomline">
            <span>02:17 AM / SECURITY BREACH</span>
            <span>FIND THE COMPROMISED TERMINAL</span>
          </div>
        </div>
      )}

      {phase !== 'bunker' && (
        <div className="hz-overlay">
          <div className="hz-terminal" role="region" aria-label="Patient Zero investigation terminal">
            <header className="hz-terminal-head">
              <div>
                <span>BLACKSITE // CASE PZ-07</span>
                <h3>
                  {phase === 'footage' && 'RECOVERED FOOTAGE'}
                  {phase === 'evidence' && 'EVIDENCE CORRELATION'}
                  {phase === 'contain' && 'EMERGENCY PROTOCOL'}
                  {phase === 'done' && 'INCIDENT CONTAINED'}
                </h3>
              </div>
              {phase !== 'done' && (
                <button
                  type="button"
                  className="hz-close"
                  onClick={() => {
                    setPhase('bunker');
                    setFeedback('');
                  }}
                  aria-label="Close investigation terminal"
                >
                  ✕
                </button>
              )}
            </header>

            <div className="hz-progress">
              <span className={phase === 'footage' ? 'active' : ''}>01 FOOTAGE</span>
              <span className={phase === 'evidence' ? 'active' : ''}>02 EVIDENCE</span>
              <span className={phase === 'contain' ? 'active' : ''}>03 CONTAIN</span>
            </div>

            {phase === 'footage' && (
              <div className="hz-film">
                <div className="hz-film-frame">
                  <video
                    key={clip}
                    ref={playerRef}
                    src={clips[clip]}
                    autoPlay
                    muted={muted}
                    playsInline
                    preload="metadata"
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}
                    onEnded={nextClip}
                    onError={() => {
                      setVideoError(true);
                      setPlaying(false);
                    }}
                  />
                  <div className="hz-rec">
                    <span>● REC / CAM-07</span>
                    <span>02:17:{String(clip * 8).padStart(2, '0')}</span>
                  </div>
                  <span className="hz-film-label">{clipNames[clip]}</span>
                </div>

                <div className="hz-film-controls">
                  <span>ARCHIVE {clip + 1} / 3</span>
                  <div>
                    <button type="button" onClick={() => {
                      const video = playerRef.current;
                      if (!video) return;
                      if (video.paused) {
                        void video.play().catch(() => setPlaying(false));
                      } else {
                        video.pause();
                      }
                    }}>
                      {playing ? 'Ⅱ PAUSE' : '▶ PLAY'}
                    </button>
                    <button type="button" onClick={() => setMuted(value => !value)}>
                      {muted ? 'UNMUTE' : 'MUTE'}
                    </button>
                    <button type="button" className="hz-action" onClick={nextClip}>
                      {clip === 2 ? 'ANALYZE →' : 'NEXT →'}
                    </button>
                  </div>
                </div>

                {videoError && (
                  <p className="hz-alert">
                    Footage unavailable. Check the Patient Zero video files.
                    You can continue using NEXT.
                  </p>
                )}
              </div>
            )}

            {phase === 'evidence' && (
              <div className="hz-case">
                <span className="hz-eyebrow">SELECT TWO RELEVANT RECORDS</span>
                <p>
                  Which two observations justify further investigation?
                  Suspicion alone does not prove the USB caused the anomaly.
                </p>

                <div className="hz-evidence">
                  {evidence.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected.includes(item.id)}
                      className={selected.includes(item.id) ? 'chosen' : ''}
                      onClick={() => {
                        setFeedback('');
                        setSelected(previous =>
                          previous.includes(item.id)
                            ? previous.filter(id => id !== item.id)
                            : previous.length < 2
                              ? [...previous, item.id]
                              : previous
                        );
                      }}
                    >
                      <small>{item.code}</small>
                      <strong>{item.name}</strong>
                      <span>{item.detail}</span>
                      <em>{selected.includes(item.id) ? '◉ MARKED' : '○ INSPECT'}</em>
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="hz-action hz-wide"
                  disabled={selected.length !== 2}
                  onClick={verifyEvidence}
                >
                  VERIFY CORRELATION →
                </button>
              </div>
            )}

            {phase === 'contain' && (
              <div className="hz-case">
                <span className="hz-eyebrow">FINAL DECISION / WORKSTATION 07</span>
                <p>
                  Suspicious activity has been observed. The cause is not yet
                  confirmed. Choose the safest immediate response.
                </p>

                <div className="hz-choices">
                  <button type="button" onClick={() => decide('delete')}>
                    <strong>01 / ERASE THE FILES</strong>
                    <small>Remove all suspicious data immediately.</small>
                  </button>
                  <button type="button" onClick={() => decide('isolate')}>
                    <strong>02 / ISOLATE & PRESERVE</strong>
                    <small>Disconnect the workstation from the network and preserve evidence.</small>
                  </button>
                  <button type="button" onClick={() => decide('ignore')}>
                    <strong>03 / IGNORE THE ALERT</strong>
                    <small>Resume normal operations.</small>
                  </button>
                </div>
              </div>
            )}

            {phase === 'done' && (
              <div className="hz-victory">
                <span>✓ SECURITY RESPONSE VERIFIED</span>
                <h2>PATIENT ZERO<br />CONTAINED</h2>
                <p>Workstation isolated. Evidence preserved.</p>
                <strong>INVESTIGATION 03 CLEARED</strong>
              </div>
            )}

            {feedback && <p className="hz-alert" role="status">{feedback}</p>}
          </div>
        </div>
      )}
    </section>,
    document.body
  ) : (
    <div className="hz-reentry">
      <p>PATIENT ZERO // IMMERSIVE SCENE PAUSED</p>
      <button type="button" onClick={() => setImmersive(true)}>
        RE-ENTER BLACKSITE →
      </button>
    </div>
  );
}
