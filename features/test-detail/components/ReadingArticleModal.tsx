"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { ReadingArticle, ReadingLevel, ReadingProvider, VocabularyItem } from "@/types";
import { buildFallbackPrompt } from "@/lib/prompts";
import { useAuth } from "@/context/AuthContext";
import { buildVocabPattern, cleanWord } from "@/features/reading/utils/textTokenizer";
import {
  generateReadingArticleDetailedApi,
  formatReadingProviderLabel,
} from "@/services/ai.service";
import {
  BookOpen,
  Sparkles,
  Copy,
  Check,
  X,
  Loader2,
  Save,
  AlertCircle,
  CheckCircle2,
  Undo2,
  Clock,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Layers,
  FileEdit,
} from "lucide-react";

export interface ReadingArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (article: ReadingArticle, level?: ReadingLevel) => Promise<boolean | void> | void;
  initialArticle?: ReadingArticle | null;
  articlesByLevel?: Partial<Record<ReadingLevel, ReadingArticle>> | null;
  initialLevel?: ReadingLevel;
  initialStep?: 1 | 2;
  vocabs?: VocabularyItem[];
  topicTitle?: string;
}

export default function ReadingArticleModal({
  isOpen,
  onClose,
  onSave,
  initialArticle,
  articlesByLevel,
  initialLevel = "A1-B2",
  initialStep = 1,
  vocabs = [],
  topicTitle = "",
}: ReadingArticleModalProps) {
  useBodyScrollLock(isOpen);
  const { user } = useAuth();

  const [step, setStep] = useState<1 | 2>(initialStep || 1);
  const [isVocabListOpen, setIsVocabListOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [summary, setSummary] = useState("");
  const [targetWords, setTargetWords] = useState<string[]>([]);
  const [generatedBy, setGeneratedBy] = useState<ReadingProvider>("manual");
  const [cefrLevel, setCefrLevel] = useState<ReadingLevel>(initialLevel);
  const [customTopic, setCustomTopic] = useState("");
  const [previousArticle, setPreviousArticle] = useState<{
    title: string;
    content: string;
    summary: string;
    targetWords: string[];
  } | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [fallbackPrompt, setFallbackPrompt] = useState("");
  const [rateLimitInfo, setRateLimitInfo] = useState<{
    limitMinute: number;
    remainingMinute: number;
    limitDay: number;
    remainingDay: number;
    retryAfterSeconds?: number;
    period?: "minute" | "day";
  } | null>(null);

  const hasExistingContent = content.trim().length > 0;

  // Handle level change inside modal: load existing article if available, otherwise reset for new generation
  const handleSelectCefrLevel = (lvl: ReadingLevel) => {
    setCefrLevel(lvl);
    const existing = articlesByLevel?.[lvl] || (initialArticle?.level === lvl ? initialArticle : null);
    if (existing && existing.content && existing.content.trim()) {
      setTitle(existing.title || (topicTitle ? `Reading: ${topicTitle}` : ""));
      setContent(existing.content);
      setSummary(existing.summary || "");
      setTargetWords(
        existing.targetWords && existing.targetWords.length > 0
          ? existing.targetWords
          : vocabs.map((v) => v.word.trim()).filter(Boolean)
      );
      setGeneratedBy(existing.generatedBy || "manual");
    } else {
      setTitle(topicTitle ? `Reading (${lvl}): ${topicTitle}` : "");
      setContent("");
      setSummary("");
      setTargetWords(vocabs.map((v) => v.word.trim()).filter(Boolean));
      setGeneratedBy("manual");
    }
    setErrorMsg("");
    setSuccessMsg("");
  };

  // Sync state whenever modal opens or initialArticle / initialLevel changes
  useEffect(() => {
    if (isOpen) {
      const activeLvl = initialLevel || initialArticle?.level || "A1-B2";
      setCefrLevel(activeLvl);
      const existing = articlesByLevel?.[activeLvl] || (initialArticle?.level === activeLvl ? initialArticle : null);
      if (existing && existing.content && existing.content.trim()) {
        setTitle(existing.title || (topicTitle ? `Reading: ${topicTitle}` : ""));
        setContent(existing.content);
        setSummary(existing.summary || "");
        setTargetWords(
          existing.targetWords && existing.targetWords.length > 0
            ? existing.targetWords
            : vocabs.map((v) => v.word.trim()).filter(Boolean)
        );
        setGeneratedBy(existing.generatedBy || "manual");
      } else {
        setTitle(topicTitle ? `Reading (${activeLvl}): ${topicTitle}` : "");
        setContent("");
        setSummary("");
        setTargetWords(vocabs.map((v) => v.word.trim()).filter(Boolean));
        setGeneratedBy("manual");
      }
      setErrorMsg("");
      setSuccessMsg("");
      setIsGenerating(false);
      setIsSaving(false);
      setCopied(false);
      setCustomTopic("");
      setPreviousArticle(null);
      setIsVocabListOpen(false);
      // Luôn mở Bước 1 theo mặc định để người dùng có thể tạo bài mới hoặc xem lại
      setStep(initialStep || 1);
    }
  }, [isOpen, initialArticle, articlesByLevel, initialLevel, initialStep, topicTitle, vocabs]);


  // Update fallback prompt whenever topic, vocabs or cefrLevel changes
  useEffect(() => {
    setFallbackPrompt(buildFallbackPrompt(vocabs, topicTitle, cefrLevel));
  }, [vocabs, topicTitle, cefrLevel]);

  // Count word & paragraph statistics
  const stats = useMemo(() => {
    const trimmed = content.trim();
    if (!trimmed) return { words: 0, paragraphs: 0 };
    const words = trimmed.split(/\s+/).filter(Boolean).length;
    const paragraphs = trimmed.split(/\n\s*\n/).filter(Boolean).length;
    return { words, paragraphs };
  }, [content]);

  // Check how many target vocabulary words are present in current content (supporting grammatical inflections)
  const includedVocabWords = useMemo(() => {
    if (!content.trim() || vocabs.length === 0) return new Set<string>();
    const lowerContent = content.toLowerCase();
    const set = new Set<string>();

    vocabs.forEach((v) => {
      const rawWord = v.word.trim();
      if (!rawWord) return;
      const vocabKey = v.id || rawWord.toLowerCase();

      try {
        const pattern = buildVocabPattern(rawWord);
        if (pattern) {
          const regex = new RegExp(pattern, "i");
          if (regex.test(content)) {
            set.add(vocabKey);
            return;
          }
        }
      } catch {
        // Fallback to substring matching if regex compilation fails
      }

      const cleaned = cleanWord(rawWord);
      if (cleaned && lowerContent.includes(cleaned)) {
        set.add(vocabKey);
      }
    });

    return set;
  }, [content, vocabs]);

  const coveragePercent = useMemo(() => {
    if (vocabs.length === 0) return 0;
    return Math.round((includedVocabWords.size / vocabs.length) * 100);
  }, [includedVocabWords.size, vocabs.length]);

  if (!isOpen) return null;

  // AI reading generator & regenerator
  const handleGenerateAI = async () => {
    if (vocabs.length === 0) {
      setErrorMsg("Học phần chưa có từ vựng nào để tạo bài đọc. Vui lòng thêm từ vựng trước.");
      return;
    }

    // Save current content for instant Undo/Revert if user regenerates
    if (hasExistingContent) {
      setPreviousArticle({
        title,
        content,
        summary,
        targetWords,
      });
    }

    setIsGenerating(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const activeTopic = customTopic.trim() || topicTitle || title || "English Reading Comprehension";
      const result = await generateReadingArticleDetailedApi({
        topic: activeTopic,
        level: cefrLevel,
        userId: user?.uid,
        vocabs: vocabs.map((v) => ({
          word: v.word,
          meaning: v.meaning,
          pos: v.pos,
        })),
      });

      if (result.rateLimit) {
        setRateLimitInfo(result.rateLimit);
      }

      if (!result.article) {
        const promptText = result.promptFallback || buildFallbackPrompt(vocabs, activeTopic, cefrLevel);
        setFallbackPrompt(promptText);
        setErrorMsg(
          result.errorMessage ||
            "Không thể tạo bài đọc bằng AI (có thể model miễn phí đang bận). Bạn có thể thử lại hoặc sao chép Prompt để tạo bên ngoài."
        );
        return;
      }

      const generated = result.article;
      setTitle(generated.title || title);
      setContent(generated.content || "");
      if (generated.summary) {
        setSummary(generated.summary);
      }
      if (Array.isArray(generated.targetWords) && generated.targetWords.length > 0) {
        setTargetWords(generated.targetWords);
      }
      setGeneratedBy(generated.generatedBy || "ai");
      setSuccessMsg(
        hasExistingContent
          ? "Đã tạo lại bài đọc thành công!"
          : "Đã tạo bài đọc mới thành công!"
      );
      setStep(2);
    } catch (err: any) {
      console.warn("AI Generation failed:", err);
      setErrorMsg(
        err?.message ||
          "Không thể tạo bài đọc bằng AI (có thể model miễn phí đang bận). Bạn có thể thử lại hoặc sao chép Prompt để tạo bên ngoài."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Revert back to previous article if user preferred it
  const handleRevertPrevious = () => {
    if (!previousArticle) return;
    setTitle(previousArticle.title);
    setContent(previousArticle.content);
    setSummary(previousArticle.summary);
    setTargetWords(previousArticle.targetWords);
    setPreviousArticle(null);
    setSuccessMsg("Đã khôi phục lại nội dung trước đó thành công!");
  };

  // Copy Prompt to clipboard
  const handleCopyPrompt = async () => {
    try {
      const activeTopic = customTopic.trim() || topicTitle;
      const promptText = buildFallbackPrompt(vocabs, activeTopic, cefrLevel);
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error("Copy failed:", err);
      setErrorMsg("Không thể sao chép prompt vào clipboard. Vui lòng thử lại.");
    }
  };

  // Save handler
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanTitle = title.trim();
    const cleanContent = content.trim();

    if (!cleanTitle) {
      setErrorMsg("Vui lòng nhập tiêu đề cho bài đọc!");
      return;
    }

    if (!cleanContent) {
      setErrorMsg("Vui lòng nhập nội dung bài đọc tiếng Anh!");
      return;
    }

    setIsSaving(true);
    try {
      const now = new Date().toISOString();
      const articleToSave: ReadingArticle = {
        id: initialArticle?.id,
        title: cleanTitle,
        content: cleanContent,
        summary: summary.trim() || undefined,
        targetWords:
          targetWords.length > 0
            ? targetWords
            : vocabs.map((v) => v.word.trim()).filter(Boolean),
        level: cefrLevel,
        generatedBy,
        createdAt: initialArticle?.createdAt || now,
        updatedAt: now,
      };

      const saveResult = await onSave(articleToSave, cefrLevel);
      if (saveResult === false) {
        setErrorMsg("Không thể lưu bài đọc vào máy chủ. Vui lòng kiểm tra đăng nhập hoặc thử lại.");
        return;
      }
      onClose();
    } catch (err: any) {
      console.error("Error saving reading article:", err);
      setErrorMsg(err?.message || "Đã xảy ra lỗi khi lưu bài đọc.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col my-auto animate-in zoom-in-95 duration-150 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. MODAL HEADER */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0B2F64]/10 text-[#0B2F64] border border-[#0B2F64]/15 flex items-center justify-center shrink-0 shadow-2xs">
              <BookOpen size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-[#0B2F64] leading-tight">
                Biên Soạn Bài Đọc Ngữ Cảnh
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {step === 1
                  ? "Bước 1: Chọn cấp độ CEFR và ngữ cảnh bài đọc"
                  : "Bước 2: Kiểm duyệt, tinh chỉnh và lưu bài đọc"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* 2. WIZARD STEPPER */}
        <div className="flex items-center justify-between px-6 py-2.5 bg-slate-50 border-b border-slate-200/80 text-xs shrink-0 select-none">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition cursor-pointer ${
                step === 1
                  ? "bg-white text-[#0B2F64] font-bold shadow-xs border border-slate-200/80"
                  : "text-slate-500 hover:text-slate-800 font-medium"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                  step === 1
                    ? "bg-[#0B2F64] text-white"
                    : hasExistingContent
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {hasExistingContent && step !== 1 ? <Check size={11} strokeWidth={3} /> : "1"}
              </span>
              <span>1. Thiết lập & Tạo bài</span>
            </button>

            <ChevronRight size={14} className="text-slate-300 shrink-0" />

            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!hasExistingContent}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition ${
                step === 2
                  ? "bg-white text-[#0B2F64] font-bold shadow-xs border border-slate-200/80 cursor-pointer"
                  : hasExistingContent
                  ? "text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                  : "text-slate-300 cursor-not-allowed opacity-60"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                  step === 2
                    ? "bg-[#0B2F64] text-white"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                2
              </span>
              <span>2. Kiểm duyệt & Lưu</span>
            </button>
          </div>

          {/* Quick Info Badge on right */}
          <div className="hidden sm:flex items-center gap-2 text-slate-500 text-[11px]">
            <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono font-bold text-[#0B2F64]">
              {vocabs.length} từ vựng
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 font-bold">
              CEFR {cefrLevel}
            </span>
          </div>
        </div>

        {/* 3. STEP CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* STEP 1: SETUP & GENERATE */}
          {step === 1 && (
            <div className="max-w-2xl mx-auto space-y-4 py-1 animate-in fade-in duration-200">
              {/* EXISTING ARTICLE NOTICE BANNER */}
              {hasExistingContent && (
                <div className="flex items-center justify-between p-3 rounded-xl bg-blue-50/70 border border-blue-200/80 text-xs text-blue-900 shadow-2xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookOpen size={15} className="text-[#0B2F64] shrink-0" />
                    <div className="truncate">
                      <span className="font-bold">Đã có bài đọc:</span>{" "}
                      <span className="font-semibold text-slate-800">&ldquo;{title}&rdquo;</span>{" "}
                      <span className="text-[10px] text-blue-700 font-bold px-1.5 py-0.5 rounded bg-blue-100">
                        CEFR {cefrLevel}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-100/80 border border-blue-300 text-[#0B2F64] font-bold transition shadow-2xs cursor-pointer flex items-center gap-1 shrink-0 ml-2 text-xs"
                  >
                    <span>Xem & Sửa</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
              )}

              {/* ERROR ALERT IN STEP 1 */}
              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shadow-2xs">
                  <AlertCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1">
                    <div className="font-bold">
                      {rateLimitInfo?.period === "minute"
                        ? "Giới hạn tốc độ tạo AI (3 lần / phút)"
                        : rateLimitInfo?.period === "day"
                        ? "Giới hạn hàng ngày (30 lần / ngày)"
                        : "Thông báo lỗi"}
                    </div>
                    <div className="leading-relaxed">{errorMsg}</div>
                    {fallbackPrompt && (
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={handleCopyPrompt}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-100/70 border border-rose-300 text-rose-900 font-bold transition shadow-2xs cursor-pointer text-xs"
                        >
                          {copied ? (
                            <>
                              <Check size={12} className="text-emerald-600" />
                              <span>Đã sao chép Prompt!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>Sao chép Prompt mẫu để dùng ngoài</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CEFR LEVEL SELECTION CARDS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    1. Chọn cấp độ bài đọc (CEFR)
                  </label>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    Khung tham chiếu Châu Âu
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      {
                        id: "A1-A2",
                        tag: "Cơ bản",
                        title: "A1 - A2",
                        desc: "Từ vựng nền tảng, câu ngắn, ngữ pháp trực tiếp dễ hiểu.",
                      },
                      {
                        id: "A1-B2",
                        tag: "TOEIC",
                        title: "A1 - B2",
                        desc: "Văn phong công sở tự nhiên, chuẩn mực, phù hợp TOEIC.",
                      },
                      {
                        id: "B2-C1",
                        tag: "Nâng cao",
                        title: "B2 - C1",
                        desc: "Văn phong phong phú, ngữ cảnh thương mại chuyên sâu.",
                      },
                    ] as const
                  ).map((lvl) => {
                    const isSelected = cefrLevel === lvl.id;
                    return (
                      <div
                        key={lvl.id}
                        onClick={() => handleSelectCefrLevel(lvl.id as ReadingLevel)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex flex-col justify-between text-left ${
                          isSelected
                            ? "bg-blue-50/60 border-[#0B2F64] ring-1 ring-[#0B2F64]/20 shadow-xs"
                            : "bg-white border-slate-200/90 hover:border-slate-300 hover:bg-slate-50/50 shadow-2xs"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className={`text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                isSelected
                                  ? "bg-[#0B2F64] text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {lvl.tag}
                            </span>
                            <span
                              className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                isSelected
                                  ? "border-[#0B2F64] bg-[#0B2F64] text-white"
                                  : "border-slate-300 bg-white"
                              }`}
                            >
                              {isSelected && <Check size={9} strokeWidth={3} />}
                            </span>
                          </div>
                          <div className="text-sm font-extrabold text-slate-900 mb-0.5">
                            {lvl.title}
                          </div>
                          <p className="text-[11px] text-slate-500 leading-relaxed">
                            {lvl.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* TOPIC / CONTEXT INPUT */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    2. Ngữ cảnh / Chủ đề bài viết{" "}
                    <span className="font-normal text-slate-400">(Tùy chọn)</span>
                  </label>
                  <span className="text-[11px] text-slate-400">
                    Mặc định AI tự chọn theo {vocabs.length} từ
                  </span>
                </div>
                <input
                  type="text"
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder={
                    topicTitle
                      ? `Theo học phần: ${topicTitle}`
                      : "Ví dụ: Cuộc họp đàm phán hợp đồng, Du lịch, Phỏng vấn xin việc..."
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs transition"
                />
              </div>

              {/* GENERATE ACTION BUTTON & PROMPT COPY */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleGenerateAI}
                  disabled={isGenerating || vocabs.length === 0}
                  className="w-full h-11 px-5 rounded-xl bg-[#0B2F64] hover:bg-[#071E40] disabled:bg-slate-300 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm hover:shadow transition cursor-pointer disabled:cursor-not-allowed active:scale-[0.99]"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 size={15} className="animate-spin text-white" />
                      <span>Đang biên soạn bài đọc trình độ {cefrLevel}...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} className="text-amber-300" />
                      <span>
                        {hasExistingContent ? "Tạo lại bài đọc mới bằng AI" : "Tạo bài đọc bằng AI"}
                      </span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>

                {/* Sub-actions under primary button */}
                <div className="flex items-center justify-between text-xs text-slate-500 pt-0.5 px-0.5 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleCopyPrompt}
                    className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-800 cursor-pointer transition"
                  >
                    <Copy size={13} />
                    <span>{copied ? "Đã sao chép prompt!" : "Sao chép prompt"}</span>
                  </button>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1 text-[#0B2F64] hover:underline font-semibold cursor-pointer"
                    >
                      <span>{hasExistingContent ? "Xem bài hiện tại" : "Nhập thủ công"}</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: REVIEW & REFINE */}
          {step === 2 && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* SUB-HEADER TOOLBAR FOR STEP 2 */}
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50/90 border border-slate-200/80 text-xs flex-wrap gap-2">
                {/* Left: Navigation back */}
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-[#0B2F64] hover:bg-white transition font-bold cursor-pointer"
                >
                  <ArrowLeft size={13} />
                  <span>Quay lại thiết lập</span>
                </button>

                {/* Right: Level & Actions */}
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#0B2F64] border border-blue-200/80 font-bold text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0B2F64]" />
                    CEFR {cefrLevel}
                  </span>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 text-[#0B2F64] border border-slate-200 font-bold transition shadow-2xs cursor-pointer hover:border-[#0B2F64]/30"
                  >
                    <Sparkles size={12} className="text-amber-500" />
                    <span>Tạo bài mới bằng AI</span>
                  </button>
                </div>
              </div>

              {/* PROFESSIONAL SUCCESS & REVERT NOTIFICATION */}
              {(successMsg || previousArticle) && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/90 text-xs shadow-2xs animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                      <Check size={12} strokeWidth={2.5} />
                    </div>
                    <span className="font-semibold text-emerald-950 truncate">
                      {successMsg || "Đã tạo bài đọc mới thành công!"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {previousArticle && (
                      <>
                        <button
                          type="button"
                          onClick={handleRevertPrevious}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 hover:text-slate-900 font-semibold text-xs shadow-2xs transition cursor-pointer active:scale-95"
                          title="Khôi phục lại nội dung trước khi tạo lại"
                        >
                          <Undo2 size={12} className="text-slate-500" />
                          <span>Khôi phục bản trước</span>
                        </button>
                        <div className="h-3.5 w-px bg-emerald-200" />
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSuccessMsg("");
                        setPreviousArticle(null);
                      }}
                      className="p-1 rounded-md text-emerald-700/60 hover:text-emerald-900 hover:bg-emerald-100/60 transition cursor-pointer"
                      title="Đóng thông báo"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* PROFESSIONAL ERROR ALERT */}
              {errorMsg && (
                <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-rose-50/80 border border-rose-200 text-xs shadow-2xs animate-in fade-in duration-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-5 h-5 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                      <AlertCircle size={12} strokeWidth={2.5} />
                    </div>
                    <span className="font-semibold text-rose-950 truncate">{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg("")}
                    className="p-1 rounded-md text-rose-700/60 hover:text-rose-900 hover:bg-rose-100/60 transition cursor-pointer shrink-0"
                    title="Đóng thông báo"
                  >
                    <X size={13} />
                  </button>
                </div>
              )}

              {/* TITLE INPUT */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tiêu đề bài đọc tiếng Anh <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ví dụ: Overcoming Corporate Supply Chain Disruptions..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-sm font-semibold text-slate-900 shadow-2xs transition"
                  required
                />
              </div>

              {/* CONTENT TEXTAREA */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Nội dung bài đọc tiếng Anh <span className="text-rose-500">*</span>
                  </label>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-mono font-semibold">
                    <span>{stats.words} từ</span>
                    <span>•</span>
                    <span>{stats.paragraphs} đoạn văn</span>
                  </div>
                </div>

                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Dán hoặc nhập nội dung bài đọc tiếng Anh tại đây. Bạn có thể phân tách các đoạn bằng 2 dấu xuống dòng..."
                  rows={10}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-[#F8FAFC]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2F64]/15 focus:border-[#0B2F64] text-sm font-sans text-slate-800 leading-relaxed shadow-2xs transition resize-y"
                  required
                />
              </div>

              {/* VOCABULARY INTEGRATION COVERAGE ACCORDION */}
              {vocabs.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsVocabListOpen((v) => !v)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Độ phủ từ vựng học phần:
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0B2F64] font-bold text-xs">
                        {includedVocabWords.size} / {vocabs.length} từ ({coveragePercent}%)
                      </span>
                    </div>

                    <span className="text-xs text-slate-500 font-medium">
                      {isVocabListOpen ? "Thu gọn ▲" : "Xem chi tiết từ vựng ▼"}
                    </span>
                  </button>

                  {/* Progress bar */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                      style={{ width: `${coveragePercent}%` }}
                    />
                  </div>

                  {/* Expandable Vocab List */}
                  {isVocabListOpen && (
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 rounded-2xl bg-white border border-slate-200 animate-in fade-in duration-150">
                      {vocabs.map((v) => {
                        const isIncluded = includedVocabWords.has(v.id || v.word.trim().toLowerCase());
                        return (
                          <span
                            key={v.id || v.word}
                            className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-0.5 rounded-lg border transition ${
                              isIncluded
                                ? "bg-blue-50 text-[#0B2F64] border-blue-200/90 font-bold shadow-2xs"
                                : "bg-slate-50 text-slate-400 border-slate-200 font-medium"
                            }`}
                            title={`${v.word}: ${v.meaning}`}
                          >
                            {isIncluded && <Check size={11} className="text-blue-600 stroke-[2.5]" />}
                            <span>{v.word}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 4. FOOTER */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-t border-slate-100 bg-slate-50/80 shrink-0">
          <div className="text-xs text-slate-500">
            {step === 1 ? (
              rateLimitInfo ? (
                <span className="inline-flex items-center gap-1.5 text-slate-500 text-xs">
                  <Clock size={12} className="text-slate-400" />
                  <span>Hôm nay còn {rateLimitInfo.remainingDay}/30 lượt tạo AI</span>
                </span>
              ) : (
                <span className="text-slate-400">Chọn cấp độ để tạo bài đọc</span>
              )
            ) : generatedBy && generatedBy !== "manual" ? (
              <span className="inline-flex items-center gap-1.5 text-blue-800 font-semibold text-xs">
                <Sparkles size={13} className="text-amber-500" />
                <span>{formatReadingProviderLabel(generatedBy)}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-slate-400 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                <span>{formatReadingProviderLabel("manual")}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Hủy
            </button>

            {step === 2 && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving || isGenerating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2F64] hover:bg-[#071E40] disabled:bg-slate-300 text-white text-xs font-bold transition shadow-xs hover:shadow-md cursor-pointer disabled:cursor-not-allowed active:scale-95"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>Lưu bài đọc</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
