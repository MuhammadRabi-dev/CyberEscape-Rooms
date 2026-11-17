import { RecoverySequence } from './components/recovery/RecoverySequence';
import { FacilityAccess } from './components/facility/FacilityAccess';
import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Landing } from './pages/Landing';
import { Briefing } from './pages/Briefing';
import { RoomMap } from './pages/RoomMap';
import { Debrief } from './pages/Debrief';
import { About } from './pages/About';
import { XRayRoom } from './rooms/XRayRoom';
import { CodeBreakerRoom } from './rooms/CodeBreakerRoom';
import { SpotTheScamRoom } from './rooms/SpotTheScamRoom';
import { createSession } from './services/api';
import type { GameSession } from './types';

export function App() {
  const [route, setActualRoute] = useState<string>('landing');
  const [facilityOpening, setFacilityOpening] = useState(false);

  const setRoute = (nextRoute: string) => {
    if (nextRoute === 'rooms' && route !== 'rooms') {
      setFacilityOpening(true);
      return;
    }
    setFacilityOpening(false);
    setActualRoute(nextRoute);
  };

  const finishFacilityOpening = () => {
    setFacilityOpening(false);
    setActualRoute('rooms');
  };
  const [session, setSession] = useState<GameSession | null>(null);
  const [score, setScore] = useState<number>(0);
  const [completedRooms, setCompletedRooms] = useState<string[]>([]);
  const [recoveryRoom, setRecoveryRoom] = useState<string | null>(null);

  useEffect(() => {
    createSession().then(sess => {
      setSession(sess);
      setScore(sess.score);
      setCompletedRooms(sess.completedRooms || []);
    });
  }, []);

  const handleRoomComplete = (roomId: string) => {
    if (!completedRooms.includes(roomId)) {
      const updated = [...completedRooms, roomId];
      setCompletedRooms(updated);
      setRecoveryRoom(roomId);
      setScore(prev => prev + 50); // bonus
    }
  };

  const resetGame = () => {
    createSession().then(sess => {
      setSession(sess);
      setScore(sess.score);
      setCompletedRooms([]);
      setRecoveryRoom(null);
      setRoute('landing');
    });
  };

  return (
    <div className="min-h-screen bg-[#080B12] text-[#D9E1EF] flex flex-col selection:bg-[#46E6D4] selection:text-[#080B12]">
      <Navbar 
        currentRoute={route} 
        setRoute={setRoute} 
        score={score} 
        completedCount={completedRooms.length} 
      />

      <main className="flex-1">
        {route === 'landing' && <Landing setRoute={setRoute} completedRooms={completedRooms} />}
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
            sessionId={session.id} 
            score={score} 
            completedRooms={completedRooms} 
            setRoute={setRoute} 
            resetGame={resetGame} 
          />
        )}
        {route === 'about' && <About />}
      </main>

      {facilityOpening && !recoveryRoom && (
        <FacilityAccess onComplete={finishFacilityOpening} />
      )}

      {recoveryRoom && (
        <RecoverySequence
          roomId={recoveryRoom}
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
