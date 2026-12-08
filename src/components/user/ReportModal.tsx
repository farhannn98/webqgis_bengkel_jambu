"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { calculateHaversineDistance } from "@/lib/geo-utils";
import { createClient } from "@/lib/supabase/client";
import {
  AVAILABLE_LAYANAN,
  STORAGE_BUCKET,
  blobToDataUrl,
  compressImageFile,
} from "@/lib/image-utils";
import { saveReportToLocal } from "./MyReportsModal";
import {
  X,
  Send,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  MapPin,
  Upload,
  Camera,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  FileSearch,
} from "lucide-react";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenMyReports?: () => void;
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
  onOpenMyReports,
  initialBengkelId = null,
  initialBengkelName = "",
}: ReportModalProps) {
  const [namaBengkel, setNamaBengkel] = useState(initialBengkelName || "");
  const [alamat, setAlamat] = useState("");
  const [kontak, setKontak] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [namaPelapor, setNamaPelapor] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");

  // Field Jam Buka, Layanan & Foto (sinkron dengan form Admin)
  const [is24Jam, setIs24Jam] = useState(false);
  const [jamBuka, setJamBuka] = useState("08:00");
  const [jamTutup, setJamTutup] = useState("17:00");
  const [hariLibur, setHariLibur] = useState("");
  const [layanan, setLayanan] = useState<string[]>(["Servis Rutin"]);
  const [fotoUrl, setFotoUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isGettingGps, setIsGettingGps] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submittedTicket, setSubmittedTicket] = useState<{
    kode_usulan: string;
    nama_bengkel: string;
  } | null>(null);
  const [copiedTicket, setCopiedTicket] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setNamaBengkel(initialBengkelName || "");
      setErrorMsg("");
      setSubmittedTicket(null);
      setCopiedTicket(false);
    }
  }, [isOpen, initialBengkelName]);

  // Validasi real-time koordinat opsional
  const coordValidation = useMemo(() => {
    const latTrim = latitude.trim();
    const lngTrim = longitude.trim();

    if (!latTrim && !lngTrim) {
      return { error: null, warning: null, parsedLat: null, parsedLng: null };
    }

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
    setIs24Jam(false);
    setJamBuka("08:00");
    setJamTutup("17:00");
    setHariLibur("");
    setLayanan(["Servis Rutin"]);
    setFotoUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (!initialBengkelName) {
      setNamaBengkel("");
    }
  };

  const handleLayananToggle = (item: string) => {
    if (layanan.includes(item)) {
      setLayanan(layanan.filter((l) => l !== item));
      if (item === "Buka 24 Jam") {
        setIs24Jam(false);
      }
    } else {
      setLayanan([...layanan, item]);
      if (item === "Buka 24 Jam") {
        setIs24Jam(true);
      }
    }
  };

  const handleToggle24Jam = (checked: boolean) => {
    setIs24Jam(checked);
    if (checked && !layanan.includes("Buka 24 Jam")) {
      setLayanan([...layanan, "Buka 24 Jam"]);
    } else if (!checked && layanan.includes("Buka 24 Jam")) {
      setLayanan(layanan.filter((l) => l !== "Buka 24 Jam"));
    }
  };

  const processPhotoFile = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg(
        "File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).",
      );
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      setErrorMsg("Ukuran foto maksimal 8 MB.");
      return;
    }

    try {
      setIsUploading(true);
      setErrorMsg("");

      const compressedBlob = await compressImageFile(file, 1000, 0.78);
      const fileName = `usulan-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.webp`;
      const filePath = `photos/${fileName}`;

      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, compressedBlob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (!uploadError) {
        const {
          data: { publicUrl },
        } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
        setFotoUrl(publicUrl);
        return;
      }

      const compactBlob = await compressImageFile(file, 720, 0.62);
      const dataUrl = await blobToDataUrl(compactBlob);
      setFotoUrl(dataUrl);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal memproses foto: ${err.message}`
          : "Terjadi kesalahan saat memproses foto.",
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processPhotoFile(file);
    }
  };

  const handleDropFile = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processPhotoFile(file);
    }
  };

  const handleRemovePhoto = () => {
    setFotoUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (coordValidation.error) {
      setErrorMsg(coordValidation.error);
      return;
    }

    if (!namaBengkel.trim()) {
      setErrorMsg("Nama bengkel wajib diisi.");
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
          jenis_laporan: "bengkel_baru",
          nama_bengkel: namaBengkel.trim(),
          alamat: alamat.trim() || null,
          kontak: kontak.trim() || null,
          keterangan: keterangan.trim(),
          nama_pelapor: namaPelapor.trim() || null,
          latitude: coordValidation.parsedLat,
          longitude: coordValidation.parsedLng,
          is_24_jam: is24Jam,
          jam_buka: is24Jam ? null : jamBuka,
          jam_tutup: is24Jam ? null : jamTutup,
          hari_libur: is24Jam ? "" : hariLibur.trim(),
          layanan,
          foto_url: fotoUrl || null,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal mengirim usulan");
      }

      const created = json.data;
      const ticketCode =
        created?.kode_usulan ||
        `JMB-${String(created?.id || "").slice(0, 4).toUpperCase()}`;

      if (created?.id) {
        saveReportToLocal({
          id: created.id,
          kode_usulan: ticketCode,
          nama_bengkel: created.nama_bengkel || namaBengkel.trim(),
          jenis_laporan: created.jenis_laporan || "bengkel_baru",
          created_at: created.created_at || new Date().toISOString(),
        });
      }

      setSubmittedTicket({
        kode_usulan: ticketCode,
        nama_bengkel: namaBengkel.trim(),
      });
      resetForm();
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

  const handleCopyTicket = () => {
    if (!submittedTicket) return;
    navigator.clipboard.writeText(submittedTicket.kode_usulan);
    setCopiedTicket(true);
    setTimeout(() => setCopiedTicket(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/70 dark:bg-[#0c0c0e]">
          <div>
            <h3 className="font-bold text-base text-zinc-950 dark:text-zinc-100 tracking-tight">
              Usulkan Bengkel Baru
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Bantu lengkapi peta bengkel sepeda motor di Desa Jambu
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

        {/* Success Confirmation View */}
        {submittedTicket ? (
          <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h4 className="text-base font-bold text-zinc-950 dark:text-white">
                Usulan Berhasil Dikirim!
              </h4>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm">
                Usulan untuk{" "}
                <strong className="text-zinc-800 dark:text-zinc-200">
                  {submittedTicket.nama_bengkel}
                </strong>{" "}
                sedang menunggu verifikasi admin Desa Jambu.
              </p>
            </div>

            <div className="w-full max-w-xs p-3.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 space-y-2">
              <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 block">
                Kode Pelacakan Status Usulan Anda:
              </span>
              <div className="flex items-center justify-center gap-2">
                <span className="text-lg font-mono font-bold tracking-wider text-zinc-950 dark:text-white">
                  {submittedTicket.kode_usulan}
                </span>
                <button
                  type="button"
                  onClick={handleCopyTicket}
                  className="p-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  title="Salin Kode Usulan"
                >
                  {copiedTicket ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
              <p className="text-[10px] text-zinc-400 dark:text-zinc-500">
                Riwayat juga tersimpan otomatis di menu{" "}
                <strong>Status Usulan</strong> pada perangkat ini.
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2 w-full max-w-xs">
              {onOpenMyReports && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenMyReports();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <FileSearch className="w-3.5 h-3.5" />
                  <span>Lihat Status</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        ) : (
          /* Form Body */
          <form
            onSubmit={handleSubmit}
            className="p-5 sm:p-6 space-y-4 overflow-y-auto"
          >
            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Nama Bengkel & Kontak */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Nama Bengkel <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={namaBengkel}
                  onChange={(e) => setNamaBengkel(e.target.value)}
                  placeholder="Contoh: Bengkel Mas Joko"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  No. WhatsApp Bengkel
                </label>
                <input
                  type="text"
                  value={kontak}
                  onChange={(e) => setKontak(e.target.value)}
                  placeholder="081234567xxx"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Alamat */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Alamat / Patokan Lokasi
              </label>
              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                placeholder="Misal: Dekat Balai Desa Jambu RW 02"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Koordinat Opsional dengan Validasi Real-time */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Koordinat Lokasi (Opsional)
                </label>
                <button
                  type="button"
                  onClick={handleGetMyLocation}
                  disabled={isGettingGps}
                  className="flex items-center gap-1 text-[11px] font-medium text-cyan-600 dark:text-cyan-400 hover:underline disabled:opacity-50 cursor-pointer"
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
                  className={`w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#09090b] border text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none ${
                    coordValidation.error
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-zinc-200 dark:border-zinc-800 focus:border-cyan-500"
                  }`}
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="Longitude (mis: 110.7108)"
                  className={`w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-[#09090b] border text-xs font-mono text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none ${
                    coordValidation.error
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-zinc-200 dark:border-zinc-800 focus:border-cyan-500"
                  }`}
                />
              </div>

              {coordValidation.error && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{coordValidation.error}</span>
                </div>
              )}

              {coordValidation.warning && !coordValidation.error && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-500" />
                  <span>{coordValidation.warning}</span>
                </div>
              )}
            </div>

            {/* Status 24 Jam & Jam Operasional */}
            <div className="p-4 rounded-xl bg-zinc-50/80 dark:bg-[#09090b] border border-zinc-200/90 dark:border-zinc-800 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    Status Siaga Darurat 24 Jam
                  </span>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Aktifkan jika bengkel melayani darurat 24 jam non-stop
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={is24Jam}
                  onChange={(e) => handleToggle24Jam(e.target.checked)}
                  className="w-4 h-4 rounded accent-cyan-500 cursor-pointer"
                />
              </div>

              {!is24Jam && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-zinc-200/80 dark:border-zinc-800">
                  <div>
                    <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Jam Buka
                    </span>
                    <input
                      type="time"
                      value={jamBuka}
                      onChange={(e) => setJamBuka(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Jam Tutup
                    </span>
                    <input
                      type="time"
                      value={jamTutup}
                      onChange={(e) => setJamTutup(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div>
                    <span className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                      Hari Libur
                    </span>
                    <input
                      type="text"
                      value={hariLibur}
                      onChange={(e) => setHariLibur(e.target.value)}
                      placeholder="Contoh: Minggu"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Layanan Checklist */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
                Layanan yang Disediakan
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_LAYANAN.map((lay) => {
                  const isSelected = layanan.includes(lay);
                  return (
                    <button
                      type="button"
                      key={lay}
                      onClick={() => handleLayananToggle(lay)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-cyan-500 text-white border-cyan-500 font-semibold"
                          : "bg-zinc-50 dark:bg-[#09090b] text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      }`}
                    >
                      {lay}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Foto Utama Bengkel */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Foto Utama Bengkel (1 Foto Tampak Depan)
                </label>
                <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                  JPG, PNG, WebP • Otomatis dikompresi
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInputChange}
                disabled={isUploading}
                className="hidden"
              />

              {fotoUrl ? (
                <div className="rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#09090b]">
                  <div className="relative h-40 sm:h-44 w-full bg-zinc-200/70 dark:bg-zinc-900 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={fotoUrl}
                      alt={namaBengkel || "Pratinjau Foto Bengkel"}
                      className="w-full h-full object-cover"
                    />

                    {isUploading && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white text-xs font-medium">
                        <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
                        <span>Mengoptimalkan foto...</span>
                      </div>
                    )}
                  </div>

                  <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-[#111114] border-t border-zinc-200 dark:border-zinc-800">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Foto siap dilampirkan</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200/80 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${isUploading ? "animate-spin" : ""}`}
                        />
                        <span>Ganti</span>
                      </button>

                      <button
                        type="button"
                        disabled={isUploading}
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/70 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Hapus</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => !isUploading && fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDropFile}
                  className={`rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                    isDraggingFile
                      ? "border-cyan-500 bg-cyan-500/5"
                      : "border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-[#09090b] hover:border-cyan-500/70 hover:bg-zinc-100/70 dark:hover:bg-zinc-900/70"
                  }`}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-6 h-6 animate-spin text-cyan-500 mb-2" />
                      <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        Mengompresi & mengunggah foto...
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-2">
                        <Camera className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        Klik untuk pilih foto atau seret gambar ke area ini
                      </p>
                      <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">
                        Foto horizontal tampak depan bengkel (maks. 8 MB)
                      </p>
                      <span className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 shadow-2xs">
                        <Upload className="w-3.5 h-3.5 text-cyan-500" />
                        <span>Pilih Foto</span>
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Nama Pelapor & Catatan Opsional */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Nama Anda (Pelapor)
              </label>
              <input
                type="text"
                value={namaPelapor}
                onChange={(e) => setNamaPelapor(e.target.value)}
                placeholder="Opsional"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Catatan / Keterangan Tambahan{" "}
                <span className="text-zinc-400 font-normal">(Opsional)</span>
              </label>
              <textarea
                rows={2}
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Catatan tambahan jika ada (misal patokan gang, dsb)..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading || isUploading || Boolean(coordValidation.error)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-semibold text-xs shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengirim Usulan...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Usulan Bengkel</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
