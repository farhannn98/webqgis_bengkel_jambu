"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Search,
  Loader2,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileSearch,
  AlertCircle,
} from "lucide-react";

export interface SavedReportLocal {
  id: string;
  kode_usulan: string | null;
  nama_bengkel: string;
  jenis_laporan: string;
  created_at: string;
}

export interface PublicReportStatus {
  id: string;
  kode_usulan: string | null;
  nama_bengkel: string;
  alamat: string | null;
  jenis_laporan: string;
  status: "pending" | "disetujui" | "ditolak";
  alasan_penolakan: string | null;
  created_at: string;
}

export const MY_REPORTS_STORAGE_KEY = "webgis_my_reports";

export function saveReportToLocal(item: SavedReportLocal) {
  try {
    const raw = localStorage.getItem(MY_REPORTS_STORAGE_KEY);
    const existing: SavedReportLocal[] = raw ? JSON.parse(raw) : [];
    const filtered = existing.filter((r) => r.id !== item.id);
    const updated = [item, ...filtered].slice(0, 20);
    localStorage.setItem(MY_REPORTS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Abaikan jika storage penuh / diblokir
  }
}

interface MyReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenNewProposal?: () => void;
}

export default function MyReportsModal({
  isOpen,
  onClose,
  onOpenNewProposal,
}: MyReportsModalProps) {
  const [reports, setReports] = useState<PublicReportStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [ticketInput, setTicketInput] = useState("");
  const [searchError, setSearchError] = useState("");
  const [searchedReport, setSearchedReport] =
    useState<PublicReportStatus | null>(null);

  const loadLocalReports = useCallback(async () => {
    try {
      setIsLoading(true);
      const raw = localStorage.getItem(MY_REPORTS_STORAGE_KEY);
      const saved: SavedReportLocal[] = raw ? JSON.parse(raw) : [];

      if (saved.length === 0) {
        setReports([]);
        return;
      }

      const ids = saved.map((s) => s.id).join(",");
      const res = await fetch(
        `/api/laporan/status?ids=${encodeURIComponent(ids)}`,
        { cache: "no-store" },
      );

      if (res.ok) {
        const json = await res.json();
        const serverRows: PublicReportStatus[] = json.data || [];
        setReports(serverRows);

        // Sinkronkan localStorage: hapus riwayat lokal yang sudah dihapus oleh admin di database
        try {
          const validIds = new Set(serverRows.map((r) => r.id));
          const syncedLocal = saved.filter((s) => validIds.has(s.id));
          localStorage.setItem(
            MY_REPORTS_STORAGE_KEY,
            JSON.stringify(syncedLocal),
          );
        } catch {
          // Abaikan jika storage tidak dapat ditulis
        }
        return;
      }

      // Fallback ke catatan lokal hanya jika server gagal merespons (error/offline)
      setReports(
        saved.map((s) => ({
          id: s.id,
          kode_usulan: s.kode_usulan,
          nama_bengkel: s.nama_bengkel,
          alamat: null,
          jenis_laporan: s.jenis_laporan,
          status: "pending",
          alasan_penolakan: null,
          created_at: s.created_at,
        })),
      );
    } catch {
      // Abaikan error jaringan sementara
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearchError("");
      setSearchedReport(null);
      loadLocalReports();
    }
  }, [isOpen, loadLocalReports]);

  if (!isOpen) return null;

  const handleSearchTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = ticketInput.trim().toUpperCase();
    setSearchError("");
    setSearchedReport(null);

    if (!code) {
      setSearchError("Masukkan kode usulan (contoh: JMB-4A2K).");
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch(
        `/api/laporan/status?code=${encodeURIComponent(code)}`,
        { cache: "no-store" },
      );
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal mencari kode usulan.");
      }

      const list: PublicReportStatus[] = json.data || [];
      if (list.length === 0) {
        setSearchError(
          `Kode usulan "${code}" tidak ditemukan. Pastikan kode sudah benar.`,
        );
      } else {
        setSearchedReport(list[0]);
      }
    } catch (err: unknown) {
      setSearchError(
        err instanceof Error ? err.message : "Terjadi kesalahan pencarian.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const renderStatusCard = (item: PublicReportStatus) => {
    const isApproved = item.status === "disetujui";
    const isRejected = item.status === "ditolak";

    return (
      <div
        key={item.id}
        className="p-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200/80 dark:border-zinc-800 space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white truncate">
                {item.nama_bengkel}
              </h4>
              {item.kode_usulan && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-zinc-200/70 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  {item.kode_usulan}
                </span>
              )}
            </div>
            {item.alamat && (
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                {item.alamat}
              </p>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold shrink-0 border ${
              isApproved
                ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70"
                : isRejected
                  ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70"
                  : "bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/70"
            }`}
          >
            {isApproved ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Disetujui</span>
              </>
            ) : isRejected ? (
              <>
                <XCircle className="w-3 h-3" />
                <span>Ditolak</span>
              </>
            ) : (
              <>
                <Clock className="w-3 h-3" />
                <span>Menunggu</span>
              </>
            )}
          </span>
        </div>

        {/* Pesan Status Detail */}
        {isApproved && (
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-300">
            Usulan Anda telah disetujui admin dan titik bengkel sudah tayang di
            peta utama.
          </div>
        )}

        {isRejected && (
          <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] text-rose-700 dark:text-rose-300 space-y-0.5">
            <span className="font-semibold block">
              Alasan Penolakan dari Admin:
            </span>
            <span>
              {item.alasan_penolakan ||
                "Data usulan belum memenuhi verifikasi lokasi/kelengkapan."}
            </span>
          </div>
        )}

        {!isApproved && !isRejected && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Usulan sedang dalam antrean peninjauan admin Desa Jambu.
          </p>
        )}

        <div className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
          Dikirim:{" "}
          {new Date(item.created_at).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-[#0c0c0e]">
          <div>
            <h3 className="font-bold text-base text-zinc-950 dark:text-zinc-100 tracking-tight">
              Status Usulan Saya
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Pantau hasil verifikasi usulan bengkel tanpa perlu login
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-zinc-200/70 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Cek Kode Usulan Manual */}
          <form onSubmit={handleSearchTicket} className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              Cek Menggunakan Kode Usulan
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={ticketInput}
                  onChange={(e) => setTicketInput(e.target.value.toUpperCase())}
                  placeholder="Contoh: JMB-4A2K"
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs font-mono uppercase text-zinc-900 dark:text-zinc-100 placeholder:normal-case placeholder:font-sans placeholder:text-zinc-400 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cek
              </button>
            </div>

            {searchError && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{searchError}</span>
              </div>
            )}

            {searchedReport && (
              <div className="pt-1 space-y-1.5">
                <div className="text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                  Hasil Pencarian Kode:
                </div>
                {renderStatusCard(searchedReport)}
              </div>
            )}
          </form>

          {/* Riwayat Perangkat Ini */}
          <div className="space-y-3 pt-3 border-t border-zinc-200/80 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                Riwayat dari Perangkat Ini ({reports.length})
              </span>
              <button
                type="button"
                onClick={loadLocalReports}
                disabled={isLoading}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${isLoading ? "animate-spin" : ""}`}
                />
                <span>Segarkan</span>
              </button>
            </div>

            {isLoading && reports.length === 0 ? (
              <div className="py-10 flex flex-col items-center justify-center text-zinc-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-500" />
                <span className="text-xs">Memuat status usulan...</span>
              </div>
            ) : reports.length === 0 ? (
              <div className="py-10 px-4 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200/80 dark:border-zinc-800 flex flex-col items-center justify-center text-center">
                <FileSearch className="w-6 h-6 text-zinc-400 mb-2" />
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Belum ada usulan dari perangkat ini
                </p>
                <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                  Usulan bengkel baru yang Anda kirim akan otomatis muncul di
                  sini.
                </p>
                {onOpenNewProposal && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewProposal();
                    }}
                    className="mt-3 px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    + Usulkan Bengkel Baru
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {reports.map((item) => renderStatusCard(item))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
