import { useState, useEffect } from 'react';
import {
  Shield, Radio, Users, Copy, Play,
  Square, Monitor, Trophy, Clock, ArrowLeft
} from 'lucide-react';

import {
  createArena, getArenaState,
  startArena, finishArena
} from '../../services/arenaApi';

import type { ArenaState } from '../../services/arenaApi';
import './HostCommandCenter.css';

function formatDuration(ms: number) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return String(minutes).padStart(2, '0') +
    ':' + String(seconds).padStart(2, '0');
}

interface Props {
  onBack: () => void;
}

export function HostCommandCenter({ onBack }: Props) {
  const [arena, setArena] = useState<ArenaState | null>(null);
  const [hostToken, setHostToken] = useState('');
  const [facultyKey, setFacultyKey] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const projector = new URLSearchParams(
    window.location.search
  ).get('projector');

  const code = projector || arena?.code;

  useEffect(() => {
    if (projector) return;

    try {
      const saved = JSON.parse(
        sessionStorage.getItem('blacksite-arena-host') || 'null'
      );

      if (saved?.code && saved?.hostToken) {
        setHostToken(saved.hostToken);
        getArenaState(saved.code)
          .then(setArena)
          .catch(() => {
            sessionStorage.removeItem('blacksite-arena-host');
            setHostToken('');
          });
      }
    } catch {
      setError('Unable to restore host session.');
    }
  }, [projector]);

  useEffect(() => {
    if (!code) return;

    let active = true;
    let running = false;

    const refresh = async () => {
      if (running) return;
      running = true;

      try {
        const data = await getArenaState(code);

        if (active) {
          setArena(data);
          setError('');
        }
      } catch {
        if (active) setError('Arena connection interrupted.');
      } finally {
        running = false;
      }
    };

    void refresh();

    const timer = setInterval(refresh, 1500);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [code]);

  useEffect(() => {
    if (!arena?.startedAt) {
      setElapsed(0);
      return;
    }

    if (arena.status === 'finished') {
      setElapsed(Math.max(0, Math.floor(
        ((arena.finishedAt ?? arena.serverTime) - arena.startedAt) / 1000
      )));
      return;
    }

    if (arena.status !== 'live') return;

    const start = arena.startedAt;
    const offset = arena.serverTime - Date.now();

    const tick = () => setElapsed(
      Math.max(0, Math.floor((Date.now() + offset - start) / 1000))
    );

    tick();
    const timer = setInterval(tick, 1000);

    return () => clearInterval(timer);
  }, [arena]);

  const launch = async () => {
    if (busy) return;

    if (!facultyKey.trim()) {
      setError('Faculty access key required.');
      return;
    }

    setBusy(true);
    setError('');

    try {
      const result = await createArena(facultyKey);
      setFacultyKey('');

      setArena(result);
      setHostToken(result.hostToken);
      setElapsed(0);

      sessionStorage.setItem(
        'blacksite-arena-host',
        JSON.stringify({
          code: result.code,
          hostToken: result.hostToken
        })
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const control = async (finish = false) => {
    if (!arena || busy || !hostToken) return;

    if (finish && !window.confirm('End this competition?')) return;

    setBusy(true);

    try {
      const state = finish
        ? await finishArena(arena.code, hostToken)
        : await startArena(arena.code, hostToken);

      setArena(state);
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copyCode = async () => {
    if (!arena) return;

    try {
      await navigator.clipboard.writeText(arena.code);
      setCopied(true);
    } catch {
      setError('Copy unavailable. Select the code manually.');
    }
  };

  const openProjector = () => {
    if (!arena) return;

    window.open(
      window.location.pathname + '?projector=' + arena.code,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const rankedPlayers = [...(arena?.players ?? [])].sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;

    const aCompleted = a.completedAt != null;
    const bCompleted = b.completedAt != null;

    if (aCompleted !== bCompleted) {
      return Number(bCompleted) - Number(aCompleted);
    }

    if (aCompleted && bCompleted && a.elapsedMs !== b.elapsedMs) {
      return a.elapsedMs - b.elapsedMs;
    }

    if (a.completedRooms.length !== b.completedRooms.length) {
      return b.completedRooms.length - a.completedRooms.length;
    }

    return a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  });

  const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const seconds = String(elapsed % 60).padStart(2, '0');

  return (
    <section className={`arena-command ${projector ? 'arena-projector' : ''}`}>
      <div className="arena-shell">

        <header className="arena-header">
          <div>
            <span className="arena-kicker">
              <Radio size={16}/> BLACKSITE NETWORK // SECTOR 07
            </span>
            <h1>{projector ? (arena?.status === 'finished' ? 'FINAL RANKINGS' : 'LIVE RANKINGS') : 'COMMAND CENTER'}</h1>
            <p>CLASSROOM COMPETITION SYSTEM</p>
          </div>
          <Shield size={44}/>
        </header>

        {!projector && (
          <button className="arena-button secondary" onClick={onBack}>
            <ArrowLeft size={16}/> RETURN TO BLACKSITE
          </button>
        )}

        {error && (
          <div className="arena-error" role="alert">{error}</div>
        )}

        {!projector &&
          (!arena || arena.status === 'finished') && (
          <div className="cyber-panel p-5 space-y-3">
            <p className="text-xs font-mono text-[#D4B978]">
              RESTRICTED // FACULTY AUTHORIZATION
            </p>

            <label htmlFor="faculty-key"
              className="block text-sm">
              Faculty access key
            </label>

            <input
              id="faculty-key"
              type="password"
              value={facultyKey}
              onChange={e => setFacultyKey(e.target.value)}
              autoComplete="off"
              maxLength={256}
              disabled={busy}
              placeholder="Enter authorized access key"
              className="w-full rounded border border-[#D4B978]/30 bg-[#080B12] p-3 text-[#D9E1EF] font-mono"
            />

            <p className="text-xs text-[#9CC8FF]/70">
              Competition creation requires faculty authorization.
            </p>
          </div>
        )}

        {!arena && !projector && (
          <div className="arena-empty">
            <Shield size={56}/>
            <h2>INITIALIZE ARENA</h2>
            <p>Establish a live classroom competition.</p>
            <button
              className="arena-button"
              onClick={launch}
              disabled={busy}
            >
              {busy ? 'INITIALIZING...' : 'CREATE COMPETITION'}
            </button>
          </div>
        )}

        {!arena && projector && (
          <p>Connecting to the competition...</p>
        )}

        {arena && (
          <>
            <div className="arena-stats">
              <div className="arena-stat">
                <small>MISSION ACCESS CODE</small>
                <strong className="arena-code">{arena.code}</strong>
                {!projector && (
                  <button
                    className="arena-button secondary"
                    onClick={copyCode}
                  >
                    <Copy size={15}/>
                    {copied ? 'COPIED' : 'COPY CODE'}
                  </button>
                )}
              </div>

              <div className="arena-stat">
                <small><Clock size={15}/> MISSION TIMER</small>
                <strong>{minutes}:{seconds}</strong>
                <span className={'arena-status ' + arena.status}>
                  {arena.status.toUpperCase()}
                </span>
              </div>

              <div className="arena-stat">
                <small><Users size={15}/> JOINED OPERATIVES</small>
                <strong>{arena.players.length}</strong>
                <span>MAXIMUM CAPACITY: 100</span>
              </div>
            </div>

            <div className="arena-board">
              <h2><Trophy size={21}/> {
      arena.status === 'finished'
        ? 'FINAL COMPETITION RESULTS'
        : 'LIVE OPERATIVE LEADERBOARD'
    }</h2>

              <div className="arena-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>RANK</th>
                      <th>OPERATIVE</th>
                      <th>CHAMBERS</th>
                      <th>TIME</th>
                      <th>STATUS</th>
                      <th>XP</th>
                    </tr>
                  </thead>

                  <tbody>
                    {rankedPlayers.map((player, index) => (
                      <tr key={player.id}
      className={arena.status === 'finished' && index < 3
        ? `arena-podium-${index + 1}` : undefined}>
                        <td>{String(index + 1).padStart(2, '0')}</td>
                        <td>{player.name}</td>
                        <td>{player.completedRooms.length}/3</td>
                        <td style={{
                          fontFamily: 'monospace',
                          color: player.completedAt
                            ? '#46E6D4' : '#9CC8FF'
                        }}>
                          {formatDuration(player.elapsedMs)}
                        </td>
                        <td style={{
                          color: player.completedAt
                            ? '#46E6D4' : '#8190a5',
                          fontSize: '12px'
                        }}>
                          {player.completedAt
                            ? 'ESCAPED'
                            : arena.status === 'finished'
                              ? 'INCOMPLETE'
                              : arena.status === 'live'
                                ? 'IN PROGRESS'
                                : 'READY'}
                        </td>
                        <td>{player.score} XP</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {arena.players.length === 0 && (
                <p className="arena-waiting">
                  AWAITING OPERATIVE CONNECTIONS
                </p>
              )}
            </div>

            {!projector && (
              <div className="arena-controls">
                {arena.status === 'waiting' && (
                  <button
                    className="arena-button"
                    disabled={busy || !arena.players.length || !hostToken}
                    onClick={() => control()}
                  >
                    <Play size={18}/> START MISSION
                  </button>
                )}

                {arena.status === 'live' && (
                  <button
                    className="arena-button"
                    disabled={busy || !hostToken}
                    onClick={() => control(true)}
                  >
                    <Square size={18}/> END MISSION
                  </button>
                )}

                {arena.status === 'finished' && (
                  <button
                    className="arena-button"
                    disabled={busy}
                    onClick={launch}
                  >
                    CREATE NEW ARENA
                  </button>
                )}

                <button
                  className="arena-button secondary"
                  onClick={openProjector}
                >
                  <Monitor size={18}/> PROJECTOR VIEW
                </button>
              </div>
            )}

            {projector && (
              <button
                className="arena-button secondary"
                onClick={() => {
                  document.documentElement.requestFullscreen()
                    .catch(() => setError('Fullscreen unavailable.'));
                }}
              >
                <Monitor size={18}/> FULLSCREEN
              </button>
            )}
          </>
        )}

        <footer>
          BLACKSITE // LIVE COMPETITION INFRASTRUCTURE
        </footer>
      </div>
    </section>
  );
}
