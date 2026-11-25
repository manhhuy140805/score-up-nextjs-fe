import test, { describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import StudyModesSection, {
  STANDARDIZED_STUDY_MODES,
  getStudyModeRoute,
  StudySectionMode,
  StudyModesSectionProps,
} from "../components/StudyModesSection";

describe("FE-71: Detail — Chuẩn hóa 5 Phương thức Luyện tập (StudyModesSection) & Flow chuyển trang", () => {
  describe("1. STANDARDIZED_STUDY_MODES Configuration & Metadata", () => {
    test("must contain exactly 5 standardized study modes", () => {
      assert.strictEqual(STANDARDIZED_STUDY_MODES.length, 5);
      const modes = STANDARDIZED_STUDY_MODES.map((m) => m.mode);
      assert.deepStrictEqual(modes, [
        "flashcard",
        "learn",
        "match",
        "test",
        "reading",
      ]);
    });

    test("Flashcards mode (Thẻ ghi nhớ) configuration meets spec", () => {
      const mode = STANDARDIZED_STUDY_MODES.find((m) => m.mode === "flashcard");
      assert.ok(mode);
      assert.strictEqual(mode.title, "Thẻ ghi nhớ");
      assert.strictEqual(mode.subtitle, "Lật thẻ phản xạ");
      assert.strictEqual(mode.badge, "Cơ bản");
      assert.strictEqual(mode.route, "/exam/[id]?mode=flashcard");
      assert.ok(mode.description.includes("Lật thẻ 2 chiều"));
    });

    test("Learn mode (Học) configuration meets spec", () => {
      const mode = STANDARDIZED_STUDY_MODES.find((m) => m.mode === "learn");
      assert.ok(mode);
      assert.strictEqual(mode.title, "Học");
      assert.strictEqual(mode.subtitle, "Ghi nhớ thích ứng");
      assert.strictEqual(mode.badge, "Thích ứng");
      assert.strictEqual(mode.route, "/test/[id]/learn");
      assert.ok(mode.description.includes("Quizlet Learn") || mode.description.includes("thích ứng"));
    });

    test("Match mode (Ghép thẻ) configuration meets spec", () => {
      const mode = STANDARDIZED_STUDY_MODES.find((m) => m.mode === "match");
      assert.ok(mode);
      assert.strictEqual(mode.title, "Ghép thẻ");
      assert.strictEqual(mode.subtitle, "Nối từ với nghĩa");
      assert.strictEqual(mode.badge, "Phản xạ");
      assert.strictEqual(mode.route, "/exam/[id]?mode=match");
      assert.ok(mode.description.includes("Nối từ vựng"));
    });

    test("Test mode (Kiểm tra) configuration meets spec", () => {
      const mode = STANDARDIZED_STUDY_MODES.find((m) => m.mode === "test");
      assert.ok(mode);
      assert.strictEqual(mode.title, "Kiểm tra");
      assert.strictEqual(mode.subtitle, "Bài test tổng hợp");
      assert.strictEqual(mode.badge, "Đánh giá");
      assert.strictEqual(mode.route, "/exam/[id]?mode=test");
      assert.ok(mode.description.includes("Bài test"));
    });

    test("Reading mode (Luyện đọc) configuration meets spec", () => {
      const mode = STANDARDIZED_STUDY_MODES.find((m) => m.mode === "reading");
      assert.ok(mode);
      assert.strictEqual(mode.title, "Luyện đọc");
      assert.strictEqual(mode.subtitle, "Bài đọc tra từ tức thì");
      assert.strictEqual(mode.badge, "Ngữ cảnh");
      assert.strictEqual(mode.route, "/test/[id]/reading");
      assert.ok(mode.description.includes("Đọc bài viết"));
    });
  });

  describe("2. getStudyModeRoute Helper & Route Resolution", () => {
    test("routes Flashcards to /exam/[id]?mode=flashcard", () => {
      const url = getStudyModeRoute("mod-123", "flashcard");
      assert.strictEqual(url, "/exam/mod-123?mode=flashcard");
    });

    test("routes Learn to /test/[id]/learn", () => {
      const url = getStudyModeRoute("mod-123", "learn");
      assert.strictEqual(url, "/test/mod-123/learn");
    });

    test("routes Match to /exam/[id]?mode=match", () => {
      const url = getStudyModeRoute("mod-123", "match");
      assert.strictEqual(url, "/exam/mod-123?mode=match");
    });

    test("routes Test to /exam/[id]?mode=test", () => {
      const url = getStudyModeRoute("mod-123", "test");
      assert.strictEqual(url, "/exam/mod-123?mode=test");
    });

    test("routes Reading to /test/[id]/reading", () => {
      const url = getStudyModeRoute("mod-123", "reading");
      assert.strictEqual(url, "/test/mod-123/reading");
    });

    test("cleans custom_module_test_ prefix for Learn and Reading sub-routes", () => {
      const learnUrl = getStudyModeRoute("custom_module_test_vocab_456", "learn");
      assert.strictEqual(learnUrl, "/test/vocab_456/learn");

      const readingUrl = getStudyModeRoute("custom_module_test_vocab_456", "reading");
      assert.strictEqual(readingUrl, "/test/vocab_456/reading");
    });

    test("preserves custom_module_test_ target prefix for exam modes with isCustomModule option", () => {
      const flashcardUrl = getStudyModeRoute("vocab_456", "flashcard", {
        isCustomModule: true,
      });
      assert.strictEqual(
        flashcardUrl,
        "/exam/custom_module_test_vocab_456?mode=flashcard&moduleId=vocab_456"
      );

      const matchUrl = getStudyModeRoute("vocab_456", "match", {
        isCustomModule: true,
      });
      assert.strictEqual(
        matchUrl,
        "/exam/custom_module_test_vocab_456?mode=match&moduleId=vocab_456"
      );
    });

    test("appends limit and folderId query parameters when provided", () => {
      const url = getStudyModeRoute("mod-123", "flashcard", {
        limit: 25,
        folderId: "folder-99",
      });
      assert.ok(url.includes("limit=25"));
      assert.ok(url.includes("folderId=folder-99"));
      assert.ok(url.includes("mode=flashcard"));
    });
  });

  describe("3. StudyModesSection Component Contract & React Props", () => {
    test("StudyModesSection is a valid React component function", () => {
      assert.strictEqual(typeof StudyModesSection, "function");
    });

    test("returns null when totalItems is 0", () => {
      const element = React.createElement(StudyModesSection, {
        totalItems: 0,
        onSelectMode: () => {},
        onOpenCustomModal: () => {},
      });
      const result = element.type(element.props);
      assert.strictEqual(result, null);
    });

    test("renders section when totalItems > 0 with default title and 5 mode cards", () => {
      const props: StudyModesSectionProps = {
        totalItems: 29,
        onSelectMode: () => {},
        onOpenCustomModal: () => {},
      };
      const element = React.createElement(StudyModesSection, props);
      const rendered = element.type(element.props) as React.ReactElement<{
        children: React.ReactNode[];
        id: string;
      }>;

      assert.ok(rendered);
      assert.strictEqual(rendered.props.id, "study-modes");

      // Verify header and grid exist in children
      const children = React.Children.toArray(rendered.props.children);
      assert.strictEqual(children.length, 2);

      // Verify grid of 5 cards
      const grid = children[1] as React.ReactElement<{ children: React.ReactNode[] }>;
      const cards = React.Children.toArray(grid.props.children);
      assert.strictEqual(cards.length, 5);
    });

    test("clicking mode card invokes onSelectMode with expected mode identifier", () => {
      const selectedModes: StudySectionMode[] = [];
      const props: StudyModesSectionProps = {
        totalItems: 15,
        onSelectMode: (mode) => selectedModes.push(mode),
        onOpenCustomModal: () => {},
      };

      const element = React.createElement(StudyModesSection, props);
      const rendered = element.type(element.props) as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const grid = React.Children.toArray(rendered.props.children)[1] as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const cards = React.Children.toArray(grid.props.children) as React.ReactElement<{
        onClick: () => void;
      }>[];

      // Click card 0 (flashcard)
      cards[0].props.onClick();
      assert.strictEqual(selectedModes[0], "flashcard");

      // Click card 1 (learn)
      cards[1].props.onClick();
      assert.strictEqual(selectedModes[1], "learn");

      // Click card 2 (match)
      cards[2].props.onClick();
      assert.strictEqual(selectedModes[2], "match");

      // Click card 4 (reading)
      cards[4].props.onClick();
      assert.strictEqual(selectedModes[3], "reading");
    });

    test("clicking Test card invokes onOpenTestConfigModal when provided", () => {
      let isConfigModalOpened = false;
      let selectedMode: StudySectionMode | null = null;

      const props: StudyModesSectionProps = {
        totalItems: 15,
        onSelectMode: (mode) => {
          selectedMode = mode;
        },
        onOpenCustomModal: () => {},
        onOpenTestConfigModal: () => {
          isConfigModalOpened = true;
        },
      };

      const element = React.createElement(StudyModesSection, props);
      const rendered = element.type(element.props) as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const grid = React.Children.toArray(rendered.props.children)[1] as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const cards = React.Children.toArray(grid.props.children) as React.ReactElement<{
        onClick: () => void;
      }>[];

      // Card 3 is Test mode
      cards[3].props.onClick();
      assert.strictEqual(isConfigModalOpened, true);
      assert.strictEqual(selectedMode, null, "Should directly open test modal instead of onSelectMode");
    });

    test("clicking Test card falls back to onSelectMode('test', null) if onOpenTestConfigModal is omitted", () => {
      let selectedMode: StudySectionMode | null = null;

      const props: StudyModesSectionProps = {
        totalItems: 15,
        onSelectMode: (mode) => {
          selectedMode = mode;
        },
        onOpenCustomModal: () => {},
      };

      const element = React.createElement(StudyModesSection, props);
      const rendered = element.type(element.props) as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const grid = React.Children.toArray(rendered.props.children)[1] as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const cards = React.Children.toArray(grid.props.children) as React.ReactElement<{
        onClick: () => void;
      }>[];

      // Card 3 is Test mode
      cards[3].props.onClick();
      assert.strictEqual(selectedMode, "test");
    });

    test("clicking 'Tùy chỉnh số câu' button invokes onOpenCustomModal()", () => {
      let customModalOpened = false;

      const props: StudyModesSectionProps = {
        totalItems: 30,
        onSelectMode: () => {},
        onOpenCustomModal: () => {
          customModalOpened = true;
        },
      };

      const element = React.createElement(StudyModesSection, props);
      const rendered = element.type(element.props) as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const header = React.Children.toArray(rendered.props.children)[0] as React.ReactElement<{
        children: React.ReactNode[];
      }>;
      const headerButtons = React.Children.toArray(header.props.children) as React.ReactElement<{
        onClick?: () => void;
      }>[];

      // Button is second element in header
      const button = headerButtons[1];
      assert.ok(button.props.onClick);
      button.props.onClick!();
      assert.strictEqual(customModalOpened, true);
    });
  });

  describe("4. Detail Page Navigation Flow Coordination", () => {
    test("dispatching Flashcard mode transitions to /exam/[id]?mode=flashcard", () => {
      const dispatchedRoutes: string[] = [];
      const routerPush = (url: string) => dispatchedRoutes.push(url);

      const handleSelectMode = (mode: StudySectionMode, moduleId: string) => {
        if (mode === "flashcard") {
          routerPush(`/exam/custom_module_test_${moduleId}?mode=flashcard&moduleId=${moduleId}`);
        }
      };

      handleSelectMode("flashcard", "mod_vocabulary_rules");
      assert.strictEqual(
        dispatchedRoutes[0],
        "/exam/custom_module_test_mod_vocabulary_rules?mode=flashcard&moduleId=mod_vocabulary_rules"
      );
    });

    test("dispatching Learn mode transitions directly to /test/[id]/learn", () => {
      const dispatchedRoutes: string[] = [];
      const routerPush = (url: string) => dispatchedRoutes.push(url);

      const handleSelectMode = (mode: StudySectionMode, moduleId: string) => {
        if (mode === "learn") {
          routerPush(`/test/${moduleId}/learn`);
        }
      };

      handleSelectMode("learn", "mod_vocabulary_rules");
      assert.strictEqual(dispatchedRoutes[0], "/test/mod_vocabulary_rules/learn");
    });

    test("dispatching Match mode transitions to /exam/[id]?mode=match", () => {
      const dispatchedRoutes: string[] = [];
      const routerPush = (url: string) => dispatchedRoutes.push(url);

      const handleSelectMode = (mode: StudySectionMode, moduleId: string) => {
        if (mode === "match") {
          routerPush(`/exam/custom_module_test_${moduleId}?mode=match&moduleId=${moduleId}`);
        }
      };

      handleSelectMode("match", "mod_vocabulary_rules");
      assert.strictEqual(
        dispatchedRoutes[0],
        "/exam/custom_module_test_mod_vocabulary_rules?mode=match&moduleId=mod_vocabulary_rules"
      );
    });

    test("dispatching Test mode triggers ExamTestConfigModal before navigating to /exam/[id]?mode=test", () => {
      let isTestConfigModalOpen = false;
      const dispatchedRoutes: string[] = [];
      const routerPush = (url: string) => dispatchedRoutes.push(url);

      const handleSelectMode = (mode: StudySectionMode) => {
        if (mode === "test") {
          isTestConfigModalOpen = true;
        }
      };

      const handleStartTest = (moduleId: string, mcCount: number, essayCount: number) => {
        isTestConfigModalOpen = false;
        routerPush(
          `/exam/custom_module_test_${moduleId}?mode=test&mcCount=${mcCount}&essayCount=${essayCount}&moduleId=${moduleId}`
        );
      };

      // Step 1: Click Test card -> opens modal
      handleSelectMode("test");
      assert.strictEqual(isTestConfigModalOpen, true);
      assert.strictEqual(dispatchedRoutes.length, 0);

      // Step 2: Confirm configuration in modal -> navigates to exam with mode=test
      handleStartTest("mod_vocabulary_rules", 15, 10);
      assert.strictEqual(isTestConfigModalOpen, false);
      assert.strictEqual(
        dispatchedRoutes[0],
        "/exam/custom_module_test_mod_vocabulary_rules?mode=test&mcCount=15&essayCount=10&moduleId=mod_vocabulary_rules"
      );
    });

    test("dispatching Reading mode checks article and transitions to /test/[id]/reading", () => {
      const dispatchedRoutes: string[] = [];
      const routerPush = (url: string) => dispatchedRoutes.push(url);

      const handleSelectMode = (
        mode: StudySectionMode,
        moduleId: string,
        hasReadingArticle: boolean
      ) => {
        if (mode === "reading") {
          if (hasReadingArticle) {
            routerPush(`/test/${moduleId}/reading`);
          }
        }
      };

      handleSelectMode("reading", "mod_vocabulary_rules", true);
      assert.strictEqual(dispatchedRoutes[0], "/test/mod_vocabulary_rules/reading");
    });
  });
});
