import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Binary, CheckCircle2, CircleHelp, LockKeyhole, RotateCcw, X } from 'lucide-react';
import { completeRoom } from '../services/api';
import {
  isArenaSession,
  submitArenaPuzzle,
  requestArenaHint
} from '../services/arenaApi';
import './CodeBreakerRoom.css';

type Props = { sessionId: string; setRoute: (route: string) => void; onRoomComplete: (roomId: string) => void };
// CIPHER_KEY_V6
type Station = 'hub' | 'signal' | 'wheel' | 'key' | 'vault';
type Progress = { signal: boolean; wheel: boolean; key: boolean; vault: boolean };
const INITIAL: Progress = { signal: false, wheel: false, key: false, vault: false };
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CIPHER = 'PHHW PH DW WKH YDXOW'; // MEET ME AT THE VAULT (ROT 3)
const shiftText = (text: string, shift: number) => text.replace(/[A-Z]/g, c => ALPHABET[(ALPHABET.indexOf(c) - shift + 26) % 26]);
const clean = (value: string) => value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
const hints: Record<Exclude<Station, 'hub'>, string[]> = {
  signal: [
    'Har 8 digits ek ASCII letter hain. Pehle har group ko separately dekho.',
    'Binary ko decimal mein convert karo. Example: 01000011 = 67 = C.',
    'Decoded word ek Pakistani favourite drink hai. First letter C hai.'
  ],
  wheel: [
    'Caesar cipher mein alphabet ek fixed number se rotate hota hai.',
    'Hint: vault ke 3 red warning lights hain. Shift slider ko 3 par try karo.',
    'Message ka beginning MEET ME hai. Slider ko rotate karke poori line decode karo.'
  ],
  key: [
    'Ye normal PNG hai, lekin pixels mein data chhupa hai. SCAN IMAGE dabao.',
    'Scanner red-channel ke least significant bits read karta hai.',
    'Scanner output mein BS03: ke baad jo 4 letters hain woh answer hain.'
  ],
  vault: [
    'Vault ke liye teen stations complete karo: hourglass, wheel aur cyan key.',
    'Hourglass se drink, wheel se location aur image se animal fragment mila.',
    'Final key format: DRINK-LOCATION-ANIMAL. Example: TEA-ROOM-CAT.'
  ]
};
const funnyGood = ['NO CAP. Access verified.', 'Bhai, decryption mein toh tumne cook kar diya.', 'System.exe is impressed.'];
const funnyBad = ['Bhai, ye cipher hai, tukka competition nahi. 💀', 'Wrong key. Vault says: skill issue.', 'Almost? Nahi bhai, try again.'];

export const CodeBreakerRoom: React.FC<Props> = ({ sessionId, setRoute, onRoomComplete }) => {
  const storageKey = `blacksite-cipher-v3-${sessionId}`;
  const [progress, setProgress] = useState<Progress>(() => {
    try { return { ...INITIAL, ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; }
    catch { return INITIAL; }
  });
  const [station, setStation] = useState<Station>('hub');
  const [answer, setAnswer] = useState('');
  const [shift, setShift] = useState(0);
  const [hintCount, setHintCount] = useState<Record<string, number>>({ signal: 0, wheel: 0, key: 0, vault: 0 });
  const [scanResult, setScanResult] = useState('');
  const [scanning, setScanning] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [good, setGood] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [videoFailed, setVideoFailed] = useState(false);
  const completeCount = Number(progress.signal) + Number(progress.wheel) + Number(progress.key) + Number(progress.vault);
  const ready = progress.signal && progress.wheel && progress.key;

  // Restore Room Map clearance for a previously completed Cipher Vault.
  useEffect(() => {
    if (!progress.vault) return;
    onRoomComplete('code-breaker');
  }, [progress.vault, onRoomComplete]);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch { /* optional */ } }, [storageKey, progress]);
  const enter = (next: Station) => { if (busy) return; setStation(next); setAnswer(''); setFeedback(''); setError(''); setScanResult(''); };
  const scanImage = async () => {
    setScanning(true); setError('');
    try {
      const img = new Image(); img.src = '/assets/cipher/agent-meow.png';
      await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let decoded = '';
      for (let byte = 0; byte < 10; byte++) {
        let value = 0;
        for (let bit = 0; bit < 8; bit++) value = (value << 1) | (data[(byte * 8 + bit) * 4] & 1);
        decoded += String.fromCharCode(value);
      }
      if (!decoded.startsWith('BS03:')) throw new Error('No signature found');
      setScanResult(decoded);
    } catch { setError('Scanner could not read the image. Try refreshing the room.'); }
    finally { setScanning(false); }
  };
  const revealHint = async () => {
    if (station === 'hub' || busy ||
        progress[station] ||
        hintCount[station] >= 3) return;

    setBusy(true);
    setError('');

    try {
      if (isArenaSession(sessionId)) {
        const result = await requestArenaHint(
          sessionId,
          'cipher-' + station
        );

        setHintCount(old => ({
          ...old,
          [station]: result.record.hints
        }));
      } else {
        setHintCount(old => ({
          ...old,
          [station]: Math.min(
            3, (old[station] || 0) + 1
          )
        }));
      }
    } catch (err) {
      setError(err instanceof Error
        ? err.message : 'Hint unavailable. Retry.');
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();

    if (station === 'hub' || busy ||
        progress[station]) return;

    if (station === 'vault' && !ready) {
      setGood(false);
      setFeedback(
        'Pehle teeno evidence stations decode karo.'
      );
      return;
    }

    setBusy(true);
    setError('');
    setFeedback('');

    try {
      let correct: boolean;
      let reward = '';

      if (isArenaSession(sessionId)) {
        const result = await submitArenaPuzzle(
          sessionId,
          'cipher-' + station,
          [clean(answer)]
        );

        correct = result.correct === true;

        if (correct) {
          reward = result.alreadySolved
            ? ' // Previously verified'
            : ' // +' + result.pointsAwarded + ' XP';
        }
      } else {
        const expected =
          station === 'signal' ? 'CHAI' :
          station === 'wheel' ? 'MEETMEATTHEVAULT' :
          station === 'key' ? 'MEOW' :
          'CHAIVAULTMEOW';

        correct = clean(answer) === expected;
      }

      if (!correct) {
        setGood(false);
        setFeedback(
          funnyBad[Math.floor(
            Math.random() * funnyBad.length
          )]
        );
        return;
      }

      if (station === 'vault') {
        await completeRoom(
          sessionId,
          'code-breaker'
        );

        setProgress(prev => ({
          ...prev, vault: true
        }));

        onRoomComplete('code-breaker');
      } else {
        setProgress(prev => ({
          ...prev, [station]: true
        }));
      }

      setGood(true);
      setFeedback(
        funnyGood[Math.floor(
          Math.random() * funnyGood.length
        )] + reward
      );

    } catch (err) {
      setGood(false);
      setError(err instanceof Error
        ? err.message
        : 'Verification failed. Please retry.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="cv-room">
    <div className="cv-stage" aria-label="Interactive cryptography chamber">
      {!videoFailed && !reducedMotion && <video onLoadedMetadata={(e) => { e.currentTarget.playbackRate = 1; }} className="cv-video" autoPlay muted loop playsInline preload="metadata" onError={() => setVideoFailed(true)}>
        <source src="/assets/cipher/cipher-vault.mp4" type="video/mp4" />
      </video>}
      <div className="cv-shade" />
      <div className="cv-glitch" aria-hidden="true" />
      <header className="cv-top"><div><span className="cv-eyebrow">BLACKSITE // CHAMBER 02</span><h1>THE <em>CIPHER VAULT</em></h1><span className="cv-sub">DECODE THE ROOM · UNLOCK THE UNKNOWN</span></div><button className="cv-exit" onClick={() => setRoute('rooms')}><ArrowLeft size={16}/> ROOM MAP</button></header>
      <div className="cv-counter"><span>ENCRYPTION STATUS</span><strong>{completeCount}/4 DECRYPTED</strong></div>
      <div className="cv-hotspots">
        <button type="button" className={`cv-hotspot cv-hourglass ${progress.signal ? "solved" : ""}`} onClick={() => enter("signal")} aria-label="Open signal puzzle"><span className="cv-object-glow" aria-hidden="true" /><span className="cv-object-marker" aria-hidden="true">01</span><span className="cv-object-tooltip" aria-hidden="true"><strong>INTERCEPT SIGNAL</strong><small>CLICK TO INVESTIGATE</small></span></button>
        <button type="button" className={`cv-hotspot cv-wheel ${progress.wheel ? "solved" : ""}`} onClick={() => enter("wheel")} aria-label="Open wheel puzzle"><span className="cv-object-glow" aria-hidden="true" /><span className="cv-object-marker" aria-hidden="true">02</span><span className="cv-object-tooltip" aria-hidden="true"><strong>DECODE TRANSMISSION</strong><small>CLICK TO INVESTIGATE</small></span></button>
        <button type="button" className={`cv-hotspot cv-key ${progress.key ? "solved" : ""}`} onClick={() => enter("key")} aria-label="Open hidden animal evidence"><span className="cv-object-glow" aria-hidden="true" /><span className="cv-object-marker" aria-hidden="true">03</span><span className="cv-object-tooltip" aria-hidden="true"><strong>SCAN HIDDEN FILE</strong><small>CLICK TO INVESTIGATE</small></span></button>
        <button type="button" className={`cv-hotspot cv-vault ${progress.vault ? "solved" : ""}`} onClick={() => enter("vault")} aria-label="Open vault puzzle"><span className="cv-object-glow" aria-hidden="true" /><span className="cv-object-marker" aria-hidden="true">04</span><span className="cv-object-tooltip" aria-hidden="true"><strong>ACCESS VAULT</strong><small>CLICK TO INVESTIGATE</small></span></button>
      </div>
      <div className="cv-instruction">CLICK THE GLOWING OBJECTS TO INVESTIGATE <span>·</span> SYSTEM ONLINE</div>
    </div>
    {station !== 'hub' && <div className="cv-modal-backdrop" onClick={() => enter('hub')}>
      <section className="cv-panel" role="dialog" aria-modal="true" aria-label={`${station} cryptography puzzle`} onClick={event => event.stopPropagation()}>
        <div className="cv-panel-head"><span>ENCRYPTED NODE // {station === 'signal' ? '01' : station === 'wheel' ? '02' : station === 'key' ? '03' : '04'}</span><button aria-label="Close puzzle" onClick={() => enter('hub')}><X size={20}/></button></div>
        <div className="cv-symbol">{station === 'signal' ? <Binary size={30}/> : station === 'wheel' ? <RotateCcw size={30}/> : station === 'key' ? <Binary size={30}/> : <LockKeyhole size={30}/>}</div>
        <h2>{station === 'signal' ? 'BINARY BRAINROT' : station === 'wheel' ? 'THE ROTATION LAB' : station === 'key' ? 'THE SUS ANIMAL FILE' : 'THE FINAL VAULT'}</h2>
        <p className="cv-story">{station === 'signal' ? 'Hourglass ke andar ek intercepted message mila. Four ASCII bytes decode karo aur secret fragment recover karo.' : station === 'wheel' ? 'A classified meme transmission is Caesar-shifted. Discover the rotation using the three warning lights, then decode the complete message.' : station === 'key' ? 'Agent MEOW has hidden a four-letter access fragment inside an innocent-looking PNG. Use the pixel scanner to extract it. Bro is literally hiding in the pixels.' : 'Three clues are required. Combine the drink, final location, and animal fragment into one access key.'}</p>
        {station === 'signal' && <><div className="cv-code"><small>INTERCEPTED // ASCII 8-BIT</small><code>01000011 01001000 01000001 01001001</code></div><div className="cv-tool">REFERENCE: 01000011 = 67 = C. Har next 8-bit group ek letter banata hai.</div></>}
        {station === 'wheel' && <><div className="cv-code"><small>CAESAR ENCRYPTED MESSAGE</small><code>{CIPHER}</code></div><div className="cv-tool"><div className="cv-slider-row"><strong>DECRYPTION ROTATION</strong><span>−{shift}</span></div><input type="range" min="0" max="25" value={shift} onChange={e => setShift(Number(e.target.value))} aria-label="Caesar rotation"/><div className="cv-decoded">{shiftText(CIPHER, shift)}</div></div></>}
        {station === 'key' && <div className="cv-stego"><img src="/assets/cipher/agent-meow.png" alt="Cartoon orange cat with neon sunglasses, digital evidence file"/><div className="cv-tool"><strong>FORENSIC IMAGE SCANNER // RED LSB</strong><p>PNG pixels can carry hidden data in tiny color-bit changes. Run the scanner to reveal the concealed payload.</p><button type="button" className="cv-scan-button" onClick={scanImage} disabled={scanning}>{scanning ? 'SCANNING…' : 'SCAN IMAGE PIXELS'}</button>{scanResult && <div className="cv-code"><small>EXTRACTED PAYLOAD</small><code>{scanResult}</code></div>}</div></div>}
        {station === 'vault' && <div className="cv-tool"><strong>RECOVERED INTELLIGENCE</strong><div className="cv-fragments"><span>HOURGLASS: {progress.signal ? 'CHAI' : 'LOCKED'}</span><span>CIPHER WHEEL: {progress.wheel ? 'MEET ME AT THE VAULT' : 'LOCKED'}</span><span>CYAN KEY: {progress.key ? 'MEOW' : 'LOCKED'}</span></div><p>Key format: DRINK-LOCATION-ANIMAL (example: TEA-ROOM-CAT).</p></div>}
        {hintCount[station] > 0 && <div className="cv-hint"><CircleHelp size={16}/>{hints[station][hintCount[station] - 1]}</div>}
        {feedback && <div className={`cv-feedback ${good ? 'positive' : ''}`}>{feedback}</div>}
        {error && <div className="cv-feedback" role="alert">{error}</div>}
        {progress[station] ? <div className="cv-complete"><CheckCircle2 size={19}/> NODE DECRYPTED — CLUE SAVED</div> : <form onSubmit={verify} className="cv-form"><label htmlFor="cv-answer">ENTER DECRYPTED RESPONSE</label><div><input id="cv-answer" autoComplete="off" spellCheck={false} required value={answer} onChange={e => setAnswer(e.target.value)} placeholder={station === 'vault' ? 'DRINK-LOCATION' : 'Enter decoded message'}/><button disabled={busy}>{busy ? 'VERIFYING...' : 'DECRYPT'} <ArrowRight size={16}/></button></div></form>}
        <div className="cv-panel-actions"><button onClick={revealHint} disabled={busy || hintCount[station] >= 3 || progress[station]}><CircleHelp size={16}/> HINT {hintCount[station]}/3</button><button onClick={() => enter('hub')}>{progress[station] ? 'RETURN TO CHAMBER' : 'BACK TO CHAMBER'} <ArrowRight size={16}/></button></div>
      </section>
    </div>}
  </div>;
};
