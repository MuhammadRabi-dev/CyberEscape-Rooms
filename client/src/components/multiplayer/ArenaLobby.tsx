import { useEffect, useState } from 'react';
import {
  ShieldCheck, Lock, Users, Radio,
  UserRound, ArrowLeft
} from 'lucide-react';

import { getArenaState } from '../../services/arenaApi';

import type {
  ArenaMembership,
  ArenaState
} from '../../services/arenaApi';

import './ArenaLobby.css';

interface Props {
  membership: ArenaMembership;
  onBack: () => void;
  onAuthorized?: (state: ArenaState) => void;
}

export function ArenaLobby({
  membership,
  onBack,
  onAuthorized
}: Props) {
  const [arena, setArena] =
    useState<ArenaState>(membership);

  const [error, setError] = useState('');

  const me = arena.players.find(
    p => p.id === membership.playerId
  );

  useEffect(() => {
    let active = true;
    let running = false;

    const refresh = async () => {
      if (running) return;

      running = true;

      try {
        const state = await getArenaState(
          membership.code
        );

        if (active) {
          setArena(state);
          setError('');
        }
      } catch {
        if (active) {
          setError('Connection interrupted. Reconnecting...');
        }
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
  }, [membership.code]);

  useEffect(() => {
    if (
      !error &&
      (arena.status === 'live' ||
       arena.status === 'finished') &&
      arena.startedAt !== null &&
      me
    ) {
      onAuthorized?.(arena);
    }
  }, [arena, error, me, onAuthorized]);

  return (
    <section className="player-arena">
      <div className="player-arena-shell">

        <header className="player-arena-header">
          <span>
            <Radio size={16}/>
            BLACKSITE // ARENA ACCESS
          </span>

          <small>
            {error ? 'RECONNECTING' : 'CONNECTED'}
          </small>
        </header>

        <div className="player-arena-scanner">
          <div className="scanner-ring"/>
          <div className="scanner-ring second"/>
          <ShieldCheck size={65}/>
        </div>

        <h1>ACCESS GRANTED</h1>
        <p>OPERATIVE IDENTITY REGISTERED</p>

        <h2 className="operative-name">
          {me?.name || 'OPERATIVE'}
        </h2>

        <div className="player-arena-stats">
          <div>
            <small>MISSION CODE</small>
            <strong>{arena.code}</strong>
          </div>

          <div>
            <small>JOINED OPERATIVES</small>
            <strong>{arena.players.length}</strong>
          </div>
        </div>

        <div className="player-roster">
          <h3><Users size={18}/> OPERATIVE NETWORK</h3>

          {arena.players.map(player => (
            <div className="player-roster-row"
                 key={player.id}>

              <UserRound size={18}/>

              <span>
                {player.name}
                {player.id === membership.playerId
                  && ' (YOU)'}
              </span>

              <small>● READY</small>
            </div>
          ))}
        </div>

        <div className={'player-arena-status ' + arena.status}>
          <Lock size={26}/>

          <strong>
            {arena.status === 'waiting'
              ? 'AWAITING HOST AUTHORIZATION'
              : arena.status === 'live'
                ? 'MISSION AUTHORIZED'
                : 'MISSION TERMINATED'}
          </strong>

          <p>
            {arena.status === 'waiting'
              ? 'Stand by for mission initialization.'
              : arena.status === 'live'
                ? 'Host has initialized the competition.'
                : 'Competition has ended. Retrieving final results.'}
          </p>
        </div>

        {error && (
          <p role="alert" className="player-arena-error">
            {error}
          </p>
        )}

        {arena.status === 'finished' && (
          <button className="player-exit" onClick={onBack}>
            <ArrowLeft size={17}/> RETURN TO BLACKSITE
          </button>
        )}

        <footer>
          SECTOR 07 // OPERATIVE DEPLOYMENT SYSTEM
        </footer>
      </div>
    </section>
  );
}
