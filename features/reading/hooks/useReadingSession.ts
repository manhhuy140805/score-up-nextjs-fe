"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchStudyModuleById,
  addVocabularyToModule,
  deleteVocabularyFromModule,
  saveStudyModuleReadingArticle,
  autoGenerateAndSaveReadingArticle
} from "@/services/module.service";
import { fetchTestById, updateToeicTestQuestionsInFirestore, saveToeicTestReadingArticle } from "@/services/exam.service";
import { isVocabularyTest, cleanExamTitle } from "@/features/test-library";
import { tokenizeReadingPassage, cleanWord } from "../utils/textTokenizer";
import { enrichVocabulariesWithIpa } from "@/services/ipa.service";
import { playSpeechWithFallback, stopAllSpeechPlayback } from "@/lib/tts-player";
import {
  DEFAULT_TTS_VOICE,
  DEFAULT_TTS_VOICES,
  clearTtsSessionCache,
  fetchTtsVoices,
  getSavedTtsVoice,
  saveTtsVoice,
  syncSavedTtsVoiceWithCatalog,
  type TtsVoiceOption,
} from "@/services/tts.service";
import {
  runSequentialReadingTtsPrefetch,
  type ReadingTtsPrefetchProgress,
} from "../utils/readingTtsPrefetcher";
import type {
  VocabularyItem,
  ToeicTest,
  ReadingArticle,
  ReadingLevel,
  Question
} from "@/types";
import { extractReadingArticlesMap } from "../types";
import type {
  ParsedParagraph,
  ParsedSentence,
  ParsedToken,
  LookupTarget
} from "../types";

export type ReadingFontFamily = "sans" | "serif";
export type ReadingFontSize = "sm" | "base" | "lg" | "xl";

const FONT_SIZE_STEPS: ReadingFontSize[] = ["sm", "base", "lg", "xl"];

/**
 * Chỉ cross-fetch `custom_module_test_${id}` khi URL dùng prefix đồng bộ cũ hoặc học phần thực sự thiếu bài đọc/câu hỏi,
 * tránh gọi GET thừa gây lỗi 404 Not Found cho các học phần bình thường.
 */
export function shouldCrossFetchSyncedModuleTest(params: {
  rawId: string;
  moduleType?: "vocabulary" | "real_exam";
  articlesCount: number;
  questionsCount: number;
  vocabCount: number;
}): boolean {
  const { rawId, moduleType, articlesCount, questionsCount, vocabCount } = params;
  if (rawId.startsWith("custom_module_test_")) return true;
  if (articlesCount === 0 && vocabCount === 0 && questionsCount === 0) return true;
  if (articlesCount === 0 && moduleType === "real_exam") return true;
  if (moduleType === "real_exam" && questionsCount === 0) return true;
  return false;
}

export interface UseReadingSessionReturn {
  // Loading & Error states
  loading: boolean;
  isAutoGeneratingDefault: boolean;
  error: "NOT_FOUND" | "NO_ARTICLE" | "UNKNOWN" | null;
  errorMessage: string | null;

  // Metadata
  id: string;
  source: "module" | "test" | null;
  moduleTitle: string;
  articleTitle: string;
  articleContent: string;
  articleSummary?: string;
  vocabs: VocabularyItem[];
  questions: Question[];
  canManage: boolean;

  // CEFR Levels
  currentLevel: ReadingLevel;
  setCurrentLevel: (level: ReadingLevel) => void;
  articlesByLevel: Partial<Record<ReadingLevel, ReadingArticle>>;
  handleSelectLevel: (level: ReadingLevel) => void;
  openArticleModalForLevel: (level: ReadingLevel) => void;
  modalTargetLevel: ReadingLevel;

  // Tokenized structures
  paragraphs: ParsedParagraph[];
  sentences: ParsedSentence[];

  // Reading Session State
  activeSentenceIndex: number;
  setActiveSentenceIndex: (index: number | ((prev: number) => number)) => void;
  activeLookupTarget: LookupTarget | null;
  setActiveLookupTarget: (target: LookupTarget | null) => void;
  encounteredWordIds: Set<string>;
  markWordEncountered: (vocabId: string) => void;
  toggleWordStatus: (vocabId: string) => void;
  encounteredCount: number;
  totalVocabsCount: number;

  // Typography & UI Preferences
  fontFamily: ReadingFontFamily;
  setFontFamily: (font: ReadingFontFamily) => void;
  toggleFontFamily: () => void;
  fontSize: ReadingFontSize;
  setFontSize: (size: ReadingFontSize) => void;
  increaseFontSize: () => void;
  decreaseFontSize: () => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean | ((prev: boolean) => boolean)) => void;

  // Audio state & Controls
  isPlayingAudio: boolean;
  playSentenceAudio: (sentenceIndex?: number) => void;
  stopAudio: () => void;
  ttsVoice: string;
  ttsVoices: TtsVoiceOption[];
  setTtsVoice: (voice: string) => void;
  ttsPrefetchProgress: ReadingTtsPrefetchProgress;

  // Action handlers
  handleSelectToken: (token: ParsedToken, event?: React.MouseEvent) => void;
  handleTextSelection: () => void;
  handleSaveWord: (wordData: {
    word: string;
    meaning: string;
    pos: string;
    ipa?: string;
  }) => Promise<void>;
  handleRemoveWord: (wordOrId: string) => Promise<void>;
  handleNextSentence: () => void;
  handlePrevSentence: () => void;
  scrollToSentence: (sentenceIndex: number) => void;
  goToSentence: (sentenceIndex: number) => void;
  handleCloseLookup: () => void;
  scrollToVocab: (vocab: VocabularyItem) => void;

  // Article Management & Regeneration Modal
  currentArticle: ReadingArticle | null;
  saveArticle: (article: ReadingArticle, level?: ReadingLevel) => Promise<boolean>;
  isArticleModalOpen: boolean;
  setIsArticleModalOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
}

export function useReadingSession(rawId: string): UseReadingSessionReturn {
  const { user, isAdmin } = useAuth();

  // Loading & error
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<"NOT_FOUND" | "NO_ARTICLE" | "UNKNOWN" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Raw data
  const [source, setSource] = useState<"module" | "test" | null>(null);
  const [moduleTitle, setModuleTitle] = useState("");
  const [articleTitle, setArticleTitle] = useState("");
  const [articleContent, setArticleContent] = useState("");
  const [articleSummary, setArticleSummary] = useState<string | undefined>(undefined);
  const [vocabs, setVocabs] = useState<VocabularyItem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [rawTestData, setRawTestData] = useState<ToeicTest | null>(null);

  // CEFR Levels State
  const [currentLevel, setCurrentLevel] = useState<ReadingLevel>("A1-B2");
  const [modalTargetLevel, setModalTargetLevel] = useState<ReadingLevel>("A1-B2");
  const [articlesByLevel, setArticlesByLevel] = useState<Partial<Record<ReadingLevel, ReadingArticle>>>({});
  const [isAutoGeneratingDefault, setIsAutoGeneratingDefault] = useState(false);

  // Reading interaction state
  const [activeSentenceIndex, setActiveSentenceIndex] = useState(0);
  const [activeLookupTarget, setActiveLookupTarget] = useState<LookupTarget | null>(null);
  const [encounteredWordIds, setEncounteredWordIds] = useState<Set<string>>(new Set());

  // Preferences
  const [fontFamily, setFontFamily] = useState<ReadingFontFamily>("sans");
  const [fontSize, setFontSize] = useState<ReadingFontSize>("base");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isArticleModalOpen, setIsArticleModalOpen] = useState(false);
  const [ttsVoice, setTtsVoiceState] = useState<string>(DEFAULT_TTS_VOICE);
  const [ttsVoices, setTtsVoices] = useState<TtsVoiceOption[]>(DEFAULT_TTS_VOICES);
  const [ttsPrefetchProgress, setTtsPrefetchProgress] = useState<ReadingTtsPrefetchProgress>({
    completed: 0,
    total: 0,
    status: "idle",
  });

  useEffect(() => {
    setTtsVoiceState(getSavedTtsVoice());
    let active = true;
    fetchTtsVoices().then((catalog) => {
      if (!active) return;
      if (catalog.voices.length > 0) {
        setTtsVoices(catalog.voices);
      }
      setTtsVoiceState(syncSavedTtsVoiceWithCatalog(catalog));
    });
    return () => {
      active = false;
    };
  }, []);

  // Normalized clean module ID
  const cleanModuleId = useMemo(() => {
    return rawId.startsWith("custom_module_test_")
      ? rawId.replace("custom_module_test_", "")
      : rawId;
  }, [rawId]);

  const readingSessionScope = useMemo(
    () => `reading:${cleanModuleId || rawId || "default"}`,
    [cleanModuleId, rawId]
  );

  // Load Module or Test data
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setLoading(true);
      setError(null);
      setErrorMessage(null);

      try {
        // 1. Thử tải từ user_modules
        const moduleDoc = await fetchStudyModuleById(cleanModuleId);
        if (moduleDoc) {
          if (!isMounted) return;
          const userCanManage = Boolean(user && user.uid === moduleDoc.userId);
          const vocabList = moduleDoc.vocabularies || [];

          setSource("module");
          setModuleTitle(cleanExamTitle(moduleDoc.title));
          setVocabs(vocabList);
          setCanManage(userCanManage);
          if (vocabList.length > 0) {
            void enrichVocabulariesWithIpa(vocabList).then((enriched) => {
              if (isMounted && enriched !== vocabList) {
                setVocabs(enriched);
              }
            });
          }

          // Trích xuất câu hỏi đọc hiểu (từ mcQuestions hoặc synced test)
          let moduleQuestions: Question[] = [];
          if (Array.isArray((moduleDoc as any).mcQuestions) && (moduleDoc as any).mcQuestions.length > 0) {
            moduleQuestions = (moduleDoc as any).mcQuestions.map((mc: any, idx: number) => ({
              id: idx + 1,
              part: 7,
              partName: "Reading Comprehension",
              question: mc.question || "",
              options: mc.options || [],
              answer: typeof mc.answer === "number" ? mc.answer : 0,
              explanation: mc.explanation || "",
            }));
          }

          let byLevel: Partial<Record<ReadingLevel, ReadingArticle>> = extractReadingArticlesMap(moduleDoc);

          // Chỉ cross-fetch custom_module_test_${cleanModuleId} khi thực sự cần (tránh 404 thừa trên học phần đã có dữ liệu)
          if (
            shouldCrossFetchSyncedModuleTest({
              rawId,
              moduleType: moduleDoc.moduleType,
              articlesCount: Object.keys(byLevel).length,
              questionsCount: moduleQuestions.length,
              vocabCount: vocabList.length,
            })
          ) {
            try {
              const syncedTest = await fetchTestById(`custom_module_test_${cleanModuleId}`);
              if (syncedTest) {
                const testByLevel = extractReadingArticlesMap(syncedTest);
                byLevel = { ...testByLevel, ...byLevel };
                if (
                  moduleQuestions.length === 0 &&
                  Array.isArray(syncedTest.questions) &&
                  syncedTest.questions.length > 0
                ) {
                  moduleQuestions = syncedTest.questions;
                }
              }
            } catch {
              // ignore
            }
          }

          setQuestions(moduleQuestions);

          let activeArticle = byLevel["A1-B2"] || Object.values(byLevel)[0] || null;

          // Nếu chưa có bài đọc nào nhưng học phần có từ vựng và là tác giả: tự động sinh bài đọc A1-B2
          if (!activeArticle && vocabList.length > 0 && userCanManage) {
            setIsAutoGeneratingDefault(true);
            try {
              const autoArticle = await autoGenerateAndSaveReadingArticle(
                cleanModuleId,
                moduleDoc.title,
                vocabList,
                "A1-B2",
                user?.uid
              );
              if (!isMounted) return;
              if (autoArticle) {
                byLevel["A1-B2"] = autoArticle;
                activeArticle = autoArticle;
              }
            } catch (e) {
              console.error("Auto generate A1-B2 on reading load failed:", e);
            } finally {
              if (isMounted) setIsAutoGeneratingDefault(false);
            }
          }

          if (!activeArticle || !activeArticle.content || !activeArticle.content.trim()) {
            if (!isMounted) return;
            setArticlesByLevel(byLevel);
            setError("NO_ARTICLE");
            setErrorMessage("Học phần này chưa có bài đọc hiểu ngữ cảnh.");
            setLoading(false);
            return;
          }

          if (!isMounted) return;
          setArticlesByLevel(byLevel);
          const activeLvl = (activeArticle.level || "A1-B2") as ReadingLevel;
          setCurrentLevel(activeLvl);
          setModalTargetLevel(activeLvl);
          setArticleTitle(activeArticle.title || "Bài Đọc Hiểu Ngữ Cảnh");
          setArticleContent(activeArticle.content);
          setArticleSummary(activeArticle.summary);
          setLoading(false);
          return;
        }

        // 2. Thử tải từ tests
        const testDoc = await fetchTestById(rawId);
        if (testDoc) {
          if (!isMounted) return;
          const rawQs = testDoc.questions || [];
          const isVocab = isVocabularyTest(testDoc);
          const extractedVocabs: VocabularyItem[] = isVocab
            ? rawQs.map((q, idx) => ({
                id: String(q.id || idx + 1),
                word: q.word || q.question || "",
                meaning: q.meaning || "",
                pos: q.pos || "n.",
                ipa: q.ipa || "",
                example: q.example || "",
                exampleVi: q.exampleVi || "",
                distractors: q.distractors || [],
                createdAt: new Date().toISOString()
              }))
            : [];

          const isUserTest =
            testDoc.id.startsWith("custom_module_test_") ||
            testDoc.id.startsWith("custom_folder_test_") ||
            Boolean(testDoc.folderId) ||
            Boolean(testDoc.moduleSetId) ||
            testDoc.category === "Từ vựng cá nhân" ||
            Boolean(testDoc.authorId && (testDoc as any).authorRole !== "admin" && (testDoc as any).isAdmin !== true);
          const isOwner = Boolean(user && testDoc.authorId && user.uid === testDoc.authorId);
          const userCanManage = isUserTest ? isOwner : Boolean(isAdmin || isOwner);

          setSource("test");
          setRawTestData(testDoc);
          setModuleTitle(cleanExamTitle(testDoc.title));
          setVocabs(extractedVocabs);
          setQuestions(rawQs);
          setCanManage(userCanManage);
          if (extractedVocabs.length > 0) {
            void enrichVocabulariesWithIpa(extractedVocabs).then((enriched) => {
              if (isMounted && enriched !== extractedVocabs) {
                setVocabs(enriched);
              }
            });
          }

          let byLevel: Partial<Record<ReadingLevel, ReadingArticle>> = extractReadingArticlesMap(testDoc);

          // Nếu là custom_module_test, cố gắng cross-fetch từ user_modules để gom thêm bất kỳ bài đọc nào
          if (cleanModuleId && cleanModuleId !== rawId) {
            try {
              const modDoc = await fetchStudyModuleById(cleanModuleId);
              if (modDoc) {
                const modByLevel = extractReadingArticlesMap(modDoc);
                byLevel = { ...modByLevel, ...byLevel };
              }
            } catch {
              // ignore
            }
          }

          let activeArticle = byLevel["A1-B2"] || Object.values(byLevel)[0] || null;

          // Nếu chưa có bài đọc nào nhưng đề thi có từ vựng và là tác giả: tự động sinh bài đọc A1-B2
          if (
            !activeArticle &&
            extractedVocabs.length > 0 &&
            userCanManage &&
            (rawId.startsWith("custom_module_test_") || cleanModuleId)
          ) {
            setIsAutoGeneratingDefault(true);
            try {
              const autoArticle = await autoGenerateAndSaveReadingArticle(
                cleanModuleId,
                testDoc.title,
                extractedVocabs,
                "A1-B2",
                user?.uid
              );
              if (!isMounted) return;
              if (autoArticle) {
                byLevel["A1-B2"] = autoArticle;
                activeArticle = autoArticle;
              }
            } catch (e) {
              console.error("Auto generate A1-B2 on test reading load failed:", e);
            } finally {
              if (isMounted) setIsAutoGeneratingDefault(false);
            }
          }

          if (!activeArticle || !activeArticle.content || !activeArticle.content.trim()) {
            if (!isMounted) return;
            setArticlesByLevel(byLevel);
            setError("NO_ARTICLE");
            setErrorMessage("Bộ đề thi này chưa có bài đọc hiểu ngữ cảnh.");
            setLoading(false);
            return;
          }

          if (!isMounted) return;
          setArticlesByLevel(byLevel);
          const activeLvl = (activeArticle.level || "A1-B2") as ReadingLevel;
          setCurrentLevel(activeLvl);
          setModalTargetLevel(activeLvl);
          setArticleTitle(activeArticle.title || "Bài Đọc Hiểu Ngữ Cảnh");
          setArticleContent(activeArticle.content);
          setArticleSummary(activeArticle.summary);
          setLoading(false);
          return;
        }

        // 3. Không tìm thấy
        if (isMounted) {
          setError("NOT_FOUND");
          setErrorMessage("Không tìm thấy học phần hoặc bài thi được chỉ định.");
          setLoading(false);
        }
      } catch (err: any) {
        if (isMounted) {
          console.error("Error loading reading session:", err);
          setError("UNKNOWN");
          setErrorMessage(err?.message || "Đã xảy ra lỗi khi tải dữ liệu bài đọc.");
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [cleanModuleId, rawId, user, isAdmin]);

  // Tokenize reading passage
  const paragraphs = useMemo<ParsedParagraph[]>(() => {
    if (!articleContent) return [];
    return tokenizeReadingPassage(articleContent, vocabs);
  }, [articleContent, vocabs]);

  // Flattened sentences
  const sentences = useMemo<ParsedSentence[]>(() => {
    return paragraphs.flatMap((p) => p.sentences);
  }, [paragraphs]);

  const hasInitializedEncounteredRef = useRef<string | null>(null);

  // Mark word encountered helper
  const markWordEncountered = useCallback((vocabId: string) => {
    setEncounteredWordIds((prev) => {
      if (prev.has(vocabId)) return prev;
      const next = new Set(prev);
      next.add(vocabId);
      return next;
    });
  }, []);

  // Toggle word learned / encountered status (allows ticking and unticking)
  const toggleWordStatus = useCallback((vocabId: string) => {
    setEncounteredWordIds((prev) => {
      const next = new Set(prev);
      if (next.has(vocabId)) {
        next.delete(vocabId);
      } else {
        next.add(vocabId);
      }
      return next;
    });
  }, []);

  // Automatically initialize all target vocabs that appear in the reading article once
  useEffect(() => {
    if (paragraphs.length === 0) return;
    if (hasInitializedEncounteredRef.current === articleContent) return;

    const presentIds = new Set<string>();
    for (const paragraph of paragraphs) {
      for (const sentence of paragraph.sentences) {
        for (const token of sentence.tokens) {
          if (token.isTargetVocab && token.vocabData?.id) {
            presentIds.add(token.vocabData.id);
          }
        }
      }
    }
    if (presentIds.size > 0) {
      setEncounteredWordIds(presentIds);
      hasInitializedEncounteredRef.current = articleContent;
    }
  }, [paragraphs, articleContent]);

  // TTS Audio playback
  const stopAudio = useCallback(() => {
    stopAllSpeechPlayback();
    setIsPlayingAudio(false);
  }, []);

  const setTtsVoice = useCallback(
    (voice: string) => {
      const clean = voice.trim();
      if (!clean) return;
      saveTtsVoice(clean);
      setTtsVoiceState(clean);
      stopAudio();
    },
    [stopAudio]
  );

  // Smooth scroll a sentence into the center of the screen
  const scrollToSentence = useCallback((sentenceIndex: number) => {
    if (typeof window === "undefined") return;
    setTimeout(() => {
      const sentenceEl = document.getElementById(`sentence-${sentenceIndex}`);
      if (sentenceEl) {
        sentenceEl.scrollIntoView({
          behavior: "smooth",
          block: "center",
          inline: "nearest"
        });
      }
    }, 40);
  }, []);

  const playSentenceAudio = useCallback(
    (targetIndex?: number) => {
      const idx = targetIndex ?? activeSentenceIndex;
      const sentence = sentences[idx];
      if (!sentence || !sentence.text.trim()) return;

      scrollToSentence(idx);

      void playSpeechWithFallback({
        text: sentence.text,
        lang: "en-US",
        rate: 0.95,
        voice: ttsVoice,
        sessionScope: readingSessionScope,
        onStart: () => setIsPlayingAudio(true),
        onEnd: () => setIsPlayingAudio(false),
        onError: () => setIsPlayingAudio(false),
      });
    },
    [activeSentenceIndex, sentences, scrollToSentence, ttsVoice, readingSessionScope]
  );

  // Pre-fetch tuần tự toàn bộ câu trong bài đọc & tự hủy/xóa sạch khi unmount, đổi bài hoặc đổi giọng
  useEffect(() => {
    if (!articleContent || sentences.length === 0) {
      clearTtsSessionCache(readingSessionScope);
      setTtsPrefetchProgress({ completed: 0, total: 0, status: "idle" });
      return;
    }

    const controller = new AbortController();
    const sentenceTexts = sentences.map((s) => s.text);

    void runSequentialReadingTtsPrefetch({
      sentences: sentenceTexts,
      voice: ttsVoice,
      sessionScope: readingSessionScope,
      signal: controller.signal,
      onProgress: (progress) => {
        if (!controller.signal.aborted) {
          setTtsPrefetchProgress(progress);
        }
      },
    });

    return () => {
      controller.abort();
      stopAllSpeechPlayback();
      setIsPlayingAudio(false);
      clearTtsSessionCache(readingSessionScope);
    };
  }, [articleContent, sentences, ttsVoice, readingSessionScope]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      clearTtsSessionCache(readingSessionScope);
    };
  }, [stopAudio, readingSessionScope]);

  // Navigate sentences with smooth scroll to center of screen
  const handleNextSentence = useCallback(() => {
    setActiveSentenceIndex((prev) => {
      const next = Math.min(prev + 1, Math.max(0, sentences.length - 1));
      scrollToSentence(next);
      return next;
    });
  }, [sentences.length, scrollToSentence]);

  const handlePrevSentence = useCallback(() => {
    setActiveSentenceIndex((prev) => {
      const next = Math.max(prev - 1, 0);
      scrollToSentence(next);
      return next;
    });
  }, [scrollToSentence]);

  const goToSentence = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, Math.max(0, sentences.length - 1)));
      setActiveSentenceIndex(clamped);
      scrollToSentence(clamped);
    },
    [sentences.length, scrollToSentence]
  );

  const handleCloseLookup = useCallback(() => {
    setActiveLookupTarget(null);
  }, []);

  // Token click handler
  const handleSelectToken = useCallback(
    (token: ParsedToken, event?: React.MouseEvent) => {
      if (token.isWhitespace) return;

      // Update active sentence to the token's sentence and scroll to center
      if (typeof token.sentenceIndex === "number") {
        setActiveSentenceIndex(token.sentenceIndex);
        scrollToSentence(token.sentenceIndex);
      }

      // Mark vocab encountered if it's a module target
      if (token.vocabData?.id) {
        markWordEncountered(token.vocabData.id);
      }

      // Calculate anchor bounding box
      let boundingBox: LookupTarget["boundingBox"] = undefined;
      if (event?.currentTarget) {
        const el = event.currentTarget as HTMLElement;
        const rects = el.getClientRects();
        let targetRect: DOMRect | { top: number; left: number; bottom: number; right: number; width: number; height: number } = el.getBoundingClientRect();

        // If the token wraps across multiple lines, find the specific line fragment that was clicked
        if (rects && rects.length > 1 && event.clientY) {
          for (let i = 0; i < rects.length; i++) {
            const r = rects[i];
            if (event.clientY >= r.top - 6 && event.clientY <= r.bottom + 6) {
              targetRect = r;
              break;
            }
          }
        }

        boundingBox = {
          top: targetRect.top,
          left: targetRect.left,
          bottom: targetRect.bottom,
          right: targetRect.right,
          width: targetRect.width,
          height: targetRect.height
        };
      }

      const sentenceText = sentences[token.sentenceIndex]?.text || "";

      setActiveLookupTarget({
        word: token.text,
        cleanWord: token.cleanWord,
        pos: token.vocabData?.pos,
        meaning: token.vocabData?.meaning,
        ipa: token.vocabData?.ipa,
        isModuleVocab: token.isTargetVocab,
        vocabData: token.vocabData,
        sentenceIndex: token.sentenceIndex,
        sentenceText,
        boundingBox
      });
    },
    [sentences, markWordEncountered]
  );

  // Text selection handler (allows user to highlight any word or phrase in reading passage)
  const handleTextSelection = useCallback(() => {
    if (typeof window === "undefined") return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    // Chặn tra cứu/dịch nếu vùng chọn bắt nguồn từ nút chức năng, liên kết hoặc thanh điều hướng
    const anchorNode = selection.anchorNode;
    const element = anchorNode instanceof Element ? anchorNode : anchorNode?.parentElement;
    if (element?.closest("button, [role='button'], a, input, select, textarea, .notranslate, nav, header, aside")) {
      return;
    }

    const rawText = selection.toString().trim();
    if (!rawText || rawText.length < 2) return;
    // Don't trigger dictionary lookup for excessively long selections (>1,000 chars or >150 words)
    if (rawText.length > 1000 || rawText.split(/\s+/).length > 150) return;

    try {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const cleaned = cleanWord(rawText);

      // Check if matches an existing vocab in module
      const matchedVocab = vocabs.find(
        (v) => cleanWord(v.word) === cleaned || cleanWord(v.word) === rawText.toLowerCase()
      );

      if (matchedVocab?.id) {
        markWordEncountered(matchedVocab.id);
      }

      // Resolve the actual sentence from the selected DOM element
      const sentenceEl = element?.closest("[data-sentence-index]");
      const targetSentenceIndex = sentenceEl
        ? Number(sentenceEl.getAttribute("data-sentence-index"))
        : activeSentenceIndex;
      const resolvedSentenceIndex =
        Number.isInteger(targetSentenceIndex) &&
        targetSentenceIndex >= 0 &&
        targetSentenceIndex < sentences.length
          ? targetSentenceIndex
          : activeSentenceIndex;

      const sentenceText = sentences[resolvedSentenceIndex]?.text || "";
      if (resolvedSentenceIndex !== activeSentenceIndex) {
        setActiveSentenceIndex(resolvedSentenceIndex);
      }

      const isMulti = rawText.split(/\s+/).length > 1;

      setActiveLookupTarget({
        word: rawText,
        cleanWord: cleaned,
        pos: matchedVocab?.pos || (isMulti ? "phrase" : undefined),
        meaning: matchedVocab?.meaning,
        ipa: matchedVocab?.ipa,
        isModuleVocab: Boolean(matchedVocab),
        vocabData: matchedVocab,
        sentenceIndex: resolvedSentenceIndex,
        sentenceText,
        boundingBox: {
          top: rect.top,
          left: rect.left,
          bottom: rect.bottom,
          right: rect.right,
          width: rect.width,
          height: rect.height
        }
      });
    } catch (e) {
      console.warn("Selection bounding box error:", e);
    }
  }, [vocabs, activeSentenceIndex, sentences, markWordEncountered]);

  // Add word / phrase to module or test
  const handleSaveWord = useCallback(
    async (wordData: {
      word: string;
      meaning: string;
      pos: string;
      ipa?: string;
    }) => {
      const trimmedWord = wordData.word.trim();
      const trimmedMeaning = wordData.meaning.trim();
      const trimmedPos = wordData.pos.trim() || "n.";

      if (source === "module") {
        await addVocabularyToModule(cleanModuleId, {
          word: trimmedWord,
          meaning: trimmedMeaning,
          pos: trimmedPos,
          ipa: wordData.ipa?.trim() || ""
        });
      } else if (source === "test" && rawTestData) {
        const currentQs = [...(rawTestData.questions || [])];
        const nextId =
          currentQs.length > 0
            ? Math.max(...currentQs.map((q) => q.id || 0)) + 1
            : 1;

        currentQs.push({
          id: nextId,
          part: 5,
          partName: "Từ vựng / Vocabulary",
          question: trimmedWord,
          word: trimmedWord,
          meaning: trimmedMeaning,
          pos: trimmedPos,
          ipa: wordData.ipa?.trim() || "",
          example: "",
          exampleVi: "",
          distractors: [],
          options: ["A. Noun", "B. Verb", "C. Adjective", "D. Adverb"],
          answer: 0,
          explanation: `Từ "${trimmedWord}" mang nghĩa "${trimmedMeaning}".`
        });

        await updateToeicTestQuestionsInFirestore(rawTestData.id, currentQs);
      }

      // Add to local vocabs state immediately
      const newVocabItem: VocabularyItem = {
        id: `vocab-${Date.now()}`,
        word: trimmedWord,
        meaning: trimmedMeaning,
        pos: trimmedPos,
        ipa: wordData.ipa?.trim() || "",
        createdAt: new Date().toISOString()
      };

      setVocabs((prev) => [...prev, newVocabItem]);
      markWordEncountered(newVocabItem.id);

      // Update active lookup target to reflect saved state
      setActiveLookupTarget((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          isModuleVocab: true,
          vocabData: newVocabItem
        };
      });
    },
    [source, cleanModuleId, rawTestData, markWordEncountered]
  );

  // Remove word / phrase from module or test
  const handleRemoveWord = useCallback(
    async (wordOrId: string) => {
      const cleanTarget = cleanWord(wordOrId);
      const targetVocab = vocabs.find(
        (v) => v.id === wordOrId || cleanWord(v.word) === cleanTarget
      );
      if (!targetVocab) return;

      if (source === "module") {
        await deleteVocabularyFromModule(cleanModuleId, targetVocab.id);
      } else if (source === "test" && rawTestData) {
        const currentQs = (rawTestData.questions || []).filter(
          (q) =>
            String(q.id) !== targetVocab.id &&
            cleanWord(q.word || q.question || "") !== cleanTarget
        );
        await updateToeicTestQuestionsInFirestore(rawTestData.id, currentQs);
      }

      // Remove from vocabs state
      setVocabs((prev) => prev.filter((v) => v.id !== targetVocab.id));

      // Remove from encountered if present
      setEncounteredWordIds((prev) => {
        const next = new Set(prev);
        next.delete(targetVocab.id);
        return next;
      });

      // Update active lookup target to reflect un-saved state
      setActiveLookupTarget((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          isModuleVocab: false,
          vocabData: undefined
        };
      });
    },
    [source, cleanModuleId, rawTestData, vocabs]
  );

  // Smooth scroll to a vocabulary item in the reading passage
  const scrollToVocab = useCallback(
    (vocab: VocabularyItem) => {
      const targetClean = cleanWord(vocab.word);

      // 1. Tìm token khớp chính xác
      let foundSentenceIndex = -1;
      let foundTokenId: string | null = null;

      for (const sentence of sentences) {
        for (const token of sentence.tokens) {
          if (
            (token.isTargetVocab && token.vocabData?.id === vocab.id) ||
            cleanWord(token.cleanWord) === targetClean ||
            cleanWord(token.text) === targetClean
          ) {
            foundSentenceIndex = sentence.index;
            foundTokenId = token.id;
            break;
          }
        }
        if (foundSentenceIndex !== -1) break;
      }

      // 2. Nếu chưa tìm thấy ở token (ví dụ biến thể từ), tìm chuỗi con trong câu
      if (foundSentenceIndex === -1) {
        const lowerWord = vocab.word.toLowerCase().trim();
        for (const sentence of sentences) {
          if (sentence.text.toLowerCase().includes(lowerWord)) {
            foundSentenceIndex = sentence.index;
            break;
          }
        }
      }

      if (foundSentenceIndex !== -1) {
        setActiveSentenceIndex(foundSentenceIndex);

        // Thử cuộn đến token hoặc sentence container
        setTimeout(() => {
          if (foundTokenId) {
            const tokenEl = document.getElementById(foundTokenId);
            if (tokenEl) {
              tokenEl.scrollIntoView({ behavior: "smooth", block: "center" });
              // Nhấp nháy nhẹ để nhận diện
              tokenEl.classList.add("ring-2", "ring-emerald-500", "scale-105");
              setTimeout(() => {
                tokenEl.classList.remove("ring-2", "ring-emerald-500", "scale-105");
              }, 1200);
              return;
            }
          }

          const sentenceEl = document.getElementById(`sentence-${foundSentenceIndex}`);
          if (sentenceEl) {
            sentenceEl.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 80);
      }
    },
    [sentences, markWordEncountered]
  );

  // Keyboard navigation shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Bỏ qua nếu người dùng đang nhập vào input hoặc modal
      const activeElement = document.activeElement;
      if (
        activeElement &&
        (activeElement.tagName === "INPUT" ||
          activeElement.tagName === "TEXTAREA" ||
          activeElement.tagName === "SELECT" ||
          activeElement.getAttribute("contenteditable") === "true")
      ) {
        return;
      }

      // Bỏ qua nếu đang bấm các tổ hợp phím hệ thống (Ctrl, Cmd, Alt)
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      // Escape: đóng popover
      if (e.key === "Escape") {
        setActiveLookupTarget(null);
        return;
      }

      // J hoặc ArrowDown: câu kế tiếp
      if (e.key === "j" || e.key === "J" || e.key === "ArrowDown") {
        e.preventDefault();
        handleNextSentence();
        return;
      }

      // K hoặc ArrowUp: câu trước
      if (e.key === "k" || e.key === "K" || e.key === "ArrowUp") {
        e.preventDefault();
        handlePrevSentence();
        return;
      }

      // Space: nghe đọc câu đang active
      if (e.key === " ") {
        e.preventDefault();
        playSentenceAudio();
        return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleNextSentence, handlePrevSentence, playSentenceAudio]);

  // Typography controls
  const toggleFontFamily = useCallback(() => {
    setFontFamily((prev) => (prev === "sans" ? "serif" : "sans"));
  }, []);

  const increaseFontSize = useCallback(() => {
    setFontSize((prev) => {
      const idx = FONT_SIZE_STEPS.indexOf(prev);
      if (idx < FONT_SIZE_STEPS.length - 1) {
        return FONT_SIZE_STEPS[idx + 1];
      }
      return prev;
    });
  }, []);

  const decreaseFontSize = useCallback(() => {
    setFontSize((prev) => {
      const idx = FONT_SIZE_STEPS.indexOf(prev);
      if (idx > 0) {
        return FONT_SIZE_STEPS[idx - 1];
      }
      return prev;
    });
  }, []);

  // Count encountered module vocabs
  const encounteredCount = useMemo(() => {
    const vocabIdSet = new Set(vocabs.map((v) => v.id));
    let count = 0;
    for (const id of encounteredWordIds) {
      if (vocabIdSet.has(id)) count++;
    }
    return count;
  }, [encounteredWordIds, vocabs]);

  // Current article data object for modals and editors
  const currentArticle = useMemo<ReadingArticle | null>(() => {
    if (articlesByLevel[modalTargetLevel]) {
      return articlesByLevel[modalTargetLevel]!;
    }
    if (modalTargetLevel === currentLevel && articleContent) {
      const now = new Date().toISOString();
      return {
        title: articleTitle,
        content: articleContent,
        summary: articleSummary,
        level: currentLevel,
        targetWords: vocabs.map((v) => v.word.trim()).filter(Boolean),
        createdAt: now,
        updatedAt: now,
      };
    }
    return null;
  }, [articlesByLevel, modalTargetLevel, currentLevel, articleTitle, articleContent, articleSummary, vocabs]);

  // Switch active reading level tab
  const handleSelectLevel = useCallback(
    (level: ReadingLevel) => {
      const targetArticle = articlesByLevel[level];
      if (targetArticle && targetArticle.content) {
        setCurrentLevel(level);
        setModalTargetLevel(level);
        setArticleTitle(targetArticle.title || "Bài Đọc Hiểu Ngữ Cảnh");
        setArticleContent(targetArticle.content);
        setArticleSummary(targetArticle.summary);
        setActiveSentenceIndex(0);
        setActiveLookupTarget(null);
        setError(null);
        setErrorMessage(null);
      } else if (canManage) {
        setModalTargetLevel(level);
        setIsArticleModalOpen(true);
      }
    },
    [articlesByLevel, canManage]
  );

  // Open modal targeting a specific level (for creating or editing)
  const openArticleModalForLevel = useCallback((level: ReadingLevel) => {
    setModalTargetLevel(level);
    setIsArticleModalOpen(true);
  }, []);

  // Save new or regenerated article and update local session immediately
  const saveArticle = useCallback(
    async (newArticle: ReadingArticle, level?: ReadingLevel): Promise<boolean> => {
      try {
        const targetLevel: ReadingLevel =
          level || newArticle.level || modalTargetLevel || currentLevel || "A1-B2";
        const articleWithLevel: ReadingArticle = {
          ...newArticle,
          level: targetLevel,
          generatedBy: newArticle.generatedBy || articlesByLevel[targetLevel]?.generatedBy || "manual",
        };

        let success = false;
        if (source === "module" && cleanModuleId) {
          success = await saveStudyModuleReadingArticle(cleanModuleId, articleWithLevel, targetLevel);
        } else if (source === "test" && rawId) {
          success = await saveToeicTestReadingArticle(rawId, articleWithLevel, targetLevel);
        }

        if (success) {
          setArticlesByLevel((prev) => ({
            ...prev,
            [targetLevel]: articleWithLevel,
          }));
          setCurrentLevel(targetLevel);
          setModalTargetLevel(targetLevel);
          setArticleTitle(articleWithLevel.title || "Bài Đọc Hiểu Ngữ Cảnh");
          setArticleContent(articleWithLevel.content);
          setArticleSummary(articleWithLevel.summary);
          setError(null);
          setErrorMessage(null);
          setActiveSentenceIndex(0);
          setActiveLookupTarget(null);
          return true;
        }
        console.warn("Failed to persist reading article for level:", targetLevel);
        return false;
      } catch (err) {
        console.error("Error saving reading article in session:", err);
        return false;
      }
    },
    [source, cleanModuleId, rawId, modalTargetLevel, currentLevel, articlesByLevel]
  );

  return {
    loading,
    isAutoGeneratingDefault,
    error,
    errorMessage,
    id: source === "module" ? cleanModuleId : rawId,
    source,
    moduleTitle,
    articleTitle,
    articleContent,
    articleSummary,
    vocabs,
    questions,
    canManage,
    currentLevel,
    setCurrentLevel,
    articlesByLevel,
    handleSelectLevel,
    openArticleModalForLevel,
    modalTargetLevel,
    paragraphs,
    sentences,
    activeSentenceIndex,
    setActiveSentenceIndex,
    activeLookupTarget,
    setActiveLookupTarget,
    encounteredWordIds,
    markWordEncountered,
    toggleWordStatus,
    encounteredCount,
    totalVocabsCount: vocabs.length,
    fontFamily,
    setFontFamily,
    toggleFontFamily,
    fontSize,
    setFontSize,
    increaseFontSize,
    decreaseFontSize,
    isSidebarOpen,
    setIsSidebarOpen,
    isPlayingAudio,
    playSentenceAudio,
    stopAudio,
    ttsVoice,
    ttsVoices,
    setTtsVoice,
    ttsPrefetchProgress,
    handleSelectToken,
    handleTextSelection,
    handleSaveWord,
    handleRemoveWord,
    handleNextSentence,
    handlePrevSentence,
    scrollToSentence,
    goToSentence,
    handleCloseLookup,
    scrollToVocab,
    currentArticle,
    saveArticle,
    isArticleModalOpen,
    setIsArticleModalOpen
  };
}
