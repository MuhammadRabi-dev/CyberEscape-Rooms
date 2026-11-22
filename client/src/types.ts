export interface Challenge {
  id: string;
  roomId: string;
  title: string;
  prompt: string;
  options?: string[];
  explanation?: string;
  concept?: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  version: string;
  active: boolean;
}

export interface GameSession {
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
  stoppedAt?: string;
}

export interface AnswerResponse {
  correct: boolean;
  pointsAwarded: number;
  explanation: string;
  concept: string;
  totalScore: number;
  attempts: number;
}
