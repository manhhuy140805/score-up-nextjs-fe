import test, { describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { api, AppException } from "../lib/api-client";
import {
  categoryService,
  createCategory,
  updateCategory,
  deleteCategory,
  syncDefaultCategories,
  DEFAULT_CATEGORIES,
} from "../services/category.service";
import { adminService } from "../services/admin.service";

describe("adminCategories - FE-19 Admin Quản lý & Đồng bộ Danh mục Đề thi TOEIC", () => {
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

  describe("POST /api/v1/categories - createCategory", () => {
    test("should create new category successfully with custom slug id", async () => {
      let capturedUrl = "";
      let capturedPayload: any = null;

      api.post = (async (url: string, data?: any) => {
        capturedUrl = url;
        capturedPayload = data;
        return {
          id: data.id,
          name: data.name,
          description: data.description,
          order: 10,
        };
      }) as any;

      const result = await createCategory({
        name: "ETS 2026",
        id: "ets-2026",
        description: "Bộ đề ETS năm 2026",
      });

      assert.equal(capturedUrl, "/categories");
      assert.deepEqual(capturedPayload, {
        name: "ETS 2026",
        id: "ets-2026",
        description: "Bộ đề ETS năm 2026",
      });
      assert.ok(result);
      assert.equal(result?.id, "ets-2026");
      assert.equal(result?.name, "ETS 2026");
    });

    test("should unwrap envelope response { data: CategoryItem }", async () => {
      api.post = (async () => {
        return {
          data: {
            id: "part-5-grammar",
            name: "Part 5 Grammar",
            description: "Chuyên đề ngữ pháp",
          },
        };
      }) as any;

      const result = await createCategory({
        name: "Part 5 Grammar",
        description: "Chuyên đề ngữ pháp",
      });

      assert.ok(result);
      assert.equal(result?.id, "part-5-grammar");
      assert.equal(result?.name, "Part 5 Grammar");
    });

    test("should return null gracefully when API throws AppException", async () => {
      api.post = (async () => {
        throw new AppException("Slug already exists", { status: 409 });
      }) as any;

      const result = await createCategory({
        name: "Duplicate Cat",
        id: "duplicate",
      });

      assert.equal(result, null);
    });
  });

  describe("PUT /api/v1/categories/:id - updateCategory", () => {
    test("should update category via PUT /categories/:id and return true", async () => {
      let capturedUrl = "";
      let capturedPayload: any = null;

      api.put = (async (url: string, data?: any) => {
        capturedUrl = url;
        capturedPayload = data;
        return { id: "cat-123", ...data };
      }) as any;

      const success = await updateCategory("cat-123", {
        name: "ETS Toeic Mới",
        description: "Mô tả mới",
      });

      assert.equal(capturedUrl, "/categories/cat-123");
      assert.deepEqual(capturedPayload, {
        name: "ETS Toeic Mới",
        description: "Mô tả mới",
      });
      assert.equal(success, true);
    });

    test("should properly URI-encode special characters in category ID", async () => {
      let capturedUrl = "";

      api.put = (async (url: string) => {
        capturedUrl = url;
        return { success: true };
      }) as any;

      await updateCategory("cat/special#1", { name: "Special Name" });
      assert.equal(capturedUrl, "/categories/cat%2Fspecial%231");
    });

    test("should return false immediately when id is empty or whitespace", async () => {
      let callCount = 0;
      api.put = (async () => {
        callCount++;
        return {};
      }) as any;

      const res1 = await updateCategory("", { name: "Test" });
      const res2 = await updateCategory("   ", { name: "Test" });

      assert.equal(res1, false);
      assert.equal(res2, false);
      assert.equal(callCount, 0);
    });

    test("should return false when API fails with 404 or 500 error", async () => {
      api.put = (async () => {
        throw new AppException("Category not found", { status: 404 });
      }) as any;

      const res = await updateCategory("non-existent", { name: "Failed" });
      assert.equal(res, false);
    });
  });

  describe("DELETE /api/v1/categories/:id - deleteCategory", () => {
    test("should delete category via DELETE /categories/:id and return true", async () => {
      let capturedUrl = "";

      api.delete = (async (url: string) => {
        capturedUrl = url;
        return undefined;
      }) as any;

      const success = await deleteCategory("grammar-part5");

      assert.equal(capturedUrl, "/categories/grammar-part5");
      assert.equal(success, true);
    });

    test("should properly URI-encode category ID during delete", async () => {
      let capturedUrl = "";

      api.delete = (async (url: string) => {
        capturedUrl = url;
        return undefined;
      }) as any;

      await deleteCategory("slug with spaces");
      assert.equal(capturedUrl, "/categories/slug%20with%20spaces");
    });

    test("should return false immediately when id is empty without network call", async () => {
      let callCount = 0;
      api.delete = (async () => {
        callCount++;
        return undefined;
      }) as any;

      const res1 = await deleteCategory("");
      const res2 = await deleteCategory("   ");

      assert.equal(res1, false);
      assert.equal(res2, false);
      assert.equal(callCount, 0);
    });

    test("should return false when delete API throws error", async () => {
      api.delete = (async () => {
        throw new AppException("Cannot delete category in use", { status: 400 });
      }) as any;

      const res = await deleteCategory("in-use-cat");
      assert.equal(res, false);
    });
  });

  describe("POST /api/v1/categories/sync-defaults - syncDefaultCategories", () => {
    test("should sync 6 default categories and return count", async () => {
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

    test("should handle envelope response { success: 6, total: 6 } or { count: 6 }", async () => {
      api.post = (async () => {
        return { success: 6, total: 6 };
      }) as any;

      const result = await syncDefaultCategories();
      assert.equal(result.success, 6);
      assert.equal(result.total, DEFAULT_CATEGORIES.length);
    });

    test("should handle envelope response with data array { data: CategoryItem[] }", async () => {
      const sampleCategories = [
        { id: "c1", name: "Cat 1", icon: "Book", description: "", order: 1 },
        { id: "c2", name: "Cat 2", icon: "Book", description: "", order: 2 },
      ];
      api.post = (async () => {
        return { data: sampleCategories };
      }) as any;

      const result = await syncDefaultCategories();
      assert.equal(result.success, 2);
      assert.equal(result.total, DEFAULT_CATEGORIES.length);
    });

    test("should return success: 0 when syncDefaultCategories API fails", async () => {
      api.post = (async () => {
        throw new AppException("Server maintenance", { status: 503 });
      }) as any;

      const result = await syncDefaultCategories();
      assert.equal(result.success, 0);
      assert.equal(result.total, DEFAULT_CATEGORIES.length);
    });
  });

  describe("adminService category delegation consistency", () => {
    test("should delegate category methods via adminService", async () => {
      assert.equal(adminService.createCategory, categoryService.createCategory);
      assert.equal(adminService.updateCategory, categoryService.updateCategory);
      assert.equal(adminService.deleteCategory, categoryService.deleteCategory);
      assert.equal(adminService.syncDefaultCategories, categoryService.syncDefaultCategories);
      assert.equal(adminService.getCategories, categoryService.fetchCategories);
    });
  });
});
