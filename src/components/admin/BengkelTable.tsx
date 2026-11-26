"use client";

import React, { useState, useMemo } from "react";
import { Bengkel } from "@/types/bengkel";
import {
  Search,
  Edit3,
  Trash2,
  ShieldCheck,
  Clock,
  MapPin,
  Plus,
  Phone,
  X,
} from "lucide-react";

interface BengkelTableProps {
  bengkelList: Bengkel[];
  onAddNew: () => void;
  onEdit: (bengkel: Bengkel) => void;
  onDelete: (id: string) => void;
}

type StatusFilter = "all" | "24jam" | "reguler";

export default function BengkelTable({
  bengkelList,
  onAddNew,
  onEdit,
  onDelete,
}: BengkelTableProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const filtered = useMemo(() => {
    return bengkelList.filter((b) => {
      const q = search.toLowerCase().trim();
      const matchText =
        !q ||
        b.nama_bengkel.toLowerCase().includes(q) ||
        b.alamat.toLowerCase().includes(q) ||
        b.kontak.includes(q) ||
        b.layanan.some((l) => l.toLowerCase().includes(q));

      if (!matchText) return false;

      if (statusFilter === "24jam") return b.is_24_jam;
      if (statusFilter === "reguler") return !b.is_24_jam;
      return true;
    });
  }, [bengkelList, search, statusFilter]);

  return (
    <div className="rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-none overflow-hidden">
      {/* Header & Filter Toolbar */}
      <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white tracking-tight">
              Manajemen Data Bengkel
            </h2>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
              {filtered.length}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Daftar titik koordinat spasial bengkel motor di Desa Jambu
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* Filter Segmented Control */}
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-[#0B0F19] border border-slate-200/80 dark:border-slate-800">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "24jam", label: "24 Jam" },
                { id: "reguler", label: "Reguler" },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-2xs"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative flex items-center sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, alamat, layanan..."
              className="w-full pl-8 pr-7 py-2 rounded-lg bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/20 focus:border-[#1B4EF5] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Add Button */}
          <button
            type="button"
            onClick={onAddNew}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-lg bg-[#1B4EF5] hover:bg-[#153ECC] text-white text-xs font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Bengkel</span>
          </button>
        </div>
      </div>

      {/* DESKTOP DENSE DATA TABLE (MD+) */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-[#0B0F19] uppercase tracking-wider text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="px-5 py-3">Bengkel & Lokasi</th>
              <th className="px-4 py-3">Koordinat Spasial</th>
              <th className="px-4 py-3">Jam Operasional</th>
              <th className="px-4 py-3">Layanan</th>
              <th className="px-4 py-3">Kontak WA</th>
              <th className="px-5 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400"
                >
                  Tidak ada data bengkel yang cocok dengan pencarian Anda.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr
                  key={b.id}
                  className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors"
                >
                  {/* Nama & Alamat */}
                  <td className="px-5 py-3.5 max-w-[270px]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {b.nama_bengkel}
                      </span>
                      {b.is_24_jam && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          24 JAM
                        </span>
                      )}
                      {b.status_verifikasi === "terverifikasi" && (
                        <span
                          title="Terverifikasi"
                          className="text-[#1B4EF5] dark:text-blue-400"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                      <span className="truncate">{b.alamat}</span>
                    </div>
                  </td>

                  {/* Koordinat */}
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {b.latitude.toFixed(5)}, {b.longitude.toFixed(5)}
                  </td>

                  {/* Jam Operasional */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate max-w-[175px]">
                        {b.jam_operasional}
                      </span>
                    </div>
                    {b.hari_libur && (
                      <span className="text-[10px] font-medium text-rose-600 dark:text-rose-400 block mt-0.5">
                        Libur: {b.hari_libur}
                      </span>
                    )}
                  </td>

                  {/* Layanan */}
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1 max-w-[210px]">
                      {b.layanan.slice(0, 2).map((l, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-medium text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700"
                        >
                          {l}
                        </span>
                      ))}
                      {b.layanan.length > 2 && (
                        <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 self-center">
                          +{b.layanan.length - 2}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Kontak */}
                  <td className="px-4 py-3.5 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {b.kontak}
                  </td>

                  {/* Aksi */}
                  <td className="px-5 py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(b)}
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                        title="Edit Bengkel"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(b.id)}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/70 transition-colors cursor-pointer"
                        title="Hapus Bengkel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* MOBILE CARD LIST (< MD) */}
      <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            Tidak ada data bengkel yang ditemukan.
          </div>
        ) : (
          filtered.map((b) => (
            <div key={b.id} className="p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="text-xs font-bold text-slate-950 dark:text-white">
                      {b.nama_bengkel}
                    </h3>
                    {b.is_24_jam && (
                      <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        24 JAM
                      </span>
                    )}
                  </div>
                  <p className="flex items-start gap-1 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-slate-400" />
                    <span>{b.alamat}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onEdit(b)}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer"
                    title="Edit Bengkel"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(b.id)}
                    className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 cursor-pointer"
                    title="Hapus Bengkel"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {b.jam_operasional}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <Phone className="w-3 h-3 text-slate-400" />
                  {b.kontak}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex flex-wrap gap-1">
                  {b.layanan.slice(0, 3).map((l, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-700 dark:text-slate-300"
                    >
                      {l}
                    </span>
                  ))}
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
