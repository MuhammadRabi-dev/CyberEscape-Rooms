import { useEffect, useRef, useState, type ReactNode } from 'react';
import './DeceptionCinema.css';

type Props = {
  solvedCount: number;
  totalChallenges?: number;
  onEscape: () => void | Promise<void>;
  children?: ReactNode;
};

export function DeceptionCinema({ solvedCount, totalChallenges = 5, onEscape, children }: Props) {
  const [phase, setPhase] = useState<'explore' | 'ready' | 'finale' | 'escaped'>(
    solvedCount >= totalChallenges ? 'ready' : 'explore'
  );
  const finaleRef = useRef<HTMLVideoElement>(null);
  const callbackRef = useRef(onEscape);
  const completedRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => { callbackRef.current = onEscape; }, [onEscape]);
  useEffect(() => {
    if (phase === 'explore' && solvedCount >= totalChallenges) setPhase('ready');
    if (phase === 'ready' && solvedCount < totalChallenges) setPhase('explore');
  }, [solvedCount, totalChallenges, phase]);

  useEffect(() => {
    if (phase !== 'finale') return;
    const video = finaleRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => {
      // Browser blocked playback; provide an explicit retry button.
    });
  }, [phase]);

  const finish = async () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setSaving(true);
    setSaveError('');

    try {
      await callbackRef.current();
      setPhase('escaped');
    } catch {
      completedRef.current = false;
      setSaveError(
        'Completion could not be confirmed. Check the server and retry.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="deception-cinema">
      <video className="deception-cinema__video" autoPlay muted loop playsInline preload="metadata" aria-hidden="true">
        <source src="/assets/deception/deception-loop.mp4" type="video/mp4" />
      </video>
      <div className="deception-cinema__shade" aria-hidden="true" />
      <div className="deception-cinema__content">{children}</div>

      {phase === 'ready' && (
        <div className="deception-cinema__escape" role="status">
          <span>ALL 5 INVESTIGATIONS VERIFIED</span>
          <button type="button" onClick={() => setPhase('finale')}>INITIATE FINAL ESCAPE</button>
        </div>
      )}

      {(phase === 'finale' || phase === 'escaped') && (
        <div className="deception-cinema__finale" role="dialog" aria-modal="true" aria-label="Deception core escape cinematic">
          <video ref={finaleRef} className="deception-cinema__final-video" muted playsInline preload="auto" onEnded={finish}>
            <source src="/assets/deception/deception-ascension.mp4" type="video/mp4" />
          </video>
          {phase === 'finale' && !saving && !saveError && (
            <button
              className="deception-cinema__fallback"
              type="button"
              onClick={() => { void finaleRef.current?.play(); }}
            >
              PLAY CINEMATIC
            </button>
          )}
          {phase === 'finale' && saving && (
            <div className="deception-cinema__complete" role="status">
              SAVING CHAMBER CLEARANCE...
            </div>
          )}
          {phase === 'finale' && saveError && (
            <div className="deception-cinema__complete" role="alert">
              <p>{saveError}</p>
              <button type="button" onClick={() => { void finish(); }}>
                RETRY COMPLETION
              </button>
            </div>
          )}
          {phase === 'escaped' && <div className="deception-cinema__complete">DECEPTION CORE NEUTRALIZED · ESCAPE AUTHORIZED</div>}
        </div>
      )}
    </div>
  );
}
