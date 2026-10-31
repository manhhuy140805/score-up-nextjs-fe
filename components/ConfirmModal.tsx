"use client";

import React, { useEffect } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  Trash2,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  HelpCircle,
  X
} from "lucide-react";

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  message: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info" | "success";
  icon?: React.ReactNode;
  isAlertOnly?: boolean;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Xác nhận",
  cancelText = "Hủy bỏ",
  type = "warning",
  icon,
  isAlertOnly = false
}: ConfirmModalProps) {
  useBodyScrollLock(isOpen);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (onConfirm) {
          onConfirm();
        } else {
          onClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onConfirm, isAlertOnly]);

  if (!isOpen) return null;

  const renderIcon = () => {
    if (icon) return icon;
    switch (type) {
      case "danger":
        return <Trash2 size={20} color="#D32F2F" />;
      case "warning":
        return <AlertTriangle size={20} color="#D97706" />;
      case "info":
        return <Lightbulb size={20} color="#4F46E5" />;
      case "success":
        return <CheckCircle2 size={20} color="#16A34A" />;
      default:
        return <HelpCircle size={20} color="#333" />;
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(3px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        animation: "fadeIn 0.15s ease-out"
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: "#FFFFFF",
          border: "1.5px solid var(--color-dark)",
          borderRadius: "16px",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.12), 0 3px 0 var(--color-dark)",
          maxWidth: "460px",
          width: "100%",
          overflow: "hidden",
          animation: "scaleUp 0.15s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div style={{ padding: "20px 22px" }}>
          {/* HEADER: ICON + TITLE + CLOSE BUTTON */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              paddingBottom: "12px",
              borderBottom: "1px solid #E2E8F0",
              marginBottom: "14px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  backgroundColor:
                    type === "danger"
                      ? "#FEE2E2"
                      : type === "info"
                        ? "#E0E7FF"
                        : type === "success"
                          ? "#DCFCE7"
                          : "#FEF9C3",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0
                }}
              >
                {renderIcon()}
              </div>

              <h3
                style={{
                  margin: 0,
                  fontSize: "1.1rem",
                  fontWeight: 800,
                  color: "var(--color-dark)",
                  lineHeight: 1.3
                }}
              >
                {title}
              </h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94A3B8",
                padding: "4px",
                borderRadius: "6px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.15s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "#0F172A";
                e.currentTarget.style.backgroundColor = "#F1F5F9";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "#94A3B8";
                e.currentTarget.style.backgroundColor = "transparent";
              }}
              title="Đóng hộp thoại"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>

          {/* FULL-WIDTH BODY CONTENT */}
          <div
            style={{
              fontSize: "0.88rem",
              color: "#334155",
              lineHeight: 1.5,
              fontWeight: 500
            }}
          >
            {message}
          </div>

          {/* BALANCED ACTION BUTTONS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isAlertOnly ? "1fr" : "1fr 1.2fr",
              gap: "12px",
              marginTop: "20px",
              paddingTop: "16px",
              borderTop: "1.5px solid #F0F0F0"
            }}
          >
            {!isAlertOnly && (
              <button
                type="button"
                onClick={onClose}
                className="btn btn-outline"
                style={{
                  padding: "10px 16px",
                  fontSize: "0.92rem",
                  fontWeight: 700,
                  borderRadius: "10px",
                  background: "#FFF",
                  textAlign: "center"
                }}
              >
                {cancelText}
              </button>
            )}

            <button
              type="button"
              autoFocus
              onClick={() => {
                if (onConfirm) {
                  onConfirm();
                } else {
                  onClose();
                }
              }}
              style={{
                padding: "10px 16px",
                fontSize: "0.92rem",
                fontWeight: 800,
                borderRadius: "10px",
                backgroundColor:
                  type === "danger"
                    ? "#FF5A5A"
                    : type === "info"
                      ? "var(--color-dark)"
                      : type === "success"
                        ? "#28A745"
                        : "var(--color-lime)",
                color:
                  type === "danger" || type === "info" || type === "success"
                    ? "#FFF"
                    : "var(--color-dark)",
                border: "2px solid var(--color-dark)",
                boxShadow: "0 2px 0 var(--color-dark)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
