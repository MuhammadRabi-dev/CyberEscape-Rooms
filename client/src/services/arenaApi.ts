import type { GameSession } from '../types';
const ARENA_BASE =
  import.meta.env.VITE_API_BASE ||
  '/api/v1';

export interface ArenaPlayer {
  id: string;
  name: string;
  score: number;
  completedRooms: string[];
  startedAt: number | null;
  completedAt: number | null;
  elapsedMs: number;
}

export interface ArenaState {
  code: string;
  status: 'waiting' | 'live' | 'finished';
  createdAt: number;
  finishedAt: number | null;
  startedAt: number | null;
  serverTime: number;
  players: ArenaPlayer[];
}

export interface ArenaHost extends ArenaState {
  hostToken: string;
}

export interface ArenaMembership extends ArenaState {
  playerId: string;
  playerToken: string;
}

async function request<T>(
  path: string,
  body?: Record<string, unknown>
): Promise<T> {
  const response = await fetch(
    `${ARENA_BASE}/arena${path}`,
    {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      cache: 'no-store',
      ...(body === undefined
        ? {}
        : { body: JSON.stringify(body) })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error || 'Arena connection failed'
    );
  }

  return data as T;
}

export function createArena(facultyKey: string) {
  return request<ArenaHost>('/create', {
    facultyKey
  });
}

export function joinArena(
  code: string,
  name: string
) {
  return request<ArenaMembership>(
    `/${encodeURIComponent(code)}/join`,
    { name }
  );
}

export function getArenaState(code: string) {
  return request<ArenaState>(
    `/${encodeURIComponent(code)}/state`
  );
}

export function startArena(
  code: string,
  hostToken: string
) {
  return request<ArenaState>(
    `/${encodeURIComponent(code)}/start`,
    { hostToken }
  );
}

export function finishArena(
  code: string,
  hostToken: string
) {
  return request<ArenaState>(
    `/${encodeURIComponent(code)}/finish`,
    { hostToken }
  );
}


export interface ArenaDeployment extends ArenaState {
  session: GameSession;
}

export function deployArena(
  membership: ArenaMembership
) {
  return request<ArenaDeployment>(
    `/${encodeURIComponent(membership.code)}/deploy`,
    {
      playerId: membership.playerId,
      playerToken: membership.playerToken
    }
  );
}


// AUTHENTICATED SCORING BRIDGE

const arenaSessions = new Map<
  string, ArenaMembership
>();

export function bindArenaSession(
  sessionId: string,
  membership: ArenaMembership
) {
  arenaSessions.set(sessionId, membership);
}

export function isArenaSession(sessionId: string) {
  return sessionId.startsWith('arena_');
}

function requireMembership(sessionId: string) {
  const membership = arenaSessions.get(sessionId);

  if (!membership) {
    throw new Error(
      'Arena authentication unavailable'
    );
  }

  return membership;
}

export interface PuzzleRecord {
  attempts: number;
  hints: number;
  solved: boolean;
  awarded: number;
}

export interface PuzzleResult {
  correct?: boolean;
  success?: boolean;
  alreadySolved?: boolean;
  pointsAwarded?: number;
  totalScore: number;
  record: PuzzleRecord;
}

export interface ArenaRoomResult extends ArenaState {
  success: boolean;
  pointsAwarded: number;
  totalScore: number;
  completedRooms: string[];
}

export function submitArenaPuzzle(
  sessionId: string,
  puzzleId: string,
  answer: string[]
) {
  const member = requireMembership(sessionId);

  return request<PuzzleResult>(
    `/${encodeURIComponent(member.code)}/puzzle`,
    {
      playerId: member.playerId,
      playerToken: member.playerToken,
      puzzleId,
      action: 'answer',
      answer
    }
  );
}

export function requestArenaHint(
  sessionId: string,
  puzzleId: string
) {
  const member = requireMembership(sessionId);

  return request<PuzzleResult>(
    `/${encodeURIComponent(member.code)}/puzzle`,
    {
      playerId: member.playerId,
      playerToken: member.playerToken,
      puzzleId,
      action: 'hint'
    }
  );
}

export function completeArenaRoom(
  sessionId: string,
  roomId: string
) {
  const member = requireMembership(sessionId);

  return request<ArenaRoomResult>(
    `/${encodeURIComponent(member.code)}/complete-room`,
    {
      playerId: member.playerId,
      playerToken: member.playerToken,
      roomId
    }
  );
}

export interface VerifiedCertificate {
  id: string;
  sessionId: string;
  username: string;
  mode: 'multiplayer';
  score: number;
  startedAt: string;
  completedAt: string;
  completedRooms: string[];
  issuedAt: string;
}

export function requestArenaCertificate(
  sessionId: string
) {
  const member = requireMembership(sessionId);

  return request<VerifiedCertificate>(
    `/${encodeURIComponent(member.code)}/certificate`,
    {
      playerId: member.playerId,
      playerToken: member.playerToken
    }
  );
}

export interface CertificateVerification {
  valid: boolean;
  certificate: {
    id: string;
    username: string;
    mode: 'multiplayer';
    score: number;
    completedAt: string;
    completedRooms: string[];
    issuedAt: string;
  };
}

export function verifyArenaCertificate(id: string) {
  return request<CertificateVerification>(
    `/verify/${encodeURIComponent(id.trim().toUpperCase())}`
  );
}
