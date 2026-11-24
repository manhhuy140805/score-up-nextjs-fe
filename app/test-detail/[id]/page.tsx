"use client";

import React, { use, useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { fetchTestById } from "@/services/test.service";
import { PartStructureMatrix, TestDetailQuestionList, SaveModuleModal } from "@/features/test-detail/components";
import { cleanExamTitle } from "@/features/test-library";
import { ToeicTest } from "@/types";
import {
  Clock,
  HelpCircle,
  User,
  ArrowLeft,
  Play,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Loader2,
  AlertCircle,
  Sparkles,
  FolderPlus,
} from "lucide-react";

export default function TestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const detailId = decodeURIComponent(resolvedParams.id);

  const [testData, setTestData] = useState<ToeicTest | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [activePart, setActivePart] = useState<number | null>(1);
  const [isAccordionOpen, setIsAccordionOpen] = useState<boolean>(false);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    fetchTestById(detailId)
      .then((data) => {
        if (isMounted) {
          setTestData(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error("Failed to load test detail:", err);
        if (isMounted) {
          setTestData(null);
          setLoading(false);
        }
      });
    return () => { isMounted = false; };
  }, [detailId]);

  const questions = useMemo(() => {
    return Array.isArray(testData?.questions) ? testData.questions : [];
  }, [testData]);

  const partQuestions = useMemo(() => {
    if (!activePart) return [];
    return questions.filter((q) => q.part === activePart);
  }, [questions, activePart]);

  const handleSelectPart = (partNum: number) => {
    if (activePart === partNum && isAccordionOpen) {
      setIsAccordionOpen(false);
    } else {
      setActivePart(partNum);
      setIsAccordionOpen(true);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-24 text-center flex flex-col items-center justify-center gap-4">
          <Loader2 size={40} className="animate-spin text-[var(--color-primary)]" />
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-800">Đang nạp cấu trúc bài thi...</h3>
            <p className="text-xs text-slate-500 mt-1">Đang tải danh sách câu hỏi và khảo sát phân bổ Part 1–7.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!testData) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Navbar />
        <main className="flex-1 max-w-md mx-auto w-full px-4 py-24 text-center flex flex-col items-center justify-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs">
            <AlertCircle size={28} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800">Không tìm thấy thông tin bài thi này</h3>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Mã đề thi không tồn tại hoặc đã được cập nhật lại. Vui lòng quay lại thư viện đề để chọn bài thi khác.
            </p>
          </div>
          <Link
            href="/community-tests"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all shadow-xs"
          >
            <ArrowLeft size={14} />
            <span>Quay lại thư viện đề thi</span>
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const durationMinutes = testData.timeLimit || 120;
  const authorName = testData.authorName || "ScoreUp Academic Team";
  const displayTitle = cleanExamTitle(testData.title);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/community-tests"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:text-[var(--color-primary)] transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Quay lại thư viện đề thi</span>
          </Link>
          <span className="text-[11px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-md bg-slate-200 text-slate-700">
            Khảo sát cấu trúc đề thi
          </span>
        </div>

        {/* Hero Banner */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-red-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                {testData.category && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-[var(--color-primary)]">
                    {testData.category}
                  </span>
                )}
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                  {testData.difficulty || "Tiêu chuẩn"}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200/60">
                  <Sparkles size={12} className="text-amber-500" />
                  Chuẩn TOEIC format
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight m-0 tracking-tight">
                {displayTitle}
              </h1>

              {testData.description && (
                <p className="text-sm text-slate-600 m-0 leading-relaxed">{testData.description}</p>
              )}

              <div className="flex items-center gap-5 sm:gap-6 flex-wrap text-xs sm:text-sm text-slate-600 font-medium pt-2">
                <span className="inline-flex items-center gap-1.5">
                  <User size={15} className="text-slate-400" />
                  <span>Tác giả: <strong className="text-slate-900 font-bold">{authorName}</strong></span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} className="text-slate-400" />
                  <span>Thời lượng: <strong className="text-slate-900 font-bold">{durationMinutes}</strong> phút</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <HelpCircle size={15} className="text-slate-400" />
                  <span>Tổng số: <strong className="text-[var(--color-primary)] font-bold">{questions.length}</strong> câu</span>
                </span>
              </div>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row md:flex-col gap-3">
              <Link
                href={`/test/${encodeURIComponent(detailId)}`}
                className="px-6 py-3.5 rounded-xl bg-[var(--color-primary)] hover:opacity-95 text-white font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all shadow-md hover:shadow-lg active:scale-98"
              >
                <Play size={18} className="fill-white" />
                <span>Bắt đầu làm bài</span>
              </Link>

              <button
                type="button"
                onClick={() => setIsSaveModalOpen(true)}
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-extrabold text-sm sm:text-base inline-flex items-center justify-center gap-2.5 transition-all border border-slate-200/90 shadow-2xs hover:border-slate-300 active:scale-98 cursor-pointer"
              >
                <FolderPlus size={18} className="text-amber-500" />
                <span>Lưu thành học phần</span>
              </button>
            </div>
          </div>
        </section>

        {/* 7-Part Structure Matrix */}
        <section>
          <PartStructureMatrix questions={questions} activePart={activePart} onSelectPart={handleSelectPart} />
        </section>

        {/* Collapsible Question Preview by Part */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <button
            type="button"
            onClick={() => setIsAccordionOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-50 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                <BookOpen size={17} />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 m-0">
                  Xem trước câu hỏi Part {activePart ?? 1}
                </h3>
                <p className="text-xs text-slate-500 m-0 mt-0.5">
                  {partQuestions.length > 0
                    ? `Hiển thị ${partQuestions.length} câu hỏi thuộc Part ${activePart}`
                    : "Chọn một Part ở bảng trên để khảo sát câu hỏi"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
                {isAccordionOpen ? "Thu gọn danh sách" : "Mở rộng danh sách"}
              </span>
              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                {isAccordionOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>
          </button>

          {isAccordionOpen && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              {partQuestions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs sm:text-sm">
                  Chưa có câu hỏi nào được gán cho Part {activePart}.
                </div>
              ) : (
                <TestDetailQuestionList
                  questions={partQuestions}
                  testData={testData}
                  canManage={false}
                  selectedQIds={new Set()}
                  toggleSelectQ={() => {}}
                  openEditQ={() => {}}
                  handleDeleteQuestion={() => {}}
                />
              )}
            </div>
          )}
        </section>

        {testData && (
          <SaveModuleModal
            isOpen={isSaveModalOpen}
            onClose={() => setIsSaveModalOpen(false)}
            test={testData}
            onSuccess={() => setIsSaveModalOpen(false)}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
