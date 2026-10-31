import React from "react";
import { Folder, Plus, Loader2, X } from "lucide-react";
import { UserFolder } from "@/types";

interface FolderSidebarProps {
  folders: UserFolder[];
  selectedFolder: UserFolder | null;
  loadingFolders: boolean;
  onSelectFolder: (folder: UserFolder) => void;
  onOpenCreateFolder: () => void;
  onDeleteFolder: (folderId: string, folderName: string) => void;
}

export function FolderSidebar({
  folders,
  selectedFolder,
  loadingFolders,
  onSelectFolder,
  onOpenCreateFolder,
  onDeleteFolder
}: FolderSidebarProps) {
  return (
    <div className="workspace-folders-col">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 800, fontSize: "0.95rem" }}>
          <Folder size={17} />
          <span>Thư Mục ({folders.length})</span>
        </span>
        <button
          type="button"
          onClick={onOpenCreateFolder}
          style={{ background: "none", border: "none", color: "#666", cursor: "pointer", fontWeight: 700, fontSize: "0.82rem", display: "inline-flex", alignItems: "center", gap: "2px" }}
        >
          <Plus size={14} />
          <span>Thêm</span>
        </button>
      </div>

      {loadingFolders ? (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#888", fontSize: "0.85rem", padding: "10px" }}>
          <Loader2 size={15} className="animate-spin" />
          <span>Đang tải thư mục...</span>
        </div>
      ) : folders.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px 10px", background: "#FFF", borderRadius: "8px", border: "1px dashed #DDD" }}>
          <p style={{ color: "#777", fontSize: "0.82rem", margin: "0 0 8px" }}>Chưa có thư mục nào</p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onOpenCreateFolder}
            style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "0.78rem", padding: "4px 10px" }}
          >
            <Plus size={13} />
            <span>Tạo ngay</span>
          </button>
        </div>
      ) : (
        <div className="folders-scroll-container">
          {folders.map((f) => {
            const isSelected = selectedFolder?.id === f.id;
            return (
              <div
                key={f.id}
                onClick={() => onSelectFolder(f)}
                className={`folder-item-chip ${isSelected ? "active" : ""}`}
              >
                <span className="folder-name-text" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <Folder size={15} />
                  <span>{f.name}</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFolder(f.id, f.name);
                  }}
                  className="folder-delete-btn"
                  title="Xóa thư mục"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
