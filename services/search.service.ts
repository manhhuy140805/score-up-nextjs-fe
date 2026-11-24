import { fetchAllTestsMetadata } from "./test.service";
import { fetchCommunityModules } from "./study-module.service";
import { fetchCommunityFolders } from "./folder.service";

export type ClassifiedItemType = "test" | "module" | "folder";

export interface GlobalSearchResultItem {
  id: string;
  title: string;
  type: ClassifiedItemType;
  subtitle?: string;
  badge?: string;
  url: string;
}

export interface ClassifiedSearchResults {
  tests: GlobalSearchResultItem[];
  modules: GlobalSearchResultItem[];
  folders: GlobalSearchResultItem[];
  totalCount: number;
}

export const searchService = {
  fetchTests: fetchAllTestsMetadata,
  fetchModules: fetchCommunityModules,
  fetchFolders: fetchCommunityFolders,
  searchGlobalClassified: (query: string) => searchGlobalClassified(query),
};

/**
 * Tìm kiếm phân loại đa đối tượng (Đề thi TOEIC, Học phần Flashcard, Thư mục chia sẻ)
 * FE-59 / Backend REST APIs:
 * - GET /api/v1/tests
 * - GET /api/v1/study-modules/community
 * - GET /api/v1/folders/community
 */
export async function searchGlobalClassified(query: string): Promise<ClassifiedSearchResults> {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) {
    return { tests: [], modules: [], folders: [], totalCount: 0 };
  }

  // Truy vấn song song 3 nguồn dữ liệu REST API của Backend
  const [testsRes, modulesRes, foldersRes] = await Promise.allSettled([
    searchService.fetchTests(),
    searchService.fetchModules({ search: cleanQuery }),
    searchService.fetchFolders(),
  ]);

  const allTests = testsRes.status === "fulfilled" && Array.isArray(testsRes.value) ? testsRes.value : [];
  const allModules = modulesRes.status === "fulfilled" && Array.isArray(modulesRes.value) ? modulesRes.value : [];
  const allFolders = foldersRes.status === "fulfilled" && Array.isArray(foldersRes.value) ? foldersRes.value : [];

  // Lọc Đề thi TOEIC khớp từ khóa
  const matchedTests: GlobalSearchResultItem[] = allTests
    .filter((t) => {
      const title = (t.title || "").toLowerCase();
      const cat = (t.category || "").toLowerCase();
      const desc = (t.description || "").toLowerCase();
      return title.includes(cleanQuery) || cat.includes(cleanQuery) || desc.includes(cleanQuery);
    })
    .slice(0, 5)
    .map((t) => ({
      id: t.id,
      title: t.title,
      type: "test",
      subtitle: t.category ? `${t.category} • ${t.timeLimit || 120} phút` : `${t.questions?.length || 0} câu hỏi`,
      badge: t.difficulty || "Đề thi",
      url: `/test/${encodeURIComponent(t.id)}`,
    }));

  // Lọc Học phần Từ vựng / Flashcard khớp từ khóa
  const matchedModules: GlobalSearchResultItem[] = allModules
    .filter((m) => {
      const title = (m.title || "").toLowerCase();
      const desc = (m.description || "").toLowerCase();
      return title.includes(cleanQuery) || desc.includes(cleanQuery);
    })
    .slice(0, 5)
    .map((m) => {
      const termCount = (m.vocabularies?.length || 0) + (m.mcQuestions?.length || 0);
      return {
        id: m.id,
        title: m.title,
        type: "module",
        subtitle: m.authorName ? `Tạo bởi: ${m.authorName}` : `${termCount} thuật ngữ`,
        badge: "Flashcard",
        url: `/test/${encodeURIComponent(m.id)}`,
      };
    });

  // Lọc Thư mục chia sẻ khớp từ khóa
  const matchedFolders: GlobalSearchResultItem[] = allFolders
    .filter((f) => {
      const name = (f.name || "").toLowerCase();
      const desc = (f.description || "").toLowerCase();
      return name.includes(cleanQuery) || desc.includes(cleanQuery);
    })
    .slice(0, 5)
    .map((f) => ({
      id: f.id,
      title: f.name,
      type: "folder",
      subtitle: f.authorName ? `Tạo bởi: ${f.authorName}` : `${f.modulesCount || 0} học phần`,
      badge: "Thư mục",
      url: `/folder/${encodeURIComponent(f.id)}`,
    }));

  const totalCount = matchedTests.length + matchedModules.length + matchedFolders.length;

  return {
    tests: matchedTests,
    modules: matchedModules,
    folders: matchedFolders,
    totalCount,
  };
}
