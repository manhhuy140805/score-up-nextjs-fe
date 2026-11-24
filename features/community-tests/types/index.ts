import { ToeicTest, StudyMode, UserFolder } from "@/types";

export interface CommunityFolderItem extends UserFolder {
  modulesCount?: number;
  questionsCount?: number;
  authorName?: string;
}

export type CommunityTypeFilter = "all" | "vocabulary" | "exam";

export interface CommunityTypeCounts {
  all: number;
  vocabulary: number;
  exam: number;
}

export interface UseCommunityTestsReturn {
  tests: ToeicTest[];
  filteredTests: ToeicTest[];
  paginatedTests: ToeicTest[];
  typeFilter: CommunityTypeFilter;
  setTypeFilter: (filter: CommunityTypeFilter) => void;
  typeCounts: CommunityTypeCounts;
  folders: CommunityFolderItem[];
  filteredFolders: CommunityFolderItem[];
  loadingFolders: boolean;
  isFoldersExpanded: boolean;
  toggleFoldersExpanded: () => void;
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
  cloningTestId?: string | null;
  handleCloneTest?: (test: ToeicTest) => Promise<void>;
}
