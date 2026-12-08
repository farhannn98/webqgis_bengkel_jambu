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
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-zinc-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Total Bengkel Terdata
          </span>
          <div className="text-2xl sm:text-[28px] font-mono font-bold tabular-nums text-zinc-950 dark:text-white mt-1.5 leading-none">
            {totalBengkel}
          </div>
          <div className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Aktif di Wilayah Desa Jambu</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center shrink-0">
          <Wrench className="w-4 h-4" />
        </div>
      </div>

      {/* 2. Siaga 24 Jam */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-zinc-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Bengkel Siaga 24 Jam
          </span>
          <div className="text-2xl sm:text-[28px] font-mono font-bold tabular-nums text-zinc-950 dark:text-white mt-1.5 leading-none">
            {total24Jam}
          </div>
          <div className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-medium text-amber-700 dark:text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>Unit Tanggap Darurat</span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
          <Clock className="w-4 h-4" />
        </div>
      </div>

      {/* 3. Laporan Pending */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-zinc-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Antrean Laporan Warga
          </span>
          <div className="text-2xl sm:text-[28px] font-mono font-bold tabular-nums text-zinc-950 dark:text-white mt-1.5 leading-none">
            {totalPendingLaporan}
          </div>
          <div
            className={`inline-flex items-center gap-1.5 mt-3 text-[11px] font-medium ${
              totalPendingLaporan > 0
                ? "text-rose-700 dark:text-rose-400"
                : "text-zinc-500 dark:text-zinc-400"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                totalPendingLaporan > 0 ? "bg-rose-500" : "bg-zinc-400"
              }`}
            />
            <span>
              {totalPendingLaporan > 0
                ? "Menunggu Verifikasi Admin"
                : "Semua Laporan Selesai"}
            </span>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 flex items-center justify-center shrink-0">
          <ClipboardList className="w-4 h-4" />
        </div>
      </div>

      {/* 4. Ekspor Data Geospasial */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-zinc-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none flex flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 block">
              Ekspor Dataset GIS
            </span>
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5 block">
              Unduh data spasial & tabel
            </span>
          </div>
          <div className="w-8 h-8 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 flex items-center justify-center shrink-0">
            <Download className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleExport("geojson")}
            title="Download GeoJSON untuk QGIS / ArcGIS"
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-800 hover:bg-zinc-800 dark:hover:bg-zinc-700 text-white border border-zinc-900 dark:border-zinc-700 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>GeoJSON</span>
          </button>

          <button
            type="button"
            onClick={() => handleExport("csv")}
            title="Download CSV untuk Excel"
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-[11px] font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>CSV Excel</span>
          </button>
        </div>
      </div>
    </div>
  );
}
