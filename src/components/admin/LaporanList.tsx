"use client";

import React, { useState, useMemo } from "react";
import { Bengkel, LaporanBengkel } from "@/types/bengkel";
import {
  Check,
  X,
  MapPin,
  Phone,
  User,
  Loader2,
  Inbox,
  Search,
  RotateCcw,
  Trash2,
  MapPinned,
  Wrench,
  AlertTriangle,
  Clock,
  Camera,
} from "lucide-react";

interface LaporanListProps {
  laporanList: LaporanBengkel[];
  bengkelList: Bengkel[];
  onRefresh: () => void;
  onApproveNewBengkel: (laporan: LaporanBengkel) => void;
  onEditRelatedBengkel: (bengkel: Bengkel, laporan?: LaporanBengkel) => void;
}

type LaporanFilter = "all" | "pending" | "disetujui" | "ditolak";

const QUICK_REJECTION_REASONS = [
  "Bengkel sudah terdaftar di peta",
  "Titik koordinat atau alamat tidak valid",
  "Foto atau data kurang jelas",
  "Di luar wilayah Desa Jambu",
];

export default function LaporanList({
  laporanList,
  bengkelList,
  onRefresh,
  onApproveNewBengkel,
  onEditRelatedBengkel,
}: LaporanListProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LaporanFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const pendingCount = useMemo(
    () => laporanList.filter((l) => l.status === "pending").length,
    [laporanList],
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return laporanList.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.nama_bengkel.toLowerCase().includes(q) ||
        item.keterangan.toLowerCase().includes(q) ||
        (item.alamat && item.alamat.toLowerCase().includes(q)) ||
        (item.nama_pelapor && item.nama_pelapor.toLowerCase().includes(q))
      );
    });
  }, [laporanList, statusFilter, searchQuery]);

  const handleUpdateStatus = async (
    id: string,
    nextStatus: "pending" | "disetujui" | "ditolak",
    alasanPenolakan?: string,
  ) => {
    try {
      setLoadingId(id);
      const res = await fetch(`/api/laporan/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: nextStatus,
          alasan_penolakan: alasanPenolakan,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Gagal memperbarui status");
      }

      if (rejectingId === id) {
        setRejectingId(null);
        setRejectionReason("");
      }
      onRefresh();
    } catch (err) {
      alert(
        "Gagal memperbarui status laporan: " +
          (err instanceof Error ? err.message : "Error"),
      );
    } finally {
      setLoadingId(null);
    }
  };

  const handleDeleteLaporan = async (id: string, namaBengkel: string) => {
    if (
      !confirm(
        `Hapus permanen riwayat laporan untuk "${namaBengkel}"? Tindakan ini tidak dapat dibatalkan.`,
      )
    ) {
      return;
    }

    try {
      setLoadingId(id);
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase
        .from("laporan_bengkel")
        .delete()
        .eq("id", id);

      if (error) {
        throw new Error(error.message);
      }

      onRefresh();
    } catch (err) {
      alert(
        "Gagal menghapus laporan: " +
          (err instanceof Error ? err.message : "Error"),
      );
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200/80 dark:border-zinc-800/90 shadow-[0_1px_2px_rgba(0,0,0,0.03)] dark:shadow-none overflow-hidden">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 border-b border-zinc-200/80 dark:border-zinc-800/80 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white tracking-tight">
                Daftar Usulan & Laporan Warga
              </h2>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold border ${
                  pendingCount > 0
                    ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70"
                    : "bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {pendingCount} MENUNGGU VERIFIKASI
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Kalibrasi titik koordinat usulan bengkel baru atau tindak lanjuti
              laporan pembaruan data warga
            </p>
          </div>

          {/* Search & Status Filter Tabs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari bengkel / pelapor..."
                className="w-full sm:w-52 pl-8 pr-3 py-1.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-zinc-900 dark:focus:border-zinc-500"
              />
            </div>

            <div className="inline-flex p-1 rounded-xl bg-zinc-100 dark:bg-[#09090b] border border-zinc-200/80 dark:border-zinc-800 overflow-x-auto max-w-full">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "pending", label: "Menunggu" },
                  { id: "disetujui", label: "Disetujui" },
                  { id: "ditolak", label: "Ditolak" },
                ] as { id: LaporanFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-white dark:bg-zinc-800 text-zinc-950 dark:text-white shadow-2xs"
                      : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* List Content */}
      <div className="divide-y divide-zinc-200/70 dark:divide-zinc-800/70">
        {filteredList.length === 0 ? (
          <div className="py-12 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400 dark:text-zinc-500 mb-2.5">
              <Inbox className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Tidak ada laporan pada filter ini
            </p>
            <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
              Usulan bengkel baru atau koreksi dari pengguna peta akan muncul di
              sini.
            </p>
          </div>
        ) : (
          filteredList.map((item) => {
            const hasCoords =
              typeof item.latitude === "number" &&
              typeof item.longitude === "number" &&
              !Number.isNaN(item.latitude) &&
              !Number.isNaN(item.longitude);

            const relatedBengkel = item.bengkel_id
              ? bengkelList.find((b) => b.id === item.bengkel_id) || null
              : null;

            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 hover:bg-zinc-50 dark:hover:bg-[#16161a] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-zinc-950 dark:text-white">
                      {item.nama_bengkel}
                    </span>

                    {item.kode_usulan && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800">
                        {item.kode_usulan}
                      </span>
                    )}

                    {/* Jenis Laporan Badge */}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                        item.jenis_laporan === "bengkel_baru"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                          : item.jenis_laporan === "koreksi_data"
                            ? "bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800/70"
                            : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                      }`}
                    >
                      {item.jenis_laporan.replace("_", " ")}
                    </span>

                    {/* Status Badge */}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold uppercase border ${
                        item.status === "pending"
                          ? "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70"
                          : item.status === "disetujui"
                            ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                            : "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                      }`}
                    >
                      {item.status}
                    </span>

                    {/* Indikator Koordinat */}
                    {item.jenis_laporan === "bengkel_baru" &&
                      (hasCoords ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800">
                          <MapPinned className="w-2.5 h-2.5 text-emerald-500" />
                          {item.latitude!.toFixed(5)},{" "}
                          {item.longitude!.toFixed(5)}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/70">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          Tanpa Koordinat Awal
                        </span>
                      ))}
                  </div>

                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {item.keterangan}
                  </p>

                  {item.status === "ditolak" && item.alasan_penolakan && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 text-[11px] text-rose-700 dark:text-rose-300">
                      <span className="font-semibold">Alasan Penolakan: </span>
                      <span>{item.alasan_penolakan}</span>
                    </div>
                  )}

                  {rejectingId === item.id && (
                    <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-rose-200 dark:border-rose-900/70 space-y-2.5 mt-2">
                      <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                        Tulis alasan penolakan (akan dilihat pengusul di Status Usulan):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_REJECTION_REASONS.map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() => setRejectionReason(reason)}
                            className={`px-2 py-1 rounded-md text-[10px] font-medium border transition-colors cursor-pointer ${
                              rejectionReason === reason
                                ? "bg-rose-600 text-white border-rose-600"
                                : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            }`}
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Atau ketik alasan penolakan khusus..."
                          className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-rose-500"
                        />
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectionReason("");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-medium cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={loadingId === item.id || !rejectionReason.trim()}
                            onClick={() =>
                              handleUpdateStatus(
                                item.id,
                                "ditolak",
                                rejectionReason.trim(),
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                          >
                            {loadingId === item.id ? "Menolak..." : "Konfirmasi Tolak"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Jam Buka, Layanan & Foto Usulan Warga */}
                  {(item.is_24_jam ||
                    item.jam_operasional ||
                    (item.layanan && item.layanan.length > 0) ||
                    item.foto_url) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1.5">
                      {item.foto_url && (
                        <a
                          href={item.foto_url}
                          target="_blank"
                          rel="noreferrer"
                          className="group relative w-16 h-12 rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-800 shrink-0 bg-zinc-100 dark:bg-zinc-900"
                          title="Klik untuk melihat foto usulan"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.foto_url}
                            alt={`Foto ${item.nama_bengkel}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <span className="absolute bottom-0.5 right-0.5 p-0.5 rounded bg-black/60 text-white">
                            <Camera className="w-2.5 h-2.5" />
                          </span>
                        </a>
                      )}

                      <div className="space-y-1 min-w-0">
                        {(item.is_24_jam || item.jam_operasional) && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                            <Clock className="w-3 h-3 text-emerald-500 shrink-0" />
                            <span>
                              {item.is_24_jam
                                ? "Buka 24 Jam (Siaga Darurat)"
                                : item.jam_operasional}
                            </span>
                          </div>
                        )}

                        {item.layanan && item.layanan.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {item.layanan.map((lay, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 text-[10px] font-medium text-zinc-700 dark:text-zinc-300"
                              >
                                {lay}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400 pt-1">
                    {item.alamat && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>{item.alamat}</span>
                      </span>
                    )}
                    {item.kontak && (
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>{item.kontak}</span>
                      </span>
                    )}
                    {item.nama_pelapor && (
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3 text-zinc-400 shrink-0" />
                        <span>Pelapor: {item.nama_pelapor}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.status === "pending" ? (
                    <>
                      {item.jenis_laporan === "bengkel_baru" ? (
                        <button
                          type="button"
                          onClick={() => onApproveNewBengkel(item)}
                          disabled={loadingId === item.id}
                          className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          <MapPinned className="w-3.5 h-3.5" />
                          <span>Tinjau & Kalibrasi ke Peta</span>
                        </button>
                      ) : (
                        <>
                          {relatedBengkel && (
                            <button
                              type="button"
                              onClick={() =>
                                onEditRelatedBengkel(relatedBengkel, item)
                              }
                              disabled={loadingId === item.id}
                              className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <Wrench className="w-3.5 h-3.5 text-emerald-500" />
                              <span>Tinjau & Terapkan Koreksi</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateStatus(item.id, "disetujui")
                            }
                            disabled={loadingId === item.id}
                            className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {loadingId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            <span>Tandai Selesai</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setRejectingId(item.id);
                          setRejectionReason(QUICK_REJECTION_REASONS[0]);
                        }}
                        disabled={loadingId === item.id}
                        className="inline-flex items-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/70 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Tolak</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(item.id, "pending")}
                        disabled={loadingId === item.id}
                        title="Kembalikan status menjadi Menunggu Verifikasi"
                        className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {loadingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="w-3.5 h-3.5" />
                        )}
                        <span>Reset</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteLaporan(item.id, item.nama_bengkel)
                        }
                        disabled={loadingId === item.id}
                        title="Hapus Riwayat Laporan"
                        className="inline-flex items-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/70 text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
