// ====
// POSITIVUS TOEIC - TypeScript Types
// ====

export type UserRole = 'admin' | 'teacher' | 'user';

export interface Question {
  id: number;
  part: number;
  partName: string;
  groupId?: string;
  question: string;
  options: string[];
  answer: number; // 0=A, 1=B, 2=C, 3=D
  explanation: string;
  transcript?: string | null;
  passage?: string;
  passageTitle?: string;
  imageUrl?: string;
  audioText?: string;
  audioUrl?: string;
  word?: string;
  targetWord?: string;
  pos?: string;
  meaning?: string; // Nghĩa tiếng Việt
  ipa?: string; // Phiên âm quốc tế IPA (tự động điền)
  example?: string; // Câu ví dụ minh họa tiếng Anh
  exampleVi?: string; // Dịch nghĩa câu ví dụ (tiếng Việt)
  distractors?: string[]; // 3-4 đáp án gây nhiễu từ AI hoặc hệ thống
}

export type StudyMode =
  | 'pos'
  | 'flashcard'
  | 'dictation'
  | 'meaning_mc'
  | 'meaning_mc_en_vi'
  | 'meaning_mc_vi_en'
  | 'meaning_mc_bilingual'
  | 'meaning_essay'
  | 'meaning_essay_en_vi'
  | 'meaning_essay_vi_en'
  | 'meaning_essay_bilingual'
  | 'standard_mc'
  | 'standard_mc_practice'
  | 'simulation'
  | 'test'
  | 'quiz'
  | 'match'
  | 'learn';

export interface TestConfig {
  mcCount: number;
  essayCount: number;
  ansLang: 'en' | 'vi' | 'both';
  shuffle: boolean;
}

export interface ToeicExamConfig {
  mode: 'simulation' | 'standard_mc_practice';
  selectedParts: number[];
  timeLimitMinutes: number | null;
  questionLimit: number | null;
  shuffle: boolean;
}

export const ALL_VOCAB_STUDY_MODES: StudyMode[] = [
  'flashcard',
  'learn',
  'quiz',
  'match',
  'dictation',
  'meaning_mc_en_vi',
  'meaning_mc_vi_en',
  'meaning_mc_bilingual',
  'meaning_essay_en_vi',
  'meaning_essay_vi_en',
  'meaning_essay_bilingual',
  'pos',
  'test',
];

export const ALL_REAL_EXAM_STUDY_MODES: StudyMode[] = [
  'standard_mc',
  'standard_mc_practice',
];

export interface CategoryItem {
  id: string;
  name: string;
  icon?: string;
  description?: string;
  order?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type ReadingLevel = "A1-A2" | "A1-B2" | "B2-C1";

export type ReadingProvider = "openrouter" | "groq" | "gemini" | "ai" | "manual";

export interface ReadingArticle {
  id?: string;
  title: string;
  content: string;
  targetWords: string[];
  summary?: string;
  level?: ReadingLevel;
  generatedBy?: ReadingProvider;
  createdAt: string;
  updatedAt: string;
}

export interface ToeicTest {
  id: string;
  title: string;
  description?: string;
  timeLimit?: number;
  lesson?: string;
  subtopic?: string;
  category?: string;
  categoryType?: string;
  lessonType?: string;
  testType?: string;
  difficulty?: string;
  totalQuestions?: number;
  questions: Question[];
  authorId?: string;
  authorName?: string;
  authorRole?: string;
  folderId?: string;
  moduleSetId?: string;
  moduleType?: "vocabulary" | "real_exam";
  allowedModes?: StudyMode[];
  readingArticle?: ReadingArticle;
  readingArticles?: Partial<Record<ReadingLevel, ReadingArticle>>;
  isPublic?: boolean;
  createdAt?: string;
  updatedAt?: string;
  syncedAt?: string;
}

export interface UserAnswers {
  [questionId: number]: number | string;
}

export interface FlaggedQuestions {
  [questionId: number]: boolean;
}

export interface ExamProgress {
  questions?: Question[];
  userAnswers: UserAnswers;
  flaggedQuestions?: FlaggedQuestions;
  currentIndex?: number;
  currentQuestionIndex?: number;
  studyMode?: StudyMode;
  timeLeft?: number;
  timeSpentSeconds?: number;
  updatedAt?: string;
}

export type FilterType = 'all' | 'correct' | 'wrong' | 'unlearned' | 'flagged';

export interface PresetLesson {
  id: string;
  name: string;
  icon: string;
}

export interface SubmitExamPayload {
  testId: string;
  testTitle?: string;
  answers: UserAnswers;
  timeSpentSeconds: number;
  mode?: string;
  totalQuestions?: number;
}

export interface GradedQuestionDetail {
  id: number;
  isCorrect: boolean;
  userAnswer?: number | string;
  correctAnswer?: number | string;
  explanation?: string;
}

export interface ExamResultResponse {
  id: string;
  testId: string;
  testTitle?: string;
  listeningScore: number; // 5 - 495
  readingScore: number;   // 5 - 495
  totalScore: number;     // 10 - 990
  score: number;          // Correct questions count
  totalQuestions: number;
  accuracyPct: number;
  timeSpentSeconds: number;
  completedAt: string;
  studyMode?: StudyMode;
  userAnswers?: UserAnswers;
  gradedQuestions?: GradedQuestionDetail[];
}

export interface ExamResultHistory {
  id?: string;
  testId: string;
  testTitle: string;
  score: number;
  totalQuestions: number;
  accuracyPct: number;
  completedAt: string;
  userAnswers: UserAnswers;
  studyMode?: StudyMode;
  timeSpentSeconds?: number;
  listeningScore?: number;
  readingScore?: number;
  totalScore?: number;
  createdAt?: string;
  userId?: string;
}

export interface UserLearningStats {
  completedExamsCount: number;
  totalQuestionsPracticed: number;
  totalVocabCount: number;
  totalQuestionsStudied: number;
  averageAccuracy: number;
  totalModulesCount: number;
  totalFoldersCount: number;
  recentResults: ExamResultHistory[];
}

export interface VocabularyItem {
  id: string;
  word: string;
  pos: string; // n, v, adj, adv...
  meaning: string;
  ipa?: string; // Phiên âm quốc tế IPA (tự động điền)
  example?: string;
  exampleVi?: string; // Dịch câu ví dụ tiếng Việt
  note?: string;
  distractors?: string[]; // 3-4 đáp án gây nhiễu được AI sinh sẵn
  createdAt: string;
}

export interface McQuestionItem {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  part?: number;
  partName?: string;
  groupId?: string;
  passage?: string;
  passageTitle?: string;
  imageUrl?: string;
  audioUrl?: string;
  transcript?: string | null;
  createdAt: string;
}

export interface UserStudyModule {
  id: string;
  folderId: string;
  userId: string;
  title: string;
  description?: string;
  moduleType?: "vocabulary" | "real_exam";
  timeLimit?: number;
  allowedModes: StudyMode[];
  vocabularies: VocabularyItem[];
  mcQuestions?: McQuestionItem[];
  readingArticle?: ReadingArticle;
  readingArticles?: Partial<Record<ReadingLevel, ReadingArticle>>;
  authorName?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserFolder {
  id: string;
  userId: string;
  name: string;
  description?: string;
  authorName?: string;
  color?: string;
  isPublic?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserBookmarks {
  savedFolderIds: string[];
  savedModuleIds: string[];
  updatedAt?: string;
}

// ====
// 💬 CHAT & KẾT BẠN (FRIENDSHIP & MESSAGING)
// ====

export interface UserProfile {
  uid: string;
  displayName: string;
  username: string;
  email?: string;
  realEmail?: string;
  role?: UserRole;
  photoURL?: string;
  avatarUrl?: string;
  avatarBg?: string;
  bio?: string;
  lastActive?: string;
  createdAt?: string;
  fullName?: string;
  nickname?: string;
  isLocked?: boolean;
  lockReason?: string;
  lockedAt?: string;
  lockedBy?: string;
}

export interface UpdateUserProfilePayload {
  fullName?: string;
  displayName?: string;
  nickname?: string;
  bio?: string;
  avatarUrl?: string;
  photoURL?: string;
  avatarBg?: string;
}

// ====
// 🔔 THÔNG BÁO HỆ THỐNG & NGƯỜI DÙNG (NOTIFICATIONS)
// ====

export type NotificationType = 'system' | 'study' | 'achievement' | 'news';

export interface NotificationItem {
  id: string;
  userId?: string; // 'all' hoặc uid của user cụ thể
  targetUserName?: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp?: string;
  createdAt?: string;
  read?: boolean;
  actionUrl?: string;
  actionLabel?: string;
  senderId?: string;
  senderName?: string;
}

export interface FriendUser {
  id: string;
  uid?: string;
  friendId?: string;
  username: string;
  displayName: string;
  fullName?: string;
  photoURL?: string;
  avatarUrl?: string;
  bio?: string;
  status?: "online" | "offline" | "idle" | string;
  lastActive?: string;
  createdAt?: string;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  senderName: string;
  senderUsername: string;
  receiverId: string;
  receiverName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface FriendSuggestionItem {
  id?: string;
  uid?: string;
  displayName?: string;
  fullName?: string;
  avatarUrl?: string;
  photoURL?: string;
  mutualFriendsCount?: number;
  reason?: string;
  [key: string]: unknown;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  content?: string;
  createdAt: string;
  [key: string]: unknown;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantProfiles: {
    [uid: string]: {
      displayName: string;
      username: string;
      photoURL?: string | null;
      avatarUrl?: string | null;
    };
  };
  recipient?: {
    id: string;
    uid?: string;
    displayName: string;
    username: string;
    photoURL?: string | null;
    avatarUrl?: string | null;
    avatarBg?: string | null;
    friendSince?: string | null;
  };
  lastMessage?: string;
  lastMessageTime?: string;
  lastSenderId?: string;
  updatedAt: string;
  [key: string]: unknown;
}

// ====
// TOEIC Analytics & Score Trends (FE-57)
// ====

export type TimeRangeFilter = "7d" | "30d" | "all";

export interface ScoreTrendPoint {
  id?: string;
  testId?: string;
  testTitle?: string;
  date: string;
  listeningScore: number;
  readingScore: number;
  totalScore: number;
  accuracyPct?: number;
}

export interface PartAccuracyBreakdown {
  part: number;
  partName: string;
  section: "listening" | "reading";
  totalQuestions: number;
  correctCount: number;
  accuracyPct: number;
}

export interface WeakPartRecommendation {
  part: number;
  partName: string;
  section: "listening" | "reading";
  accuracyPct: number;
  recommendationReason: string;
  targetPracticeUrl: string;
}

export interface ExamAnalyticsTrendsResponse {
  timeRange: TimeRangeFilter;
  trends: ScoreTrendPoint[];
  partBreakdown: PartAccuracyBreakdown[];
  weakParts: WeakPartRecommendation[];
  summary: {
    totalExams: number;
    averageTotalScore: number;
    highestTotalScore: number;
    averageListeningScore: number;
    averageReadingScore: number;
  };
}

// ====
// 🎯 FE-54 / BE-23 RETAKE WRONG QUESTIONS DTOs
// ====

export interface WrongQuestionDto {
  id: number;
  part: number;
  partName?: string;
  question: string;
  options: string[];
  answer: number;
  userSelected: number | null;
  explanation: string;
  audioUrl?: string;
  imageUrl?: string;
  questionNumber?: number;
  distractors?: string[];
}

export interface WrongQuestionsDataDto {
  resultId: string;
  testId: string;
  totalWrong: number;
  questions: WrongQuestionDto[];
}

export interface WrongQuestionsResponseDto {
  statusCode: number;
  message: string;
  data: WrongQuestionsDataDto;
}

// ====
// 🎯 FE-55 / BE-24 STUDY MODULE MASTERY DTOs
// ====

export type WordMasteryBackendStatus = "not_learned" | "learning" | "mastered";
export type WordMasteryFrontendStage = "not_studied" | "familiar" | "mastered";

export interface UpdateMasteryItemDto {
  itemId?: string;
  word?: string;
  status?: WordMasteryBackendStatus | string;
  stage?: WordMasteryFrontendStage | string;
  correctCount?: number;
  incorrectCount?: number;
  lastStudiedAt?: string;
}

export interface UpdateMasteryPayload {
  items?: UpdateMasteryItemDto[];
  itemId?: string;
  word?: string;
  status?: WordMasteryBackendStatus | string;
  stage?: WordMasteryFrontendStage | string;
}

export interface ModuleMasteryDataDto {
  moduleId: string;
  userId: string;
  totalItems: number;
  notLearnedCount: number;
  learningCount: number;
  masteredCount: number;
  progressPercentage: number;
  items: Record<string, string>;
  not_studiedCount?: number;
  familiarCount?: number;
}

export interface ModuleMasteryResponseDto {
  statusCode: number;
  message: string;
  data: ModuleMasteryDataDto;
}

export type {
  ScoryEmotion,
  ScorySize,
  ScoryTransition,
  MascotStatsResponse,
  MascotXpPayload,
  MascotXpResponse,
} from "@/features/mascot/types";
// ====
// 🎯 FE-53 / FE-56 MASCOT GAMIFICATION & STREAKS DTOs
// ====

export interface AddMascotXpDto {
  amount: number;
  action: string;
}

export interface MascotStatsDataDto {
  currentStreak: number;
  maxStreak: number;
  lastActiveDate: string | Date | null;
  companionLevel: number;
  currentXp: number;
  nextLevelXp: number;
  companionMood: string;
}

export interface MascotXpDataDto extends MascotStatsDataDto {
  leveledUp: boolean;
  earnedXp?: number;
  action?: string;
}

export interface MascotStatsResponseDto {
  statusCode: number;
  message: string;
  data: MascotStatsDataDto;
}

export interface MascotXpResponseDto {
  statusCode: number;
  message: string;
  data: MascotXpDataDto;
}



