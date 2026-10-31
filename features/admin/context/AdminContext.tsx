"use client";

import React, { createContext, useContext } from "react";
import { useAdminDashboard } from "../hooks/useAdminDashboard";

export type AdminContextType = ReturnType<typeof useAdminDashboard>;

export const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const admin = useAdminDashboard();
  return (
    <AdminContext.Provider value={admin}>{children}</AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextType {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}

export function useOptionalAdmin(): AdminContextType | null {
  return useContext(AdminContext);
}

