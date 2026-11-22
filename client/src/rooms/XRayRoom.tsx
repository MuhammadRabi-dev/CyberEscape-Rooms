import React, { useEffect, useRef, useState } from 'react';
import { completeRoom } from '../services/api';
import {
  isArenaSession,
  submitArenaPuzzle,
  requestArenaHint
} from '../services/arenaApi';

type Stage = 'lab' | 'evidence' | 'terminal' | 'identity' | 'report' | 'vault';
type Progress = { evidence: boolean; terminal: boolean; identity: boolean; report: boolean; vault: boolean };
const initial: Progress = { evidence: false, terminal: false, identity: false, report: false, vault: false };
const stages: { id: Exclude<Stage, 'lab'>; label: string; x: string; y: string }[] = [
  { id: 'evidence', label: 'EVIDENCE ARCHIVE', x: '17%', y: '52%' },
  { id: 'terminal', label: 'FORENSIC TERMINAL', x: '49%', y: '70%' },
  { id: 'identity', label: 'IDENTITY DATABASE', x: '80%', y: '51%' },
  { id: 'vault', label: 'SECURITY VAULT', x: '52%', y: '35%' },
];
const logs = [
  { time: '02:21', name: 'Archive download recorded' },
  { time: '02:13', name: 'Conference link opened' },
  { time: '02:24', name: 'Security alert triggered' },
  { time: '02:17', name: 'Unfamiliar device signed in' },
  { time: '02:19', name: 'Research archive accessed' },
];
const timelineAnswer = ['02:13', '02:17', '02:19', '02:21', '02:24'];

function CrimsonNetwork() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0, height = 0, raf = 0;
    let points: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
    const resize = () => {
      width = canvas.clientWidth; height = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(68, Math.max(24, Math.floor(width * height / 17000)));
      points = Array.from({ length: count }, () => ({
        x: Math.random() * width, y: Math.random() * height,
        vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28,
        r: 1.2 + Math.random() * 1.8,
      }));
    };
    const render = () => {
      ctx.clearRect(0, 0, width, height);
      points.forEach((a, i) => {
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 170) {
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(255,45,76,${(1 - d / 170) * .58})`;
            ctx.lineWidth = 1; ctx.stroke();
          }
        }
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = '#ff4266'; ctx.shadowBlur = 19; ctx.shadowColor = '#ff1744'; ctx.fill(); ctx.shadowBlur = 0;
        if (!reduced) {
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
        }
      });
      if (!reduced && !document.hidden) raf = requestAnimationFrame(render);
    };
    const refresh = () => { cancelAnimationFrame(raf); if (!document.hidden) render(); };
    const onResize = () => { resize(); refresh(); };
    resize(); render();
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', refresh);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', refresh); };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

interface XRayRoomProps {
  sessionId: string;
  setRoute: (route: string) => void;
  onRoomComplete: (roomId: string) => void;
}

export const XRayRoom: React.FC<XRayRoomProps> = ({ sessionId, setRoute, onRoomComplete }) => {
  const key = `blacksite-ghostprint-${sessionId}`;
  const [progress, setProgress] = useState<Progress>(() => {
    try { return { ...initial, ...JSON.parse(localStorage.getItem(key) || '{}') }; }
    catch { return initial; }
  });
  const [stage, setStage] = useState<Stage>('lab');
  const [selectedEmail, setSelectedEmail] = useState('');
  const [emailReason, setEmailReason] = useState('');
  const [inspectedEmail, setInspectedEmail] = useState('');
  const [order, setOrder] = useState<string[]>([]);
  const [identity, setIdentity] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [response, setResponse] = useState('');
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [finishError, setFinishError] = useState('');
  const completed = Object.values(progress).filter(Boolean).length;
  const reportReady = progress.evidence && progress.terminal && progress.identity;
  const vaultReady = reportReady && progress.report;

  // Recover room-map clearance from a previously completed vault.
  useEffect(() => {
    if (!progress.vault) return;
    onRoomComplete('x-ray');
  }, [progress.vault, onRoomComplete]);

  const update = (id: keyof Progress) => {
    const next = { ...progress, [id]: true };
    setProgress(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  const go = (id: Stage) => { setStage(id); setFeedback(''); setFinishError(''); };
  const finish = async () => {
    if (!vaultReady || busy) return;
    setBusy(true); setFinishError('');
    try {
      const result = await completeRoom(sessionId, 'x-ray');
      if (result?.success === false) throw new Error('Completion was rejected');
      update('vault');
      onRoomComplete('x-ray');
    } catch {
      setFinishError('Could not record completion. Check the backend connection and retry.');
    } finally { setBusy(false); }
  };
  const verifyPuzzle = async (
    id: 'evidence' | 'terminal' | 'identity' | 'report',
    answer: string[],
    localCorrect: boolean,
    successMessage: string,
    failureMessage: string
  ) => {
    if (busy) return;

    setBusy(true);

    try {
      let correct = localCorrect;
      let awarded = '';

      if (isArenaSession(sessionId)) {
        const result = await submitArenaPuzzle(
          sessionId,
          'xray-' + id,
          answer
        );

        correct = result.correct === true;

        if (correct) {
          awarded = result.alreadySolved
            ? ' // Previously verified'
            : ' // +' + result.pointsAwarded + ' XP';
        }
      }

      if (correct) {
        update(id);
        setFeedback(successMessage + awarded);
      } else {
        setFeedback(failureMessage);
      }
    } catch {
      setFeedback(
        'CONNECTION ERROR // Verification unavailable. Retry.'
      );
    } finally {
      setBusy(false);
    }
  };

  const revealHint = async (
    id: string,
    message: string
  ) => {
    if (busy) return;

    setBusy(true);

    try {
      if (isArenaSession(sessionId)) {
        await requestArenaHint(
          sessionId,
          'xray-' + id
        );
      }

      setFeedback(message);
    } catch {
      setFeedback(
        'CONNECTION ERROR // Hint unavailable. Retry.'
      );
    } finally {
      setBusy(false);
    }
  };

  const card = 'rounded-xl border border-rose-500/25 bg-[#101720]/95 p-5 shadow-[0_12px_40px_#0008]';
  const button = 'rounded-lg border border-rose-400/35 bg-[#1b1d29] px-4 py-3 text-left text-sm text-slate-100 transition hover:border-rose-400 hover:bg-[#30202a]';
  const select = 'mt-2 w-full rounded-lg border border-slate-600 bg-[#0b121b] p-3 text-slate-100';
  const primary = 'rounded-lg bg-rose-500 px-5 py-3 font-bold text-[#17080c] hover:bg-rose-400 disabled:opacity-40';

  return (
    <section className="relative isolate min-h-[calc(100vh-72px)] overflow-hidden bg-[#070a0f] text-slate-100">
      {stage === 'lab' ? (
        <div className="relative min-h-[calc(100vh-72px)] overflow-hidden">
          <video className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline
            poster="/assets/xray/xray-chamber.jpg" aria-hidden="true">
            <source src="/assets/xray/xray-ambient.mp4" type="video/mp4" />
          </video>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#03060bbf] via-transparent to-[#03060bdc]" />
          <div className="relative z-10 flex items-start justify-between gap-3 p-5 md:p-8">
            <div><div className="font-mono text-xs tracking-[.3em] text-rose-400">BLACKSITE / CHAMBER 01</div>
              <h1 className="mt-2 text-2xl font-black tracking-wider md:text-4xl">OPERATION <span className="text-rose-400">GHOSTPRINT</span></h1>
              <p className="mt-2 max-w-lg text-sm text-slate-300">Investigate the breach. Recover the truth. Unlock the vault.</p></div>
            <button className={button} onClick={() => setRoute('rooms')}>← ROOM MAP</button>
          </div>
          <div className="absolute inset-x-0 bottom-6 z-10 px-5 text-center text-xs text-slate-300">SELECT A STATION TO INVESTIGATE · {completed}/5 VERIFIED</div>
          {stages.map(s => (
            <button key={s.id} type="button" onClick={() => go(s.id)}
              style={{ left: s.x, top: s.y, transform: 'translate(-50%,-50%)' }}
              className="absolute z-10 max-w-[38vw] rounded-md border border-rose-400/70 bg-[#090c13d9] px-2 py-2 text-center font-mono text-[10px] font-bold tracking-wide text-rose-100 shadow-[0_0_22px_#f43f5e55] transition hover:scale-105 hover:bg-rose-900/80 md:px-4 md:text-xs">
              <span className="mr-1 text-rose-400">{progress[s.id] ? '✓' : '◇'}</span>{s.label}
            </button>
          ))}
          <button onClick={() => go('report')} className="absolute bottom-16 right-5 z-10 rounded-lg border border-rose-400/50 bg-[#090c13e8] px-4 py-3 text-xs font-bold text-rose-100 hover:bg-rose-900/70">INCIDENT REPORT →</button>
        </div>
      ) : (
        <div className="relative min-h-[calc(100vh-72px)]">
          <CrimsonNetwork />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070a0f66] via-[#070a0f22] to-[#070a0faa]" />
          <main className="relative z-10 mx-auto max-w-5xl px-4 py-8 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><div className="font-mono text-xs tracking-[.25em] text-rose-400">XR-001 / FORENSIC INVESTIGATION</div>
                <h2 className="mt-2 text-3xl font-black uppercase">{stage === 'evidence' ? 'Evidence Archive' : stage === 'terminal' ? 'Forensic Terminal' : stage === 'identity' ? 'Identity Database' : stage === 'report' ? 'Incident Report' : 'Security Vault'}</h2></div>
              <button className={button} onClick={() => go('lab')}>← RETURN TO LAB</button>
            </div>
            <div className="my-6 flex gap-2">{Object.values(progress).map((done, i) => <div key={i} className={`h-1.5 flex-1 rounded ${done ? 'bg-emerald-400' : 'bg-rose-500/35'}`} />)}</div>
            {stage === 'evidence' && <>
              <div className={card}><div className="font-mono text-xs text-rose-400">CASE BRIEF / 02:11</div><p className="mt-3 text-slate-300">Analyst Ayaan Malik received a conference invitation at 02:11. A link was opened at 02:13. Examine the recovered mailbox and identify the suspicious sender using evidence rather than assumptions.</p></div>
              <div className={card + ' mt-4'}><h3 className="mb-4 text-lg font-bold">RECOVERED EMAILS</h3>
                <div className="grid gap-3 md:grid-cols-3">{[
                  ['a','E-01','Weekly Team Notes','operations@blacksite.example','01:48'],
                  ['b','E-02','Conference Access Required','registration@cyber-summit-access.example','02:11'],
                  ['c','E-03','Security Awareness Digest','training@blacksite.example','02:26'],
                ].map(([id,code,title,from,time]) => <button key={id} className={`${button} ${inspectedEmail===id?'border-rose-400':''}`} onClick={() => setInspectedEmail(id)}>
                  <span className="font-mono text-xs text-rose-400">{code}</span><strong className="my-3 block">{title}</strong><span className="break-all text-xs text-slate-400">{from}<br />{time}</span></button>)}</div>
                {inspectedEmail && <div className="mt-4 rounded-lg border border-slate-700 bg-[#090e16] p-4 font-mono text-xs leading-7 text-slate-300">
                  {inspectedEmail==='a' ? 'From: operations@blacksite.example\nSubject: Weekly Team Notes\nLinks: None' : inspectedEmail==='b' ? 'From: registration@cyber-summit-access.example\nDate: 02:11\nClaimed organizer: Cyber Summit\nPublished organizer domain: cybersummit.example\nLink: https://cyber-summit-access.example/verify\nMessage: Verify your badge immediately.' : 'From: training@blacksite.example\nSubject: Security Awareness Digest\nLinks: None'}
                </div>}</div>
              <div className={card + ' mt-4'}><h3 className="font-bold">SUBMIT EVIDENCE</h3>
                <label className="mt-4 block text-sm">Suspicious message<select className={select} value={selectedEmail} onChange={e=>setSelectedEmail(e.target.value)}><option value="">Choose file</option><option value="a">E-01</option><option value="b">E-02</option><option value="c">E-03</option></select></label>
                <label className="mt-4 block text-sm">Strongest reason<select className={select} value={emailReason} onChange={e=>setEmailReason(e.target.value)}><option value="">Choose reasoning</option><option value="time">Late-night timing alone proves an attack</option><option value="domain">Sender domain differs from the organizer's published domain</option><option value="urgent">Urgency alone proves compromise</option></select></label>
                <div className="mt-5 flex flex-wrap gap-3"><button className={primary} disabled={busy || progress.evidence}
    onClick={() => void verifyPuzzle(
      'evidence',
      [selectedEmail, emailReason],
      selectedEmail === 'b' && emailReason === 'domain',
      'E-02 verified. The domain mismatch supports suspicion, not definitive attribution.',
      'Not verified. Compare the actual sender domain with the published organizer domain.'
    )}>VERIFY EVIDENCE</button><button className={button} disabled={busy || progress.evidence}
    onClick={() => void revealHint(
      'evidence',
      'Hint: Look closely at the two conference domains. They are not identical.'
    )}>HINT</button></div></div>
            </>}
            {stage === 'terminal' && <div className={card}><p className="font-mono text-xs text-rose-400">LOG RECONSTRUCTION / FIVE EVENTS</p><p className="my-4 text-slate-300">The conference email arrived at 02:11. Select the remaining events in chronological order.</p>
              <div className="grid gap-3 md:grid-cols-2">{logs.filter(l=>!order.includes(l.time)).map(l=><button key={l.time} className={button} onClick={()=>setOrder(v=>[...v,l.time])}>{l.name}</button>)}</div>
              <div className="my-4 rounded-lg bg-[#080e16] p-4 font-mono text-sm text-rose-200">{order.join(' → ') || 'No events selected'}</div>
              <div className="flex flex-wrap gap-3"><button className={button} onClick={()=>{setOrder([]);setFeedback('')}}>RESET</button><button className={primary} disabled={busy || progress.terminal}
    onClick={() => void verifyPuzzle(
      'terminal',
      order,
      JSON.stringify(order) === JSON.stringify(timelineAnswer),
      'Timeline verified: link, login, archive access, download, alert.',
      'Sequence incorrect. Recheck the timestamps and try again.'
    )}>VERIFY TIMELINE</button><button className={button} disabled={busy || progress.terminal}
    onClick={() => void revealHint(
      'terminal',
      'Hint: The earliest event is the link opening at 02:13.'
    )}>HINT</button></div></div>}
            {stage === 'identity' && <div className={card}><p className="font-mono text-xs text-rose-400">IDENTITY TELEMETRY</p><pre className="my-5 overflow-x-auto whitespace-pre-wrap rounded-lg border border-slate-700 bg-[#080e16] p-4 text-xs leading-7 text-slate-300">{`ACCOUNT: ayaan@blacksite.example\n\nSESSION A / 01:55 / Registered workstation\nSESSION B / 02:17 / Unrecognized browser and device\nSESSION C / 08:30 / Registered workstation`}</pre>
              <p className="mb-3">Which assessment is supported?</p>{[['a','Session A proves compromise.'],['b','Session B requires investigation; the unfamiliar device alone is not conclusive proof.'],['c','All successful logins are malicious.']].map(([id,label])=><label key={id} className="mb-3 block rounded-lg border border-slate-700 bg-[#101720] p-4 text-sm"><input type="radio" name="identity" checked={identity===id} onChange={()=>setIdentity(id)} className="mr-3 accent-rose-500" />{label}</label>)}
              <button className={primary} disabled={busy || progress.identity}
    onClick={() => void verifyPuzzle(
      'identity',
      [identity],
      identity === 'b',
      'Identity findings verified. Preserve logs and investigate the unfamiliar session.',
      'Not verified. Avoid claiming more than the available evidence supports.'
    )}>VERIFY FINDINGS</button></div>}
            {stage === 'report' && <div className={card}>{!reportReady ? <><h3 className="text-xl font-bold text-rose-300">REPORT LOCKED</h3><p className="mt-3 text-slate-300">Complete Evidence Archive, Forensic Terminal and Identity Database first.</p></> : <><p className="font-mono text-xs text-rose-400">INCIDENT ASSESSMENT / XR-001</p><p className="my-4">Select the most defensible conclusion.</p>
              { [['a','The archive download proves who operated the device.'],['b','The email, unfamiliar login and archive activity support a possible compromise requiring investigation.'],['c','A successful login rules out compromise.']].map(([id,label])=><label key={id} className="mb-3 block rounded-lg border border-slate-700 bg-[#101720] p-4 text-sm"><input type="radio" name="conclusion" checked={conclusion===id} onChange={()=>setConclusion(id)} className="mr-3 accent-rose-500" />{label}</label>)}
              <p className="my-4">Recommended response:</p>{[['a','Ignore the incident.'],['b','Preserve logs, review sessions and escalate to the security team.']].map(([id,label])=><label key={id} className="mb-3 block rounded-lg border border-slate-700 bg-[#101720] p-4 text-sm"><input type="radio" name="response" checked={response===id} onChange={()=>setResponse(id)} className="mr-3 accent-rose-500" />{label}</label>)}
              <button className={primary} disabled={busy || progress.report}
    onClick={() => void verifyPuzzle(
      'report',
      [conclusion, response],
      conclusion === 'b' && response === 'b',
      'Incident report accepted. Vault authorization granted.',
      'Report rejected. Base your conclusion and response on the collected evidence.'
    )}>SUBMIT INCIDENT REPORT</button></>}</div>}
            {stage === 'vault' && <div className={card}>{progress.vault ? <><h3 className="text-3xl font-black text-emerald-300">CHAMBER 01 CLEARED ✓</h3><p className="my-4 text-slate-300">Operation Ghostprint investigation complete. The security vault is unlocked.</p><button className={primary} onClick={()=>setRoute('rooms')}>CONTINUE TO ROOM MAP →</button></> : !vaultReady ? <><h3 className="text-2xl font-bold text-rose-300">ACCESS DENIED</h3><p className="mt-3 text-slate-300">Complete all investigation stages and submit the incident report to unlock the vault.</p></> : <><h3 className="text-2xl font-bold text-emerald-300">ACCESS AUTHORIZED</h3><p className="my-4 text-slate-300">All four investigation requirements verified. Unlock the chamber to record room completion.</p><button className={primary} disabled={busy} onClick={finish}>{busy?'RECORDING COMPLETION...':'UNLOCK SECURITY VAULT'}</button>{finishError&&<p role="alert" className="mt-4 text-rose-300">{finishError}</p>}</>}</div>}
            {feedback && <div role="status" className="mt-4 rounded-lg border border-rose-400/40 bg-[#101720] p-4 text-sm text-rose-100">{feedback}</div>}
            {stage!=='vault' && progress[stage] && <button className={primary+' mt-5'} onClick={()=>go('lab')}>✓ VERIFIED — RETURN TO LAB</button>}
          </main>
        </div>
      )}
    </section>
  );
};
