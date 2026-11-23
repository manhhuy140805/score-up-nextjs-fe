import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  testService,
  fetchTests,
  fetchAllTestsMetadata,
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
    test("should provide testService namespace with fetchTests and fetchAllTestsMetadata", () => {
      assert.equal(typeof testService.fetchTests, "function");
      assert.equal(typeof testService.fetchAllTestsMetadata, "function");
    });
  });
});
