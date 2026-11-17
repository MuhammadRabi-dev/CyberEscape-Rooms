import { useState } from 'react';
import {
  Radio, Fingerprint, ShieldCheck, LockKeyhole,
  ArrowUpRight, Eye, Terminal, ShieldAlert,
  ChevronDown, Activity
} from 'lucide-react';
import './Briefing.css';

interface BriefingProps {
  setRoute: (route: string) => void;
}

const operations = [
  {
    number: '01',
    name: 'GHOSTPRINT',
    type: 'DIGITAL FORENSICS',
    detail: 'Trace digital evidence. Reconstruct the incident.',
    Icon: Eye,
  },
  {
    number: '02',
    name: 'CIPHER',
    type: 'SIGNAL DECRYPTION',
    detail: 'Decode intercepted signals and hidden messages.',
    Icon: Terminal,
  },
  {
    number: '03',
    name: 'DECEPTION',
    type: 'THREAT INTELLIGENCE',
    detail: 'Identify suspicious communications and social engineering.',
    Icon: ShieldAlert,
  },
];

export function Briefing({ setRoute }: BriefingProps) {
  const [decrypted, setDecrypted] = useState(false);
  const [protocolOpen, setProtocolOpen] = useState(false);

  return (
    <section className="red-directive">
      <div className="red-directive-video" aria-hidden="true">
        <video autoPlay muted loop playsInline preload="metadata">
          <source
            src="/assets/briefing/briefing-command.mp4"
            type="video/mp4"
          />
        </video>
      </div>

      <div className="red-directive-shade" aria-hidden="true" />
      <div className="red-directive-scanlines" aria-hidden="true" />

      <div className="red-directive-top">
        <span><Radio size={14} /> BLACKSITE // COMMAND CENTER</span>
        <span className="red-directive-live">
          <i /> ENCRYPTED CHANNEL 07
        </span>
      </div>

      <div className="red-directive-main">
        {!decrypted ? (
          <div className="red-directive-intro" key="encrypted">
            <div className="red-directive-eyebrow">
              <LockKeyhole size={15} />
              PRIORITY TRANSMISSION // LEVEL 07
            </div>

            <div className="red-directive-signal">
              <span />
              <Fingerprint size={44} strokeWidth={1.2} />
              <span />
            </div>

            <h1>TRANSMISSION<br /><em>INTERCEPTED.</em></h1>

            <p>
              An encrypted directive has been recovered from
              the BLACKSITE network. Authorization is required
              to access its contents.
            </p>

            <button
              className="red-directive-button"
              onClick={() => setDecrypted(true)}
            >
              <Fingerprint size={19} />
              DECRYPT TRANSMISSION
              <ArrowUpRight size={19} />
            </button>

            <div className="red-directive-terminal">
              <span>CHANNEL: SECURE_07</span>
              <span>PAYLOAD: ENCRYPTED</span>
              <span>STATUS: AWAITING AUTHORIZATION</span>
            </div>
          </div>
        ) : (
          <div className="red-directive-reveal" key="decrypted">
            <div className="red-directive-eyebrow verified">
              <ShieldCheck size={16} />
              TRANSMISSION DECRYPTED // ACCESS VERIFIED
            </div>

            <h1>THE RED <em>DIRECTIVE.</em></h1>

            <p className="red-directive-story">
              They left traces. They buried the evidence.
              They believed no one would find it.
              <strong> Your mission is to prove them wrong.</strong>
            </p>

            <div className="red-directive-objective">
              <Activity size={17} />
              <span>
                <b>YOUR OBJECTIVE</b>
                Investigate three classified cyber incidents.
                Analyze the evidence. Recover the truth.
              </span>
            </div>

            <div className="red-directive-operations">
              {operations.map(({ number, name, type, detail, Icon }) => (
                <div className="red-directive-operation" key={number}>
                  <div className="red-directive-operation-number">
                    {number}
                  </div>
                  <div className="red-directive-operation-icon">
                    <Icon size={21} />
                  </div>
                  <div className="red-directive-operation-info">
                    <small>{type}</small>
                    <strong>{name}</strong>
                    <span>{detail}</span>
                  </div>
                </div>
              ))}
            </div>

            <button
              className="red-directive-button"
              onClick={() => setRoute('rooms')}
            >
              ENTER BLACKSITE
              <ArrowUpRight size={19} />
            </button>

            <button
              className="red-directive-protocol-toggle"
              onClick={() => setProtocolOpen(!protocolOpen)}
              aria-expanded={protocolOpen}
            >
              <LockKeyhole size={14} />
              MISSION PROTOCOL & ETHICAL NOTICE
              <ChevronDown
                size={16}
                className={protocolOpen ? 'is-open' : ''}
              />
            </button>

            {protocolOpen && (
              <div className="red-directive-protocol">
                <p>
                  <b>No Real Credentials:</b> Never enter real passwords,
                  actual OTPs, or private financial data.
                </p>
                <p>
                  <b>In-Browser Processing:</b> Digital Footprint X-Ray
                  samples are processed entirely client-side and never
                  transmitted or logged.
                </p>
                <p>
                  <b>Simulated Scenarios:</b> Scam examples are fictional
                  and modeled on realistic patterns for educational safety.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="red-directive-bottom">
        <span>BLACKSITE // SECTOR 07</span>
        <span>AUTHORIZED PERSONNEL ONLY</span>
      </div>
    </section>
  );
}
