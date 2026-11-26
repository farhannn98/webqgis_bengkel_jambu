"use client";

import React from "react";
import {
  Wrench,
  Clock,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Globe2,
} from "lucide-react";

interface AdminStatsProps {
  totalBengkel: number;
  total24Jam: number;
  totalPendingLaporan: number;
}

export default function AdminStats({
  totalBengkel,
  total24Jam,
  totalPendingLaporan,
}: AdminStatsProps) {
  const handleExport = (format: "geojson" | "csv") => {
    window.open(`/api/export?format=${format}`, "_blank");
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Total Bengkel */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Bengkel Terdata
          </span>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-950 dark:text-white mt-1.5">
            {totalBengkel}
          </div>
          <div className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Aktif di Wilayah Desa Jambu</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-lg bg-[#1B4EF5]/10 text-[#1B4EF5] dark:text-blue-400 border border-[#1B4EF5]/15 flex items-center justify-center shrink-0">
          <Wrench className="w-4 h-4" />
        </div>
      </div>

      {/* 2. Siaga 24 Jam */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Bengkel Siaga 24 Jam
          </span>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-950 dark:text-white mt-1.5">
            {total24Jam}
          </div>
          <div className="inline-flex items-center gap-1.5 mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Unit Tanggap Darurat</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" />
        </div>
      </div>

      {/* 3. Laporan Pending */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Antrean Laporan Warga
          </span>
          <div className="text-2xl font-mono font-bold tabular-nums text-slate-950 dark:text-white mt-1.5">
            {totalPendingLaporan}
          </div>
          <div
            className={`inline-flex items-center gap-1.5 mt-2 text-[11px] font-medium ${
              totalPendingLaporan > 0
                ? "text-rose-700 dark:text-rose-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                totalPendingLaporan > 0 ? "bg-rose-500" : "bg-slate-400"
              }`}
            />
            <span>
              {totalPendingLaporan > 0
                ? "Menunggu Verifikasi Admin"
                : "Semua Laporan Selesai"}
            </span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
          <ClipboardList className="w-4 h-4" />
        </div>
      </div>

      {/* 4. Ekspor Data Geospasial */}
      <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
              Ekspor Dataset GIS
            </span>
            <span className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 block">
              Unduh data spasial & tabel
            </span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
            <Download className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleExport("geojson")}
            title="Download GeoJSON untuk QGIS / ArcGIS"
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-900 dark:border-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-blue-400" />
            <span>GeoJSON</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("csv")}
            title="Download CSV untuk Excel"
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white dark:bg-[#0B0F19] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CSV Excel</span>
          </button>
        </div>
      </div>
    </div>
  );
}
