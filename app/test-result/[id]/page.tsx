"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RotateCcw } from "lucide-react";
import { fetchExamResultById } from "@/services/exam-result.service";
import { fetchTestById } from "@/services/test.service";
import { ToeicTest, FilterType, UserAnswers, ExamResultResponse } from "@/types";
import { TransformedQuestion } from "@/features/exam/types";
import { transformQuestionsForMode } from "@/features/exam/utils/modeTransform";
import { ExamResultView } from "@/features/exam/components/ExamResultView";
import { ExamLoading } from "@/features/exam/components/ExamLoading";

export default function TestResultDetailPage() {
  const params = useParams();
  const router = useRouter();
  const resultId = Array.isArray(params?.id) ? params.id[0] : (params?.id as string);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExamResultResponse | null>(null);
  const [testData, setTestData] = useState<ToeicTest | null>(null);
  const [originalQuestionsList, setOriginalQuestionsList] = useState<TransformedQuestion[]>([]);
  const [filterType, setFilterType] = useState<FilterType>("all");

  useEffect(() => {
    async function loadResultReport() {
      if (!resultId) {
        setLoading(false);
        setError("Không tìm thấy mã kết quả bài thi.");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const fetchedResult = await fetchExamResultById(resultId);
        if (!fetchedResult) {
          setError("Không tìm thấy kết quả bài thi này hoặc bài thi đã bị xóa.");
          setLoading(false);
          return;
        }

        setResult(fetchedResult);

        // Fetch corresponding test
        const foundTest = await fetchTestById(fetchedResult.testId);
        if (foundTest) {
          setTestData(foundTest);
          const pool = foundTest.questions || [];
          const transformed = transformQuestionsForMode(
            pool,
            fetchedResult.studyMode || "standard_mc",
            pool
          );
          setOriginalQuestionsList(transformed);
        } else {
          // If test no longer exists, construct mock fallback test metadata
          const fallbackTest: ToeicTest = {
            id: fetchedResult.testId,
            title: fetchedResult.testTitle || `Bài thi #${fetchedResult.testId}`,
            difficulty: "Medium",
            category: "TOEIC Practice",
            questions: [],
          };
          setTestData(fallbackTest);
        }
      } catch (err) {
        console.error("Failed to load test result details:", err);
        setError("Đã xảy ra lỗi trong quá trình tải báo cáo kết quả.");
      } finally {
        setLoading(false);
      }
    }

    loadResultReport();
  }, [resultId]);

  const userAnswers: UserAnswers = useMemo(() => {
    return result?.userAnswers || {};
  }, [result]);

  const { solvedQuestionIds, wrongQuestionIds } = useMemo(() => {
    const solved = new Set<number>();
    const wrong = new Set<number>();

    if (result?.gradedQuestions && result.gradedQuestions.length > 0) {
      result.gradedQuestions.forEach((g) => {
        if (g.isCorrect) {
          solved.add(g.id);
        } else {
          wrong.add(g.id);
        }
      });
    } else if (originalQuestionsList.length > 0) {
      originalQuestionsList.forEach((q) => {
        const userAns = userAnswers[q.id];
        if (userAns !== undefined && userAns === q.answer) {
          solved.add(q.id);
        } else if (userAns !== undefined) {
          wrong.add(q.id);
        }
      });
    }

    return { solvedQuestionIds: solved, wrongQuestionIds: wrong };
  }, [result, originalQuestionsList, userAnswers]);

  if (loading) {
    return <ExamLoading loading={true} />;
  }

  if (error || !result || !testData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-6 text-center">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto shadow-xs mb-3">
          <AlertCircle size={28} />
        </div>
        <h3 className="text-lg font-bold text-slate-800">
          {error || "Không tìm thấy kết quả bài thi"}
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm">
          Bài thi không tồn tại hoặc dữ liệu đã bị xóa. Vui lòng kiểm tra lại đường dẫn hoặc xem lại lịch sử trong trang cá nhân.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2F64] hover:bg-[#071F43] text-white text-xs font-bold transition-all shadow-xs"
          >
            <ArrowLeft size={14} />
            <span>Về trang cá nhân</span>
          </Link>
          <Link
            href="/community-tests"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold shadow-2xs transition-all"
          >
            <span>Thư viện đề thi</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <ExamResultView
        testData={testData}
        originalQuestionsList={originalQuestionsList}
        originalTotalQuestions={originalQuestionsList.length || result.totalQuestions}
        solvedQuestionIds={solvedQuestionIds}
        wrongQuestionIds={wrongQuestionIds}
        firstAttemptAnswers={userAnswers}
        userAnswers={userAnswers}
        attemptCountByQuestion={{}}
        filterType={filterType}
        activeMode={result.studyMode || "standard_mc"}
        timeSpentSeconds={result.timeSpentSeconds}
        submittedResult={result}
        isRetakeSession={Boolean(result.testTitle?.includes("Luyện câu sai") || result.testTitle?.includes("Ôn luyện câu sai"))}
        onFilterChange={setFilterType}
        onRetake={() => router.push(`/exam/${encodeURIComponent(testData.id)}`)}
        onRetakeWrongOnly={() => {
          if (wrongQuestionIds.size === 0) return;
          router.push(
            `/exam/${encodeURIComponent(testData.id)}?retakeResultId=${encodeURIComponent(result.id)}&mode=standard_mc_practice`
          );
        }}
      />
    </div>
  );
}
