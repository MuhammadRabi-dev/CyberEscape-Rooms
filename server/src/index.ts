import { arenaRouter, restoreArenas } from './arena';
import { saveRecord, loadRecords, initializeStorage } from './storage';
import { serialized } from './serializedRoute';
import express, { Request, Response } from 'express';
import { resolve } from 'path';
import { existsSync } from 'fs';
import { randomUUID } from 'crypto';
import { CHALLENGES, Challenge } from './challenges';

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(express.json({ limit: '32kb' }));

app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST' &&
      (!req.body ||
       typeof req.body !== 'object' ||
       Array.isArray(req.body))) {
    return res.status(400).json({
      error: 'JSON object required'
    });
  }

  next();
});
app.use('/api/v1/arena', arenaRouter);

interface GameSession {
  id: string;
  mode: string;
  username?: string;
  status: 'active' | 'completed';
  currentRoom: string;
  score: number;
  completedRooms: string[];
  attempts: Record<string, number>;
  startedAt: string;
  completedAt?: string;
}

const sessions = new Map<string, GameSession>();

async function restoreSessions() {
  for (const row of await loadRecords<GameSession>('solo_sessions')) {
    sessions.set(row.id, row.payload);
  }

  console.log('[BLACKSITE] Restored solo sessions:', sessions.size);
}

async function persistSession(session: GameSession) {
  await saveRecord('solo_sessions', session.id, session);
}



// Helper to generate random session ID
function generateSessionId(): string {
  return 'sess_' + randomUUID();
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
app.post('/api/v1/sessions', serialized(async (req: Request, res: Response) => {
  const username = typeof req.body.username === 'string'
    ? req.body.username.trim()
    : '';

  if (req.body.mode === 'solo' &&
      (username.length < 2 || username.length > 24)) {
    return res.status(400).json({
      error: 'Username must contain 2-24 characters'
    });
  }

  if (req.body.mode !== undefined &&
      req.body.mode !== 'solo' &&
      req.body.mode !== 'guest') {
    return res.status(400).json({
      error: 'Unsupported session mode'
    });
  }

  if (username.length > 24) {
    return res.status(400).json({
      error: 'Username too long'
    });
  }

  if (sessions.size >= 5000) {
    return res.status(503).json({
      error: 'Session capacity reached'
    });
  }

  const sessionId = generateSessionId();
  const newSession: GameSession = {
    id: sessionId,
    mode: req.body.mode || 'guest',
    username: username || undefined,
    status: 'active',
    currentRoom: 'x-ray',
    score: 0,
    completedRooms: [],
    attempts: {},
    startedAt: new Date().toISOString()
  };
  await persistSession(newSession);
  sessions.set(sessionId, newSession);
  res.status(201).json(newSession);
}));

// GET /api/v1/sessions/:id
app.get('/api/v1/sessions/:id', serialized(async (req: Request, res: Response) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  res.json(session);
}));

// POST /api/v1/sessions/:id/answers
app.post('/api/v1/sessions/:id/answers', serialized(async (req: Request, res: Response) => {
  const { challengeId, answer, hintsUsed = 0 } = req.body;

  if (typeof challengeId !== 'string' ||
      challengeId.length > 120 ||
      typeof answer !== 'string' ||
      answer.length > 2048 ||
      !Number.isInteger(hintsUsed) ||
      hintsUsed < 0 ||
      hintsUsed > 100) {
    return res.status(400).json({
      error: 'Invalid answer request'
    });
  }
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

  await persistSession(session);

  res.json({
    correct: isCorrect,
    pointsAwarded,
    explanation: challenge.explanation,
    concept: challenge.concept,
    totalScore: session.score,
    attempts: session.attempts[challengeId]
  });
}));

// POST /api/v1/sessions/:id/complete
app.post('/api/v1/sessions/:id/complete', serialized(async (req: Request, res: Response) => {
  const { roomId } = req.body;

  if (typeof roomId !== 'string' ||
      !['x-ray', 'code-breaker', 'spot-the-scam'].includes(roomId)) {
    return res.status(400).json({
      error: 'Unsupported chamber'
    });
  }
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

  await persistSession(session);

  res.json({
    success: true,
    completedRooms: session.completedRooms,
    totalScore: session.score,
    status: session.status
  });
}));

// GET /api/v1/sessions/:id/report
app.get('/api/v1/sessions/:id/report', serialized(async (req: Request, res: Response) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({
    sessionId: session.id,
    username: session.username,
    mode: session.mode,
    status: session.status,
    score: session.score,
    completedRooms: session.completedRooms,
    startedAt: session.startedAt,
    completedAt: session.completedAt,
    summary: 'Player completed Cyber Escape Room modules with strong awareness of privacy, encoding principles, and phishing detection.',
    recommendation: 'Practice continuous cyber hygiene and verify senders before interacting with unverified links or requests.'
  });
}));

// BLACKSITE PRODUCTION FRONTEND

app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'API endpoint not found'
  });
});

const frontendPath = resolve(
  __dirname, '../../client/dist'
);

const frontendIndex = resolve(
  frontendPath, 'index.html'
);

if (existsSync(frontendIndex)) {
  app.use(express.static(frontendPath));

  app.get('/', (_req, res) => {
    res.sendFile(frontendIndex);
  });

  console.log('[BLACKSITE] Production frontend enabled');
} else {
  console.warn('[BLACKSITE] Frontend build not found');
}

async function main() {
  await initializeStorage();
  await restoreArenas();
  await restoreSessions();

  app.listen(PORT, () => {
    console.log(`Cyber Escape Room API running on port ${PORT}`);
  });
}

main().catch(() => {
  console.error('[BLACKSITE] Startup failed: storage unavailable');
  process.exit(1);
});
