import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  categoryService,
  fetchCategories,
  fetchCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  syncDefaultCategories,
  fetchAllCategoriesFromFirestore,
  createCategoryInFirestore,
  updateCategoryInFirestore,
  deleteCategoryFromFirestore,
  syncDefaultCategoriesToFirestore,
  DEFAULT_CATEGORIES,
} from "../services/category.service";
import { CategoryItem } from "../types";

describe("categoryService - FE-24 Tests Categories & Filtering", () => {
  let originalGet: typeof api.get;
  let originalPost: typeof api.post;
  let originalPut: typeof api.put;
  let originalDelete: typeof api.delete;

  beforeEach(() => {
    originalGet = api.get;
    originalPost = api.post;
    originalPut = api.put;
    originalDelete = api.delete;
  });

  afterEach(() => {
    api.get = originalGet;
    api.post = originalPost;
    api.put = originalPut;
    api.delete = originalDelete;
  });

  describe("fetchCategories - List and Order", () => {
    test("should fetch categories from GET /categories and ensure sorted by order", async () => {
      let capturedUrl = "";

      const mockData: CategoryItem[] = [
        { id: "cat-3", name: "Category 3", order: 3 },
        { id: "cat-1", name: "Category 1", order: 1 },
        { id: "cat-2", name: "Category 2", order: 2 },
      ];

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockData;
      }) as any;

      const result = await fetchCategories();

      assert.equal(capturedUrl, "/categories");
      assert.equal(result.length, 3);
      assert.equal(result[0].id, "cat-1");
      assert.equal(result[1].id, "cat-2");
      assert.equal(result[2].id, "cat-3");
    });

    test("should graceful fallback to DEFAULT_CATEGORIES when backend API throws error", async () => {
      api.get = (async () => {
        throw new AppException("Failed to load categories", { status: 500 });
      }) as any;

      const result = await fetchCategories();

      assert.ok(Array.isArray(result));
      assert.equal(result.length, DEFAULT_CATEGORIES.length);
      assert.equal(result[0].id, DEFAULT_CATEGORIES[0].id);
    });

    test("should graceful fallback to DEFAULT_CATEGORIES when backend returns empty array", async () => {
      api.get = (async () => {
        return [];
      }) as any;

      const result = await fetchCategories();

      assert.ok(Array.isArray(result));
      assert.equal(result.length, DEFAULT_CATEGORIES.length);
    });
  });

  describe("fetchCategoryById - Detail Lookup", () => {
    test("should fetch single category by id from GET /categories/:id", async () => {
      let capturedUrl = "";

      const mockCategory: CategoryItem = {
        id: "grammar",
        name: "Ngữ pháp TOEIC",
        icon: "📐",
        description: "Các chủ điểm ngữ pháp trọng tâm",
        order: 2,
      };

      api.get = (async (url: string) => {
        capturedUrl = url;
        return mockCategory;
      }) as any;

      const result = await fetchCategoryById("grammar");

      assert.equal(capturedUrl, "/categories/grammar");
      assert.ok(result);
      assert.equal(result?.id, "grammar");
      assert.equal(result?.name, "Ngữ pháp TOEIC");
    });

    test("should return null gracefully when category is not found or API fails", async () => {
      api.get = (async () => {
        throw new AppException("Category not found", { status: 404 });
      }) as any;

      const result = await fetchCategoryById("non-existent");
      assert.equal(result, null);
    });

    test("should return null immediately when id is empty or whitespace", async () => {
      let callCount = 0;
      api.get = (async () => {
        callCount++;
        return {};
      }) as any;

      const res1 = await fetchCategoryById("");
      const res2 = await fetchCategoryById("   ");

      assert.equal(res1, null);
      assert.equal(res2, null);
      assert.equal(callCount, 0);
    });
  });

  describe("Admin CRUD & Sync Operations", () => {
    test("should create category via POST /categories", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      const newCat: Omit<CategoryItem, "id"> = {
        name: "ETS 2026",
        icon: "📚",
        description: "Bộ đề ETS mới nhất",
        order: 10,
      };

      api.post = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return { id: "ets-2026", ...body };
      }) as any;

      const created = await createCategory(newCat);

      assert.equal(capturedUrl, "/categories");
      assert.deepEqual(capturedBody, newCat);
      assert.ok(created);
      assert.equal(created?.id, "ets-2026");
      assert.equal(created?.name, "ETS 2026");
    });

    test("should update category via PUT /categories/:id", async () => {
      let capturedUrl = "";
      let capturedBody: any = null;

      api.put = (async (url: string, body?: any) => {
        capturedUrl = url;
        capturedBody = body;
        return { id: "cat-1", ...body };
      }) as any;

      const success = await updateCategory("cat-1", { name: "Cập nhật tên" });

      assert.equal(capturedUrl, "/categories/cat-1");
      assert.deepEqual(capturedBody, { name: "Cập nhật tên" });
      assert.equal(success, true);
    });

    test("should return false when updateCategory API fails", async () => {
      api.put = (async () => {
        throw new AppException("Update failed", { status: 400 });
      }) as any;

      const success = await updateCategory("cat-1", { name: "Error" });
      assert.equal(success, false);
    });

    test("should delete category via DELETE /categories/:id", async () => {
      let capturedUrl = "";

      api.delete = (async (url: string) => {
        capturedUrl = url;
        return undefined;
      }) as any;

      const success = await deleteCategory("cat-to-delete");

      assert.equal(capturedUrl, "/categories/cat-to-delete");
      assert.equal(success, true);
    });

    test("should return false when deleteCategory API fails", async () => {
      api.delete = (async () => {
        throw new AppException("Delete failed", { status: 500 });
      }) as any;

      const success = await deleteCategory("cat-error");
      assert.equal(success, false);
    });

    test("should sync default categories via POST /categories/sync-defaults", async () => {
      let capturedUrl = "";

      api.post = (async (url: string) => {
        capturedUrl = url;
        return DEFAULT_CATEGORIES;
      }) as any;

      const result = await syncDefaultCategories();

      assert.equal(capturedUrl, "/categories/sync-defaults");
      assert.equal(result.success, DEFAULT_CATEGORIES.length);
      assert.equal(result.total, DEFAULT_CATEGORIES.length);
    });
  });

  describe("Backward Compatibility Aliases", () => {
    test("should verify all Firestore aliases point to their standard API counterparts", async () => {
      assert.equal(fetchAllCategoriesFromFirestore, fetchCategories);
      assert.equal(createCategoryInFirestore, createCategory);
      assert.equal(updateCategoryInFirestore, updateCategory);
      assert.equal(deleteCategoryFromFirestore, deleteCategory);
      assert.equal(syncDefaultCategoriesToFirestore, syncDefaultCategories);
    });
  });
});
