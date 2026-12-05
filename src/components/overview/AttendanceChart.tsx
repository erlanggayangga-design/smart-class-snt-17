"use client";

import React, { useState } from "react";

export interface DailyTrendPoint {
  date: string;
  label: string;
  present: number;
  late: number;
  absent: number;
  total: number;
  rate: number;
}

export function AttendanceChart({ data }: { data: DailyTrendPoint[] }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (!data || data.length === 0 || data.every((d) => d.total === 0)) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-[6px] border border-dashed border-[#E4E4DF] bg-[#F7F7F5]/60 px-4 text-center">
        <p className="text-[13px] font-medium text-[#575651]">
          Belum ada data siswa terdaftar
        </p>
        <p className="mt-1 max-w-xs text-[12px] text-[#87857E]">
          Tambahkan kelas dan siswa terlebih dahulu untuk mulai memantau grafik kehadiran 7 hari.
        </p>
      </div>
    );
  }

  const maxTotal = Math.max(1, ...data.map((d) => d.total));
  const activePoint =
    activeIndex !== null ? data[activeIndex] : data[data.length - 1];

  return (
    <div className="space-y-3">
      {/* Info bar titik terpilih */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] px-3 py-2 text-[12px]">
        <div className="flex items-center gap-2">
          <span className="font-medium text-[#161614]">{activePoint.label}</span>
          <span className="font-mono text-[11px] text-[#87857E]">
            {activePoint.date}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 tabular-nums">
          <span className="flex items-center gap-1.5 text-[#15623B]">
            <span className="h-2 w-2 rounded-full bg-[#1D8A52]" />
            Hadir {activePoint.present}
          </span>
          <span className="flex items-center gap-1.5 text-[#8A5300]">
            <span className="h-2 w-2 rounded-full bg-[#C97A00]" />
            Terlambat {activePoint.late}
          </span>
          <span className="flex items-center gap-1.5 text-[#575651]">
            <span className="h-2 w-2 rounded-full bg-[#D0CFC7]" />
            Belum {activePoint.absent}
          </span>
          <span className="font-semibold text-[#161614]">
            {activePoint.rate}%
          </span>
        </div>
      </div>

      {/* Grafik batang editorial proporsional */}
      <div className="relative pt-2">
        <div className="grid grid-cols-7 gap-2 sm:gap-3">
          {data.map((point, idx) => {
            const presentHeight = Math.round((point.present / maxTotal) * 140);
            const lateHeight = Math.round((point.late / maxTotal) * 140);
            const absentHeight = Math.max(
              0,
              Math.round((point.total / maxTotal) * 140) - presentHeight - lateHeight
            );
            const isSelected =
              activeIndex === idx ||
              (activeIndex === null && idx === data.length - 1);

            return (
              <button
                key={point.date}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onFocus={() => setActiveIndex(idx)}
                onClick={() => setActiveIndex(idx)}
                className="group flex flex-col items-center gap-1.5 focus:outline-none"
              >
                <span className="font-mono text-[11px] tabular-nums text-[#575651]">
                  {point.rate}%
                </span>
                <div
                  className={`flex h-[144px] w-full max-w-[44px] flex-col justify-end overflow-hidden rounded-[4px] border p-0.5 transition-colors ${
                    isSelected
                      ? "border-[#161614] bg-[#F7F7F5]"
                      : "border-[#E4E4DF] bg-white group-hover:border-[#D0CFC7]"
                  }`}
                >
                  {absentHeight > 0 && (
                    <div
                      style={{ height: `${absentHeight}px` }}
                      className="w-full bg-[#ECECE7]"
                    />
                  )}
                  {lateHeight > 0 && (
                    <div
                      style={{ height: `${lateHeight}px` }}
                      className="w-full bg-[#D98200]"
                    />
                  )}
                  {presentHeight > 0 && (
                    <div
                      style={{ height: `${presentHeight}px` }}
                      className="w-full bg-[#1D8A52]"
                    />
                  )}
                </div>
                <span
                  className={`text-[11px] ${
                    isSelected
                      ? "font-semibold text-[#161614]"
                      : "text-[#87857E]"
                  }`}
                >
                  {point.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
