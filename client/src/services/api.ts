import { isArenaSession, completeArenaRoom } from './arenaApi';
import type { Challenge, GameSession, AnswerResponse } from '../types';

const API_BASE =
  import.meta.env.VITE_API_BASE || '/api/v1';

// Local fallback challenges if backend is offline
const LOCAL_CHALLENGES: Challenge[] = [
  {
    id: 'xray-001',
    roomId: 'x-ray',
    title: 'Password Reuse & Weak Pattern Analysis',
    prompt: 'Analyze sample profile credentials: username "student_ali", password "pakistan123", email "ali.khan@gmail.com". Identify the primary risk factors.',
    options: [
      'Strong unique password with high entropy',
      'Weak predictable password incorporating dictionary words and personal info',
      'Biometric cryptographic key',
      'Secure multi-factor authentication token'
    ],
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'code-001',
    roomId: 'code-breaker',
    title: 'Caesar Cipher Decryption',
    prompt: 'Decrypt the intercepted secret message "KHOOR" using a backward shift of 3 (ROT-3). What is the original message?',
    options: ['HELLO', 'WORLD', 'CYBER', 'SECURE'],
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  },
  {
    id: 'scam-001',
    roomId: 'spot-the-scam',
    title: 'JazzCash / Easypaisa Prize Scam',
    prompt: '"Mubarak! Aap ka Rs. 50,000 ka JazzCash lucky draw nikla hai. Apnay account ki PIN aur OTP SMS par bhejiye taakay raqam transfer ho sakay."',
    options: [
      'Legitimate official prize notification from telecom provider',
      'Fraudulent social engineering scam attempting to steal OTP & PIN',
      'Automated software update notification',
      'Bank loyalty cashback reward'
    ],
    points: 100,
    difficulty: 'easy',
    version: '1.0.0',
    active: true
  }
];

let localSession: GameSession = {
  id: 'sess_local_demo',
  mode: 'guest',
  status: 'active',
  currentRoom: 'x-ray',
  score: 0,
  completedRooms: [],
  attempts: {},
  startedAt: new Date().toISOString()
};

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`);
    const data = await res.json();
    return data.status === 'ok';
  } catch {
    return false;
  }
}

export async function fetchChallenges(): Promise<Challenge[]> {
  try {
    const res = await fetch(`${API_BASE}/challenges`);
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    return LOCAL_CHALLENGES;
  }
}

export async function createSession(username?: string): Promise<GameSession> {
  try {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: username ? 'solo' : 'guest',
        username: username || undefined
      })
    });
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    if (username) {
      return {
        id: 'solo_' + crypto.randomUUID(),
        username,
        mode: 'solo',
        status: 'active',
        currentRoom: 'x-ray',
        score: 0,
        completedRooms: [],
        attempts: {},
        startedAt: new Date().toISOString()
      };
    }
    return localSession;
  }
}

export async function getSession(sessionId: string): Promise<GameSession> {
  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}`);
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    return localSession;
  }
}

export async function submitAnswer(sessionId: string, challengeId: string, answer: string, hintsUsed: number = 0): Promise<AnswerResponse> {
  if (isArenaSession(sessionId)) {
    throw new Error('Use authenticated arena puzzle submission');
  }

  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId, answer, hintsUsed })
    });
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    // Local fallback evaluation
    const isCorrect = answer.length > 0; // Simplified for fallback
    const pts = isCorrect ? 100 : 0;
    localSession.score += pts;
    return {
      correct: isCorrect,
      pointsAwarded: pts,
      explanation: 'Educational explanation: Always verify inputs and avoid weak patterns.',
      concept: 'Cybersecurity Fundamentals',
      totalScore: localSession.score,
      attempts: 1
    };
  }
}

export async function completeRoom(sessionId: string, roomId: string): Promise<any> {
  if (isArenaSession(sessionId)) {
    return await completeArenaRoom(sessionId, roomId);
  }

  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomId })
    });
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    if (!localSession.completedRooms.includes(roomId)) {
      localSession.completedRooms.push(roomId);
      localSession.score += 50;
    }
    return { success: true, completedRooms: localSession.completedRooms, totalScore: localSession.score };
  }
}

export async function getReport(sessionId: string): Promise<any> {
  try {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/report`);
    if (!res.ok) throw new Error('API failed');
    return await res.json();
  } catch {
    return {
      sessionId: localSession.id,
      mode: localSession.mode,
      status: localSession.completedRooms.length >= 3 ? 'completed' : 'active',
      score: localSession.score,
      completedRooms: localSession.completedRooms,
      startedAt: localSession.startedAt,
      summary: 'Completed Cyber Escape Room training sessions.',
      recommendation: 'Maintain cyber vigilance and keep credentials private.'
    };
  }
}
