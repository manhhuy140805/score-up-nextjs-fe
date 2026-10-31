import React from "react";
import { UserFolder, UserStudyModule } from "@/types";
import { BookOpen, Loader2, Plus } from "lucide-react";
import { ModuleCard } from "./ModuleCard";

interface ModuleGridProps {
  selectedFolder: UserFolder | null;
  modules: UserStudyModule[];
  loadingModules: boolean;
  onOpenCreateModule: () => void;
  onDeleteModule: (moduleId: string, moduleTitle: string) => void;
  onOpenStudyModal?: (module: UserStudyModule) => void;
}

export function ModuleGrid({
  selectedFolder,
  modules,
  loadingModules,
  onOpenCreateModule,
  onDeleteModule,
  onOpenStudyModal
}: ModuleGridProps) {
  return (
    <div className="workspace-modules-col">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", borderBottom: "1.5px solid #EEE", paddingBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
        <div>
          <h3 style={{ fontSize: "1.2rem", fontWeight: 800, margin: 0, display: "inline-flex", alignItems: "center", gap: "6px" }}>
            <BookOpen size={20} />
            <span>Học Phần Trong: </span>
            <span style={{ color: "var(--color-dark)", background: "var(--color-lime)", padding: "2px 8px", borderRadius: "6px" }}>
              {selectedFolder ? selectedFolder.name : "Chưa chọn thư mục"}
            </span>
          </h3>
          <p style={{ color: "#666", margin: "4px 0 0", fontSize: "0.85rem" }}>
            Nhấp vào học phần để xem nội dung chi tiết và chọn các phương thức học tập.
          </p>
        </div>
      </div>

      {!selectedFolder ? (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <p style={{ color: "#777", fontSize: "0.9rem" }}>Vui lòng chọn một thư mục bên trái để xem các học phần</p>
        </div>
      ) : loadingModules ? (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#888", fontSize: "0.88rem", padding: "20px" }}>
          <Loader2 size={16} className="animate-spin" />
          <span>Đang tải danh sách học phần...</span>
        </div>
      ) : modules.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 20px", background: "#F8F8FA", borderRadius: "12px", border: "1.5px dashed #CCC", display: "flex", flexDirection: "column", alignItems: "center" }}>
          <BookOpen size={40} color="#888" />
          <h4 style={{ fontSize: "1.05rem", margin: "8px 0", fontWeight: 800 }}>Thư mục này chưa có học phần nào</h4>
          <p style={{ color: "#777", fontSize: "0.85rem", marginBottom: "14px" }}>
            Hãy tạo học phần mới để lưu câu hỏi trắc nghiệm Part 5 và từ vựng!
          </p>
          <button
            type="button"
            className="btn btn-lime"
            onClick={onOpenCreateModule}
            style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px", fontSize: "0.88rem" }}
          >
            <Plus size={16} />
            <span>Tạo Học Phần Đầu Tiên</span>
          </button>
        </div>
      ) : (
        <div className="module-cards-grid">
          {modules.map((m) => (
            <ModuleCard
              key={m.id}
              module={m}
              onDeleteModule={onDeleteModule}
              onOpenStudyModal={onOpenStudyModal}
            />
          ))}
        </div>
      )}
    </div>
  );
}
