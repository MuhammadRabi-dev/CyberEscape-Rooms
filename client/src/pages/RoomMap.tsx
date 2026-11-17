import React, { useState } from 'react';
import { Eye, Terminal, ShieldAlert, LockKeyhole, X, ArrowUpRight, CheckCircle2, Radio, Fingerprint } from 'lucide-react';
import './RoomMap.css';

interface RoomMapProps {
  completedRooms: string[];
  setRoute: (route: string) => void;
  score: number;
}

type Mission = {
  id: number;
  roomId: string;
  route: string;
  name: string;
  codename: string;
  category: string;
  objective: string;
  Icon: typeof Eye;
};

const missions: Mission[] = [
  { id: 1, roomId: 'x-ray', route: 'rooms/x-ray', name: 'Digital Footprint X-Ray', codename: 'GHOSTPRINT', category: 'FORENSIC INVESTIGATION', objective: 'Trace recovered evidence and reconstruct the digital incident hidden inside BLACKSITE.', Icon: Eye },
  { id: 2, roomId: 'code-breaker', route: 'rooms/code-breaker', name: 'Code Breaker', codename: 'CIPHER', category: 'SIGNAL DECRYPTION', objective: 'Decode intercepted transmissions and uncover the meaning concealed within the signal.', Icon: Terminal },
  { id: 3, roomId: 'spot-the-scam', route: 'rooms/spot-the-scam', name: 'Spot the Scam', codename: 'DECEPTION', category: 'THREAT INTELLIGENCE', objective: 'Investigate suspicious communications and identify social engineering traps.', Icon: ShieldAlert },
];

export const RoomMap: React.FC<RoomMapProps> = ({ completedRooms, setRoute, score }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [breaching, setBreaching] = useState(false);

  const launchMission = (route: string) => {
    if (breaching) return;
    setBreaching(true);

    window.setTimeout(() => {
      setRoute(route);
    }, 2200);
  };
  const completed = missions.filter(m => completedRooms.includes(m.roomId)).length;
  const isUnlocked = (id: number) => id === 1 || completedRooms.includes(missions[id - 2].roomId);
  const current = selected === null ? null : missions[selected - 1];
  const currentUnlocked = current ? isUnlocked(current.id) : false;

  return (
    <main className="breach-scene">
      <div className="breach-video" aria-hidden="true">
        <video autoPlay muted loop playsInline preload="metadata">
          <source src="/assets/roommap/blacksite-nexus.mp4" type="video/mp4" />
        </video>
      </div>
      <div className="breach-vignette" aria-hidden="true" />
      <div className="breach-scanlines" aria-hidden="true" />

      <header className="breach-topline">
        <div className="breach-brand"><Radio size={14} /> BLACKSITE <span>// SECTOR 07</span></div>
        <div className="breach-live"><i /> LIVE FACILITY FEED <span>CAM 03</span></div>
      </header>

      <div className="breach-intro">
        <span>RESTRICTED ACCESS / OPERATIONAL SECTOR</span>
        <h1>CHOOSE YOUR <em>ENTRY POINT</em></h1>
        <p>Locate a chamber. Inspect its classified mission file.</p>
      </div>

      <div className="breach-hotspots" aria-label="Facility chamber access points">
        {missions.map((mission) => {
          const unlocked = isUnlocked(mission.id);
          const done = completedRooms.includes(mission.roomId);
          const Icon = mission.Icon;
          return (
            <button
              key={mission.id}
              type="button"
              className={`breach-hotspot breach-hotspot-${mission.id} ${selected === mission.id ? 'is-selected' : ''} ${unlocked ? 'is-unlocked' : 'is-locked'}`}
              onClick={() => setSelected(mission.id)}
              aria-label={`Inspect ${mission.name}, ${done ? 'completed' : unlocked ? 'unlocked' : 'locked'}`}
              aria-pressed={selected === mission.id}
            >
              <span className="breach-reticle"><span className="breach-reticle-core">{done ? <CheckCircle2 size={22} /> : unlocked ? <Icon size={24} /> : <LockKeyhole size={20} />}</span></span>
              <span className="breach-hotspot-label"><small>ACCESS POINT 0{mission.id}</small><strong>{mission.codename}</strong><small className="breach-hotspot-state">{done ? '● CLEARED' : unlocked ? '● SIGNAL ACTIVE' : '◈ ACCESS SEALED'}</small></span>
            </button>
          );
        })}
      </div>

      {current && (
        <div className="breach-dossier-backdrop" onClick={() => setSelected(null)}>
          <aside className="breach-dossier" role="dialog" aria-modal="true" aria-label={`${current.codename} mission dossier`} onClick={e => e.stopPropagation()}>
            <div className="breach-dossier-top"><span>CLASSIFIED DOSSIER // 0{current.id}</span><button type="button" aria-label="Close dossier" onClick={() => setSelected(null)}><X size={19}/></button></div>
            <div className="breach-dossier-icon">{currentUnlocked ? <current.Icon size={30} /> : <LockKeyhole size={30} />}</div>
            <div className="breach-dossier-kicker">{current.category}</div>
            <h2>{current.codename}</h2>
            <h3>{current.name}</h3>
            <p>{current.objective}</p>
            <div className="breach-dossier-status"><span>SECURITY CLEARANCE</span><strong>{completedRooms.includes(current.roomId) ? 'MISSION CLEARED' : currentUnlocked ? 'ACCESS GRANTED' : 'ACCESS DENIED'}</strong></div>
            {currentUnlocked ? (
              <button className="breach-launch" type="button" onClick={() => launchMission(current.route)}>{completedRooms.includes(current.roomId) ? 'REPLAY MISSION' : 'INITIATE BREACH'} <ArrowUpRight size={18}/></button>
            ) : (
              <div className="breach-locked-note"><LockKeyhole size={16}/> Complete Chamber 0{current.id - 1} to unlock this mission.</div>
            )}
            <div className="breach-dossier-footer">BLACKSITE // AUTHORIZED PERSONNEL ONLY</div>
          </aside>
        </div>
      )}

      {breaching && (
        <div className="blacksite-breach-transition" role="status" aria-live="polite">
          <div className="blacksite-breach-scan" />
          <div className="blacksite-breach-content">
            <div className="blacksite-breach-ring">
              <Fingerprint size={62} strokeWidth={1.2} />
            </div>
            <div className="blacksite-breach-eyebrow">
              BLACKSITE // SECURITY PROTOCOL
            </div>
            <h2>ACCESS <span>GRANTED</span></h2>
            <p>INITIALIZING CLASSIFIED CHAMBER</p>
            <div className="blacksite-breach-progress">
              <span />
            </div>
            <small>ESTABLISHING SECURE CONNECTION...</small>
          </div>
        </div>
      )}

      <footer className="breach-footer">
        <div className="breach-footer-stat"><small>OPERATION SCORE</small><strong>{score}</strong></div>
        <div className="breach-progress"><span>CHAMBER CLEARANCE</span><div className="breach-progress-bars">{missions.map(m => <i key={m.id} className={completedRooms.includes(m.roomId) ? 'cleared' : ''} />)}</div><span>{completed} / 3 CLEARED</span></div>
        <div className="breach-footer-stat breach-footer-right"><small>FACILITY STATUS</small><strong><Fingerprint size={16}/> ACTIVE</strong></div>
      </footer>
      {completed === 3 && <button type="button" className="breach-debrief" onClick={() => setRoute('debrief')}>ALL CHAMBERS CLEARED — OPEN DEBRIEF <ArrowUpRight size={16}/></button>}
    </main>
  );
};
