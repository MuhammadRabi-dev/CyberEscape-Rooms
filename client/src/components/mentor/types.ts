export type MentorId = 'pixel' | 'nova' | 'z3ro';

export interface MentorDialogueItem {
  id: string;
  label: string;
  prompt: string;
  response: string;
}

export interface MentorLines {
  welcome: string;
  hoverSubtitle: string;
  startMission: string;
  hint: string;
  correct: string;
  incorrect: string;
  roomComplete: string;
}

export interface MentorVoiceSettings {
  pitch: number;
  rate: number;
  lang?: string;
  preferredVoiceNames?: string[];
}

export interface MentorConfig {
  id: MentorId;
  name: string;
  codeName: string;
  title: string;
  role: string;
  specialty: string;
  personality: string;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  statusText: string;
  introMessage: string;
  dialogueItems: MentorDialogueItem[];
  lines: MentorLines;
  voice: MentorVoiceSettings;
  imageSrc?: string;
}

export interface CyberMentorProps {
  mentorId?: MentorId;
  className?: string;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  customConfig?: Partial<MentorConfig>;
  allowMinimize?: boolean;
}
