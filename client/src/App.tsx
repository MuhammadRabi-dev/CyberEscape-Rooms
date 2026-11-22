import { MissionTelemetry } from './components/telemetry/MissionTelemetry';
import { RecoverySequence } from './components/recovery/RecoverySequence';
import { FacilityAccess } from './components/facility/FacilityAccess';
import { useState, useEffect, useRef, useCallback } from 'react';
import { CinematicTransition } from './components/transitions/CinematicTransition';
import { Navbar } from './components/Navbar';
import { HostCommandCenter } from './components/multiplayer/HostCommandCenter';
import { Landing } from './pages/Landing';
import { MissionSelector } from './components/multiplayer/MissionSelector';
import { ArenaLobby } from './components/multiplayer/ArenaLobby';
import {
  joinArena,
  deployArena,
  getArenaState,
  bindArenaSession
} from './services/arenaApi';
import type { ArenaMembership } from './services/arenaApi';
import { Briefing } from './pages/Briefing';
import { RoomMap } from './pages/RoomMap';
import { Debrief } from './pages/Debrief';
import { CertificateVerification } from './pages/CertificateVerification';
import { About } from './pages/About';
import { XRayRoom } from './rooms/XRayRoom';
import { CodeBreakerRoom } from './rooms/CodeBreakerRoom';
import { SpotTheScamRoom } from './rooms/SpotTheScamRoom';
import { createSession } from './services/api';
import type { GameSession } from './types';

const PROGRESS_KEY = 'blacksite-solo-v2:';
const ARENA_RESUME_KEY = 'blacksite-arena-player-v1';

function loadArenaMembership(): ArenaMembership | null {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('projector') ||
        params.has('verify') ||
        params.has('host')) return null;

    const raw = localStorage.getItem(ARENA_RESUME_KEY);
    if (!raw) return null;

    const member = JSON.parse(raw) as ArenaMembership;

    if (!/^[A-F0-9]{6}$/.test(member.code) ||
        typeof member.playerId !== 'string' ||
        typeof member.playerToken !== 'string' ||
        !/^[a-f0-9]{64}$/.test(member.playerToken) ||
        !Array.isArray(member.players)) return null;

    return member;
  } catch {
    return null;
  }
}

function saveArenaMembership(member: ArenaMembership) {
  try {
    localStorage.setItem(
      ARENA_RESUME_KEY,
      JSON.stringify(member)
    );
  } catch {
    console.warn('Session persistence unavailable');
  }
}

function clearArenaMembership() {
  try {
    localStorage.removeItem(ARENA_RESUME_KEY);
  } catch {
    console.warn('Unable to clear saved session');
  }
}

function playerKey(username: string) {
  return PROGRESS_KEY + encodeURIComponent(username.trim().toLowerCase());
}

type SavedProgress = {
  session: GameSession;
  score: number;
  completedRooms: string[];
};

function loadProgress(username: string): SavedProgress | null {
  try {
    const raw = localStorage.getItem(playerKey(username));
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') return null;
    const value = data as Partial<SavedProgress>;
    if (!value.session || typeof value.session.id !== 'string') return null;
    if (!Array.isArray(value.completedRooms)) return null;
    if (typeof value.score !== 'number') return null;
    return {
      session: value.session,
      score: value.score,
      completedRooms: value.completedRooms.filter(
        (room): room is string =>
          typeof room === 'string' &&
          ['x-ray', 'code-breaker', 'spot-the-scam'].includes(room)
      )
    };
  } catch {
    return null;
  }
}

function saveProgress(data: SavedProgress): void {
  try {
    if (!data.session.username ||
        data.session.mode !== 'solo') return;
    localStorage.setItem(
      playerKey(data.session.username),
      JSON.stringify(data)
    );
  } catch (error) {
    console.warn('Progress could not be saved:', error);
  }
}


export function App() {
  const [route, setActualRoute] = useState<string>('landing');
  const [facilityOpening, setFacilityOpening] = useState(false);
  const [transitionTo, setTransitionTo] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const routeRef = useRef('landing');
  const [showSelector, setShowSelector] = useState(false);
  const [arenaMembership, setArenaMembership] =
    useState<ArenaMembership | null>(loadArenaMembership);

  const resumingArena = useRef(
    arenaMembership !== null
  );

  const [resumeError, setResumeError] = useState('');
  const [initializing, setInitializing] = useState(false);
  const authenticated = useRef(false);

  const [clockOffsetMs, setClockOffsetMs] =
    useState(0);

  const recoveredArenaRooms = useRef<Set<string>>(
    new Set()
  );
  const deploying = useRef(false);
  const [arenaDeployed, setArenaDeployed] =
    useState(false);

  const setRoute = (nextRoute: string) => {
    if (session?.mode === 'multiplayer' &&
        session.stoppedAt &&
        (nextRoute === 'briefing' ||
         nextRoute === 'rooms' ||
         nextRoute.startsWith('rooms/'))) {
      nextRoute = 'debrief';
    }
    if (!authenticated.current &&
        nextRoute !== 'landing' &&
        nextRoute !== 'about' &&
        nextRoute !== 'verify' &&
        nextRoute !== 'host') {
      setShowSelector(true);
      return;
    }
    if (nextRoute === routeRef.current && !transitionTo) return;

    if (timerRef.current) clearTimeout(timerRef.current);

    // Preserve existing facility access animation
    if (nextRoute === 'rooms' && routeRef.current !== 'rooms') {
      setTransitionTo(null);
      setFacilityOpening(true);
      return;
    }

    setFacilityOpening(false);
    setTransitionTo(nextRoute);

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    timerRef.current = setTimeout(() => {
      routeRef.current = nextRoute;
      setActualRoute(nextRoute);
      setTransitionTo(null);
      timerRef.current = null;
    }, reducedMotion ? 150 : 1450);
  };

  const finishFacilityOpening = useCallback(() => {
    setFacilityOpening(false);
    routeRef.current = 'rooms';
    setActualRoute('rooms');
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);
  const [session, setSession] = useState<GameSession | null>(null);
  const [score, setScore] = useState(0);
  const [completedRooms, setCompletedRooms] = useState<string[]>([]);
  const [recoveryRoom, setRecoveryRoom] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState('');

  const enterArena = async (
    username: string,
    code: string
  ) => {
    if (arenaMembership) {
      alert('Exit your current Arena before joining another.');
      return;
    }
    if (initializing) return;

    setInitializing(true);

    try {
      const membership = await joinArena(code, username);

      resumingArena.current = false;
      saveArenaMembership(membership);
      setArenaMembership(membership);
      setShowSelector(false);

    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : 'Unable to connect to Arena'
      );
    } finally {
      setInitializing(false);
    }
  };

  const launchArenaMission = async () => {
    if (!arenaMembership ||
        arenaDeployed ||
        deploying.current) return;

    deploying.current = true;

    try {
      const requestStarted = Date.now();
      const result = await deployArena(arenaMembership);
      const midpoint =
        (requestStarted + Date.now()) / 2;

      setClockOffsetMs(
        result.serverTime - midpoint
      );

      if (result.session.mode !== 'multiplayer') {
        throw new Error('Invalid deployment session');
      }

      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      bindArenaSession(
        result.session.id,
        arenaMembership
      );

      recoveredArenaRooms.current = new Set(
        result.session.completedRooms
      );

      setSession(result.session);
      setScore(result.session.score);
      setCompletedRooms(result.session.completedRooms);
      setRecoveryRoom(null);
      setSessionError('');
      setFacilityOpening(false);
      setTransitionTo(null);

      authenticated.current = true;
      setShowSelector(false);

      const destination =
        result.status === 'finished' ||
        result.session.completedRooms.length === 3
          ? 'debrief'
          : resumingArena.current
            ? 'rooms'
            : 'briefing';

      routeRef.current = destination;
      setActualRoute(destination);

      saveArenaMembership({
        ...arenaMembership,
        status: result.status,
        players: result.players,
        startedAt: result.startedAt,
        finishedAt: result.finishedAt,
        serverTime: result.serverTime
      });

      resumingArena.current = false;
      setResumeError('');
      setArenaDeployed(true);

    } catch (error) {
      console.error('Arena deployment failed:', error);
      setResumeError(
        error instanceof Error
          ? error.message
          : 'Unable to reconnect'
      );
    } finally {
      deploying.current = false;
    }
  };

  useEffect(() => {
    if (!arenaMembership || !arenaDeployed) return;

    let active = true;
    let running = false;
    let finishHandled = false;

    const synchronize = async () => {
      if (running) return;
      running = true;

      try {
        const before = Date.now();

        const state = await getArenaState(
          arenaMembership.code
        );

        const after = Date.now();

        if (!active) return;

        setClockOffsetMs(
          state.serverTime - (before + after) / 2
        );

        const player = state.players.find(
          p => p.id === arenaMembership.playerId
        );

        if (!player) return;

        if (state.status === 'finished' && !finishHandled) {
          finishHandled = true;
          if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
          }

          setFacilityOpening(false);
          setTransitionTo(null);
          setRecoveryRoom(null);

          if (routeRef.current === 'briefing' ||
              routeRef.current === 'rooms' ||
              routeRef.current.startsWith('rooms/')) {
            routeRef.current = 'debrief';
            setActualRoute('debrief');
          }
        }

        const newlyRecovered =
          player.completedRooms.filter(
            id => !recoveredArenaRooms.current.has(id)
          );

        if (newlyRecovered.length > 0 &&
            state.status === 'live') {
          newlyRecovered.forEach(id =>
            recoveredArenaRooms.current.add(id)
          );

          setRecoveryRoom(
            newlyRecovered[newlyRecovered.length - 1]
          );
        }

        setScore(player.score);

        setCompletedRooms(previous =>
          JSON.stringify(previous) ===
          JSON.stringify(player.completedRooms)
            ? previous : player.completedRooms
        );

        setSession(previous => {
          if (!previous ||
              previous.mode !== 'multiplayer') {
            return previous;
          }

          return {
            ...previous,
            stoppedAt: state.finishedAt != null
              ? new Date(state.finishedAt).toISOString()
              : undefined,
            score: player.score,
            completedRooms: player.completedRooms,
            status: player.completedAt !== null
              ? 'completed' : 'active',
            completedAt: player.completedAt !== null
              ? new Date(player.completedAt).toISOString()
              : undefined
          };
        });

      } catch (error) {
        console.warn(
          'Clock synchronization failed:', error
        );
      } finally {
        running = false;
      }
    };

    void synchronize();

    const interval = setInterval(
      synchronize, 1500
    );

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [arenaMembership, arenaDeployed]);

  const startSolo = async (username: string) => {
    if (arenaMembership) {
      alert('Exit your current Arena before starting Solo mode.');
      return;
    }
    if (initializing) return;
    setInitializing(true);
    setSessionError('');

    try {
      const saved = loadProgress(username);
      const sess = saved?.session ?? await createSession(username);

      if (!sess.username || sess.mode !== 'solo') {
        throw new Error('Solo session unavailable');
      }

      sessionStorage.setItem('blacksite-username', sess.username);
      sessionStorage.setItem('blacksite-mode', 'solo');

      setSession(sess);
      setScore(saved?.score ?? sess.score);
      setCompletedRooms(saved?.completedRooms ?? sess.completedRooms);
      setRecoveryRoom(null);

      authenticated.current = true;
      setShowSelector(false);
      setRoute('briefing');
    } catch {
      setSessionError('Could not initialize solo session. Check the backend.');
      setShowSelector(false);
    } finally {
      setInitializing(false);
    }
  };

  useEffect(() => {
    if (!session) return;
    saveProgress({ session, score, completedRooms });
  }, [session, score, completedRooms]);

  const handleRoomComplete = (roomId: string) => {
    if (session?.mode === 'multiplayer') {
      return;
    }

    if (completedRooms.includes(roomId)) return;
    const updated = [...completedRooms, roomId];
    const updatedScore = score + 50 +
      (updated.length === 3 ? 100 : 0);
    if (session) {
      const updatedSession = {
        ...session,
        score: updatedScore,
        completedRooms: updated,
        status: updated.length === 3
          ? 'completed' as const : 'active' as const,
        completedAt: updated.length === 3
          ? new Date().toISOString() : undefined
      };

      setSession(updatedSession);
      saveProgress({
        session: updatedSession,
        score: updatedScore,
        completedRooms: updated
      });
    }
    setCompletedRooms(updated);
    setScore(updatedScore);
    setRecoveryRoom(roomId);
  };

  const resetGame = () => {
    if (!session?.username ||
        session.mode === 'multiplayer') return;
    createSession(session.username).then(sess => {
      saveProgress({ session: sess, score: sess.score, completedRooms: [] });
      setSession(sess);
      setScore(sess.score);
      setCompletedRooms([]);
      setRecoveryRoom(null);
      setRoute('landing');
    }).catch(() => {
      setSessionError('Could not reset game session.');
    });
  };

  const directParams = new URLSearchParams(window.location.search);

  if (directParams.has('projector')) {
    return <HostCommandCenter onBack={() => {}} />;
  }

  if (directParams.has('host')) {
    return <HostCommandCenter
      onBack={() => window.location.assign('/')}
    />;
  }

  if (directParams.has('verify')) {
    return <CertificateVerification
      onBack={() => window.location.assign('/')}
    />;
  }

  if (arenaMembership && !arenaDeployed && resumeError) {
    return (
      <div className="min-h-screen bg-[#080B12] text-[#D9E1EF] flex items-center justify-center p-6">
        <div className="max-w-lg text-center space-y-5">
          <p className="text-[#46E6D4] tracking-widest">
            BLACKSITE // SESSION RECOVERY
          </p>
          <h1 className="text-3xl font-bold">
            CONNECTION INTERRUPTED
          </h1>
          <p>{resumeError}</p>
          <p>Your saved credentials have been retained.</p>
          <button
            className="cyber-btn"
            onClick={() => {
              setResumeError('');
              void launchArenaMission();
            }}
          >
            RETRY CONNECTION
          </button>
          <button
            className="cyber-btn"
            onClick={() => {
              if (!window.confirm(
                'Forget this saved login on this browser?'
              )) return;
              clearArenaMembership();
              setArenaMembership(null);
              setResumeError('');
              resumingArena.current = false;
            }}
          >
            FORGET SAVED LOGIN
          </button>
        </div>
      </div>
    );
  }

  if (arenaMembership && !arenaDeployed) {
    return (
      <ArenaLobby
        membership={arenaMembership}
        onAuthorized={() => {
          void launchArenaMission();
        }}
        onBack={() => {
          clearArenaMembership();
          setArenaMembership(null);
          setResumeError('');
          resumingArena.current = false;
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#080B12] text-[#D9E1EF] flex flex-col selection:bg-[#46E6D4] selection:text-[#080B12]">
      <Navbar 
        currentRoute={route} 
        setRoute={setRoute} 
        score={score} 
        completedCount={completedRooms.length} 
      />

      {sessionError && (
        <div role="alert" className="p-3 text-center text-rose-300 bg-rose-950">
          {sessionError}
        </div>
      )}

      {session &&
        authenticated.current &&
        (
          route === 'briefing' ||
          route === 'rooms' ||
          route.startsWith('rooms/') ||
          route === 'debrief'
        ) && (
          <MissionTelemetry
            username={session.username || 'OPERATIVE'}
            mode={session.mode}
            startedAt={session.startedAt}
            completedAt={session.completedAt}
            stoppedAt={session.stoppedAt}
            clockOffsetMs={
              session.mode === 'multiplayer'
                ? clockOffsetMs : 0
            }
            score={score}
            completedCount={completedRooms.length}
          />
      )}

      <main className="flex-1">
        {route === 'landing' && <Landing
            setRoute={setRoute}
            completedRooms={completedRooms}
            onStartMission={() => {
              if (arenaMembership) {
                setRoute(
                  session?.stoppedAt ||
                  completedRooms.length === 3
                    ? 'debrief'
                    : 'rooms'
                );
              } else {
                setShowSelector(true);
              }
            }}
          />}
        {route === 'briefing' && <Briefing setRoute={setRoute} />}
        {route === 'rooms' && (
          <RoomMap 
            completedRooms={completedRooms} 
            setRoute={setRoute} 
            score={score} 
          />
        )}
        {route === 'rooms/x-ray' && session && (
          <XRayRoom 
            sessionId={session.id} 
            setRoute={setRoute} 
            onRoomComplete={handleRoomComplete} 
          />
        )}
        {route === 'rooms/code-breaker' && session && (
          <CodeBreakerRoom 
            sessionId={session.id} 
            setRoute={setRoute} 
            onRoomComplete={handleRoomComplete} 
          />
        )}
        {route === 'rooms/spot-the-scam' && session && (
          <SpotTheScamRoom 
            sessionId={session.id} 
            setRoute={setRoute} 
            onRoomComplete={handleRoomComplete} 
          />
        )}
        {route === 'debrief' && session && (
          <Debrief
            username={session.username || 'OPERATIVE'}
            mode={session.mode}
            startedAt={session.startedAt}
            completedAt={session.completedAt}
            stoppedAt={session.stoppedAt}
            sessionId={session.id} 
            score={score} 
            completedRooms={completedRooms} 
            setRoute={setRoute} 
            resetGame={resetGame} 
          />
        )}
        {route === 'verify' && (
          <CertificateVerification
            onBack={() => setRoute('landing')}
          />
        )}
        {route === 'about' && <About />}
        {route === 'host' && (
          <HostCommandCenter
            onBack={() => setRoute('landing')}
          />
        )}
      </main>

      <footer className="border-t border-[#46E6D4]/10 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <span className="text-xs font-mono text-[#D9E1EF]/50">
          BLACKSITE // CYBER ESCAPE ROOMS
        </span>

        <button
          onClick={() => setRoute('verify')}
          className="text-xs font-mono text-[#46E6D4] hover:text-white transition-colors"
        >
          ◈ VERIFY CERTIFICATE
        </button>

        {arenaMembership && (
          <button
            className="text-xs font-mono text-rose-400 hover:text-white transition-colors"
            onClick={() => {
              if (!window.confirm(
                'Leave this Arena and clear your saved login? You may lose access to this mission and its certificate.'
              )) return;

              clearArenaMembership();
              window.location.assign('/');
            }}
          >
            EXIT ARENA
          </button>
        )}
      </footer>

      {showSelector && !arenaMembership && (
        <MissionSelector
          onClose={() => {
            if (!initializing) setShowSelector(false);
          }}
          onSelect={(mode, username, code) => {
            if (mode === 'solo') {
              void startSolo(username);
            } else {
              void enterArena(username, code);
            }
          }}
        />
      )}

      {facilityOpening && !recoveryRoom && (
        <FacilityAccess onComplete={finishFacilityOpening} />
      )}

      {transitionTo && !recoveryRoom && (
        <CinematicTransition destination={transitionTo} />
      )}

      {recoveryRoom && (
        <RecoverySequence
          roomId={recoveryRoom}
          arenaMode={session?.mode === 'multiplayer'}
          completedCount={completedRooms.length}
          onContinue={() => {
            setRecoveryRoom(null);
            setRoute(completedRooms.length === 3 ? 'debrief' : 'rooms');
          }}
        />
      )}
    </div>
  );
}

export default App;
