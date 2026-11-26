"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Bengkel, LaporanBengkel } from "@/types/bengkel";
import PinPickerMap from "./PinPickerMap";
import { createClient } from "@/lib/supabase/client";
import { calculateHaversineDistance } from "@/lib/geo-utils";
import {
  X,
  Upload,
  Loader2,
  Save,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Navigation,
  ClipboardPaste,
  MapPin,
  RefreshCw,
  Trash2,
  Camera,
  MessageSquareText,
} from "lucide-react";

interface BengkelFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  bengkel: Bengkel | null;
  draftFromLaporan?: LaporanBengkel | null;
  onSuccess: () => void;
}

const AVAILABLE_LAYANAN = [
  "Servis Rutin",
  "Ganti Oli",
  "Tambal Ban",
  "Tune Up",
  "Sparepart",
  "Perbaikan Rem",
  "Servis Darurat",
  "Kelistrikan Motor",
  "Buka 24 Jam",
];

const DESA_JAMBU_CENTER = {
  latitude: -6.526,
  longitude: 110.7108,
};
const MAX_RADIUS_METERS = 3500;
const STORAGE_BUCKET = "bengkel-photos";

function extractStoragePath(publicUrl: string): string | null {
  if (!publicUrl) return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

async function compressImageFile(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxWidth = 1200;
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            resolve(file);
          }
        },
        "image/webp",
        0.82,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal memproses file gambar."));
    };

    img.src = objectUrl;
  });
}

export default function BengkelFormModal({
  isOpen,
  onClose,
  bengkel,
  draftFromLaporan = null,
  onSuccess,
}: BengkelFormModalProps) {
  const [namaBengkel, setNamaBengkel] = useState("");
  const [latitude, setLatitude] = useState(-6.526);
  const [longitude, setLongitude] = useState(110.7108);
  const [coordPasteInput, setCoordPasteInput] = useState("");
  const [alamat, setAlamat] = useState("");
  const [jamOperasional, setJamOperasional] = useState("08:00 - 17:00 WIB");
  const [jamBuka, setJamBuka] = useState("08:00");
  const [jamTutup, setJamTutup] = useState("17:00");
  const [hariLibur, setHariLibur] = useState("");
  const [is24Jam, setIs24Jam] = useState(false);
  const [penggunaanLahan, setPenggunaanLahan] = useState("Jasa / Komersial");
  const [layanan, setLayanan] = useState<string[]>(["Servis Rutin"]);
  const [kontak, setKontak] = useState("");

  // State Foto & Tracking Storage
  const [fotoUrl, setFotoUrl] = useState("");
  const [initialFotoUrl, setInitialFotoUrl] = useState("");
  const [uploadedSessionUrls, setUploadedSessionUrls] = useState<string[]>([]);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Status Pengecekan OSRM Jalan Terdekat
  const [isCheckingRoad, setIsCheckingRoad] = useState(false);
  const [roadWarning, setRoadWarning] = useState<string | null>(null);
  const [roadDistance, setRoadDistance] = useState<number | null>(null);
  const [roadName, setRoadName] = useState<string | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  const coordValidationError = useMemo(() => {
    if (isNaN(latitude) || isNaN(longitude)) {
      return "Nilai koordinat harus berupa angka desimal yang valid.";
    }
    if (latitude < -90 || latitude > 90) {
      return "Latitude tidak valid. Rentang latitude harus berada di antara -90 hingga 90 derajat.";
    }
    if (longitude < -180 || longitude > 180) {
      return "Longitude tidak valid. Rentang longitude harus berada di antara -180 hingga 180 derajat.";
    }
    return null;
  }, [latitude, longitude]);

  const geofenceWarning = useMemo(() => {
    if (coordValidationError) return null;
    const distanceMeters = calculateHaversineDistance(
      latitude,
      longitude,
      DESA_JAMBU_CENTER.latitude,
      DESA_JAMBU_CENTER.longitude,
    );
    if (distanceMeters > MAX_RADIUS_METERS) {
      return `Titik koordinat berjarak ${(distanceMeters / 1000).toFixed(1)} km dari pusat Desa Jambu (di luar radius wilayah 3.5 km Desa Jambu, Mlonggo).`;
    }
    return null;
  }, [latitude, longitude, coordValidationError]);

  useEffect(() => {
    if (coordValidationError) {
      setRoadWarning(null);
      setRoadDistance(null);
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setIsCheckingRoad(true);
    setRoadWarning(null);

    debounceTimerRef.current = setTimeout(async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const res = await fetch(
          `https://router.project-osrm.org/nearest/v1/driving/${longitude},${latitude}`,
          { signal: controller.signal },
        );
        clearTimeout(timeoutId);

        if (!res.ok) {
          throw new Error("OSRM service response error");
        }

        const data = await res.json();

        if (data.code === "Ok" && data.waypoints && data.waypoints.length > 0) {
          const nearest = data.waypoints[0];
          const dist = nearest.distance;
          const name = nearest.name || "Jalan Lokal / Gang";
          setRoadDistance(dist);
          setRoadName(name);

          if (dist > 100) {
            setRoadWarning(
              `Titik pin berjarak ${Math.round(dist)} meter dari ruas jalan terdekat (${name}). Pastikan posisi bengkel mudah diakses kendaraan.`,
            );
          } else {
            setRoadWarning(null);
          }
        } else if (data.code === "NoSegment") {
          setRoadWarning(
            "Titik koordinat tidak terhubung dengan jaringan jalan di peta (terlalu jauh dari ruas jalan mana pun).",
          );
          setRoadDistance(null);
        } else {
          setRoadWarning(
            "Koordinat mungkin berada di area tanpa akses jaringan jalan yang terdaftar.",
          );
          setRoadDistance(null);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name !== "AbortError") {
          console.warn("[OSRM Road Check]", err);
        }
      } finally {
        setIsCheckingRoad(false);
      }
    }, 600);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [latitude, longitude, coordValidationError]);

  const handleParsePasteCoord = (text: string) => {
    setCoordPasteInput(text);
    const cleaned = text.trim();
    if (!cleaned) return;

    const parts = cleaned.split(/[\s,]+/);
    if (parts.length >= 2) {
      const lat = parseFloat(parts[0]);
      const lng = parseFloat(parts[1]);
      if (!isNaN(lat) && !isNaN(lng)) {
        setLatitude(parseFloat(lat.toFixed(6)));
        setLongitude(parseFloat(lng.toFixed(6)));
      }
    }
  };

  useEffect(() => {
    if (bengkel) {
      setNamaBengkel(bengkel.nama_bengkel);
      setLatitude(bengkel.latitude);
      setLongitude(bengkel.longitude);
      setCoordPasteInput(`${bengkel.latitude}, ${bengkel.longitude}`);
      setAlamat(bengkel.alamat);
      setJamOperasional(bengkel.jam_operasional);
      setJamBuka(bengkel.jam_buka || "08:00");
      setJamTutup(bengkel.jam_tutup || "17:00");
      setHariLibur(bengkel.hari_libur || "");
      setIs24Jam(bengkel.is_24_jam);
      setPenggunaanLahan(bengkel.penggunaan_lahan || "Jasa / Komersial");
      setLayanan(bengkel.layanan || []);
      setKontak(bengkel.kontak);
      const currentPhoto = bengkel.foto_url || "";
      setFotoUrl(currentPhoto);
      setInitialFotoUrl(currentPhoto);
    } else if (draftFromLaporan) {
      // Mode kalibrasi dari usulan laporan warga
      const hasValidLat =
        typeof draftFromLaporan.latitude === "number" &&
        !isNaN(draftFromLaporan.latitude) &&
        draftFromLaporan.latitude >= -90 &&
        draftFromLaporan.latitude <= 90;
      const hasValidLng =
        typeof draftFromLaporan.longitude === "number" &&
        !isNaN(draftFromLaporan.longitude) &&
        draftFromLaporan.longitude >= -180 &&
        draftFromLaporan.longitude <= 180;

      const initLat = hasValidLat
        ? draftFromLaporan.latitude!
        : DESA_JAMBU_CENTER.latitude;
      const initLng = hasValidLng
        ? draftFromLaporan.longitude!
        : DESA_JAMBU_CENTER.longitude;

      setNamaBengkel(draftFromLaporan.nama_bengkel || "");
      setLatitude(initLat);
      setLongitude(initLng);
      setCoordPasteInput(`${initLat}, ${initLng}`);
      setAlamat(draftFromLaporan.alamat || "");
      setJamOperasional("08:00 - 17:00 WIB");
      setJamBuka("08:00");
      setJamTutup("17:00");
      setHariLibur("");
      setIs24Jam(false);
      setPenggunaanLahan("Jasa / Komersial");
      setLayanan(["Servis Rutin", "Ganti Oli"]);
      setKontak(draftFromLaporan.kontak || "-");
      setFotoUrl("");
      setInitialFotoUrl("");
    } else {
      setNamaBengkel("");
      setLatitude(DESA_JAMBU_CENTER.latitude);
      setLongitude(DESA_JAMBU_CENTER.longitude);
      setCoordPasteInput(
        `${DESA_JAMBU_CENTER.latitude}, ${DESA_JAMBU_CENTER.longitude}`,
      );
      setAlamat("");
      setJamOperasional("08:00 - 17:00 WIB");
      setJamBuka("08:00");
      setJamTutup("17:00");
      setHariLibur("");
      setIs24Jam(false);
      setPenggunaanLahan("Jasa / Komersial");
      setLayanan(["Servis Rutin", "Ganti Oli"]);
      setKontak("");
      setFotoUrl("");
      setInitialFotoUrl("");
    }
    setUploadedSessionUrls([]);
    setErrorMsg("");
  }, [bengkel, draftFromLaporan, isOpen]);

  if (!isOpen) return null;

  const handleLayananToggle = (item: string) => {
    if (layanan.includes(item)) {
      setLayanan(layanan.filter((l) => l !== item));
    } else {
      setLayanan([...layanan, item]);
    }
  };

  const cleanupStorageUrls = async (urlsToDelete: string[]) => {
    const paths = urlsToDelete
      .map(extractStoragePath)
      .filter((p): p is string => Boolean(p));

    if (paths.length === 0) return;

    try {
      const supabase = createClient();
      await supabase.storage.from(STORAGE_BUCKET).remove(paths);
    } catch (err) {
      console.warn("[Storage Cleanup]", err);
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
      const supabase = createClient();

      const compressedBlob = await compressImageFile(file);
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.webp`;
      const filePath = `photos/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, compressedBlob, {
          contentType: "image/webp",
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const {
        data: { publicUrl },
      } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);

      setUploadedSessionUrls((prev) => [...prev, publicUrl]);
      setFotoUrl(publicUrl);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? `Gagal mengunggah foto: ${err.message}`
          : "Terjadi kesalahan saat mengunggah foto",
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

  const handleCancelAndClose = async () => {
    if (uploadedSessionUrls.length > 0) {
      await cleanupStorageUrls(uploadedSessionUrls);
    }
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (coordValidationError) {
      setErrorMsg(coordValidationError);
      return;
    }

    if (!namaBengkel.trim() || !alamat.trim() || !kontak.trim()) {
      setErrorMsg("Nama bengkel, alamat, dan kontak wajib diisi.");
      return;
    }

    try {
      setIsSubmitting(true);
      const url = bengkel ? `/api/bengkel/${bengkel.id}` : "/api/bengkel";
      const method = bengkel ? "PUT" : "POST";
      const finalFotoUrl = fotoUrl.trim() || null;

      const payload = {
        nama_bengkel: namaBengkel.trim(),
        latitude,
        longitude,
        alamat: alamat.trim(),
        jam_operasional: is24Jam
          ? "Buka 24 Jam (Siaga Darurat)"
          : `${jamBuka} - ${jamTutup} WIB${hariLibur.trim() ? ` (${hariLibur.trim()} Tutup)` : ""}`,
        jam_buka: is24Jam ? null : jamBuka,
        jam_tutup: is24Jam ? null : jamTutup,
        hari_libur: hariLibur.trim(),
        is_24_jam: is24Jam,
        penggunaan_lahan: penggunaanLahan,
        layanan,
        kontak: kontak.trim(),
        foto_url: finalFotoUrl,
        status_verifikasi: "terverifikasi",
      };

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal menyimpan data");
      }

      // Jika berasal dari usulan laporan warga, otomatis tandai laporan sebagai disetujui
      if (draftFromLaporan) {
        const lapRes = await fetch(`/api/laporan/${draftFromLaporan.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: "disetujui" }),
        });

        if (!lapRes.ok) {
          console.warn(
            "[Auto-Approve Laporan] Gagal memperbarui status laporan setelah simpan bengkel.",
          );
        }
      }

      // Bersihkan file foto lama & file sementara yang tidak dipakai setelah sukses disimpan
      const unusedUrls: string[] = [];
      if (initialFotoUrl && initialFotoUrl !== finalFotoUrl) {
        unusedUrls.push(initialFotoUrl);
      }
      for (const sessionUrl of uploadedSessionUrls) {
        if (sessionUrl !== finalFotoUrl) {
          unusedUrls.push(sessionUrl);
        }
      }
      if (unusedUrls.length > 0) {
        await cleanupStorageUrls(unusedUrls);
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Terjadi kesalahan sistem",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B0F19] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#1B4EF5]/10 text-[#1B4EF5] dark:text-blue-400 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white tracking-tight">
                {bengkel
                  ? "Edit Data Bengkel"
                  : draftFromLaporan
                    ? "Verifikasi & Kalibrasi Usulan Warga"
                    : "Tambah Titik Bengkel Baru"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {draftFromLaporan
                  ? "Sesuaikan posisi pin di peta sebelum mempublikasikan bengkel ke peta utama"
                  : "Kalibrasi titik koordinat spasial dan informasi operasional bengkel"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCancelAndClose}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form Scrollable */}
        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 overflow-y-auto space-y-5"
        >
          {/* Banner Info Pelapor (khusus mode kalibrasi laporan warga) */}
          {draftFromLaporan && (
            <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-blue-800 dark:text-blue-300">
                  <MessageSquareText className="w-3.5 h-3.5" />
                  Catatan dari Pelapor (
                  {draftFromLaporan.nama_pelapor || "Warga Anonim"}):
                </span>
                {(!draftFromLaporan.latitude ||
                  !draftFromLaporan.longitude) && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-semibold">
                    Tanpa Koordinat Awal — Geser Pin Manual
                  </span>
                )}
              </div>
              <p className="text-blue-900/90 dark:text-blue-200/90 leading-relaxed">
                &ldquo;{draftFromLaporan.keterangan}&rdquo;
              </p>
            </div>
          )}

          {/* General Error Banner */}
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section Koordinat & Mini-Map */}
          <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#0B0F19] border border-slate-200/90 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Titik Koordinat Spasial (Click-to-Pin / Geser Pin)
              </label>

              {isCheckingRoad ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#1B4EF5] dark:text-blue-400">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Memeriksa akses jalan...
                </span>
              ) : roadDistance !== null && !roadWarning ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Akses jalan baik ({Math.round(roadDistance)}m ke {roadName})
                </span>
              ) : null}
            </div>

            {/* Quick Paste Bar */}
            <div className="relative flex items-center">
              <ClipboardPaste className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 pointer-events-none" />
              <input
                type="text"
                value={coordPasteInput}
                onChange={(e) => handleParsePasteCoord(e.target.value)}
                placeholder="Tempel koordinat dari Google Maps (contoh: -6.5261, 110.7109)..."
                className="w-full pl-9 pr-3.5 py-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/20 focus:border-[#1B4EF5] font-mono transition-colors"
              />
            </div>

            {/* Mini Map Canvas */}
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <PinPickerMap
                latitude={latitude}
                longitude={longitude}
                onChangeLocation={(lat, lng) => {
                  const roundedLat = parseFloat(lat.toFixed(6));
                  const roundedLng = parseFloat(lng.toFixed(6));
                  setLatitude(roundedLat);
                  setLongitude(roundedLng);
                  setCoordPasteInput(`${roundedLat}, ${roundedLng}`);
                }}
              />
            </div>

            {/* Manual Lat & Lng Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Latitude (-90 s.d. 90)
                </span>
                <input
                  type="number"
                  step="any"
                  value={isNaN(latitude) ? "" : latitude}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setLatitude(val);
                    setCoordPasteInput(`${val}, ${longitude}`);
                  }}
                  required
                  className={`w-full px-3 py-2 rounded-lg bg-white dark:bg-[#111827] border text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none ${
                    coordValidationError
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-[#1B4EF5]"
                  }`}
                />
              </div>
              <div>
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Longitude (-180 s.d. 180)
                </span>
                <input
                  type="number"
                  step="any"
                  value={isNaN(longitude) ? "" : longitude}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setLongitude(val);
                    setCoordPasteInput(`${latitude}, ${val}`);
                  }}
                  required
                  className={`w-full px-3 py-2 rounded-lg bg-white dark:bg-[#111827] border text-xs text-slate-900 dark:text-slate-100 font-mono focus:outline-none ${
                    coordValidationError
                      ? "border-rose-500 focus:border-rose-500"
                      : "border-slate-200 dark:border-slate-700 focus:border-[#1B4EF5]"
                  }`}
                />
              </div>
            </div>

            {/* Validasi & Warning Alerts */}
            {coordValidationError && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{coordValidationError}</span>
              </div>
            )}

            {geofenceWarning && !coordValidationError && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-semibold block">
                    Peringatan Batas Wilayah:
                  </span>
                  <span>{geofenceWarning}</span>
                </div>
              </div>
            )}

            {roadWarning && !coordValidationError && (
              <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs flex items-start gap-2">
                <Navigation className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-semibold block">
                    Akses Jaringan Jalan:
                  </span>
                  <span>{roadWarning}</span>
                </div>
              </div>
            )}
          </div>

          {/* Nama Bengkel & Kontak */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Nama Bengkel <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={namaBengkel}
                onChange={(e) => setNamaBengkel(e.target.value)}
                placeholder="Contoh: MRJ GARAGE"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/20 focus:border-[#1B4EF5]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                No. WhatsApp / Kontak <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={kontak}
                onChange={(e) => setKontak(e.target.value)}
                placeholder="081234567xxx"
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/20 focus:border-[#1B4EF5]"
              />
            </div>
          </div>

          {/* Alamat Lengkap */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Alamat Lengkap <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={alamat}
              onChange={(e) => setAlamat(e.target.value)}
              placeholder="Jl. Jepara - Bangsri RW 1, Desa Jambu, Kec. Mlonggo"
              required
              className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/20 focus:border-[#1B4EF5]"
            />
          </div>

          {/* Status 24 Jam & Jam Operasional */}
          <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#0B0F19] border border-slate-200/90 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Status Siaga Darurat 24 Jam
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Aktifkan jika bengkel melayani darurat 24 jam non-stop
                </p>
              </div>
              <input
                type="checkbox"
                checked={is24Jam}
                onChange={(e) => setIs24Jam(e.target.checked)}
                className="w-4 h-4 rounded accent-[#1B4EF5] cursor-pointer"
              />
            </div>

            {!is24Jam && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Jam Buka
                  </span>
                  <input
                    type="time"
                    value={jamBuka}
                    onChange={(e) => setJamBuka(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Jam Tutup
                  </span>
                  <input
                    type="time"
                    value={jamTutup}
                    onChange={(e) => setJamTutup(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Hari Libur
                  </span>
                  <input
                    type="text"
                    value={hariLibur}
                    onChange={(e) => setHariLibur(e.target.value)}
                    placeholder="Contoh: Minggu"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Layanan Checklist */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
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
                        ? "bg-[#1B4EF5] text-white border-[#1B4EF5]"
                        : "bg-slate-50 dark:bg-[#0B0F19] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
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
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Foto Utama Bengkel (1 Foto Tampak Depan)
              </label>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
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
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19]">
                <div className="relative h-44 sm:h-48 w-full bg-slate-200/70 dark:bg-slate-900 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fotoUrl}
                    alt={namaBengkel || "Pratinjau Foto Bengkel"}
                    className="w-full h-full object-cover"
                  />

                  {isUploading && (
                    <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white text-xs font-medium">
                      <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
                      <span>Mengoptimalkan & mengganti foto...</span>
                    </div>
                  )}
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Foto utama terpasang</span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isUploading ? "animate-spin" : ""}`}
                      />
                      <span>Ganti Foto</span>
                    </button>

                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hapus Foto</span>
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
                className={`rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                  isDraggingFile
                    ? "border-[#1B4EF5] bg-[#1B4EF5]/5"
                    : "border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0B0F19] hover:border-[#1B4EF5]/70 hover:bg-slate-100/70 dark:hover:bg-slate-900/70"
                }`}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin text-[#1B4EF5] mb-2" />
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Mengompresi & mengunggah foto...
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-10 h-10 rounded-xl bg-[#1B4EF5]/10 text-[#1B4EF5] dark:text-blue-400 flex items-center justify-center mb-2.5">
                      <Camera className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Klik untuk pilih foto atau seret gambar ke area ini
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                      Disarankan foto horizontal tampak depan bengkel (maks. 8
                      MB)
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-2xs">
                      <Upload className="w-3.5 h-3.5 text-[#1B4EF5]" />
                      <span>Pilih Foto</span>
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Footer Submit */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={handleCancelAndClose}
              className="py-2.5 px-4 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting || isUploading || Boolean(coordValidationError)
              }
              className="inline-flex items-center gap-2 py-2.5 px-5 rounded-lg bg-[#1B4EF5] hover:bg-[#153ECC] text-white font-semibold text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Menyimpan Data...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>
                    {draftFromLaporan
                      ? "Publikasikan & Setujui Usulan"
                      : "Simpan Bengkel"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
