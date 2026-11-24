export type ScoryEmotion =
  | "idle"
  | "happy"
  | "excited"
  | "encouraging"
  | "thinking"
  | "waving";

export type ScorySize = "sm" | "md" | "lg" | "xl" | "2xl";

export type ScoryTransition =
  | "to-happy"
  | "to-excited"
  | "to-encouraging"
  | "to-thinking"
  | "to-waving"
  | "to-idle"
  | "idle-to-happy"
  | "happy-to-excited"
  | "generic"
  | null;

export interface ScoryAvatarProps {
  emotion?: ScoryEmotion;
  size?: ScorySize;
  isFloating?: boolean;
  className?: string;
  onClick?: () => void;
  showThrusterGlow?: boolean;
  /** Counter or flag to trigger/re-trigger transition animation manually */
  transitionTrigger?: number;
}

export interface MascotStatsResponse {
  currentStreak: number;
  maxStreak: number;
  lastActiveDate?: string | null;
  companionLevel: number;
  currentXp: number;
  nextLevelXp: number;
  companionMood: ScoryEmotion | string;
}

export interface MascotXpPayload {
  amount: number;
  action: string;
}

export interface MascotXpResponse {
  currentXp: number;
  nextLevelXp: number;
  companionLevel: number;
  leveledUp: boolean;
  addedXp: number;
}
