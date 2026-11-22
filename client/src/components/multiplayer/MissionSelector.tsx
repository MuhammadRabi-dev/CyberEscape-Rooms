import { useState } from 'react';
import { UserRound, Users, Fingerprint, ArrowRight, X } from 'lucide-react';
import './MissionSelector.css';

export type MissionMode = 'solo' | 'multiplayer';

interface Props {
  onClose: () => void;
  onSelect: (
    mode: MissionMode,
    username: string,
    code: string
  ) => void;
}

export function MissionSelector({ onClose, onSelect }: Props) {
  const [mode, setMode] = useState<MissionMode>('solo');
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');

  const valid =
    username.trim().length >= 2 &&
    (mode === 'solo' || /^[A-F0-9]{6}$/.test(code));

  return (
    <div className="mission-selector-overlay">
      <form
        className="mission-selector-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Select mission mode"
        onSubmit={e => {
          e.preventDefault();
          if (valid) onSelect(mode, username.trim(), code);
        }}
      >
        <div className="mission-selector-header">
          <span><Fingerprint size={18}/> BLACKSITE // ACCESS TERMINAL</span>
          <button type="button" onClick={onClose} aria-label="Close"><X/></button>
        </div>

        <h2>SELECT YOUR PROTOCOL</h2>
        <p>Choose your operational deployment.</p>

        <div className="mission-mode-grid">
          <button
            type="button"
            className={`mission-mode solo ${mode === 'solo' ? 'selected' : ''}`}
            onClick={() => setMode('solo')}
          >
            <UserRound size={32}/>
            <strong>SOLO OPERATIVE</strong>
            <small>Independent mission</small>
            <span>{mode === 'solo' ? '● SELECTED' : '○ SELECT'}</span>
          </button>

          <button
            type="button"
            className={`mission-mode multiplayer ${mode === 'multiplayer' ? 'selected' : ''}`}
            onClick={() => setMode('multiplayer')}
          >
            <Users size={32}/>
            <strong>BLACKSITE ARENA</strong>
            <small>Live competition</small>
            <span>{mode === 'multiplayer' ? '● SELECTED' : '○ SELECT'}</span>
          </button>
        </div>

        <label htmlFor="operative-name">OPERATIVE USERNAME</label>
        <input
          id="operative-name"
          value={username}
          onChange={e => setUsername(e.target.value)}
          placeholder="Enter your username"
          maxLength={24}
          required
          minLength={2}
        />

        {mode === 'multiplayer' && (
          <>
            <label htmlFor="mission-code">MISSION ACCESS CODE</label>
            <input
              id="mission-code"
              value={code}
              onChange={e => setCode(
                e.target.value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0,6)
              )}
              placeholder="XXXXXX"
              maxLength={6}
              required
            />
          </>
        )}

        <button
          type="submit"
          disabled={!valid}
          className={`mission-launch ${mode}`}
        >
          {mode === 'solo'
            ? 'INITIALIZE SOLO MISSION'
            : 'AUTHENTICATE & JOIN ARENA'}
          <ArrowRight size={19}/>
        </button>

        <div className="mission-selector-footer">
          SECTOR 07 // SECURE ACCESS PROTOCOL
        </div>
      </form>
    </div>
  );
}
