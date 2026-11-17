import express, { Request, Response } from 'express';
import cors from 'cors';
import { CHALLENGES, Challenge } from './challenges';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

interface GameSession {
  id: string;
  mode: string;
  status: 'active' | 'completed';
  currentRoom: string;
  score: number;
  completedRooms: string[];
  attempts: Record<string, number>;
  startedAt: string;
  completedAt?: string;
}

const sessions: Map<string, GameSession> = new Map();

// Helper to generate random session ID
function generateSessionId(): string {
  return 'sess_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// GET /api/v1/health
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'cyber-escape-api',
    version: '1.0.0'
  });
});

// GET /api/v1/challenges
app.get('/api/v1/challenges', (req: Request, res: Response) => {
  const publicChallenges = CHALLENGES.map(({ answerKey, ...rest }) => rest);
  res.json(publicChallenges);
});

// GET /api/v1/challenges/:id
app.get('/api/v1/challenges/:id', (req: Request, res: Response) => {
  const challenge = CHALLENGES.find(c => c.id === req.params.id);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found' });
  }
  const { answerKey, ...publicChallenge } = challenge;
  res.json(publicChallenge);
});

// POST /api/v1/sessions
app.post('/api/v1/sessions', (req: Request, res: Response) => {
  const sessionId = generateSessionId();
  const newSession: GameSession = {
    id: sessionId,
    mode: req.body.mode || 'guest',
    status: 'active',
    currentRoom: 'x-ray',
    score: 0,
    completedRooms: [],
    attempts: {},
    startedAt: new Date().toISOString()
  };
  sessions.set(sessionId, newSession);
  res.status(201).json(newSession);
});

// GET /api/v1/sessions/:id
app.get('/api/v1/sessions/:id', (req: Request, res: Response) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json(session);
});

// POST /api/v1/sessions/:id/answers
app.post('/api/v1/sessions/:id/answers', (req: Request, res: Response) => {
  const { challengeId, answer, hintsUsed = 0 } = req.body;
  const session = sessions.get(req.params.id);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  if (session.status === 'completed') {
    return res.status(400).json({ error: 'Session already completed' });
  }

  const challenge = CHALLENGES.find(c => c.id === challengeId);
  if (!challenge) {
    return res.status(404).json({ error: 'Challenge not found' });
  }

  // Track attempts
  session.attempts[challengeId] = (session.attempts[challengeId] || 0) + 1;

  const isCorrect = answer.trim().toLowerCase() === challenge.answerKey.trim().toLowerCase();

  let pointsAwarded = 0;
  if (isCorrect) {
    const attemptNum = session.attempts[challengeId];
    if (attemptNum === 1 && hintsUsed === 0) {
      pointsAwarded = challenge.points; // 100
    } else if (hintsUsed === 1 || attemptNum === 2) {
      pointsAwarded = 75;
    } else if (hintsUsed >= 2 || attemptNum >= 3) {
      pointsAwarded = 50;
    } else {
      pointsAwarded = 50;
    }
    session.score += pointsAwarded;
  }

  res.json({
    correct: isCorrect,
    pointsAwarded,
    explanation: challenge.explanation,
    concept: challenge.concept,
    totalScore: session.score,
    attempts: session.attempts[challengeId]
  });
});

// POST /api/v1/sessions/:id/complete
app.post('/api/v1/sessions/:id/complete', (req: Request, res: Response) => {
  const { roomId } = req.body;
  const session = sessions.get(req.params.id);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  if (!session.completedRooms.includes(roomId)) {
    session.completedRooms.push(roomId);
    session.score += 50; // Room completion bonus
  }

  // Check if all 3 rooms are complete
  const allRooms = ['x-ray', 'code-breaker', 'spot-the-scam'];
  const completedAll = allRooms.every(r => session.completedRooms.includes(r));

  if (completedAll && session.status !== 'completed') {
    session.status = 'completed';
    session.score += 100; // All rooms completion bonus
    session.completedAt = new Date().toISOString();
  }

  res.json({
    success: true,
    completedRooms: session.completedRooms,
    totalScore: session.score,
    status: session.status
  });
});

// GET /api/v1/sessions/:id/report
app.get('/api/v1/sessions/:id/report', (req: Request, res: Response) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({
    sessionId: session.id,
    mode: session.mode,
    status: session.status,
    score: session.score,
    completedRooms: session.completedRooms,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    summary: 'Player completed Cyber Escape Room modules with strong awareness of privacy, encoding principles, and phishing detection.',
    recommendation: 'Practice continuous cyber hygiene and verify senders before interacting with unverified links or requests.'
  });
});

app.listen(PORT, () => {
  console.log(`Cyber Escape Room API running on port ${PORT}`);
});
