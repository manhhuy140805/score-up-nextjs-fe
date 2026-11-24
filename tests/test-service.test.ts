import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  testService,
  fetchTests,
  fetchAllTestsMetadata,
  fetchTestById,
  QueryToeicTestParams,
} from "../services/test.service";
import { DEFAULT_TOEIC_TESTS } from "../data";
import { ToeicTest } from "../types";
import { setToMemoryCache, invalidateMemoryCache } from "../services/cache.service";

describe("testService - FE-25 Tests Library Pagination & Search", () => {
  let originalGet: typeof api.get;

  beforeEach(() => {
    originalGet = api.get;
    invalidateMemoryCache();
  });

  afterEach(() => {
    api.get = originalGet;
    invalidateMemoryCache();
  });

  describe("fetchTests - Paginated and Filtered REST API", () => {
    test("should call GET /tests with default query parameters and return PaginatedTestsResponse", async () => {
      let capturedUrl = "";
      let capturedConfig: any = null;

      const mockResponse = {
        data: [
          {
            id: "test-001",
            title: "ETS TOEIC 2024 Test 1",
            category: "ETS TOEIC",
            difficulty: "Trung bình",
            moduleType: "real_exam",
            timeLimit: 120,
            totalQuestions: 200,
          },
        ],
        hasNextPage: false,
      };

      api.get = (async (url: string, config?: any) => {
        capturedUrl = url;
        capturedConfig = config;
        return mockResponse;
      }) as any;

      const result = await fetchTests();

      assert.equal(capturedUrl, "/tests");
      assert.deepEqual(capturedConfig?.params, { page: 1, limit: 20 });
      assert.equal(result.data.length, 1);
      assert.equal(result.data[0].id, "test-001");
      assert.equal(result.hasNextPage, false);
    });

    test("should pass custom query parameters (page, limit, category, difficulty, search, moduleType)", async () => {
      let capturedConfig: any = null;

      api.get = (async (url: string, config?: any) => {
        capturedConfig = config;
        return { data: [], hasNextPage: false };
      }) as any;

      const queryParams: QueryToeicTestParams = {
        page: 2,
        limit: 10,
        category: "ETS TOEIC",
        difficulty: "Khó",
        moduleType: "real_exam",
        search: "Practice Test",
      };

      await fetchTests(queryParams);

      assert.deepEqual(capturedConfig?.params, {
        page: 2,
        limit: 10,
        category: "ETS TOEIC",
        difficulty: "Khó",
        moduleType: "real_exam",
        search: "Practice Test",
      });
    });

    test("should return empty list and hasNextPage false when API throws AppException or network error", async () => {
      api.get = (async () => {
        throw new AppException("Failed to fetch tests", { status: 500, code: "ERR_NETWORK" });
      }) as any;

      const result = await fetchTests();

      assert.deepEqual(result, { data: [], hasNextPage: false });
    });
  });

  describe("fetchAllTestsMetadata - Library Tests Metadata with Cache & Fallback", () => {
    test("should fetch all tests metadata from GET /tests, merge with defaults, and return list", async () => {
      let capturedUrl = "";
      const customTest: ToeicTest = {
        id: "custom-backend-test-1",
        title: "TOEIC Full Simulation Test 2026",
        category: "ETS TOEIC",
        difficulty: "Khó",
        timeLimit: 120,
        questions: [],
      };

      api.get = (async (url: string, config?: any) => {
        capturedUrl = url;
        return {
          data: [customTest],
          hasNextPage: false,
        };
      }) as any;

      const tests = await fetchAllTestsMetadata(true);

      assert.equal(capturedUrl, "/tests");
      // Result should include both custom backend test and default tests merged
      const foundCustom = tests.find((t) => t.id === "custom-backend-test-1");
      assert.ok(foundCustom, "Custom backend test should be present in results");
      assert.equal(foundCustom?.title, "TOEIC Full Simulation Test 2026");

      const foundDefault = tests.find((t) => t.id === DEFAULT_TOEIC_TESTS[0].id);
      assert.ok(foundDefault, "Default TOEIC test should be retained in results");
    });

    test("should return from in-memory cache when forceRefresh is false", async () => {
      let apiCallCount = 0;
      const cachedTest: ToeicTest = {
        id: "cached-test-id",
        title: "Cached In-Memory Test",
        category: "ETS TOEIC",
        questions: [],
      };
      setToMemoryCache("all_tests", [cachedTest]);

      api.get = (async () => {
        apiCallCount++;
        return { data: [], hasNextPage: false };
      }) as any;

      const tests = await fetchAllTestsMetadata(false);

      assert.equal(apiCallCount, 0, "Should not call API when memory cache hit");
      assert.equal(tests.length, 1);
      assert.equal(tests[0].id, "cached-test-id");
    });

    test("should fallback gracefully to DEFAULT_TOEIC_TESTS when API fails and cache is empty", async () => {
      api.get = (async () => {
        throw new Error("Network offline");
      }) as any;

      const tests = await fetchAllTestsMetadata(true);

      assert.ok(Array.isArray(tests));
      assert.ok(tests.length >= DEFAULT_TOEIC_TESTS.length);
      assert.equal(tests[0].id, DEFAULT_TOEIC_TESTS[0].id);
    });
  });

  describe("testService - Service Object Export", () => {
    test("should provide testService namespace with fetchTests, fetchAllTestsMetadata and fetchTestById", () => {
      assert.equal(typeof testService.fetchTests, "function");
      assert.equal(typeof testService.fetchAllTestsMetadata, "function");
      assert.equal(typeof testService.fetchTestById, "function");
    });
  });

  describe("fetchTestById - Single Test Detail API with Cache & Fallback", () => {
    test("should call GET /tests/:id and cache the result in memory", async () => {
      let capturedUrl = "";
      const mockTest: ToeicTest = {
        id: "ets-2024-test-1",
        title: "ETS TOEIC 2024 Test 1",
        category: "ETS TOEIC",
        difficulty: "Khó",
        timeLimit: 120,
        authorName: "ScoreUp Team",
        questions: [
          {
            id: 1,
            part: 1,
            partName: "Part 1: Photographs",
            question: "Look at the image and choose the best statement.",
            options: ["A", "B", "C", "D"],
            answer: 0,
            explanation: "Choice A accurately describes the photo.",
          },
        ],
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockTest;
      }) as any;

      const result = await fetchTestById("ets-2024-test-1");

      assert.equal(capturedUrl, "/tests/ets-2024-test-1");
      assert.ok(result);
      assert.equal(result?.id, "ets-2024-test-1");
      assert.equal(result?.title, "ETS TOEIC 2024 Test 1");
      assert.equal(result?.questions.length, 1);
    });

    test("should return from in-memory cache if test_<id> is already cached without extra API call", async () => {
      let apiCallCount = 0;
      const cachedTest: ToeicTest = {
        id: "mem-test-cached",
        title: "In-Memory Cached Test",
        questions: [],
      };
      setToMemoryCache("test_mem-test-cached", cachedTest);

      api.get = (async () => {
        apiCallCount++;
        return null;
      }) as any;

      const result = await fetchTestById("mem-test-cached");

      assert.equal(apiCallCount, 0, "API should not be called when cached in memory");
      assert.equal(result?.id, "mem-test-cached");
      assert.equal(result?.title, "In-Memory Cached Test");
    });

    test("should fallback to DEFAULT_TOEIC_TESTS when backend API fails", async () => {
      api.get = (async () => {
        throw new AppException("Test not found or Server 500", { status: 500 });
      }) as any;

      const defaultId = DEFAULT_TOEIC_TESTS[0].id;
      const result = await fetchTestById(defaultId);

      assert.ok(result, "Should fallback to default test");
      assert.equal(result?.id, defaultId);
    });

    test("should return null when id is empty or invalid", async () => {
      const result1 = await fetchTestById("");
      const result2 = await fetchTestById("   ");

      assert.equal(result1, null);
      assert.equal(result2, null);
    });
  });
});
