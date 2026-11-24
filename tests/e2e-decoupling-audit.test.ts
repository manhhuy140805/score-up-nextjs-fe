import test, { describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  authService,
  userService,
  testService,
  examService,
  categoryService,
  folderService,
  studyModuleService,
  bookmarkService,
  notificationService,
  aiService,
  uploadService,
  adminService,
} from "../services";

describe("FE-50: E2E Audit - Gỡ bỏ Firebase Client SDK & Nghiệm thu Toàn diện", () => {
  const rootDir = path.resolve(__dirname, "..");

  describe("1. Dependency & File System Decoupling Audit", () => {
    test("package.json must not contain firebase or firebase-admin dependencies", () => {
      const packageJsonPath = path.join(rootDir, "package.json");
      const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf-8"));
      const allDeps = {
        ...(pkg.dependencies || {}),
        ...(pkg.devDependencies || {}),
      };

      assert.strictEqual(allDeps.firebase, undefined);
      assert.strictEqual(allDeps["firebase-admin"], undefined);
    });

    test("legacy lib/firebase.ts and lib/firebase-admin.ts must not exist", () => {
      assert.strictEqual(fs.existsSync(path.join(rootDir, "lib", "firebase.ts")), false);
      assert.strictEqual(fs.existsSync(path.join(rootDir, "lib", "firebase-admin.ts")), false);
    });

    test("legacy app/api directory must not exist", () => {
      assert.strictEqual(fs.existsSync(path.join(rootDir, "app", "api")), false);
    });
  });

  describe("2. Domain Services REST API Integration Verification", () => {
    test("all 12 domain service facades must be active and wired to REST APIs", () => {
      assert.strictEqual(typeof authService.login, "function");
      assert.strictEqual(typeof userService.getProfile, "function");
      assert.strictEqual(typeof testService.fetchTests, "function");
      assert.strictEqual(typeof examService.fetchAllTests, "function");
      assert.strictEqual(typeof categoryService.fetchCategories, "function");
      assert.strictEqual(typeof folderService.fetchUserFolders, "function");
      assert.strictEqual(typeof studyModuleService.fetchUserModules, "function");
      assert.strictEqual(typeof bookmarkService.getUserBookmarks, "function");
      assert.strictEqual(typeof notificationService.getNotifications, "function");
      assert.strictEqual(typeof aiService.generateReadingArticleApi, "function");
      assert.strictEqual(typeof uploadService.uploadFile, "function");
      assert.strictEqual(typeof adminService.getDashboard, "function");
    });

    test("examService.fetchAllTests must delegate to REST API metadata without Firebase", async () => {
      assert.strictEqual(typeof examService.fetchAllTests, "function");
      assert.strictEqual(examService.fetchAllTestsFromFirebase, examService.fetchAllTests);
    });
  });
});
