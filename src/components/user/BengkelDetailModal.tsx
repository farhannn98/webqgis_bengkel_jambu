"use client";

import React from "react";
import { BengkelWithDistance } from "@/types/bengkel";
import { estimateDriveTime } from "@/lib/geo-utils";
import {
  X,
  MapPin,
  Navigation,
  MessageCircle,
  Building2,
  CheckCircle2,
  AlertCircle,
  Wrench,
  ShieldCheck,
  Loader2,
} from "lucide-react";

interface BengkelDetailModalProps {
  bengkel: BengkelWithDistance | null;
  onClose: () => void;
  onRequestRoute: (bengkel: BengkelWithDistance) => void;
  isRouting?: boolean;
}

export default function BengkelDetailModal({
  bengkel,
  onClose,
  onRequestRoute,
  isRouting = false,
}: BengkelDetailModalProps) {
  if (!bengkel) return null;

  const status = bengkel.statusRealtime || "tutup";
  const is24Jam = status === "buka_24_jam";
  const isOpen = status === "buka";

  // Format link WhatsApp darurat
  const cleanPhone = bengkel.kontak.replace(/[^0-9]/g, "");
  const formattedPhone = cleanPhone.startsWith("0")
    ? "62" + cleanPhone.slice(1)
    : cleanPhone;

  const defaultWaText = encodeURIComponent(
    `Halo ${bengkel.nama_bengkel}, saya menemukan kontak Anda melalui Web GIS Bengkel Desa Jambu. Apakah bengkel sedang buka dan bisa melayani perbaikan motor?`,
  );
  const waUrl = `https://wa.me/${formattedPhone}?text=${defaultWaText}`;

  const driveTime = bengkel.distance
    ? estimateDriveTime(bengkel.distance)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-20 p-2 rounded-full bg-white/90 dark:bg-black/60 hover:bg-white dark:hover:bg-black/80 text-slate-700 dark:text-white/80 hover:text-slate-950 dark:hover:text-white border border-slate-200/80 dark:border-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Foto Header / Fallback Elegance */}
        <div className="relative w-full h-44 bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden border-b border-slate-200 dark:border-slate-800">
          {bengkel.foto_url ? (
            <img
              src={bengkel.foto_url}
              alt={bengkel.nama_bengkel}
              className="w-full h-full object-cover relative z-10"
              onError={(e) => {
                (e.target as HTMLElement).style.display = "none";
              }}
            />
          ) : null}

          {/* Fallback Overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none p-4 text-center bg-slate-100 dark:bg-slate-900">
            <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mb-2 shadow-xs">
              <Wrench className="w-6 h-6 text-slate-500 dark:text-slate-400" />
            </div>
            <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 font-semibold">
              BENGKEL SEPEDA MOTOR DESA JAMBU
            </span>
          </div>

          {/* Badges Over Image */}
          <div className="absolute bottom-3 left-4 z-20 flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wide uppercase shadow-sm ${
                is24Jam
                  ? "bg-amber-500 text-slate-950"
                  : isOpen
                    ? "bg-emerald-600 text-white"
                    : "bg-rose-600 text-white"
              }`}
            >
              {bengkel.statusLabel ||
                (is24Jam ? "Buka 24 Jam" : isOpen ? "Buka" : "Tutup")}
            </span>

            {bengkel.status_verifikasi === "terverifikasi" && (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-semibold bg-white/95 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-xs">
                <ShieldCheck className="w-3 h-3 text-[#1B4EF5] dark:text-cyan-400" />
                Terverifikasi
              </span>
            )}
          </div>
        </div>

        {/* Detail Content */}
        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              {bengkel.nama_bengkel}
            </h2>
            <p className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0 mt-0.5" />
              <span>{bengkel.alamat}</span>
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Jarak
              </span>
              <span className="text-xs font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                {bengkel.distanceFormatted || "N/A"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Estimasi Motor
              </span>
              <span className="text-xs font-mono font-bold text-slate-900 dark:text-white mt-0.5">
                {driveTime || "~"}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                Operasional
              </span>
              <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                {bengkel.jam_operasional}
              </span>
            </div>
          </div>

          {/* Penggunaan Lahan & Hari Libur */}
          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
              <span>
                Tata Ruang:{" "}
                <strong className="text-slate-900 dark:text-slate-200 font-medium">
                  {bengkel.penggunaan_lahan}
                </strong>
              </span>
            </div>
            {bengkel.hari_libur && (
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Libur pada hari: {bengkel.hari_libur}</span>
              </div>
            )}
          </div>

          {/* Layanan Bengkel */}
          <div>
            <h4 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Layanan Tersedia
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {bengkel.layanan.map((layanan, i) => (
                <span
                  key={i}
                  className="flex items-center gap-1 text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80"
                >
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  {layanan}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-slate-50 dark:bg-slate-950/80 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isRouting}
            onClick={() => onRequestRoute(bengkel)}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#1B4EF5] hover:bg-[#153ECC] disabled:opacity-60 text-white font-semibold text-xs transition-colors cursor-pointer"
          >
            {isRouting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Navigation className="w-3.5 h-3.5" />
            )}
            <span>
              {isRouting ? "Menghitung..." : "Tampilkan Rute di Peta"}
            </span>
          </button>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp Montir</span>
          </a>
        </div>
      </div>
    </div>
  );
}
