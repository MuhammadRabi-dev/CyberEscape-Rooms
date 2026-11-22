import { Router } from 'express';
import {
  saveRecord,
  loadRecords,
  issueCertificate,
  findCertificate
} from './storage';
import { serialized } from './serializedRoute';
import {
  randomBytes,
  randomUUID,
  createHash,
  timingSafeEqual
} from 'crypto';

export const arenaRouter = Router();

interface PuzzleRecord {
  attempts: number;
  hints: number;
  solved: boolean;
  awarded: number;
}

interface Player {
  puzzles?: Record<string, PuzzleRecord>;

  id: string;
  token: string;
  name: string;
  score: number;
  completedRooms: string[];
  startedAt: number | null;
  completedAt: number | null;
  gameSessionId?: string;
}

interface Arena {
  code: string;
  hostToken: string;
  status: 'waiting' | 'live' | 'finished';
  createdAt: number;
  finishedAt: number | null;
  startedAt: number | null;
  players: Map<string, Player>;
}

type StoredArena = Omit<Arena, 'players'> & {
  players: Array<[string, Player]>;
};

const arenas = new Map<string, Arena>();

export async function restoreArenas() {
for (const row of await loadRecords<StoredArena>('arenas')) {
  arenas.set(row.id, {
    ...row.payload,
    players: new Map(row.payload.players)
  });
}

  console.log('[BLACKSITE] Restored arenas:', arenas.size);
}

async function persistArena(arena: Arena) {
  await saveRecord('arenas', arena.code, {
    ...arena,
    players: [...arena.players.entries()]
  });
}



const token = () => randomBytes(32).toString('hex');

function snapshot(arena: Arena) {
  return {
    code: arena.code,
    status: arena.status,
    createdAt: arena.createdAt,
    startedAt: arena.startedAt,
    finishedAt: arena.finishedAt,
    serverTime: Date.now(),
    players: [...arena.players.values()]
      .map(p => ({
        id: p.id,
        name: p.name,
        score: p.score,
        completedRooms: p.completedRooms,
        startedAt: p.startedAt,
        completedAt: p.completedAt,
        elapsedMs: p.startedAt === null
          ? 0
          : Math.max(0,
              (p.completedAt ??
               arena.finishedAt ??
               Date.now()) - p.startedAt
            )
      }))
      .sort((a, b) => {
        if (a.score !== b.score) return b.score - a.score;

        const ac = a.completedAt !== null;
        const bc = b.completedAt !== null;

        if (ac !== bc) return Number(bc) - Number(ac);

        if (ac && bc && a.elapsedMs !== b.elapsedMs) {
          return a.elapsedMs - b.elapsedMs;
        }

        return b.completedRooms.length - a.completedRooms.length ||
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id);
      })
  };
}

arenaRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// FACULTY AUTHORIZATION

const facultyAttempts = new Map<string, {
  count: number;
  expiresAt: number;
}>();

const FACULTY_WINDOW_MS = 5 * 60 * 1000;
const FACULTY_MAX_ATTEMPTS = 5;

const hashKey = (value: string) =>
  createHash('sha256').update(value).digest();

arenaRouter.post('/create', serialized(async (req, res) => {
  const expected = process.env.BLACKSITE_FACULTY_KEY;

  if (!expected || expected.length < 24) {
    return res.status(503).json({
      error: 'Faculty access is not configured.'
    });
  }

  const now = Date.now();
  const ip = req.ip || 'unknown';

  for (const [key, value] of facultyAttempts) {
    if (value.expiresAt <= now) {
      facultyAttempts.delete(key);
    }
  }

  const previous = facultyAttempts.get(ip);

  if (previous &&
      previous.count >= FACULTY_MAX_ATTEMPTS) {
    return res.status(429).json({
      error: 'Too many attempts. Try again in five minutes.'
    });
  }

  const supplied = req.body?.facultyKey;

  const authorized =
    typeof supplied === 'string' &&
    supplied.length <= 256 &&
    timingSafeEqual(
      hashKey(supplied),
      hashKey(expected)
    );

  if (!authorized) {
    facultyAttempts.set(ip, {
      count: (previous?.count ?? 0) + 1,
      expiresAt: previous?.expiresAt ??
        now + FACULTY_WINDOW_MS
    });

    return res.status(403).json({
      error: 'Invalid faculty access key.'
    });
  }

  facultyAttempts.delete(ip);


  if (arenas.size >= 100) {
    return res.status(503).json({
      error: 'Arena capacity reached'
    });
  }

  let code: string;

  do {
    code = randomBytes(3)
      .toString('hex').toUpperCase();
  } while (arenas.has(code));

  const arena: Arena = {
    code,
    hostToken: token(),
    status: 'waiting',
    createdAt: Date.now(),
    finishedAt: null,
    startedAt: null,
    players: new Map()
  };

  await persistArena(arena);
  arenas.set(code, arena);

  res.status(201).json({
    ...snapshot(arena),
    hostToken: arena.hostToken
  });
}));

arenaRouter.get('/:code/state', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  res.json(snapshot(arena));
}));

arenaRouter.post('/:code/join', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Invalid access code'
    });
  }

  if (arena.status !== 'waiting') {
    return res.status(409).json({
      error: 'Mission already started'
    });
  }

  if (arena.players.size >= 100) {
    return res.status(409).json({
      error: 'Arena is full'
    });
  }

  const name = typeof req.body?.name === 'string'
    ? req.body.name.trim() : '';

  if (!/^[a-zA-Z0-9_ -]{2,24}$/.test(name)) {
    return res.status(400).json({
      error: 'Invalid operative username'
    });
  }

  const duplicate = [...arena.players.values()]
    .some(p =>
      p.name.toLowerCase() === name.toLowerCase()
    );

  if (duplicate) {
    return res.status(409).json({
      error: 'Username already taken'
    });
  }

  const player: Player = {
    id: randomUUID(),
    token: token(),
    name,
    score: 0,
    completedRooms: [],
    startedAt: null,
    completedAt: null
  };

  arena.players.set(player.id, player);
  await persistArena(arena);

  res.status(201).json({
    ...snapshot(arena),
    playerId: player.id,
    playerToken: player.token
  });
}));

arenaRouter.post('/:code/start', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  if (req.body?.hostToken !== arena.hostToken) {
    return res.status(403).json({
      error: 'Host authorization required'
    });
  }

  if (arena.status !== 'waiting') {
    return res.status(409).json({
      error: 'Mission already initialized'
    });
  }

  if (arena.players.size === 0) {
    return res.status(409).json({
      error: 'No operatives connected'
    });
  }

  arena.status = 'live';
  arena.startedAt = Date.now();

  for (const player of arena.players.values()) {
    player.startedAt = arena.startedAt;
  }

  await persistArena(arena);

  res.json(snapshot(arena));
}));

arenaRouter.post('/:code/finish', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  if (req.body?.hostToken !== arena.hostToken) {
    return res.status(403).json({
      error: 'Host authorization required'
    });
  }

  if (arena.status !== 'live') {
    return res.status(409).json({
      error: 'Mission is not active'
    });
  }

  arena.status = 'finished';
  arena.finishedAt = Date.now();
  await persistArena(arena);
  res.json(snapshot(arena));
}));


// Authenticated multiplayer deployment
arenaRouter.post('/:code/deploy', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  const { playerId, playerToken } = req.body ?? {};

  const player = arena.players.get(playerId);

  if (!player || player.token !== playerToken) {
    return res.status(403).json({
      error: 'Invalid operative credentials'
    });
  }

  if (arena.status === 'waiting' ||
      player.startedAt === null) {
    return res.status(409).json({
      error: 'Mission is not active'
    });
  }

  if (!player.gameSessionId) {
    player.gameSessionId = 'arena_' + randomUUID();
    await persistArena(arena);
  }

  res.json({
    ...snapshot(arena),
    session: {
      id: player.gameSessionId,
      mode: 'multiplayer',
      username: player.name,
      status: player.completedAt
        ? 'completed' : 'active',
      currentRoom: 'briefing',
      score: player.score,
      completedRooms: player.completedRooms,
      attempts: {},
      startedAt: new Date(
        player.startedAt
      ).toISOString(),
      completedAt: player.completedAt
        ? new Date(player.completedAt).toISOString()
        : undefined,
      stoppedAt: arena.finishedAt !== null
        ? new Date(arena.finishedAt).toISOString()
        : undefined
    }
  });
}));


// SERVER-SIDE PUZZLE VALIDATION

const puzzleRules: Record<string, string[]> = {
  'xray-evidence': ['b', 'domain'],
  'xray-terminal': [
    '02:13', '02:17', '02:19', '02:21', '02:24'
  ],
  'xray-identity': ['b'],
  'xray-report': ['b', 'b'],
  'cipher-signal': ['CHAI'],
  'cipher-wheel': ['MEETMEATTHEVAULT'],
  'cipher-key': ['MEOW'],
  'cipher-vault': ['CHAIVAULTMEOW'],
  'deception-cctv': ['7', 'clock'],
  'deception-ghost': [
    'legitimate', 'inconclusive', 'legitimate',
    'inconclusive', 'suspicious', 'suspicious', 'suspicious',
    'legitimate', 'inconclusive', 'legitimate',
    'legitimate', 'suspicious', 'legitimate',
    'verification'
  ],
  'deception-patient': ['alert', 'usb', 'isolate'],
  'deception-identity': [
    'uncertain', 'uncertain', 'warning',
    'warning', 'uncertain', 'deny'
  ],
  'deception-core': [
    '1', '2', '0', '2',
    'CLOCK', 'TRUST', 'PROOF', 'VERIFY',
    '0', '1', '2', '0'
  ]
};

const roomRequirements: Record<string, string[]> = {
  'x-ray': [
    'xray-evidence',
    'xray-terminal',
    'xray-identity',
    'xray-report'
  ],
  'code-breaker': [
    'cipher-signal',
    'cipher-wheel',
    'cipher-key',
    'cipher-vault'
  ],
  'spot-the-scam': [
    'deception-cctv',
    'deception-ghost',
    'deception-patient',
    'deception-identity',
    'deception-core'
  ]
};

arenaRouter.post('/:code/puzzle', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  const {
    playerId, playerToken,
    puzzleId, action, answer
  } = req.body ?? {};

  const player = arena.players.get(playerId);

  if (!player || player.token !== playerToken) {
    return res.status(403).json({
      error: 'Invalid operative credentials'
    });
  }

  if (arena.status !== 'live' ||
      !player.gameSessionId ||
      player.completedAt !== null) {
    return res.status(409).json({
      error: 'Mission is not active'
    });
  }

  if (typeof puzzleId !== 'string' ||
      !Object.prototype.hasOwnProperty.call(
        puzzleRules, puzzleId
      )) {
    return res.status(400).json({
      error: 'Unknown puzzle'
    });
  }

  if (action !== 'answer' && action !== 'hint') {
    return res.status(400).json({
      error: 'Invalid action'
    });
  }

  const records = player.puzzles ??= {};

  if (puzzleId === 'xray-report') {
    const required = [
      'xray-evidence',
      'xray-terminal',
      'xray-identity'
    ];

    if (!required.every(id => records[id]?.solved)) {
      return res.status(409).json({
        error: 'Complete the required investigations first'
      });
    }
  }

  if (puzzleId === 'cipher-vault') {
    const required = [
      'cipher-signal',
      'cipher-wheel',
      'cipher-key'
    ];

    if (!required.every(id => records[id]?.solved)) {
      return res.status(409).json({
        error: 'Decode all three evidence stations first'
      });
    }
  }

  const deceptionOrder = roomRequirements['spot-the-scam'];
  const deceptionIndex = deceptionOrder.indexOf(puzzleId);

  if (deceptionIndex > 0 &&
      !deceptionOrder.slice(0, deceptionIndex)
        .every(id => records[id]?.solved)) {
    return res.status(409).json({
      error: 'Complete the preceding investigations first'
    });
  }

  const record = records[puzzleId] ??= {
    attempts: 0,
    hints: 0,
    solved: false,
    awarded: 0
  };

  if (record.solved) {
    return res.json({
      correct: true,
      alreadySolved: true,
      pointsAwarded: 0,
      totalScore: player.score,
      record
    });
  }

  if (action === 'hint') {
    record.hints = Math.min(3, record.hints + 1);
    await persistArena(arena);

    return res.json({
      success: true,
      totalScore: player.score,
      record
    });
  }

  if (!Array.isArray(answer) ||
      answer.length > 20 ||
      !answer.every(v =>
        typeof v === 'string' && v.length <= 120
      )) {
    return res.status(400).json({
      error: 'Invalid answer format'
    });
  }

  record.attempts += 1;

  const expected = puzzleRules[puzzleId];

  const correct =
    answer.length === expected.length &&
    expected.every((value, index) =>
      value === answer[index]
    );

  let pointsAwarded = 0;

  if (correct) {
    pointsAwarded =
      record.hints >= 2 || record.attempts >= 3
        ? 50
        : record.hints === 1 || record.attempts === 2
          ? 75
          : 100;

    record.solved = true;
    record.awarded = pointsAwarded;
    player.score += pointsAwarded;
  }

  await persistArena(arena);

  res.json({
    correct,
    pointsAwarded,
    totalScore: player.score,
    record
  });
}));

// VERIFIED CHAMBER COMPLETION

arenaRouter.post('/:code/complete-room', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  const {
    playerId, playerToken, roomId
  } = req.body ?? {};

  const player = arena.players.get(playerId);

  if (!player || player.token !== playerToken) {
    return res.status(403).json({
      error: 'Invalid operative credentials'
    });
  }

  if (typeof roomId !== 'string' ||
      !Object.prototype.hasOwnProperty.call(
        roomRequirements, roomId
      )) {
    return res.status(400).json({
      error: 'Unsupported chamber'
    });
  }

  if (player.completedRooms.includes(roomId)) {
    return res.json({
      ...snapshot(arena),
      success: true,
      pointsAwarded: 0,
      totalScore: player.score,
      completedRooms: player.completedRooms
    });
  }

  if (arena.status !== 'live' ||
      !player.gameSessionId ||
      player.completedAt !== null) {
    return res.status(409).json({
      error: 'Mission is not active'
    });
  }

  const requirements = roomRequirements[roomId];

  if (!requirements.every(id =>
    player.puzzles?.[id]?.solved
  )) {
    return res.status(409).json({
      error: 'Required investigations are incomplete'
    });
  }

  player.completedRooms.push(roomId);
  player.score += 50;

  let pointsAwarded = 50;

  if (['x-ray', 'code-breaker', 'spot-the-scam']
    .every(id => player.completedRooms.includes(id))) {
    player.completedAt = Date.now();
    player.score += 100;
    pointsAwarded += 100;
  }

  await persistArena(arena);

  res.json({
    ...snapshot(arena),
    success: true,
    pointsAwarded,
    totalScore: player.score,
    completedRooms: player.completedRooms
  });
}));

// AUTHENTICATED CERTIFICATE ISSUANCE

arenaRouter.post('/:code/certificate', serialized(async (req, res) => {
  const arena = arenas.get(
    req.params.code.toUpperCase()
  );

  if (!arena) {
    return res.status(404).json({
      error: 'Arena not found'
    });
  }

  const { playerId, playerToken } = req.body ?? {};
  const player = arena.players.get(playerId);

  if (!player || player.token !== playerToken) {
    return res.status(403).json({
      error: 'Invalid operative credentials'
    });
  }

  const requiredRooms = [
    'x-ray',
    'code-breaker',
    'spot-the-scam'
  ];

  if (
    !player.gameSessionId ||
    player.startedAt === null ||
    player.completedAt === null ||
    !requiredRooms.every(room =>
      player.completedRooms.includes(room)
    ) ||
    !Object.values(roomRequirements)
      .flat()
      .every(id => player.puzzles?.[id]?.solved)
  ) {
    return res.status(409).json({
      error: 'Mission completion required'
    });
  }

  const certificate = await issueCertificate({
    id: 'BS-' + randomBytes(16)
      .toString('hex').toUpperCase(),
    sessionId: player.gameSessionId,
    username: player.name,
    mode: 'multiplayer',
    score: player.score,
    startedAt: new Date(player.startedAt).toISOString(),
    completedAt: new Date(player.completedAt).toISOString(),
    completedRooms: [...player.completedRooms],
    issuedAt: new Date().toISOString()
  });

  res.json(certificate);
}));

// LIMITED CERTIFICATE VERIFICATION

arenaRouter.get('/verify/:certificateId', serialized(async (req, res) => {
  const id = req.params.certificateId.toUpperCase();

  if (!/^BS-[A-F0-9]{32}$/.test(id)) {
    return res.status(400).json({
      valid: false,
      error: 'Invalid certificate reference'
    });
  }

  const certificate = await findCertificate(id);

  if (!certificate) {
    return res.status(404).json({
      valid: false,
      error: 'Certificate not found'
    });
  }

  res.json({
    valid: true,
    certificate: {
      id: certificate.id,
      username: certificate.username,
      mode: certificate.mode,
      score: certificate.score,
      completedAt: certificate.completedAt,
      completedRooms: certificate.completedRooms,
      issuedAt: certificate.issuedAt
    }
  });
}));
