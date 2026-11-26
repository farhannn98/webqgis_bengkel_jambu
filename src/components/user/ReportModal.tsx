"use client";

import React, { useState, useMemo, useEffect } from "react";
import { JenisLaporan } from "@/types/bengkel";
import { calculateHaversineDistance } from "@/lib/geo-utils";
import {
  X,
  Send,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
} from "lucide-react";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialBengkelId?: string | null;
  initialBengkelName?: string | null;
}

const DESA_JAMBU_CENTER = {
  latitude: -6.526,
  longitude: 110.7108,
};
const MAX_RADIUS_METERS = 3500; // 3.5 km radius wilayah Desa Jambu

export default function ReportModal({
  isOpen,
  onClose,
  initialBengkelId = null,
  initialBengkelName = "",
}: ReportModalProps) {
  const [jenisLaporan, setJenisLaporan] = useState<JenisLaporan>(
    initialBengkelId ? "koreksi_data" : "bengkel_baru",
  );
  const [namaBengkel, setNamaBengkel] = useState(initialBengkelName || "");
  const [alamat, setAlamat] = useState("");
  const [kontak, setKontak] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isGettingGps, setIsGettingGps] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setJenisLaporan(initialBengkelId ? "koreksi_data" : "bengkel_baru");
      setNamaBengkel(initialBengkelName || "");
      setErrorMsg("");
      setSuccessMsg("");
    }
  }, [isOpen, initialBengkelId, initialBengkelName]);

  // Validasi real-time koordinat opsional
  const coordValidation = useMemo(() => {
    const latTrim = latitude.trim();
    const lngTrim = longitude.trim();

    // Boleh dikosongkan keduanya
    if (!latTrim && !lngTrim) {
      return { error: null, warning: null, parsedLat: null, parsedLng: null };
    }

    // Tidak boleh diisi sebelah saja
    if ((latTrim && !lngTrim) || (!latTrim && lngTrim)) {
      return {
        error:
          "Lengkapi kedua kolom Latitude dan Longitude, atau kosongkan keduanya jika tidak tahu.",
        warning: null,
        parsedLat: null,
        parsedLng: null,
      };
    }

    const parsedLat = Number(latTrim);
    const parsedLng = Number(lngTrim);

    if (Number.isNaN(parsedLat) || Number.isNaN(parsedLng)) {
      return {
        error:
          "Format koordinat tidak valid. Gunakan angka desimal (contoh: -6.5260 dan 110.7108).",
        warning: null,
        parsedLat: null,
        parsedLng: null,
      };
    }

    if (parsedLat < -90 || parsedLat > 90) {
      return {
        error:
          "Latitude tidak valid (harus berada di rentang -90 hingga 90, contoh wilayah Jepara: -6.5260).",
        warning: null,
        parsedLat: null,
        parsedLng: null,
      };
    }

    if (parsedLng < -180 || parsedLng > 180) {
      return {
        error:
          "Longitude tidak valid (harus berada di rentang -180 hingga 180, contoh wilayah Jepara: 110.7108).",
        warning: null,
        parsedLat: null,
        parsedLng: null,
      };
    }

    // Cek jarak dari pusat Desa Jambu
    const distMeters = calculateHaversineDistance(
      parsedLat,
      parsedLng,
      DESA_JAMBU_CENTER.latitude,
      DESA_JAMBU_CENTER.longitude,
    );

    const warning =
      distMeters > MAX_RADIUS_METERS
        ? `Koordinat ini berjarak ${(distMeters / 1000).toFixed(1)} km dari pusat Desa Jambu (di luar wilayah Desa Jambu, Mlonggo). Pastikan titik GPS sudah benar atau kosongkan saja.`
        : null;

    return { error: null, warning, parsedLat, parsedLng };
  }, [latitude, longitude]);

  if (!isOpen) return null;

  const resetForm = () => {
    setAlamat("");
    setKontak("");
    setKeterangan("");
    setNamaPelapor("");
    setLatitude("");
    setLongitude("");
    if (!initialBengkelName) {
      setNamaBengkel("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (coordValidation.error) {
      setErrorMsg(coordValidation.error);
      return;
    }

    if (!namaBengkel.trim() || !keterangan.trim()) {
      setErrorMsg("Nama bengkel dan keterangan wajib diisi.");
      return;
    }

    try {
      setIsLoading(true);
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bengkel_id: initialBengkelId,
          jenis_laporan: jenisLaporan,
          nama_bengkel: namaBengkel.trim(),
          alamat: alamat.trim() || null,
          kontak: kontak.trim() || null,
          keterangan: keterangan.trim(),
          nama_pelapor: namaPelapor.trim() || null,
          latitude: coordValidation.parsedLat,
          longitude: coordValidation.parsedLng,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim laporan");
      }

      setSuccessMsg(
        "Terima kasih! Usulan Anda telah diterima dan akan diverifikasi admin terlebih dahulu.",
      );
      resetForm();

      setTimeout(() => {
        onClose();
        setSuccessMsg("");
      }, 2200);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan sistem.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGetMyLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg("Perangkat Anda tidak mendukung geolokasi GPS.");
      return;
    }

    setIsGettingGps(true);
    setErrorMsg("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setIsGettingGps(false);
      },
      () => {
        setErrorMsg(
          "Gagal mengambil koordinat GPS. Pastikan izin lokasi di browser aktif.",
        );
        setIsGettingGps(false);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-white/20 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-200/50 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
              Partisipasi Warga Desa Jambu
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Usulkan bengkel baru atau laporkan pembaruan informasi
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-4 max-h-[75vh] overflow-y-auto"
        >
          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Jenis Laporan Toggle */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Kategori Usulan
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "bengkel_baru", label: "Bengkel Baru" },
                { id: "koreksi_data", label: "Koreksi Data" },
                { id: "tutup_permanen", label: "Tutup Permanen" },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setJenisLaporan(opt.id as JenisLaporan)}
                  className={`py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    jenisLaporan === opt.id
                      ? "bg-cyan-500 text-white shadow-md shadow-cyan-500/20"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Nama Bengkel */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nama Bengkel <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={namaBengkel}
              onChange={(e) => setNamaBengkel(e.target.value)}
              placeholder="Contoh: Bengkel Mas Joko"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Alamat */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Alamat / Patokan Lokasi
            </label>
            <input
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Misal: Dekat Balai Desa Jambu RW 02"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Koordinat Opsional dengan Validasi Real-time */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Koordinat Lokasi (Opsional)
              </label>
              <button
                type="button"
                onClick={handleGetMyLocation}
                disabled={isGettingGps}
                className="flex items-center gap-1 text-[11px] text-cyan-500 hover:underline disabled:opacity-50 cursor-pointer"
              >
                {isGettingGps ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <MapPin className="w-3 h-3" />
                )}
                <span>
                  {isGettingGps ? "Mengambil GPS..." : "Gunakan GPS Saya"}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="Latitude (mis: -6.5260)"
                className={`w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none ${
                  coordValidation.error
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-slate-200 dark:border-slate-700 focus:border-cyan-500"
                }`}
              />
              <input
                type="text"
                inputMode="decimal"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="Longitude (mis: 110.7108)"
                className={`w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border text-xs font-mono text-slate-800 dark:text-slate-100 focus:outline-none ${
                  coordValidation.error
                    ? "border-rose-500 focus:border-rose-500"
                    : "border-slate-200 dark:border-slate-700 focus:border-cyan-500"
                }`}
              />
            </div>

            {coordValidation.error && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px]">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{coordValidation.error}</span>
              </div>
            )}

            {coordValidation.warning && !coordValidation.error && (
              <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                <span>{coordValidation.warning}</span>
              </div>
            )}
          </div>

          {/* Kontak & Nama Pelapor */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                No. WhatsApp Bengkel
              </label>
              <input
                type="text"
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="081234567xxx"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nama Anda (Pelapor)
              </label>
              <input
                type="text"
                value={namaPelapor}
                onChange={(e) => setNamaPelapor(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {/* Keterangan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Catatan / Keterangan Tambahan{" "}
              <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Jelaskan detail usulan atau perubahan informasi bengkel..."
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Submit Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || Boolean(coordValidation.error)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-600 text-white font-semibold text-xs shadow-lg shadow-cyan-500/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengirim Laporan...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Kirim Laporan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
