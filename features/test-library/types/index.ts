import { ToeicTest, CategoryItem } from "@/types";

export interface CategoryTab {
  id: string;
  name: string;
}

export interface UseTestLibraryReturn {
  tests: ToeicTest[];
  filteredTests: ToeicTest[];
  paginatedTests: ToeicTest[];
  categories: CategoryItem[];
  allCategoryTabs: CategoryTab[];
  currentCategory: string;
  setCurrentCategory: (category: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  currentPage: number;
  setCurrentPage: (page: number) => void;
  totalPages: number;
  pageSize: number;
  loading: boolean;
}
