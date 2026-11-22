
import { useEffect, useState } from 'react';
import './CinematicTransition.css';

type Props = {
  destination: string;
};

const scenes: Record<string, [string, string, string]> = {
  landing: ['RETURNING TO BASE', 'BLACKSITE // HOME', 'SYSTEM RESTORED'],
  briefing: ['CLASSIFIED DIRECTIVE', 'MISSION BRIEFING', 'DECRYPTING ORDERS'],
  rooms: ['ENTERING SECTOR 07', 'FACILITY BREACH', 'CLEARANCE VERIFIED'],
  'rooms/x-ray': ['FORENSIC CHAMBER', 'GHOSTPRINT', 'INITIALIZING X-RAY'],
  'rooms/code-breaker': ['SIGNAL CHAMBER', 'CIPHER', 'DECRYPTION ONLINE'],
  'rooms/spot-the-scam': ['THREAT CHAMBER', 'DECEPTION', 'ANALYSIS ONLINE'],
  debrief: ['MISSION ARCHIVED', 'FINAL DEBRIEF', 'SYNCHRONIZING RESULTS'],
  about: ['ACCESSING ARCHIVES', 'BLACKSITE INTELLIGENCE', 'RETRIEVING RECORDS']
};

export function CinematicTransition({ destination }: Props) {
  const [progress, setProgress] = useState(0);
  const [title, subtitle, status] = scenes[destination] ?? scenes.rooms;

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const update = (now: number) => {
      setProgress(Math.min(100, Math.floor((now - start) / 13)));
      if (now - start < 1300) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [destination]);

  return (
    <div className="blacksite-transition" role="status"
         aria-label={`Opening ${subtitle}`}>
      <div className="bt-noise" />
      <div className="bt-grid" />
      <div className="bt-door bt-door-left" />
      <div className="bt-door bt-door-right" />

      <div className="bt-content">
        <div className="bt-eyebrow">
          <span className="bt-dot" />
          BLACKSITE // SECURE CONNECTION
        </div>

        <div className="bt-target" aria-hidden="true">
          <div className="bt-ring bt-ring-one" />
          <div className="bt-ring bt-ring-two" />
          <div className="bt-ring bt-ring-three" />
          <div className="bt-target-core">✦</div>
        </div>

        <p className="bt-title">{title}</p>
        <h1 className="bt-heading" data-text={subtitle}>{subtitle}</h1>
        <p className="bt-status">{status}</p>

        <div className="bt-progress">
          <div className="bt-progress-fill" style={{width: `${progress}%`}} />
        </div>
        <div className="bt-progress-label">
          <span>ESTABLISHING SECURE LINK</span>
          <span>{progress}%</span>
        </div>
      </div>

      <div className="bt-scan" aria-hidden="true" />
      <div className="bt-corner bt-corner-tl" />
      <div className="bt-corner bt-corner-tr" />
      <div className="bt-corner bt-corner-bl" />
      <div className="bt-corner bt-corner-br" />
    </div>
  );
}
