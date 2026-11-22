import { useInvestigationScoring } from '../hooks/useInvestigationScoring';

import { useState } from 'react';
import { createPortal } from 'react-dom';
import './DeceptionCore.css';

type Fragment = 'CLOCK' | 'TRUST' | 'PROOF' | 'VERIFY';
type Phase = 'fragments' | 'reconstruction' | 'containment' | 'shutdown' | 'complete';

const FRAGMENTS: {
  id: Fragment;
  title: string;
  clue: string;
  choices: string[];
  correct: number;
  lesson: string;
}[] = [
  {
    id: 'CLOCK',
    title: 'SURVEILLANCE ANOMALY',
    clue: 'CAM-01 was seven minutes ahead of the facility reference clock.',
    choices: [
      'Declare the footage fabricated',
      'Correct the clock offset before reconstructing events',
      'Ignore both camera timestamps'
    ],
    correct: 1,
    lesson: 'Clock synchronization must be checked before comparing events.'
  },
  {
    id: 'TRUST',
    title: 'MESSAGE AUTHENTICITY',
    clue: 'One urgent security message requests credentials through an external portal.',
    choices: [
      'Trust professional formatting',
      'Treat every internal email as malicious',
      'Check sender, destination and requested action'
    ],
    correct: 2,
    lesson: 'A polished message is not proof of authenticity.'
  },
  {
    id: 'PROOF',
    title: 'REMOVABLE EVIDENCE',
    clue: 'A file displayed as PDF has an executable signature and mismatched reference hash.',
    choices: [
      'Quarantine suspicious evidence without running it',
      'Open the file to see what happens',
      'Delete all evidence immediately'
    ],
    correct: 0,
    lesson: 'Preserve forensic evidence and avoid executing suspicious files.'
  },
  {
    id: 'VERIFY',
    title: 'EXECUTIVE IMPERSONATION',
    clue: 'A familiar face requests an emergency bypass from an unrecognized endpoint.',
    choices: [
      'Grant access because the voice matches',
      'Ask the caller for their preferred callback number',
      'Verify using the previously registered independent channel'
    ],
    correct: 2,
    lesson: 'Identity must be verified independently of the incoming call.'
  }
];

const CONTAINMENT = [
  {
    id: 'timeline',
    threat: 'UNRELIABLE SURVEILLANCE TIMELINE',
    actions: [
      'Preserve original recordings and document the verified clock offset',
      'Erase footage with inconsistent timestamps',
      'Assume the earliest timestamp is always correct'
    ],
    correct: 0
  },
  {
    id: 'message',
    threat: 'CREDENTIAL HARVESTING ATTEMPT',
    actions: [
      'Send the requested authentication code',
      'Isolate the phishing message and notify security',
      'Block every email in the organization'
    ],
    correct: 1
  },
  {
    id: 'device',
    threat: 'SUSPICIOUS USB CONTENT',
    actions: [
      'Run every file in a normal workstation',
      'Destroy all files without preserving evidence',
      'Quarantine suspicious objects and retain clean and inconclusive evidence'
    ],
    correct: 2
  },
  {
    id: 'identity',
    threat: 'UNAUTHORIZED VAULT REQUEST',
    actions: [
      'Deny unauthorized access and escalate the impersonation attempt',
      'Disable identity checks for executives',
      'Trust the caller because they know the director’s name'
    ],
    correct: 0
  }
];

const ORDER: Fragment[] = ['CLOCK', 'TRUST', 'PROOF', 'VERIFY'];

export function DeceptionCore({ onComplete, onBack, sessionId }: {
  onComplete: () => void;
  onBack: () => void;
  sessionId: string;
}) {
  const scoring = useInvestigationScoring(sessionId, 'deception-core');
  const [fragmentAnswers, setFragmentAnswers] =
    useState<Record<string, number>>({});
  const [phase, setPhase] = useState<Phase>('fragments');
  const [active, setActive] = useState<Fragment>('CLOCK');
  const [restored, setRestored] = useState<Fragment[]>([]);
  const [sequence, setSequence] = useState<Fragment[]>([]);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [charge, setCharge] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [hint, setHint] = useState(0);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [endingDone, setEndingDone] = useState(false);
  const finishEscape = () => {
    if (endingDone) return;
    setEndingDone(true);
    onComplete();
  };

  const fragment = FRAGMENTS.find(item => item.id === active)!;
  const complete = phase === 'complete';
  const progress = phase === 'fragments'
    ? restored.length * 10
    : phase === 'reconstruction' ? 45
    : phase === 'containment' ? 65
    : phase === 'shutdown' ? 90 : 100;

  const restore = (answer: number) => {
    if (answer !== fragment.correct) {
      setFeedback('SIGNAL REJECTED // Reconsider the evidence before restoring this fragment.');
      return;
    }
    setFragmentAnswers(previous => ({
      ...previous, [active]: answer
    }));
    const next = [...restored, active];
    setRestored(next);
    setFeedback('FRAGMENT RESTORED // ' + fragment.lesson);
    if (next.length === 4) {
      setPhase('reconstruction');
    } else {
      setActive(ORDER.find(id => !next.includes(id))!);
    }
  };

  const addSequence = (id: Fragment) => {
    if (sequence.includes(id)) return;
    setSequence(previous => [...previous, id]);
    setFeedback('');
  };

  const checkSequence = () => {
    if (sequence.join('|') !== ORDER.join('|')) {
      setFeedback('RECONSTRUCTION FAILED // Order the investigation fragments by their original case sequence.');
      return;
    }
    setFeedback('ATTACK CHAIN RECONSTRUCTED // Begin containment.');
    setPhase('containment');
  };


  const checkContainment = async () => {
    if (scoring.busy) return;

    const answers = [
      ...ORDER.map(id => String(fragmentAnswers[id])),
      ...sequence,
      ...CONTAINMENT.map(item => String(responses[item.id]))
    ];

    const localCorrect =
      FRAGMENTS.every(item => fragmentAnswers[item.id] === item.correct) &&
      sequence.join('|') === ORDER.join('|') &&
      CONTAINMENT.every(item => responses[item.id] === item.correct);

    try {
      if (!await scoring.verify(answers, localCorrect)) {
        setFeedback('CONTAINMENT REVIEW // Reconsider security responses.');
        return;
      }

      setPhase('shutdown');
      setFeedback('SECURITY CONTROLS VERIFIED // Stabilization authorized.');
    } catch {
      setFeedback('CONNECTION ERROR // Retry containment.');
    }
  };

  const stabilize = () => {
    if (charge >= 3) return;
    const next = charge + 1;
    setCharge(next);
    if (next === 3) {
      setPhase('complete');
      setFeedback('DECEPTION CORE CONTAINED // Facility escape protocol unlocked.');
      setConsoleOpen(false);
    } else {
      setFeedback(`REACTOR STABILIZATION ${next}/3 // Continue synchronization.`);
    }
  };

  return createPortal(
    <main className="abyss-world" aria-label="The Abyss Protocol final boss arena">
      <video className="abyss-background" src="/assets/final-boss/abyss-arena.mp4"
        autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
      <div className="abyss-darken" aria-hidden="true" />
      <header className="abyss-head">
        <div><small>BLACKSITE // FINAL SYSTEM 05</small><h1>THE ABYSS PROTOCOL</h1>
          <span>THE FALSE GOD // DECEPTION CORE</span></div>
        <button type="button" onClick={onBack}>← BACK TO CHAMBER</button>
      </header>
      <div className="abyss-warning" role="status">
        {complete ? 'CORE COLLAPSE INITIATED' : 'THE SYSTEM WAS STUDYING YOU // EXPOSE ITS FOUR LIES'}
      </div>
      <button type="button" className="abyss-target abyss-target-one"
        onClick={() => setConsoleOpen(true)} aria-label="Access surveillance intelligence">
        <span>✦</span><small>01 // CLOCK</small>
      </button>
      <button type="button" className="abyss-target abyss-target-two"
        onClick={() => setConsoleOpen(true)} aria-label="Access message authenticity">
        <span>✦</span><small>02 // TRUST</small>
      </button>
      <button type="button" className="abyss-target abyss-target-three"
        onClick={() => setConsoleOpen(true)} aria-label="Access forensic evidence">
        <span>✦</span><small>03 // PROOF</small>
      </button>
      <button type="button" className="abyss-target abyss-target-four"
        onClick={() => setConsoleOpen(true)} aria-label="Access identity verification">
        <span>✦</span><small>04 // VERIFY</small>
      </button>
      <button type="button" className="abyss-core-button" onClick={() => setConsoleOpen(true)}>
        <span>{complete ? 'CORE DEFEATED' : '◈ CONFRONT THE CORE'}</span>
        <small>SECURITY RESTORATION {progress}%</small>
      </button>
      <footer className="abyss-status"><span>FRAGMENTS {restored.length}/4</span>
        <span>PHASE {phase.toUpperCase()}</span><span>CORE INTEGRITY {100-progress}%</span></footer>
      {consoleOpen && !complete && (
        <div className="abyss-console-backdrop" role="dialog" aria-modal="true" aria-label="Final boss investigation">
          <div className="abyss-console-frame">
            <div className="abyss-console-bar"><span>◈ DECEPTION CORE // FORENSIC BATTLE</span>
              <button type="button" onClick={() => setConsoleOpen(false)}>✕ RETURN TO ARENA</button>
            </div>
            <section className="core3">
      <header className="core3-header">
        <span>BLACKSITE // REACTOR CONTROL</span>
        <strong>{complete ? 'SYSTEM SECURED' : 'CRITICAL SYSTEM ANOMALY'}</strong>
      </header>

      <div className="core3-arena">
        <div className="core3-reactor">
          <div className="core3-orbit core3-orbit-a" />
          <div className="core3-orbit core3-orbit-b" />
          <div className="core3-orbit core3-orbit-c" />
          <div className={'core3-heart ' + (complete ? 'core3-stable' : '')}>
            <span>{complete ? 'SECURED' : 'AI CORE'}</span>
            <strong>{progress}%</strong>
          </div>
          <div className="core3-floor" />
        </div>
        <div className="core3-intro">
          <small>FINAL CHAMBER / SYSTEM 05</small>
          <h2>THE DECEPTION CORE</h2>
          <p>
            Four investigations exposed a coordinated attack.
            Reconstruct the evidence, contain the threats,
            and stabilize the compromised reactor.
          </p>
          <div className="core3-meter">
            <div style={{ width: `${progress}%` }} />
          </div>
          <span>SECURITY RESTORATION // {progress}%</span>
        </div>
      </div>

      <nav className="core3-phases" aria-label="Reactor investigation stages">
        {['FRAGMENTS', 'RECONSTRUCT', 'CONTAIN', 'SHUTDOWN'].map((label, index) => {
          const current = ['fragments', 'reconstruction', 'containment', 'shutdown', 'complete'].indexOf(phase);
          return (
            <span
              key={label}
              className={index < current ? 'passed' : index === current ? 'current' : ''}
            >
              {index < current ? '✓ ' : ''}{label}
            </span>
          );
        })}
      </nav>

      {phase === 'fragments' && (
        <div className="core3-panel">
          <div className="core3-panel-head">
            <h3>01 // RECOVER INTELLIGENCE</h3>
            <span>{restored.length}/4 RESTORED</span>
          </div>
          <div className="core3-fragments">
            {ORDER.map(id => (
              <div
                key={id}
                className={restored.includes(id) ? 'restored' : active === id ? 'active' : ''}
              >
                <span>◈</span>
                <strong>{id}</strong>
                <small>{restored.includes(id) ? 'RESTORED' : active === id ? 'ANALYZING' : 'LOCKED'}</small>
              </div>
            ))}
          </div>
          <div className="core3-case">
            <small>{fragment.title}</small>
            <p>{fragment.clue}</p>
            <strong>Which conclusion is supported by the evidence?</strong>
            <div className="core3-answers">
              {fragment.choices.map((choice, index) => (
                <button key={choice} onClick={() => restore(index)}>
                  <span>0{index + 1}</span>{choice}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {phase === 'reconstruction' && (
        <div className="core3-panel">
          <div className="core3-panel-head">
            <h3>02 // RECONSTRUCT THE ATTACK CHAIN</h3>
            <span>{sequence.length}/4 CONNECTED</span>
          </div>
          <p>Connect the four investigation fragments in the sequence in which you encountered them.</p>
          <div className="core3-chain">
            {sequence.length
              ? sequence.map((id, index) => <div key={id}><small>NODE {index + 1}</small><strong>{id}</strong></div>)
              : <p>NO INTELLIGENCE NODES CONNECTED</p>}
          </div>
          <div className="core3-fragment-buttons">
            {ORDER.map(id => (
              <button key={id} disabled={sequence.includes(id)} onClick={() => addSequence(id)}>
                + {id}
              </button>
            ))}
          </div>
          <div className="core3-controls">
            <button onClick={() => { setSequence([]); setFeedback(''); }}>RESET CHAIN</button>
            <button disabled={sequence.length !== 4} onClick={checkSequence}>VERIFY RECONSTRUCTION</button>
          </div>
        </div>
      )}

      {phase === 'containment' && (
        <div className="core3-panel">
          <div className="core3-panel-head">
            <h3>03 // CONTAIN THE THREATS</h3>
            <span>{Object.keys(responses).length}/4 DECISIONS</span>
          </div>
          <p>Choose a safe response for each threat. Every control must be correct.</p>
          {CONTAINMENT.map(item => (
            <div className="core3-threat" key={item.id}>
              <strong>{item.threat}</strong>
              <div className="core3-answers">
                {item.actions.map((action, index) => (
                  <button
                    key={action}
                    className={responses[item.id] === index ? 'selected' : ''}
                    onClick={() => {
                      setResponses(previous => ({ ...previous, [item.id]: index }));
                      setFeedback('');
                    }}
                  >
                    <span>0{index + 1}</span>{action}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            className="core3-primary"
            disabled={Object.keys(responses).length !== 4 || scoring.busy}
            onClick={checkContainment}
          >
            ACTIVATE CONTAINMENT CONTROLS
          </button>
        </div>
      )}

      {phase === 'shutdown' && (
        <div className="core3-panel core3-shutdown">
          <small>REACTOR STABILIZATION AUTHORIZED</small>
          <h3>04 // SYNCHRONIZE SECURITY SYSTEMS</h3>
          <p>
            Evidence is preserved. Threats are contained.
            Confirm each synchronization stage to isolate the compromised core.
          </p>
          <div className="core3-charge">
            {[0, 1, 2].map(index => (
              <span key={index} className={index < charge ? 'charged' : ''} />
            ))}
          </div>
          <button className="core3-primary" onClick={stabilize}>
            {charge === 0 ? 'SYNC FORENSIC RECORDS'
              : charge === 1 ? 'SYNC SECURITY CONTROLS'
              : 'SEAL DECEPTION CORE'}
          </button>
        </div>
      )}

      {complete && (
        <div className="core3-victory">
          <span>BLACKSITE // THREAT CONTAINED</span>
          <h2>THE CORE HAS FALLEN</h2>
          <p>All four intelligence fragments verified. Facility security restored.</p>
          <strong>FINAL ESCAPE PROTOCOL AVAILABLE</strong>
        </div>
      )}

      {feedback && <p className={'core3-feedback ' + (complete ? 'success' : '')} role="status">{feedback}</p>}

      {!complete && (
        <div className="core3-help">
          <button disabled={hint >= 3 || scoring.busy} onClick={async () => {
      try {
        setHint(await scoring.revealHint(hint));
      } catch {
        setFeedback('Hint unavailable. Retry.');
      }
    }}>
            REQUEST SYSTEM HINT // {hint}/3
          </button>
          {hint > 0 && (
            <p>
              {hint === 1
                ? 'Use the evidence from the previous four investigations. Similarity and appearance are not authentication.'
                : hint === 2
                  ? 'Roman Urdu: Har threat ka response uski evidence se match karo. Data preserve karo, suspicious cheez isolate karo.'
                  : 'Reconstruction order: surveillance, phishing, USB forensics, identity verification. Never bypass approval or execute unknown files.'}
            </p>
          )}
        </div>
      )}
            </section>
          </div>
        </div>
      )}
      {complete && !endingDone && (
        <div className="abyss-ending" role="dialog" aria-modal="true" aria-label="The core has fallen">
          <video className="abyss-ending-video" src="/assets/final-boss/core-defeat.mp4"
            autoPlay playsInline preload="auto" onEnded={finishEscape}
            onError={finishEscape} />
          <div className="abyss-ending-caption">
            <small>BLACKSITE // FINAL CONTAINMENT VERIFIED</small>
            <h2>THE FALSE GOD HAS FALLEN</h2>
            <p>THE MONSTER WAS NEVER THE MACHINE. IT WAS THE TRUST YOU GAVE IT.</p>
          </div>
          <button type="button" className="abyss-continue" onClick={finishEscape}>
            CONTINUE TO ESCAPE →
          </button>
        </div>
      )}
    </main>,
    document.body
  );
}
