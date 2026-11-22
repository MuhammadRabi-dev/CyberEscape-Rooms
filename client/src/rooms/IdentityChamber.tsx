import { useInvestigationScoring } from '../hooks/useInvestigationScoring';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import './IdentityChamber.css';

type Finding = 'trusted' | 'warning' | 'uncertain';
type Decision = 'approve' | 'deny' | 'hold';

const SIGNALS: {
  id: string;
  label: string;
  detail: string;
  correct: Finding;
  lesson: string;
}[] = [
  {
    id: 'face',
    label: 'FACIAL RECOGNITION',
    detail: 'Visual resemblance: 98.4%. Source video authenticity not established.',
    correct: 'uncertain',
    lesson: 'A familiar face is not independent proof of identity.'
  },
  {
    id: 'voice',
    label: 'VOICE SIMILARITY',
    detail: 'Voice pattern resembles the executive. Replay and synthesis checks are unavailable.',
    correct: 'uncertain',
    lesson: 'Voice similarity can support an investigation but cannot authenticate a caller alone.'
  },
  {
    id: 'endpoint',
    label: 'NETWORK ENDPOINT',
    detail: 'Incoming call originated from an unrecognized external address.',
    correct: 'warning',
    lesson: 'An unknown external endpoint contradicts the expected internal communication route.'
  },
  {
    id: 'request',
    label: 'ACCESS REQUEST',
    detail: 'Caller demands immediate bypass of the two-person approval policy.',
    correct: 'warning',
    lesson: 'Pressure to bypass established controls is a strong social-engineering indicator.'
  },
  {
    id: 'badge',
    label: 'EMPLOYEE DIRECTORY',
    detail: 'Executive exists in the directory, but status is marked unavailable.',
    correct: 'uncertain',
    lesson: 'A real employee record does not prove who is on this call.'
  }
];

const QUESTIONS = [
  {
    title: 'Ask for the incident reference',
    response: 'CALLER: "This is classified. You can log it after giving me access."',
    lesson: 'Refusing an auditable incident reference increases concern, but is not identity proof.'
  },
  {
    title: 'Ask why normal approval cannot be used',
    response: 'CALLER: "There is no time. Override the second approver immediately."',
    lesson: 'Emergency pressure does not cancel authorization policy.'
  },
  {
    title: 'Ask for an approved callback',
    response: 'CALLER: "Do not call my registered number. Use this temporary number instead."',
    lesson: 'Never let an unverified caller choose the channel used to verify themselves.'
  }
];

export function IdentityChamber({ onComplete, onBack, sessionId }: {
  onComplete: () => void;
  onBack: () => void;
  sessionId: string;
}) {
  const scoring = useInvestigationScoring(sessionId, 'deception-identity');
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [activeZone, setActiveZone] = useState(0);
  const [connected, setConnected] = useState(false);
  const [questions, setQuestions] = useState<number[]>([]);
  const [activeReply, setActiveReply] = useState<number | null>(null);
  const [signals, setSignals] = useState<Record<string, Finding>>({});
  const [directory, setDirectory] = useState(false);
  const [callback, setCallback] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [feedback, setFeedback] = useState('');
  const [hint, setHint] = useState(0);
  const [finished, setFinished] = useState(false);

  const allSignals = SIGNALS.every(item => signals[item.id]);
  const completeQuestions = questions.length === QUESTIONS.length;
  const phase = !connected ? 0
    : !completeQuestions ? 1
    : !allSignals ? 2
    : !callback ? 3
    : 4;

  const objectives = [
    'Answer the incoming emergency transmission.',
    'Question the caller using all three investigative prompts.',
    'Evaluate every signal: warning, trusted, or uncertain.',
    'Use the official directory and an independent registered callback.',
    'Choose the safest access-control decision.'
  ];

  const ask = (index: number) => {
    setQuestions(previous => previous.includes(index) ? previous : [...previous, index]);
    setActiveReply(index);
    setFeedback('');
  };

  const verify = () => {
    if (!directory) {
      setFeedback('VERIFICATION BLOCKED // Open the official directory before initiating a callback.');
      return;
    }
    setCallback(true);
    setFeedback('TRUSTED CALLBACK // Registered contact confirms no emergency access request was authorized. The incoming caller remains unverified.');
  };


  const submit = async () => {
    if (finished || scoring.busy) return;

    if (!completeQuestions || !allSignals || !callback) {
      setFeedback('INVESTIGATION INCOMPLETE // Finish all verification stages.');
      return;
    }

    try {
      const correct = await scoring.verify(
        [...SIGNALS.map(item => signals[item.id] || ''), decision || ''],
        SIGNALS.every(item => signals[item.id] === item.correct) &&
        decision === 'deny'
      );

      if (!correct) {
        setFeedback('SIGNAL REVIEW // Reconsider classifications and access decision.');
        return;
      }

      setFinished(true);
      setFeedback('IMPERSONATION CONTAINED // VERIFY fragment recovered.');
      onComplete();
    } catch {
      setFeedback('CONNECTION ERROR // Retry verification.');
    }
  };

  return createPortal(
    <div className="ix-world-scene">
      <video
        className="ix-world-video"
        src="/assets/identity-chamber/identity-room.mp4"
        autoPlay muted loop playsInline preload="metadata"
        aria-hidden="true"
      />
      <div className="ix-world-vignette" aria-hidden="true" />

      <header className="ix-world-header">
        <div>
          <small>BLACKSITE / INVESTIGATION 04</small>
          <h2>IDENTITY.EXE</h2>
          <span>THE PHANTOM DIRECTOR</span>
        </div>
        <button type="button" onClick={onBack}>
          ← BACK TO CHAMBER
        </button>
      </header>

      <div className="ix-world-prompt">
        {finished
          ? 'IDENTITY VERIFIED // INTRUSION CONTAINED'
          : 'AN UNKNOWN DIRECTOR IS REQUESTING VAULT ACCESS'}
      </div>

      <button type="button"
        className="ix-world-hotspot ix-zone-center"
        onClick={() => { setActiveZone(0); setConsoleOpen(true); }}
        aria-label="Inspect incoming transmission">
        <span>＋</span>
        <small>PHANTOM TRANSMISSION</small>
      </button>

      <button type="button"
        className="ix-world-hotspot ix-zone-left"
        onClick={() => { setActiveZone(1); setConsoleOpen(true); }}
        aria-label="Inspect intelligence workstation">
        <span>＋</span>
        <small>INTELLIGENCE WORKSTATION</small>
      </button>

      <button type="button"
        className="ix-world-hotspot ix-zone-right"
        onClick={() => { setActiveZone(2); setConsoleOpen(true); }}
        aria-label="Inspect security vault">
        <span>＋</span>
        <small>SECURITY VAULT</small>
      </button>

      <footer className="ix-world-footer">
        <span>{connected ? '● TRANSMISSION ACTIVE' : '● INCOMING CALL'}</span>
        <span>QUESTIONS {questions.length}/3</span>
        <span>SIGNALS {Object.keys(signals).length}/5</span>
        <span>{finished ? '✓ CONTAINED' : 'ACCESS UNVERIFIED'}</span>
      </footer>

      {consoleOpen && (
        <div className="ix-world-overlay" role="dialog"
          aria-modal="true" aria-label="Identity investigation console">
          <div className="ix-world-console">
            <div className="ix-world-console-header">
              <span>
                {['PHANTOM TRANSMISSION',
                  'INTELLIGENCE WORKSTATION',
                  'SECURITY VAULT'][activeZone]}
              </span>
              <button type="button" onClick={() => setConsoleOpen(false)}>
                ✕ RETURN TO ROOM
              </button>
            </div>
            <section className="ix-shell">
      <header className="ix-topbar">
        <span>BLACKSITE / SECURE COMMUNICATIONS</span>
        <span className={connected ? 'ix-live' : 'ix-alert'}>
          {finished ? 'INCIDENT CONTAINED' : connected ? '● LIVE TRANSMISSION' : '● INCOMING PRIORITY CALL'}
        </span>
      </header>

      <div className="ix-stage">
        <div className="ix-video">
          <div className="ix-scanlines" />
          <div className="ix-signal">CH-04 / ENCRYPTED FEED / SOURCE UNVERIFIED</div>
          <div className={'ix-avatar ' + (connected ? 'ix-connected' : '')}>
            <div className="ix-avatar-head" />
            <div className="ix-avatar-shoulders" />
            <div className="ix-avatar-glitch" />
          </div>
          <div className="ix-video-bottom">
            <strong>{connected ? 'DIRECTOR // CLAIMED IDENTITY' : 'UNKNOWN CALLER'}</strong>
            <span>{connected ? 'FACE MATCH ≠ AUTHENTICATION' : 'TRANSMISSION PENDING'}</span>
          </div>
        </div>

        <aside className="ix-side">
          <span className="ix-eyebrow">EMERGENCY ACCESS REQUEST</span>
          <h2>IDENTITY.EXE</h2>
          <p>
            A caller resembling a senior executive requests immediate access
            to the backup vault. Your decision controls the security gate.
          </p>

          <div className="ix-wave" aria-label="Simulated audio waveform">
            {Array.from({ length: 25 }, (_, index) => (
              <i key={index} style={{ height: `${14 + ((index * 17) % 37)}px` }} />
            ))}
          </div>

          <div className="ix-objective">
            <strong>OBJECTIVE {phase + 1}/5</strong>
            <p>{finished ? 'Identity incident resolved. Return to chamber.' : objectives[phase]}</p>
          </div>

          {!connected && (
            <button className="ix-main-button" onClick={() => setConnected(true)}>
              ACCEPT SECURE TRANSMISSION
            </button>
          )}

          {connected && (
            <div className="ix-transcript">
              <small>LIVE TRANSCRIPT</small>
              <p>
                “This is the director. The backup vault is compromised.
                Give me emergency access now. Skip the second approval.”
              </p>
            </div>
          )}
        </aside>
      </div>

      {connected && (
        <>
          <section className="ix-panel">
            <div className="ix-panel-title">
              <h3>01 / INTERROGATION CONSOLE</h3>
              <span>{questions.length}/3 QUESTIONS ASKED</span>
            </div>
            <p>Select questions to investigate the caller's claims.</p>
            <div className="ix-question-grid">
              {QUESTIONS.map((question, index) => (
                <button
                  key={index}
                  className={questions.includes(index) ? 'ix-visited' : ''}
                  onClick={() => ask(index)}
                >
                  <span>0{index + 1}</span>
                  {question.title}
                </button>
              ))}
            </div>
            {activeReply !== null && (
              <div className="ix-reply">
                <strong>CALLER RESPONSE</strong>
                <p>{QUESTIONS[activeReply].response}</p>
                <small>{QUESTIONS[activeReply].lesson}</small>
              </div>
            )}
          </section>

          {completeQuestions && (
            <section className="ix-panel">
              <div className="ix-panel-title">
                <h3>02 / SIGNAL INTELLIGENCE</h3>
                <span>{Object.keys(signals).length}/5 ANALYZED</span>
              </div>
              <p>Classify each observation. An uncertain signal is not automatically suspicious.</p>
              <div className="ix-signals">
                {SIGNALS.map(item => (
                  <div className="ix-signal-row" key={item.id}>
                    <strong>{item.label}</strong>
                    <p>{item.detail}</p>
                    <div className="ix-buttons">
                      {(['trusted', 'warning', 'uncertain'] as Finding[]).map(value => (
                        <button
                          key={value}
                          disabled={finished}
                          className={signals[item.id] === value ? 'ix-selected' : ''}
                          onClick={() => {
                            setSignals(previous => ({ ...previous, [item.id]: value }));
                            setFeedback('');
                          }}
                        >
                          {value.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {allSignals && (
            <section className="ix-panel ix-directory">
              <div className="ix-panel-title">
                <h3>03 / TRUSTED IDENTITY VERIFICATION</h3>
                <span>INDEPENDENT CHANNEL</span>
              </div>
              <div className="ix-directory-grid">
                <div>
                  <strong>OFFICIAL STAFF DIRECTORY</strong>
                  <p>Director: Morgan Vale</p>
                  <p>Status: Unavailable</p>
                  <p>Registered contact: INTERNAL VERIFIED DIRECTORY</p>
                  <p>Incoming call endpoint: EXTERNAL / NOT REGISTERED</p>
                  <button onClick={() => setDirectory(true)} disabled={directory}>
                    {directory ? '✓ DIRECTORY REVIEWED' : 'OPEN VERIFIED DIRECTORY RECORD'}
                  </button>
                </div>
                <div>
                  <strong>INDEPENDENT CALLBACK</strong>
                  <p>Contact the previously registered internal channel, not a number supplied by the caller.</p>
                  <button disabled={!directory || callback} onClick={verify}>
                    {callback ? '✓ CALLBACK COMPLETED' : 'INITIATE TRUSTED CALLBACK'}
                  </button>
                  {callback && (
                    <p className="ix-confirmation">
                      REGISTERED CONTACT: No vault emergency was authorized.
                      Do not grant access to the incoming caller.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {callback && (
            <section className="ix-panel ix-decision">
              <div className="ix-panel-title">
                <h3>04 / SECURITY GATE DECISION</h3>
                <span>AUTHORIZATION REQUIRED</span>
              </div>
              <p>Based on the verified evidence, what should happen to this access request?</p>
              <div className="ix-decision-options">
                {([
                  ['approve', 'GRANT ACCESS', 'Trust the caller’s familiar appearance.'],
                  ['hold', 'HOLD FOR REVIEW', 'Leave the request unresolved despite the failed verification.'],
                  ['deny', 'DENY & ESCALATE', 'Reject the unauthorized request and notify security.']
                ] as [Decision, string, string][]).map(([value, label, description]) => (
                  <button
                    key={value}
                    disabled={finished}
                    className={decision === value ? 'ix-selected' : ''}
                    onClick={() => { setDecision(value); setFeedback(''); }}
                  >
                    <strong>{label}</strong>
                    <small>{description}</small>
                  </button>
                ))}
              </div>
              {!finished && (
                <button className="ix-main-button" disabled={!decision || scoring.busy} onClick={submit}>
                  AUTHORIZE FINAL SECURITY RESPONSE
                </button>
              )}
            </section>
          )}
        </>
      )}

      {feedback && (
        <div role="status" className={finished ? 'ix-success' : 'ix-feedback'}>
          {feedback}
        </div>
      )}

      {finished && (
        <div className="ix-victory">
          <span>IDENTITY VERIFICATION COMPLETE</span>
          <h2>IMPOSTOR BLOCKED</h2>
          <p>VERIFY FRAGMENT // RECOVERED</p>
        </div>
      )}

      {!finished && connected && (
        <div className="ix-hints">
          <button disabled={hint >= 3 || scoring.busy} onClick={async () => {
      try {
        setHint(await scoring.revealHint(hint));
      } catch {
        setFeedback('Hint unavailable. Retry.');
      }
    }}>
            ANALYST ASSISTANCE // HINT {hint}/3
          </button>
          {hint > 0 && (
            <p>
              {hint === 1
                ? 'Start with the caller’s demands. Does urgency justify bypassing security policy?'
                : hint === 2
                  ? 'Roman Urdu: Chehra aur awaaz milna identity ka final proof nahi. Unknown endpoint aur bypass request ko evaluate karo.'
                  : 'Use the organization’s existing directory to verify independently. If the trusted contact denies authorization, reject the access request.'}
            </p>
          )}
        </div>
      )}
    </section>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
