"use client";

import React, { useState, useMemo } from "react";
import { UserProfile, UserStudyModule, ExamResultHistory } from "@/types";
import { Calendar } from "lucide-react";

type TimeFilter = "day" | "month" | "year";
type MetricFilter = "usage" | "users" | "modules" | "all";

interface UserActivityChartProps {
  users?: UserProfile[];
  modules?: UserStudyModule[];
  results?: ExamResultHistory[];
}

interface ChartDataPoint {
  label: string;
  fullDateLabel: string;
  usageCount: number;
  usersCount: number;
  modulesCount: number;
}

export default function UserActivityChart({
  users = [],
  modules = [],
  results = [],
}: UserActivityChartProps) {
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("day");
  const [activeMetric, setActiveMetric] = useState<MetricFilter>("usage");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Compute aggregated data points based on selected time filter
  const chartData = useMemo<ChartDataPoint[]>(() => {
    const now = new Date();

    if (timeFilter === "day") {
      // Last 7 days
      const days: ChartDataPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dayStr = d.toISOString().split("T")[0]; // YYYY-MM-DD
        const displayLabel = `${d.getDate()}/${d.getMonth() + 1}`;
        const dayOfWeek = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"][d.getDay()];
        const fullLabel = `${dayOfWeek}, ${displayLabel}/${d.getFullYear()}`;

        const usageCount = results.filter((r) => {
          const rDate = r.completedAt || r.createdAt;
          if (!rDate) return false;
          return rDate.split("T")[0] === dayStr;
        }).length;

        const usersCount = users.filter((u) => {
          const uDate = (u as any).createdAt || u.lastActive;
          if (!uDate) return false;
          return uDate.split("T")[0] === dayStr;
        }).length;

        const modulesCount = modules.filter((m) => {
          const mDate = m.createdAt;
          if (!mDate) return false;
          return mDate.split("T")[0] === dayStr;
        }).length;

        days.push({
          label: `${dayOfWeek} ${displayLabel}`,
          fullDateLabel: fullLabel,
          usageCount,
          usersCount,
          modulesCount,
        });
      }
      return days;
    }

    if (timeFilter === "month") {
      // 12 months of the current year
      const currentYear = now.getFullYear();
      const months: ChartDataPoint[] = [];
      for (let m = 0; m < 12; m++) {
        const monthNum = m + 1;
        const monthPrefix = `${currentYear}-${String(monthNum).padStart(2, "0")}`;

        const usageCount = results.filter((r) => {
          const rDate = r.completedAt || r.createdAt || "";
          return rDate.startsWith(monthPrefix);
        }).length;

        const usersCount = users.filter((u) => {
          const uDate = (u as any).createdAt || u.lastActive || "";
          return uDate.startsWith(monthPrefix);
        }).length;

        const modulesCount = modules.filter((m) => {
          const mDate = m.createdAt || "";
          return mDate.startsWith(monthPrefix);
        }).length;

        months.push({
          label: `T${monthNum}`,
          fullDateLabel: `Tháng ${monthNum}/${currentYear}`,
          usageCount,
          usersCount,
          modulesCount,
        });
      }
      return months;
    }

    // "year" mode: last 4 years
    const currentYear = now.getFullYear();
    const years: ChartDataPoint[] = [];
    for (let y = currentYear - 3; y <= currentYear; y++) {
      const yearStr = String(y);

      const usageCount = results.filter((r) => {
        const rDate = r.completedAt || r.createdAt || "";
        return rDate.startsWith(yearStr);
      }).length;

      const usersCount = users.filter((u) => {
        const uDate = (u as any).createdAt || u.lastActive || "";
        return uDate.startsWith(yearStr);
      }).length;

      const modulesCount = modules.filter((m) => {
        const mDate = m.createdAt || "";
        return mDate.startsWith(yearStr);
      }).length;

      years.push({
        label: yearStr,
        fullDateLabel: `Năm ${yearStr}`,
        usageCount,
        usersCount,
        modulesCount,
      });
    }
    return years;
  }, [results, users, modules, timeFilter]);

  // Y-axis scale calculation
  const { maxVal, yTicks } = useMemo(() => {
    let rawMax = 0;
    for (const d of chartData) {
      if (activeMetric === "usage" && d.usageCount > rawMax) rawMax = d.usageCount;
      else if (activeMetric === "users" && d.usersCount > rawMax) rawMax = d.usersCount;
      else if (activeMetric === "modules" && d.modulesCount > rawMax) rawMax = d.modulesCount;
      else if (activeMetric === "all") {
        if (d.usageCount > rawMax) rawMax = d.usageCount;
        if (d.usersCount > rawMax) rawMax = d.usersCount;
        if (d.modulesCount > rawMax) rawMax = d.modulesCount;
      }
    }

    let ceiling = 4;
    if (rawMax <= 4) ceiling = 4;
    else if (rawMax <= 8) ceiling = 8;
    else if (rawMax <= 12) ceiling = 12;
    else if (rawMax <= 20) ceiling = 20;
    else if (rawMax <= 40) ceiling = Math.ceil(rawMax / 4) * 4;
    else if (rawMax <= 100) ceiling = Math.ceil(rawMax / 20) * 20;
    else if (rawMax <= 400) ceiling = Math.ceil(rawMax / 40) * 40;
    else if (rawMax <= 1000) ceiling = Math.ceil(rawMax / 100) * 100;
    else ceiling = Math.ceil(rawMax / 400) * 400;

    const ticks = [
      ceiling,
      Math.round(ceiling * 0.75),
      Math.round(ceiling * 0.5),
      Math.round(ceiling * 0.25),
      0,
    ];

    return { maxVal: ceiling, yTicks: ticks };
  }, [chartData, activeMetric]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs h-full flex flex-col justify-between">
      {/* 1. CLEAN SEGMENTED SELECTORS (NO ICON SALAD) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        {/* Metric Selector Tabs */}
        <div className="inline-flex p-1 bg-slate-100/90 rounded-xl border border-slate-200/70">
          <button
            type="button"
            onClick={() => setActiveMetric("usage")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMetric === "usage"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Lượt nộp bài
          </button>
          <button
            type="button"
            onClick={() => setActiveMetric("users")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMetric === "users"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Tài khoản mới
          </button>
          <button
            type="button"
            onClick={() => setActiveMetric("modules")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMetric === "modules"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Học phần
          </button>
          <button
            type="button"
            onClick={() => setActiveMetric("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeMetric === "all"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            So sánh
          </button>
        </div>

        {/* TIME RANGE SELECTOR */}
        <div className="inline-flex items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200/70 self-start sm:self-center shrink-0">
          <button
            type="button"
            onClick={() => {
              setTimeFilter("day");
              setHoveredIndex(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              timeFilter === "day"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            7 ngày
          </button>
          <button
            type="button"
            onClick={() => {
              setTimeFilter("month");
              setHoveredIndex(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              timeFilter === "month"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            12 tháng
          </button>
          <button
            type="button"
            onClick={() => {
              setTimeFilter("year");
              setHoveredIndex(null);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              timeFilter === "year"
                ? "bg-white text-slate-900 shadow-2xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            4 năm
          </button>
        </div>
      </div>

      {/* 2. MAIN CHART AREA */}
      <div className="relative pt-10 pb-2 flex-1 flex flex-col justify-between min-h-0">
        {/* Precision Tooltip */}
        {hoveredIndex !== null && chartData[hoveredIndex] && (
          <div className="absolute top-1 left-1/2 -translate-x-1/2 z-20 bg-slate-900 text-white text-xs px-3.5 py-2 rounded-xl shadow-lg border border-slate-800 flex items-center gap-3 pointer-events-none transition-all duration-150 whitespace-nowrap">
            <div className="flex items-center gap-1.5 font-bold border-r border-slate-700 pr-2.5 shrink-0">
              <Calendar size={13} className="text-slate-400" />
              <span>{chartData[hoveredIndex].fullDateLabel}</span>
            </div>

            {(activeMetric === "usage" || activeMetric === "all") && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                <span className="text-slate-300">
                  <strong className="font-numeric font-bold text-white">
                    {chartData[hoveredIndex].usageCount}
                  </strong>{" "}
                  lượt bài
                </span>
              </div>
            )}

            {(activeMetric === "users" || activeMetric === "all") && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
                <span className="text-slate-300">
                  <strong className="font-numeric font-bold text-white">
                    {chartData[hoveredIndex].usersCount}
                  </strong>{" "}
                  học viên
                </span>
              </div>
            )}

            {(activeMetric === "modules" || activeMetric === "all") && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span className="text-slate-300">
                  <strong className="font-numeric font-bold text-white">
                    {chartData[hoveredIndex].modulesCount}
                  </strong>{" "}
                  học phần
                </span>
              </div>
            )}
          </div>
        )}

        {/* Dynamic Chart Bars Container */}
        <div className="w-full overflow-x-auto flex-1 flex flex-col justify-between min-h-0">
          <div className="min-w-[460px] h-64 sm:h-72 flex flex-col justify-between select-none">
            {/* Top row: Y-Axis Column + Bars & Grid */}
            <div className="flex-1 flex gap-2 sm:gap-3 min-h-0">
              {/* Y-Axis Scale */}
              <div className="w-7 shrink-0 flex flex-col justify-between items-end text-[11px] font-numeric font-medium text-slate-400 select-none pb-0.5">
                {yTicks.map((t, idx) => (
                  <span key={idx} className="leading-none text-slate-400">
                    {t}
                  </span>
                ))}
              </div>

              {/* Grid & Bars Container */}
              <div className="relative flex-1 flex items-end justify-between gap-2 px-2 border-b border-slate-200">
                {/* Subtle Grid Lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-40">
                  <div className="border-b border-dashed border-slate-200 w-full" />
                  <div className="border-b border-dashed border-slate-200 w-full" />
                  <div className="border-b border-dashed border-slate-200 w-full" />
                  <div className="border-b border-dashed border-slate-200 w-full" />
                  <div className="border-b border-dashed border-slate-200 w-full" />
                </div>

                {/* Data Bars */}
                {chartData.map((d, idx) => {
                  const isHovered = hoveredIndex === idx;

                  if (activeMetric === "all") {
                    const usagePct = Math.round((d.usageCount / maxVal) * 100);
                    const usersPct = Math.round((d.usersCount / maxVal) * 100);
                    const modulesPct = Math.round((d.modulesCount / maxVal) * 100);

                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredIndex(idx)}
                        onMouseLeave={() => setHoveredIndex(null)}
                        className={`flex-1 h-full flex flex-col justify-end items-center transition-all cursor-pointer rounded-lg p-1 ${
                          isHovered ? "bg-slate-50" : ""
                        }`}
                      >
                        <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-full">
                          <div
                            className="w-2 sm:w-2.5 bg-[#0B2F64] rounded-t-sm transition-all duration-200"
                            style={{
                              height: `${Math.max(usagePct, 4)}%`,
                              opacity: d.usageCount === 0 ? 0.2 : 1,
                            }}
                          />
                          <div
                            className="w-2 sm:w-2.5 bg-teal-600 rounded-t-sm transition-all duration-200"
                            style={{
                              height: `${Math.max(usersPct, 4)}%`,
                              opacity: d.usersCount === 0 ? 0.2 : 1,
                            }}
                          />
                          <div
                            className="w-2 sm:w-2.5 bg-amber-500 rounded-t-sm transition-all duration-200"
                            style={{
                              height: `${Math.max(modulesPct, 4)}%`,
                              opacity: d.modulesCount === 0 ? 0.2 : 1,
                            }}
                          />
                        </div>
                      </div>
                    );
                  }

                  const currentCount =
                    activeMetric === "usage"
                      ? d.usageCount
                      : activeMetric === "users"
                      ? d.usersCount
                      : d.modulesCount;

                  const heightPct = Math.round((currentCount / maxVal) * 100);
                  const barColor =
                    activeMetric === "usage"
                      ? "bg-[#0B2F64] hover:bg-[#164282]"
                      : activeMetric === "users"
                      ? "bg-teal-700 hover:bg-teal-800"
                      : "bg-amber-600 hover:bg-amber-700";

                  return (
                    <div
                      key={idx}
                      onMouseEnter={() => setHoveredIndex(idx)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      className={`flex-1 h-full flex flex-col justify-end items-center transition-all cursor-pointer rounded-lg p-1 ${
                        isHovered ? "bg-slate-50" : ""
                      }`}
                    >
                      <div className="w-full flex items-end justify-center h-full">
                        <div
                          className={`w-6 sm:w-8 max-w-[32px] ${barColor} rounded-t-md transition-all duration-200`}
                          style={{
                            height: `${Math.max(heightPct, 4)}%`,
                            opacity: currentCount === 0 ? 0.25 : 1,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* X-Axis Labels */}
            <div className="flex gap-2 sm:gap-3 pt-2.5">
              <div className="w-7 shrink-0" />
              <div className="flex-1 flex items-center justify-between gap-2 px-2">
                {chartData.map((d, idx) => (
                  <div
                    key={idx}
                    className={`flex-1 text-center text-[11px] truncate transition-colors ${
                      hoveredIndex === idx
                        ? "text-slate-900 font-bold"
                        : "text-slate-500 font-medium"
                    }`}
                  >
                    {d.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend for Compare Mode */}
        {activeMetric === "all" && (
          <div className="flex flex-wrap items-center justify-center gap-6 mt-3.5 pt-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#0B2F64]" />
              <span>Lượt nộp bài</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-teal-600" />
              <span>Học viên mới</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" />
              <span>Học phần tạo mới</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
