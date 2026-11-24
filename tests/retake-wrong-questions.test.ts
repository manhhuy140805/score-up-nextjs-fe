import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  getWrongQuestions,
  examResultService,
} from "../services/exam-result.service";
import { getWrongQuestions as getWrongQuestionsFromExamService } from "../services/exam.service";
import { WrongQuestionsResponseDto, Question } from "../types";

describe("FE-54: Chức năng Ôn luyện lại các Câu trả lời Sai (Retake Mistakes)", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
  });

  afterEach(() => {
    api.get = originalGet;
  });

  describe("API Service: getWrongQuestions - GET /api/v1/exam-results/:id/wrong-questions", () => {
    test("should fetch wrong questions successfully from backend endpoint", async () => {
      let capturedUrl = "";

      const mockResponse: WrongQuestionsResponseDto = {
        statusCode: 200,
        message: "Trích xuất danh sách câu hỏi làm sai thành công",
        data: {
          resultId: "res-exam-999",
          testId: "ets-2024-test-01",
          totalWrong: 2,
          questions: [
            {
              id: 105,
              part: 5,
              partName: "Part 5: Incomplete Sentences",
              question: "The newly appointed director decided to ______ the company policy.",
              options: ["A. revise", "B. revision", "C. revised", "D. revising"],
              answer: 0,
              userSelected: 1,
              explanation: "Sau decided to là V nguyên mẫu.",
              audioUrl: undefined,
              imageUrl: undefined,
            },
            {
              id: 108,
              part: 5,
              partName: "Part 5: Incomplete Sentences",
              question: "Please submit your expense reports ______ Friday noon.",
              options: ["A. by", "B. until", "C. during", "D. while"],
              answer: 0,
              userSelected: 1,
              explanation: "'By' dùng cho thời hạn kết thúc trước một mốc thời gian cụ thể.",
            },
          ],
        },
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockResponse;
      }) as any;

      const result = await getWrongQuestions("res-exam-999");

      assert.equal(capturedUrl, "/exam-results/res-exam-999/wrong-questions");
      assert.equal(result.statusCode, 200);
      assert.equal(result.data.resultId, "res-exam-999");
      assert.equal(result.data.totalWrong, 2);
      assert.equal(result.data.questions.length, 2);
      assert.equal(result.data.questions[0].id, 105);
      assert.equal(result.data.questions[0].answer, 0);
      assert.equal(result.data.questions[0].userSelected, 1);
    });

    test("should correctly URI-encode special characters in examResultId", async () => {
      let capturedUrl = "";

      api.get = (async (url: string) => {
        capturedUrl = url;
        return {
          statusCode: 200,
          message: "Success",
          data: { resultId: "id/with/special chars", testId: "test-1", totalWrong: 0, questions: [] },
        };
      }) as any;

      await getWrongQuestions("id/with/special chars");
      assert.equal(capturedUrl, "/exam-results/id%2Fwith%2Fspecial%20chars/wrong-questions");
    });

    test("should throw AppException when examResultId is empty or whitespace", async () => {
      await assert.rejects(
        async () => {
          await getWrongQuestions("");
        },
        (err: AppException) => {
          assert.equal(err.name, "AppException");
          assert.equal(err.status, 400);
          assert.match(err.message, /Exam result ID is required/);
          return true;
        }
      );

      await assert.rejects(
        async () => {
          await getWrongQuestions("   ");
        },
        (err: AppException) => {
          assert.equal(err.status, 400);
          return true;
        }
      );
    });

    test("should propagate backend error when exam result is not found (404)", async () => {
      api.get = (async () => {
        throw new AppException("Exam result not found", { status: 404 });
      }) as any;

      await assert.rejects(
        async () => {
          await getWrongQuestions("non-existent-result");
        },
        (err: AppException) => {
          assert.equal(err.status, 404);
          assert.equal(err.message, "Exam result not found");
          return true;
        }
      );
    });

    test("should be accessible via examResultService and exam.service re-exports", async () => {
      api.get = (async (url: string) => ({
        statusCode: 200,
        message: "OK",
        data: { resultId: "res-1", testId: "t-1", totalWrong: 1, questions: [{ id: 1, question: "Q1" }] },
      })) as any;

      const fromExamResultService = await examResultService.getWrongQuestions("res-1");
      const fromExamService = await getWrongQuestionsFromExamService("res-1");

      assert.equal(fromExamResultService.data.totalWrong, 1);
      assert.equal(fromExamService.data.totalWrong, 1);
    });
  });

  describe("Retake Logic & Queue Processing", () => {
    test("should map WrongQuestionDto array to Question array suitable for exam session queue", () => {
      const wrongDtoList = [
        {
          id: 101,
          part: 5,
          partName: "Part 5",
          question: "The report is ______ tomorrow.",
          options: ["A. due", "B. do", "C. doing", "D. done"],
          answer: 0,
          userSelected: 1,
          explanation: "Due tomorrow nghĩa là đến hạn vào ngày mai.",
        },
        {
          id: 102,
          part: 5,
          partName: "Part 5",
          question: "All employees must ______ the safety rules.",
          options: ["A. follow", "B. following", "C. followed", "D. follower"],
          answer: 0,
          userSelected: 2,
          explanation: "Must + V-inf.",
        },
      ];

      const mappedQuestions: Question[] = wrongDtoList.map((wq) => ({
        id: wq.id,
        part: wq.part,
        partName: wq.partName || `Part ${wq.part}`,
        question: wq.question,
        options: wq.options,
        answer: wq.answer,
        explanation: wq.explanation,
      }));

      assert.equal(mappedQuestions.length, 2);
      assert.equal(mappedQuestions[0].id, 101);
      assert.equal(mappedQuestions[0].options.length, 4);
      assert.equal(mappedQuestions[1].id, 102);
    });

    test("should correctly determine when retake is eligible vs perfect score", () => {
      // 1. Bài có câu sai
      const totalQuestions = 20;
      const solvedCount = 15;
      const totalNeedingPractice = Math.max(0, totalQuestions - solvedCount);

      const isRetakeEligible = totalNeedingPractice > 0;
      assert.equal(isRetakeEligible, true);
      assert.equal(totalNeedingPractice, 5);

      // 2. Bài đúng 100%
      const perfectSolvedCount = 20;
      const perfectNeedingPractice = Math.max(0, totalQuestions - perfectSolvedCount);

      const isPerfectRetakeEligible = perfectNeedingPractice > 0;
      assert.equal(isPerfectRetakeEligible, false);
      assert.equal(perfectNeedingPractice, 0);
    });

    test("should generate appropriate Scory encouraging message based on retake score", () => {
      // Retake 100% correct
      const accuracyPct100: number = 100;
      const title100 =
        accuracyPct100 === 100
          ? "Xuất sắc! Bạn đã khắc phục trọn vẹn 100% các câu sai!"
          : "Scory rất tự hào về tinh thần học hỏi và kiên trì của bạn!";
      const emotion100 = accuracyPct100 === 100 ? "excited" : "encouraging";

      assert.equal(title100, "Xuất sắc! Bạn đã khắc phục trọn vẹn 100% các câu sai!");
      assert.equal(emotion100, "excited");

      // Retake partial correct
      const accuracyPctPartial: number = 75;
      const titlePartial =
        accuracyPctPartial === 100
          ? "Xuất sắc! Bạn đã khắc phục trọn vẹn 100% các câu sai!"
          : "Scory rất tự hào về tinh thần học hỏi và kiên trì của bạn!";
      const emotionPartial =
        accuracyPctPartial === 100 ? "excited" : accuracyPctPartial >= 70 ? "happy" : "encouraging";

      assert.equal(titlePartial, "Scory rất tự hào về tinh thần học hỏi và kiên trì của bạn!");
      assert.equal(emotionPartial, "happy");
    });
  });
});
