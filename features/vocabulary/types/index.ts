import { ToeicTest, CategoryItem, StudyMode } from "@/types";

export interface VocabularyCategoryTab {
  id: string;
  name: string;
}

export interface UseVocabularyReturn {
  tests: ToeicTest[];
  filteredTests: ToeicTest[];
  paginatedTests: ToeicTest[];
  categories: CategoryItem[];
  allCategoryTabs: VocabularyCategoryTab[];
  currentCategory: string;
  setCurrentCategory: (category: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  totalPages: number;
  pageSize: number;
  loading: boolean;
  selectedModalTest: ToeicTest | null;
  isModalOpen: boolean;
  handleTestCardClick: (test: ToeicTest) => void;
  handleConfirmCount: (testId: string, limit: number | null, studyMode: StudyMode) => void;
  handleCloseModal: () => void;
  handleResetFilter: () => void;
}
