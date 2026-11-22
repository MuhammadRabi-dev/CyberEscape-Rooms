import { useInvestigationScoring } from '../hooks/useInvestigationScoring';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, CircleHelp, LockKeyhole, ScanEye, ShieldAlert } from 'lucide-react';
import { completeRoom } from '../services/api';
import { DeceptionCinema } from '../components/DeceptionCinema';
import { PatientZeroLab } from './PatientZeroLab';
import { IdentityChamber } from './IdentityChamber';
import { DeceptionCore } from './DeceptionCore';
import './SpotTheScamRoom.css';

type Props = {
  sessionId: string;
  setRoute: (route: string) => void;
  onRoomComplete: (roomId: string) => void;
};

type Investigation = {
  name: string;
  object: string;
  subtitle: string;
  briefing: string;
  evidence: string[];
  question: string;
  choices: string[];
  correct: number;
  hints: string[];
  explanation: string;
  fragment: string;
};

const CASES: Investigation[] = [
  {
    name: 'THE FALSE WITNESS',
    object: 'CCTV ARRAY',
    subtitle: 'Surveillance integrity',
    briefing: 'An access badge was used while its owner was recorded elsewhere. One camera record may have been manipulated.',
    evidence: [
      'CAM-01 / 22:14:08 / Badge K-17 enters restricted sector',
      'CAM-02 / 22:14:08 / Badge owner visible in cafeteria',
      'ACCESS LOG / 22:14:08 / Door unlocked using K-17',
      'CAM-01 METADATA / Timestamp adjusted by +00:07:00'
    ],
    question: 'Which evidence should be investigated first to verify the apparent contradiction?',
    choices: [
      'Assume the badge owner teleported',
      'Compare original timestamps and clock synchronization logs',
      'Delete the cafeteria recording',
      'Trust the camera with the brightest image'
    ],
    correct: 1,
    hints: [
      'Two records claim the same moment.',
      'Roman Urdu: Dono cameras ka waqt compare karo.',
      'Check timestamp integrity before accusing the badge owner.'
    ],
    explanation: 'A timestamp mismatch can manufacture a false alibi or false accusation. Verify clock synchronization and original footage.',
    fragment: 'CLOCK'
  },
  {
    name: 'THE GHOST MESSAGE',
    object: 'INBOX TERMINAL',
    subtitle: 'Phishing investigation',
    briefing: 'An urgent security notice claims that the facility must immediately revalidate administrator access.',
    evidence: [
      'DISPLAY NAME / BLACKSITE Security Operations',
      'FROM / security@blacksite-support.example',
      'REPLY-TO / audit@external-verification.example',
      'REQUEST / Enter credentials and current authentication code',
      'POLICY / Administrators never request verification codes by email'
    ],
    question: 'Which combination most strongly supports an impersonation attempt?',
    choices: [
      'The message uses formal English',
      'The message contains an urgent deadline',
      'The mismatched identity, external reply address and request for authentication codes',
      'The email has a subject line'
    ],
    correct: 2,
    hints: [
      'Focus on the sender identity and the requested action.',
      'Roman Urdu: Naam nahi, asal address aur demand dekho.',
      'Authentication codes should not be supplied through email requests.'
    ],
    explanation: 'Identity mismatch and credential harvesting are stronger evidence than urgency or writing style alone.',
    fragment: 'TRUST'
  },
  {
    name: 'THE INFECTED EVIDENCE',
    object: 'EVIDENCE CASE',
    subtitle: 'File forensics',
    briefing: 'A recovered USB contains a document that appears to be an internal incident report.',
    evidence: [
      'DISPLAYED FILE / incident-report.pdf',
      'FILE SIGNATURE / MZ executable header',
      'HASH / Different from approved incident report',
      'EXECUTION LOG / Blocked before execution',
      'SOURCE / Unregistered removable drive'
    ],
    question: 'What is the safest evidence-based response?',
    choices: [
      'Open the file to see whether it looks normal',
      'Rename it to .txt and execute it',
      'Quarantine the file and investigate its signature, hash and origin',
      'Assume every PDF is malicious'
    ],
    correct: 2,
    hints: [
      'The filename and actual file type disagree.',
      'Roman Urdu: Extension par andha bharosa mat karo.',
      'Preserve evidence and avoid executing suspicious files.'
    ],
    explanation: 'File signatures, hashes and origin provide stronger evidence than filenames. Quarantine allows safe investigation.',
    fragment: 'PROOF'
  },
  {
    name: 'IDENTITY.EXE',
    object: 'IDENTITY CHAMBER',
    subtitle: 'Social engineering',
    briefing: 'A familiar executive appears on a video call requesting emergency access to the backup vault.',
    evidence: [
      'VIDEO / Familiar face and matching voice',
      'REQUEST / Bypass the approval process immediately',
      'CALLER ID / Unrecognized external endpoint',
      'DIRECTORY / Executive is marked unavailable',
      'POLICY / Emergency access requires an independent verification channel'
    ],
    question: 'Which action best verifies the caller without relying on their appearance?',
    choices: [
      'Grant access because the face and voice match',
      'Ask the caller to repeat their name',
      'Verify through a previously established independent contact channel',
      'Ignore all future executive calls'
    ],
    correct: 2,
    hints: [
      'Video and voice can be imitated.',
      'Roman Urdu: Alag trusted channel se confirm karo.',
      'Use contact details already in the organization directory.'
    ],
    explanation: 'Independent verification reduces the risk of voice cloning, deepfakes and executive impersonation.',
    fragment: 'VERIFY'
  },
  {
    name: 'THE DECEPTION CORE',
    object: 'SUSPENDED AI CORE',
    subtitle: 'Final reconstruction',
    briefing: 'The corrupted core has combined manipulated timestamps, forged messages, suspicious files and impersonated identities.',
    evidence: [
      'FRAGMENT 01 / CLOCK — verify the timeline',
      'FRAGMENT 02 / TRUST — verify the source',
      'FRAGMENT 03 / PROOF — preserve the evidence',
      'FRAGMENT 04 / VERIFY — authenticate independently',
      'CORE STATUS / Awaiting containment decision'
    ],
    question: 'Which response sequence safely neutralizes the deception campaign?',
    choices: [
      'Trust the video, open the file and reset all logs',
      'Verify timelines, authenticate sources, quarantine evidence and independently confirm identities',
      'Delete every record and disable security monitoring',
      'Share administrator codes with the apparent executive'
    ],
    correct: 1,
    hints: [
      'All four recovered fragments matter.',
      'Roman Urdu: Pehle verify, phir containment.',
      'Combine timeline integrity, source authentication, evidence preservation and independent identity checks.'
    ],
    explanation: 'The four investigations establish a defensible containment decision. The Deception Core is now ready for isolation.',
    fragment: 'ESCAPE'
  }
];




function CCTVInvestigation({ onReview, sessionId }: {
  onReview: () => void;
  sessionId: string;
}) {
  const scoring = useInvestigationScoring(sessionId, 'deception-cctv');
  const [screen, setScreen] = useState<number | null>(null);
  const [watched, setWatched] = useState([false, false]);
  const [bookmarks, setBookmarks] = useState([false, false]);
  const [offset, setOffset] = useState(0);
  const [verified, setVerified] = useState(false);
  const [verdict, setVerdict] = useState('');
  const [message, setMessage] = useState('');
  const [complete, setComplete] = useState(false);
  const [immersive, setImmersive] = useState(true);

  const recordings = [
    {
      name: 'CAM-01 / RESTRICTED SECTOR',
      src: '/assets/deception/cctv-sector.mp4',
      observation: 'Badge K-17 was recorded at the restricted entrance.'
    },
    {
      name: 'CAM-02 / CAFETERIA',
      src: '/assets/deception/cctv-cafeteria.mp4',
      observation: 'The badge owner appears in the cafeteria recording.'
    }
  ];

  const allSaved = bookmarks.every(Boolean);


  const submit = async () => {
    if (complete || scoring.busy || !verified || !allSaved) return;
    try {
      const correct = await scoring.verify(
        [String(offset), verdict],
        offset === 7 && verdict === 'clock'
      );

      if (!correct) {
        setMessage('REJECTED // Reconsider the forensic evidence.');
        return;
      }

      setComplete(true);
      setMessage('CASE VERIFIED // Evidence preserved.');
      onReview();
    } catch {
      setMessage('CONNECTION ERROR // Retry verification.');
    }
  };

  const scene = (
    <section className="wa-world" aria-label="The Watcher's Archive">
      <video
        className="wa-background"
        src="/assets/cctv-archive/archive-room.mp4"
        autoPlay muted loop playsInline preload="metadata"
        aria-hidden="true"
      />
      <div className="wa-shade" aria-hidden="true" />

      <div className="wa-top">
        <div>
          <span>BLACKSITE / INVESTIGATION 01</span>
          <strong>THE WATCHER'S ARCHIVE</strong>
        </div>
        <button type="button" onClick={() => setImmersive(false)}>
          ✕ EXIT SCENE
        </button>
      </div>

      <div className="wa-instruction">
        {complete
          ? 'CASE VERIFIED // EVIDENCE PRESERVED'
          : !watched.every(Boolean)
          ? 'ACCESS BOTH CAMERA RECORDINGS'
          : !allSaved
          ? 'PRESERVE EVIDENCE FROM BOTH CAMERAS'
          : !verified
          ? 'INVESTIGATE THE CLOCK SYNCHRONIZATION'
          : 'SUBMIT YOUR FINAL FORENSIC VERDICT'}
      </div>

      <div className="wa-hotspots">
        {['RESTRICTED SECTOR', 'CAFETERIA', 'CLOCK AUDIT'].map((name, i) => (
          <button
            type="button"
            key={name}
            className={`wa-hotspot wa-monitor-${i + 1}`}
            onClick={() => { setScreen(i); setMessage(''); }}
            aria-label={`Inspect ${name}`}
          >
            <span className="wa-reticle">＋</span>
            <span className="wa-tooltip">{name} / INSPECT</span>
          </button>
        ))}
      </div>

      <div className="wa-bottom">
        <span>CAM-01 {bookmarks[0] ? '✓ SAVED' : '● PENDING'}</span>
        <span>CAM-02 {bookmarks[1] ? '✓ SAVED' : '● PENDING'}</span>
        <span>CLOCK {verified ? '✓ VERIFIED' : '● UNVERIFIED'}</span>
      </div>

      {screen !== null && (
        <div className="wa-overlay" role="dialog" aria-modal="true"
          aria-label={screen === 2 ? 'Clock audit' : recordings[screen].name}>
          <div className="wa-console">
            <header>
              <span>
                {screen === 2
                  ? 'SYSTEM / CLOCK SYNCHRONIZATION'
                  : recordings[screen].name}
              </span>
              <button type="button" onClick={() => setScreen(null)}>
                ✕ CLOSE
              </button>
            </header>

            {screen < 2 ? (
              <div className="wa-camera">
                <video
                  key={screen}
                  src={recordings[screen].src}
                  controls
                  playsInline
                  preload="metadata"
                  onEnded={() => setWatched(prev =>
                    prev.map((v, i) => i === screen ? true : v)
                  )}
                />
                <p>{recordings[screen].observation}</p>
                <p className="wa-note">
                  Watch the entire recording before preserving this evidence.
                </p>
                <button
                  type="button"
                  disabled={!watched[screen]}
                  onClick={() => setBookmarks(prev =>
                    prev.map((v, i) => i === screen ? true : v)
                  )}
                >
                  {bookmarks[screen]
                    ? '✓ EVIDENCE PRESERVED'
                    : '＋ PRESERVE EVIDENCE'}
                </button>
              </div>
            ) : (
              <div className="wa-audit">
                {!allSaved ? (
                  <>
                    <h2>ACCESS RESTRICTED</h2>
                    <p>Preserve evidence from both cameras to unlock the clock audit.</p>
                  </>
                ) : (
                  <>
                    <h2>THE FALSE WITNESS</h2>
                    <p>
                      Two recordings appear to contradict each other.
                      Determine whether their timestamps can be trusted.
                    </p>
                    <div className="wa-log">
                      <p>CAM-01 // CLOCK STATUS: AHEAD OF REFERENCE</p>
                      <p>CAM-02 // CLOCK STATUS: SYNCHRONIZED</p>
                      <p>CAM-01 // OFFSET LOG: +00:07:00</p>
                      <p>CAM-01 // DISPLAYED TIME: 22:14:08</p>
                    </div>

                    {!verified ? (
                      <>
                        <label htmlFor="wa-offset">
                          CORRECT CAM-01 CLOCK: −{offset} MINUTES
                        </label>
                        <input
                          id="wa-offset"
                          type="range" min="0" max="10" step="1"
                          value={offset}
                          onChange={e => setOffset(Number(e.target.value))}
                        />
                        <button type="button" onClick={() => {
                          if (offset === 7) {
                            setVerified(true);
                            setMessage('CLOCK VERIFIED // Corrected time: 22:07:08');
                          } else {
                            setMessage('OFFSET MISMATCH // Examine the clock log.');
                          }
                        }}>
                          VERIFY CORRECTION
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="wa-success">
                          ✓ CORRECTED CAM-01 TIME: 22:07:08
                        </p>
                        <h3>WHAT DOES THE EVIDENCE PROVE?</h3>
                        {[
                          ['guilty', 'The badge owner is definitely guilty.'],
                          ['clock', 'The cameras were not synchronized. Further identity verification is required.'],
                          ['ignore', 'Discard all footage because the clocks differ.']
                        ].map(([value, label]) => (
                          <label className="wa-choice" key={value}>
                            <input
                              type="radio" name="wa-verdict"
                              checked={verdict === value}
                              disabled={complete}
                              onChange={() => setVerdict(value)}
                            />
                            {label}
                          </label>
                        ))}
                        {!complete && (
                          <button type="button" disabled={!verdict || scoring.busy} onClick={submit}>
                            SUBMIT FORENSIC VERDICT
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
                {message && <p className="wa-message" role="status">{message}</p>}
                {complete && (
                  <button type="button" onClick={() => setImmersive(false)}>
                    ✓ RETURN TO CHAMBER
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );

  return immersive
    ? createPortal(scene, document.body)
    : (
      <div className="wa-reentry">
        <p>THE WATCHER'S ARCHIVE // {complete ? 'VERIFIED' : 'PAUSED'}</p>
        <button type="button" onClick={() => setImmersive(true)}>
          RE-ENTER SURVEILLANCE ROOM →
        </button>
      </div>
    );
}

type GhostVerdict = 'legitimate' | 'suspicious' | 'inconclusive';

type GhostMail = {
  id: string;
  sender: string;
  address: string;
  subject: string;
  body: string;
  replyTo: string;
  destination: string;
  request: string;
  expected: GhostVerdict;
  findings: { label: string; expected: GhostVerdict; explanation: string }[];
};

const GHOST_MAILS: GhostMail[] = [
  {
    id: 'maintenance',
    sender: 'BLACKSITE IT Operations',
    address: 'maintenance@blacksite.internal',
    subject: 'Scheduled Network Maintenance — Ticket IT-204',
    body: 'The internal network will undergo scheduled maintenance tonight. No action or credentials are required. Check the service desk for updates.',
    replyTo: 'maintenance@blacksite.internal',
    destination: 'https://intranet.blacksite.internal/maintenance',
    request: 'Read-only maintenance notice; no credentials requested.',
    expected: 'legitimate',
    findings: [
      { label: 'Sender matches the approved internal directory', expected: 'legitimate', explanation: 'The address is consistent with the trusted directory in this simulated environment.' },
      { label: 'The message contains a maintenance deadline', expected: 'inconclusive', explanation: 'A deadline by itself does not prove that a message is malicious or legitimate.' },
      { label: 'No password or authentication code is requested', expected: 'legitimate', explanation: 'This is consistent with a routine notification, though not sufficient proof alone.' }
    ]
  },
  {
    id: 'verification',
    sender: 'BLACKSITE Security Operations',
    address: 'security@blacksite-support.example',
    subject: 'URGENT — Administrator Account Verification',
    body: 'Your administrator access will be suspended unless you verify immediately. Enter your username, password and current authentication code through the verification portal.',
    replyTo: 'audit@external-verification.example',
    destination: 'https://blacksite-verification.example/login',
    request: 'Administrator password and current authentication code required.',
    expected: 'suspicious',
    findings: [
      { label: 'Professional logo and polished grammar', expected: 'inconclusive', explanation: 'Branding and grammar are easy to imitate and do not establish authenticity.' },
      { label: 'Sender and reply-to use unrelated external domains', expected: 'suspicious', explanation: 'The addresses do not match the trusted internal directory and redirect replies externally.' },
      { label: 'Requests password and current authentication code', expected: 'suspicious', explanation: 'The request violates BLACKSITE security policy and strongly indicates credential harvesting.' },
      { label: 'Verification link leads to an unapproved domain', expected: 'suspicious', explanation: 'The displayed destination is outside the approved internal portal.' }
    ]
  },
  {
    id: 'awareness',
    sender: 'BLACKSITE Security Training',
    address: 'training@blacksite.internal',
    subject: 'Weekly Security Awareness Bulletin',
    body: 'This week: recognize impersonation attempts. Never share authentication codes through email. Review the internal training bulletin when convenient.',
    replyTo: 'training@blacksite.internal',
    destination: 'https://intranet.blacksite.internal/training',
    request: 'Optional training bulletin; no sensitive information requested.',
    expected: 'legitimate',
    findings: [
      { label: 'Internal training address matches the directory', expected: 'legitimate', explanation: 'The sender is consistent with the approved internal directory.' },
      { label: 'The message discusses phishing attacks', expected: 'inconclusive', explanation: 'Mentioning phishing does not mean the message itself is phishing.' },
      { label: 'Internal training link and no sensitive-data request', expected: 'legitimate', explanation: 'The destination and requested action align with the approved training workflow.' }
    ]
  }
];

function GhostMessageInvestigation({ onComplete, onBack, sessionId }: {
  onComplete: () => void;
  onBack: () => void;
  sessionId: string;
}) {
  const scoring = useInvestigationScoring(sessionId, 'deception-ghost');
  const [opened, setOpened] = useState<string | null>(null);
  const [inspected, setInspected] = useState<string[]>([]);
  const [details, setDetails] = useState<string[]>([]);
  const [classifications, setClassifications] = useState<Record<string, GhostVerdict>>({});
  const [mailVerdicts, setMailVerdicts] = useState<Record<string, GhostVerdict>>({});
  const [decision, setDecision] = useState<string | null>(null);
  const [hint, setHint] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [complete, setComplete] = useState(false);

  const [terminalOpen, setTerminalOpen] = useState(false);
  const [sidePanel, setSidePanel] = useState<'directory' | 'telephone' | null>(null);


  const current = GHOST_MAILS.find(m => m.id === opened);
  const inspectedAll = GHOST_MAILS.every(m => inspected.includes(m.id));
  const findings = GHOST_MAILS.flatMap(mail =>
    mail.findings.map((finding, index) => ({
      ...finding,
      id: `${mail.id}-${index}`,
      mailId: mail.id
    }))
  );
  const classifiedAll = findings.every(f => classifications[f.id]);
  const mailsClassified = GHOST_MAILS.every(m => mailVerdicts[m.id]);
  const stage = !inspectedAll ? 0 : !classifiedAll ? 1 : !mailsClassified ? 2 : 3;
  const progress = [inspectedAll, classifiedAll, mailsClassified, complete];

  const objectives = [
    'OPEN all three emails and inspect their full headers and destinations.',
    'CLASSIFY every finding: Legitimate, Suspicious or Inconclusive.',
    'CLASSIFY each email using the evidence you collected.',
    'CHOOSE which email to quarantine. Preserve legitimate messages.'
  ];

  const chooseClassification = (id: string, value: GhostVerdict) => {
    setClassifications(prev => ({ ...prev, [id]: value }));
    setFeedback('');
  };


  const submit = async () => {
    if (complete || scoring.busy) return;

    const answers = [
      ...findings.map(f => classifications[f.id] || ''),
      ...GHOST_MAILS.map(m => mailVerdicts[m.id] || ''),
      decision || ''
    ];

    const localCorrect =
      findings.every(f => classifications[f.id] === f.expected) &&
      GHOST_MAILS.every(m => mailVerdicts[m.id] === m.expected) &&
      decision === 'verification';

    try {
      if (!await scoring.verify(answers, localCorrect)) {
        setFeedback('EVIDENCE REVIEW // Recheck classifications and containment decision.');
        return;
      }

      setComplete(true);
      setFeedback('THREAT CONTAINED // TRUST fragment recovered.');
      onComplete();
    } catch {
      setFeedback('CONNECTION ERROR // Retry verification.');
    }
  };

  return (
    <>
      {createPortal(
        <section className="gm-immersive-world" aria-label="Ghost Message communications room">
          <video
            className="gm-immersive-video"
            src="/assets/ghost-message/ghost-room.mp4"
            autoPlay muted loop playsInline preload="metadata"
            aria-hidden="true"
          />
          <div className="gm-immersive-shade" aria-hidden="true" />

          <button
            type="button"
            className="gm-back-chamber"
            onClick={onBack}
          >
            ← BACK TO CHAMBER
          </button>

          <header className="gm-immersive-header">
            <div>
              <small>BLACKSITE // INVESTIGATION 02</small>
              <h2>THE GHOST MESSAGE</h2>
              <span>OPERATION FALSE TRUST</span>
            </div>
            <span className="gm-immersive-status">
              {complete ? '✓ THREAT CONTAINED' : '● INCOMING TRANSMISSIONS: 03'}
            </span>
          </header>

          <div className="gm-immersive-objective">
            {complete
              ? 'INVESTIGATION VERIFIED // TRUST RECOVERED'
              : 'THREE MESSAGES. ONE IMPOSTOR. VERIFY BEFORE YOU TRUST.'}
          </div>

          <button
            className="gm-immersive-hotspot gm-immersive-computer"
            type="button"
            onClick={() => { setTerminalOpen(true); setSidePanel(null); }}
            aria-label="Open secure email workstation"
          >
            <span className="gm-immersive-target">＋</span>
            <span className="gm-immersive-tooltip">SECURE MAIL TERMINAL // ACCESS</span>
          </button>

          <button
            className="gm-immersive-hotspot gm-immersive-directory"
            type="button"
            onClick={() => setSidePanel('directory')}
            aria-label="Inspect security directory"
          >
            <span className="gm-immersive-target">＋</span>
            <span className="gm-immersive-tooltip">SECURITY DIRECTORY // INSPECT</span>
          </button>

          <button
            className="gm-immersive-hotspot gm-immersive-phone"
            type="button"
            onClick={() => setSidePanel('telephone')}
            aria-label="Inspect incident telephone"
          >
            <span className="gm-immersive-target">＋</span>
            <span className="gm-immersive-tooltip">INCIDENT HOTLINE // LISTEN</span>
          </button>

          <footer className="gm-immersive-footer">
            <span>INBOX: 03</span>
            <span>HEADERS: {details.length}/3</span>
            <span>MAIL REVIEW: {Object.keys(mailVerdicts).length}/3</span>
            <span>{complete ? 'CONTAINED' : 'THREAT ACTIVE'}</span>
          </footer>

          {sidePanel && (
            <div className="gm-immersive-modal" role="dialog" aria-modal="true"
              aria-label={sidePanel === 'directory' ? 'Security directory' : 'Incident hotline'}>
              <div className="gm-immersive-info">
                <button className="gm-immersive-close" type="button"
                  onClick={() => setSidePanel(null)}>✕ CLOSE</button>
                {sidePanel === 'directory' ? (
                  <>
                    <small>BLACKSITE // INTERNAL TRUST DIRECTORY</small>
                    <h2>AUTHORIZED COMMUNICATION CHANNELS</h2>
                    <p>Approved internal mail domain:</p>
                    <strong>@blacksite.internal</strong>
                    <p>Official maintenance and security training notices
                      originate through the approved internal directory.</p>
                    <p className="gm-immersive-warning">
                      WARNING: A familiar display name does not authenticate
                      the sender. Compare the actual address, Reply-To,
                      destination and requested action.
                    </p>
                  </>
                ) : (
                  <>
                    <small>BLACKSITE // RECOVERED VOICEMAIL TRANSCRIPT</small>
                    <h2>INCIDENT REPORT 02:17</h2>
                    <p>"Security desk to all operators. An unauthorized
                      verification request may be circulating through
                      facility email."</p>
                    <p>"Do not disclose administrator passwords or current
                      authentication codes. Preserve the messages and
                      examine their actual routing information."</p>
                    <p className="gm-immersive-warning">
                      Your task is to identify the impersonation attempt
                      without quarantining legitimate communications.
                    </p>
                  </>
                )}
                <button type="button"
                  onClick={() => { setSidePanel(null); setTerminalOpen(true); }}>
                  OPEN SECURE MAIL TERMINAL →
                </button>
              </div>
            </div>
          )}
        </section>,
        document.body
      )}

      {terminalOpen && createPortal(
        <div className="gm-immersive-terminal">
          <div className="gm-immersive-terminal-bar">
            <span>BLACKSITE // SECURE MAIL WORKSTATION</span>
            <button type="button" onClick={() => setTerminalOpen(false)}>
              ✕ RETURN TO ROOM
            </button>
          </div>
          <section className="gm21">
      <header className="gm21-header">
        <span>BLACKSITE // SECURE MAIL TERMINAL</span>
        <h3>OPERATION FALSE TRUST</h3>
        <p>
          Three messages arrived during the incident. One is an impersonation
          attempt. Some clues are genuine, others misleading.
          Investigate before making your decision.
        </p>
      </header>

      <div className="gm21-guide" aria-live="polite">
        <strong>NEXT OBJECTIVE</strong>
        <p>{complete ? 'Investigation complete. Return to chamber.' : objectives[stage]}</p>
        <div className="gm21-progress">
          {['INSPECT', 'CLASSIFY CLUES', 'CLASSIFY MAIL', 'CONTAIN'].map((label, i) => (
            <span key={label} className={progress[i] ? 'done' : i === stage ? 'current' : ''}>
              {progress[i] ? '✓ ' : ''}{label}
            </span>
          ))}
        </div>
      </div>

      <div className="gm21-layout">
        <aside className="gm21-inbox">
          <strong>INBOX / 03 MESSAGES</strong>
          {GHOST_MAILS.map(mail => (
            <button
              type="button"
              key={mail.id}
              className={opened === mail.id ? 'active' : ''}
              onClick={() => {
                setOpened(mail.id);
                setInspected(prev => prev.includes(mail.id) ? prev : [...prev, mail.id]);
                setFeedback('');
              }}
            >
              <b>{mail.sender}</b>
              <small>{mail.subject}</small>
              <span>{inspected.includes(mail.id) ? '✓ OPENED' : '● UNREAD'}</span>
            </button>
          ))}
        </aside>

        <div className="gm21-reader">
          {!current ? (
            <div className="gm21-empty">
              <strong>NO MESSAGE SELECTED</strong>
              <p>Choose an email from the inbox to begin your investigation.</p>
            </div>
          ) : (
            <>
              <h4>{current.subject}</h4>
              <p><strong>From:</strong> {current.sender}</p>
              <p><strong>To:</strong> Facility Administrator</p>
              <div className="gm21-body">
                <p>{current.body}</p>
              </div>

              <button
                type="button"
                className="gm21-action"
                onClick={() => setDetails(prev =>
                  prev.includes(current.id) ? prev : [...prev, current.id]
                )}
              >
                {details.includes(current.id) ? '✓ HEADERS INSPECTED' : 'INSPECT FULL HEADERS + LINK DESTINATION'}
              </button>

              {details.includes(current.id) && (
                <div className="gm21-headers">
                  <p><b>Actual sender:</b> {current.address}</p>
                  <p><b>Reply-To:</b> {current.replyTo}</p>
                  <p><b>Link destination:</b> {current.destination}</p>
                  <p><b>Requested action:</b> {current.request}</p>
                  <small>Simulation only. No external links are opened.</small>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <div className="gm21-work">
        <h4>EVIDENCE CLASSIFICATION</h4>
        <p>
          Inspect the headers of each email to unlock its findings.
          For every finding, decide what it actually tells you.
        </p>

        {GHOST_MAILS.map(mail => (
          <div className="gm21-case" key={mail.id}>
            <strong>{mail.subject}</strong>
            {!details.includes(mail.id) ? (
              <p>LOCKED // Open this email and inspect its full headers first.</p>
            ) : mail.findings.map((finding, index) => {
              const key = `${mail.id}-${index}`;
              return (
                <div className="gm21-finding" key={key}>
                  <p>{finding.label}</p>
                  <div className="gm21-classifiers">
                    {(['legitimate', 'suspicious', 'inconclusive'] as GhostVerdict[]).map(value => (
                      <button
                        type="button"
                        key={value}
                        disabled={complete}
                        className={classifications[key] === value ? 'selected' : ''}
                        onClick={() => chooseClassification(key, value)}
                      >
                        {value.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}

        {classifiedAll && (
          <div className="gm21-verdicts">
            <h4>MAIL CLASSIFICATION</h4>
            <p>Based on all findings, classify each complete email.</p>
            {GHOST_MAILS.map(mail => (
              <div className="gm21-mail-verdict" key={mail.id}>
                <strong>{mail.subject}</strong>
                <div className="gm21-classifiers">
                  {(['legitimate', 'suspicious', 'inconclusive'] as GhostVerdict[]).map(value => (
                    <button
                      type="button"
                      key={value}
                      disabled={complete}
                      className={mailVerdicts[mail.id] === value ? 'selected' : ''}
                      onClick={() => {
                        setMailVerdicts(prev => ({ ...prev, [mail.id]: value }));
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
        )}

        {mailsClassified && (
          <div className="gm21-containment">
            <h4>CONTAINMENT CONSOLE</h4>
            <p>Select the ONE email to quarantine. The other two will be preserved.</p>
            {GHOST_MAILS.map(mail => (
              <label key={mail.id} className="gm21-option">
                <input
                  type="radio"
                  name="ghost-containment"
                  checked={decision === mail.id}
                  disabled={complete}
                  onChange={() => { setDecision(mail.id); setFeedback(''); }}
                />
                <span>{mail.subject}</span>
              </label>
            ))}
            {!complete && (
              <button
                type="button"
                className="gm21-action"
                disabled={!decision || scoring.busy}
                onClick={submit}
              >
                EXECUTE QUARANTINE & VERIFY INVESTIGATION
              </button>
            )}
          </div>
        )}

        {feedback && (
          <div role="status" className={complete ? 'gm21-success' : 'gm21-warning'}>
            {feedback}
          </div>
        )}

        {!complete && (
          <div className="gm21-help">
            <button
              type="button"
              disabled={hint >= 3 || scoring.busy}
              onClick={async () => {
                try {
                  setHint(await scoring.revealHint(hint));
                } catch {
                  setFeedback('Hint unavailable. Retry.');
                }
              }}
            >
              NEED HELP? HINT {hint}/3
            </button>
            {hint > 0 && (
              <p>
                {hint === 1
                  ? 'A convincing logo, professional writing or an urgent deadline does not prove an email is genuine or malicious.'
                  : hint === 2
                    ? 'Roman Urdu: Sender ka asal domain, reply-to address, link destination aur requested information compare karo.'
                    : 'Strong clue: Internal directory aur policy se verify karo. Jo email password aur authentication code maangti hai, usay specially investigate karo.'}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
        </div>,
        document.body
      )}
    </>
  );
}

export function SpotTheScamRoom({ sessionId, setRoute, onRoomComplete }: Props) {
  const progressKey = `blacksite-deception-v1:${sessionId}`;

  const [solved, setSolved] = useState<boolean[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        localStorage.getItem(progressKey) || 'null'
      );
      if (
        Array.isArray(saved) &&
        saved.length === 5 &&
        saved.every(value => typeof value === 'boolean')
      ) {
        return saved as boolean[];
      }
    } catch {
      // Invalid saved data: start from a safe initial state.
    }
    return [false, false, false, false, false];
  });

  useEffect(() => {
    try {
      localStorage.setItem(progressKey, JSON.stringify(solved));
    } catch (error) {
      console.warn('Could not save Chamber 03 progress:', error);
    }
  }, [progressKey, solved]);
  const [active, setActive] = useState<number | null>(null);
  const [evidenceOpen, setEvidenceOpen] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState('');
  const [hint, setHint] = useState(0);
  const [error, setError] = useState('');
  const [cctvReviewed, setCctvReviewed] = useState(false);
  const finishedRef = useRef(false);

  const solvedCount = solved.filter(Boolean).length;
  const investigation = active === null ? null : CASES[active];

  const openStation = (index: number) => {
    if (solved[index]) {
      setError('INVESTIGATION ALREADY VERIFIED // Fragment secured.');
      return;
    }
    if (index > 0 && !solved[index - 1]) {
      setError('ACCESS DENIED // Complete the preceding investigation first.');
      return;
    }
    setError('');
    if (index === 0) setCctvReviewed(false);
    setActive(index);
    setSelected(null);
    setFeedback('');
    setHint(0);
    setEvidenceOpen([]);
  };

  const verify = () => {
    if (active === null || selected === null) return;
    if (active === 0 && !cctvReviewed) {
      setFeedback('INSPECTION REQUIRED // Review both CCTV feeds and open the synchronization report.');
      return;
    }
    const item = CASES[active];
    if (selected !== item.correct) {
      setFeedback('INCORRECT // Reconsider the evidence. The system is trying to deceive you.');
      return;
    }
    setSolved(previous => previous.map((value, i) => i === active ? true : value));
    setFeedback('VERIFIED // ' + item.explanation);
  };

  const escape = async () => {
    if (finishedRef.current || !solved.every(Boolean)) return;
    finishedRef.current = true;
    try {
      await completeRoom(sessionId, 'spot-the-scam');
      onRoomComplete('spot-the-scam');
    } catch (err) {
      finishedRef.current = false;
      setError('Could not save completion. Check the server and try again.');
      console.error(err);
      throw err;
    }
  };

  return (
    <DeceptionCinema solvedCount={solvedCount} totalChallenges={5} onEscape={escape}>
      <div className="dc-chamber">
        <header className="dc-header">
          <div>
            <span className="dc-eyebrow">BLACKSITE / CHAMBER 03 / FINAL SECTOR</span>
            <h1>THE DECEPTION PROTOCOL</h1>
            <p>Trust nothing. Verify everything.</p>
          </div>
          <button className="dc-return" onClick={() => setRoute('rooms')}>
            <ArrowLeft size={15}/> ROOM MAP
          </button>
        </header>

        <div className="dc-progress">
          <span><ShieldAlert size={15}/> INVESTIGATIONS VERIFIED</span>
          <strong>{solvedCount} / 5</strong>
        </div>

        <div className="dc-scene" aria-label="Interactive investigation chamber">
          {CASES.map((item, index) => {
            const unlocked = index === 0 || solved[index - 1];
            return (
              <button
                key={item.name}
                type="button"
                className={`dc-hotspot dc-point-${index + 1} ${solved[index] ? 'dc-solved' : ''} ${!unlocked ? 'dc-locked' : ''}`}
                onClick={() => openStation(index)}
                aria-label={`${item.object}: ${unlocked ? 'open investigation' : 'locked'}`}
              >
                <span className="dc-hotspot-glow"/>
                <span className="dc-marker">{solved[index] ? <CheckCircle2 size={14}/> : unlocked ? `0${index + 1}` : <LockKeyhole size={13}/>}</span>
                <span className="dc-hover-label">
                  <b>{item.object}</b>
                  <small>{solved[index] ? 'EVIDENCE VERIFIED' : unlocked ? 'CLICK TO INVESTIGATE' : 'ACCESS RESTRICTED'}</small>
                </span>
              </button>
            );
          })}
        </div>

        <div className="dc-guidance">
          <ScanEye size={17}/>
          MOVE YOUR CURSOR OVER THE CHAMBER OBJECTS · COMPLETE INVESTIGATIONS IN ORDER
        </div>

        {error && <div className="dc-error" role="alert">{error}</div>}

        <div className="dc-ledger">
          {CASES.map((item, i) => (
            <button key={item.name} onClick={() => openStation(i)} className={solved[i] ? 'verified' : ''}>
              <span>0{i + 1} / {item.object}</span>
              <strong>{solved[i] ? item.fragment : i === 0 || solved[i - 1] ? 'AVAILABLE' : 'LOCKED'}</strong>
            </button>
          ))}
        </div>

        {investigation && active !== null && (
          <div className="dc-overlay" role="dialog" aria-modal="true" aria-label={investigation.name}>
            <div className="dc-panel">
              <div className="dc-panel-top">
                <span>INVESTIGATION 0{active + 1} / {investigation.subtitle}</span>
                <button onClick={() => setActive(null)}>✕ CLOSE</button>
              </div>
              <h2>{investigation.name}</h2>
              <p>{investigation.briefing}</p>

              <h3>FORENSIC EVIDENCE // SELECT RECORDS TO INSPECT</h3>
              {active === 0 ? (
                <CCTVInvestigation sessionId={sessionId} onReview={() => {
                  setCctvReviewed(true);
                  setSolved(previous => previous.map((value, i) => i === 0 ? true : value));
                  setFeedback('VERIFIED // CCTV timeline reconstructed and forensic evidence preserved.');
                }} />
              ) : active === 1 ? (
                <GhostMessageInvestigation sessionId={sessionId} onBack={() => setActive(null)} onComplete={() => {
                  setSolved(previous => previous.map((value, i) => i === 1 ? true : value));
                  setFeedback('VERIFIED // Phishing investigation complete. TRUST fragment recovered.');
                }} />
              ) : active === 2 ? (
                <PatientZeroLab sessionId={sessionId} onComplete={() => {
                  setSolved(previous => previous.map((value, i) => i === 2 ? true : value));
                  setFeedback('VERIFIED // USB forensic containment complete. PROOF fragment recovered.');
                }} />
              ) : active === 3 ? (
                <IdentityChamber sessionId={sessionId} onBack={() => setActive(null)} onComplete={() => {
                  setSolved(previous => previous.map((value, i) => i === 3 ? true : value));
                  setFeedback('VERIFIED // Unauthorized identity request blocked. VERIFY fragment recovered.');
                }} />
              ) : active === 4 ? (
                <DeceptionCore sessionId={sessionId} onBack={() => setActive(null)} onComplete={() => {
                  setSolved(previous => previous.map((value, index) => index === 4 ? true : value));
                  setFeedback('VERIFIED // Deception Core contained. Final escape unlocked.');
                  setActive(null);
                }} />
              ) : (
              <div className="dc-evidence">
                {investigation.evidence.map((record, i) => (
                  <button
                    key={record}
                    onClick={() => setEvidenceOpen(prev => prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i])}
                    className={evidenceOpen.includes(i) ? 'inspected' : ''}
                  >
                    <span>{evidenceOpen.includes(i) ? '◉' : '◇'} RECORD 0{i + 1}</span>
                    {evidenceOpen.includes(i) && <strong>{record}</strong>}
                  </button>
                ))}
              </div>
              )}

              {active !== null && investigation !== null && active < 0 && <>
              <h3>{investigation.question}</h3>
              <div className="dc-choices">
                {investigation.choices.map((choice, i) => (
                  <button
                    key={choice}
                    className={selected === i ? 'selected' : ''}
                    onClick={() => { setSelected(i); setFeedback(''); }}
                    disabled={solved[active]}
                  >
                    <span>{String.fromCharCode(65 + i)}</span>{choice}
                  </button>
                ))}
              </div>

              </>}
              {feedback && <p className={solved[active] ? 'dc-success' : 'dc-error'}>{feedback}</p>}
              {active !== null && investigation !== null && active < 0 && hint > 0 && <p className="dc-hint">{investigation.hints[hint - 1]}</p>}

              <div className="dc-actions">
                {active !== null && investigation !== null && active < 0 && <button onClick={() => setHint(v => Math.min(v + 1, 3))} disabled={hint >= 3 || solved[active]}>
                  <CircleHelp size={15}/> HINT {hint}/3
                </button>}
                {!solved[active] ? (
                  active !== null && investigation !== null && active < 0 && <button className="primary" onClick={verify} disabled={selected === null || evidenceOpen.length === 0}>
                    VERIFY EVIDENCE <ArrowRight size={15}/>
                  </button>
                ) : (
                  <button className="primary" onClick={() => {
                    setActive(null);
                    setSelected(null);
                    setFeedback('');
                    setError('');
                  }}>
                    {'RETURN TO CHAMBER'} <ArrowRight size={15}/>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DeceptionCinema>
  );
}

export default SpotTheScamRoom;
