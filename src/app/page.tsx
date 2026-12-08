"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import MapContainer from "@/components/map/MapContainer";
import { BasemapType } from "@/components/map/MapControls";
import FloatingSearchBar from "@/components/user/FloatingSearchBar";
import BengkelSidebar from "@/components/user/BengkelSidebar";
import BengkelDetailModal from "@/components/user/BengkelDetailModal";
import EmergencyButton from "@/components/user/EmergencyButton";
import ReportModal from "@/components/user/ReportModal";
import MyReportsModal from "@/components/user/MyReportsModal";
import { Bengkel, BengkelWithDistance } from "@/types/bengkel";
import { calculateHaversineDistance, formatDistance } from "@/lib/geo-utils";
import { getBengkelRealtimeStatus } from "@/lib/schedule-utils";
import { fetchOSRMRoute, RouteResult } from "@/lib/routing-utils";
import { Sun, Moon, Info, Shield, Navigation, X } from "lucide-react";
import Link from "next/link";

const DESA_JAMBU_CENTER: [number, number] = [-6.526, 110.7108];

const FALLBACK_BENGKEL: Bengkel[] = [
  {
    id: "1",
    nama_bengkel: "MRJ GARAGE",
    latitude: -6.519723,
    longitude: 110.710722,
    alamat: "Jl. Jepara - Bangsri RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara",
    jam_operasional: "08:30 - 17:00 WIB",
    jam_buka: "08:30",
    jam_tutup: "17:00",
    hari_libur: "",
    is_24_jam: false,
    penggunaan_lahan: "Jasa / Komersial",
    layanan: ["Servis Rutin", "Ganti Oli", "Tune Up", "Sparepart"],
    kontak: "6281200000001",
    foto_url: "/images/bengkel_1.jpg",
    status_verifikasi: "terverifikasi",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "2",
    nama_bengkel: "Mbah Marjan Garage",
    latitude: -6.529024,
    longitude: 110.710795,
    alamat: "RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara",
    jam_operasional: "Buka 24 Jam (Siaga Darurat)",
    jam_buka: null,
    jam_tutup: null,
    hari_libur: "",
    is_24_jam: true,
    penggunaan_lahan: "Jasa / Komersial",
    layanan: ["Buka 24 Jam", "Tambal Ban", "Servis Darurat", "Ganti Oli"],
    kontak: "6281200000002",
    foto_url: "/images/bengkel_2.jpg",
    status_verifikasi: "terverifikasi",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "3",
    nama_bengkel: "Bengkel Amanda Motor",
    latitude: -6.526603,
    longitude: 110.710349,
    alamat: "RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara",
    jam_operasional: "08:00 - 17:00 WIB",
    jam_buka: "08:00",
    jam_tutup: "17:00",
    hari_libur: "",
    is_24_jam: false,
    penggunaan_lahan: "Jasa / Komersial",
    layanan: ["Servis Ringan", "Tambal Ban", "Ganti Oli", "Perbaikan Rem"],
    kontak: "6281200000003",
    foto_url: "/images/bengkel_3.jpg",
    status_verifikasi: "terverifikasi",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "4",
    nama_bengkel: "Polo Motor",
    latitude: -6.526209,
    longitude: 110.715718,
    alamat: "RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara",
    jam_operasional: "08:00 - 17:00 WIB (Minggu Tutup)",
    jam_buka: "08:00",
    jam_tutup: "17:00",
    hari_libur: "Minggu",
    is_24_jam: false,
    penggunaan_lahan: "Jasa / Komersial",
    layanan: ["Servis Rutin", "Sparepart", "Ganti Oli"],
    kontak: "6281200000004",
    foto_url: "/images/bengkel_4.jpg",
    status_verifikasi: "terverifikasi",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "5",
    nama_bengkel: "Bengkel Motor AJM",
    latitude: -6.503634,
    longitude: 110.673497,
    alamat: "Blebak RT 34 RW 07, Sekuro, Kec. Mlonggo, Kab. Jepara",
    jam_operasional: "08:00 - 17:00 WIB",
    jam_buka: "08:00",
    jam_tutup: "17:00",
    hari_libur: "",
    is_24_jam: false,
    penggunaan_lahan: "Jasa / Komersial",
    layanan: ["Servis Rutin", "Ganti Oli", "Sparepart", "Tune Up"],
    kontak: "6281200000005",
    foto_url: "/images/bengkel_5.jpg",
    status_verifikasi: "terverifikasi",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function WebGISPage() {
  const [rawBengkelList, setRawBengkelList] =
    useState<Bengkel[]>(FALLBACK_BENGKEL);
  const [selectedBengkel, setSelectedBengkel] =
    useState<BengkelWithDistance | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  // Map & Controls
  const [currentBasemap, setCurrentBasemap] = useState<BasemapType>("dark");
  const [userLocation, setUserLocation] = useState<[number, number] | null>(
    null,
  );
  const [isLocating, setIsLocating] = useState(false);

  // In-App Routing OSRM State
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [routeOrigin, setRouteOrigin] = useState<[number, number] | null>(null);
  const [routeTarget, setRouteTarget] = useState<BengkelWithDistance | null>(
    null,
  );
  const [isUsingFallbackOrigin, setIsUsingFallbackOrigin] = useState(false);
  const [isRouting, setIsRouting] = useState(false);

  // Modals & Theme
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isMyReportsOpen, setIsMyReportsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showLegend, setShowLegend] = useState(false);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  const fetchBengkel = useCallback(async () => {
    try {
      const res = await fetch("/api/bengkel");
      if (res.ok) {
        const json = await res.json();
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
          setRawBengkelList(json.data);
        }
      }
    } catch {
      // Gunakan FALLBACK_BENGKEL jika API belum terhubung
    }
  }, []);

  useEffect(() => {
    fetchBengkel();
  }, [fetchBengkel]);

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      alert("Perangkat Anda tidak mendukung geolokasi GPS.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        alert(
          "Tidak dapat mendeteksi posisi GPS. Pastikan izin lokasi telah diaktifkan.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  // Fungsi menghitung dan menampilkan rute OSRM di dalam peta
  const handleRequestRoute = useCallback(
    async (target: BengkelWithDistance) => {
      setIsRouting(true);

      const computeAndShowRoute = async (
        origin: [number, number],
        isFallback: boolean,
      ) => {
        try {
          const result = await fetchOSRMRoute(
            origin[0],
            origin[1],
            target.latitude,
            target.longitude,
          );
          setRouteOrigin(origin);
          setRouteTarget(target);
          setActiveRoute(result);
          setIsUsingFallbackOrigin(isFallback);
          setSelectedBengkel(null); // Tutup modal agar peta & jalur rute terlihat penuh
        } catch (err) {
          alert(
            err instanceof Error
              ? err.message
              : "Gagal memuat rute jalan raya OSRM.",
          );
        } finally {
          setIsRouting(false);
        }
      };

      if (userLocation) {
        await computeAndShowRoute(userLocation, false);
        return;
      }

      if (!navigator.geolocation) {
        await computeAndShowRoute(DESA_JAMBU_CENTER, true);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const coords: [number, number] = [
            pos.coords.latitude,
            pos.coords.longitude,
          ];
          setUserLocation(coords);
          await computeAndShowRoute(coords, false);
        },
        async () => {
          // Fallback ke titik pusat Desa Jambu jika izin GPS ditolak/tidak tersedia
          await computeAndShowRoute(DESA_JAMBU_CENTER, true);
        },
        { enableHighAccuracy: true, timeout: 7000 },
      );
    },
    [userLocation],
  );

  const handleClearRoute = useCallback(() => {
    setActiveRoute(null);
    setRouteOrigin(null);
    setRouteTarget(null);
    setIsUsingFallbackOrigin(false);
  }, []);

  const processedBengkelList: BengkelWithDistance[] = useMemo(() => {
    return rawBengkelList.map((item) => {
      const { status, label } = getBengkelRealtimeStatus(item);
      let distance: number | undefined;
      let distanceFormatted: string | undefined;

      if (userLocation) {
        distance = calculateHaversineDistance(
          userLocation[0],
          userLocation[1],
          item.latitude,
          item.longitude,
        );
        distanceFormatted = formatDistance(distance);
      }

      return {
        ...item,
        statusRealtime: status,
        statusLabel: label,
        distance,
        distanceFormatted,
      };
    });
  }, [rawBengkelList, userLocation]);

  const filteredBengkelList = useMemo(() => {
    let list = processedBengkelList.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchText =
        !q ||
        item.nama_bengkel.toLowerCase().includes(q) ||
        item.alamat.toLowerCase().includes(q) ||
        item.layanan.some((lay) => lay.toLowerCase().includes(q));

      if (!matchText) return false;

      if (selectedCategory === "Semua") return true;
      if (selectedCategory === "Buka Sekarang")
        return item.statusRealtime !== "tutup";
      if (selectedCategory === "24 Jam") return item.is_24_jam;
      return item.layanan.some(
        (lay) => lay.toLowerCase() === selectedCategory.toLowerCase(),
      );
    });

    if (userLocation) {
      list = [...list].sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    return list;
  }, [processedBengkelList, searchQuery, selectedCategory, userLocation]);

  const handleTriggerSOS = useCallback(() => {
    const bengkel24 = processedBengkelList.find((b) => b.is_24_jam);
    if (selectedCategory === "24 Jam") {
      setSelectedCategory("Semua");
    } else {
      setSelectedCategory("24 Jam");
      if (bengkel24) {
        setSelectedBengkel(bengkel24);
      }
    }
  }, [processedBengkelList, selectedCategory]);

  return (
    <main className="relative w-screen h-[100dvh] overflow-hidden bg-slate-100 dark:bg-slate-950 font-sans">
      {/* 1. KANVAS PETA FULL-BLEED */}
      <MapContainer
        bengkelList={filteredBengkelList}
        selectedBengkel={selectedBengkel}
        onSelectBengkel={(b) => setSelectedBengkel(b)}
        userLocation={userLocation}
        currentBasemap={currentBasemap}
        onBasemapChange={(bm) => setCurrentBasemap(bm)}
        onLocateMe={handleLocateMe}
        isLocating={isLocating}
        routeCoordinates={activeRoute?.coordinates || []}
        routeOrigin={routeOrigin}
      />

      {/* BANNER INFORMASI RUTE AKTIF */}
      {activeRoute && routeTarget && (
        <div className="fixed bottom-40 md:bottom-8 left-3 right-3 md:left-[444px] md:right-auto md:min-w-[360px] z-30 pointer-events-auto">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#1B4EF5]/10 text-[#1B4EF5] flex items-center justify-center shrink-0 mt-0.5">
                <Navigation className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#1B4EF5]">
                  Rute Menuju Bengkel
                </p>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {routeTarget.nama_bengkel}
                </h4>
                <div className="flex items-center gap-2 mt-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {activeRoute.distanceFormatted}
                  </span>
                  <span>•</span>
                  <span>~{activeRoute.durationMinutes} mnt</span>
                  {isUsingFallbackOrigin && (
                    <span className="text-[10px] font-sans text-amber-600 dark:text-amber-400">
                      (Dari Pusat Desa Jambu)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={handleClearRoute}
              className="shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Hapus Rute</span>
            </button>
          </div>
        </div>
      )}

      {/* 2A. MOBILE TOP BAR */}
      <div className="md:hidden absolute top-3 left-3 right-3 z-30 flex items-start gap-2 pointer-events-auto">
        <div className="flex-1 min-w-0">
          <FloatingSearchBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onOpenReportModal={() => setIsReportModalOpen(true)}
            onOpenMyReportsModal={() => setIsMyReportsOpen(true)}
          />
        </div>
        <EmergencyButton
          onTriggerSOS={handleTriggerSOS}
          is24JamActive={selectedCategory === "24 Jam"}
        />
      </div>

      {/* 2B. DESKTOP SEARCH BAR */}
      <div className="hidden md:block absolute top-4 left-4 w-[400px] z-30 pointer-events-auto">
        <FloatingSearchBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onOpenReportModal={() => setIsReportModalOpen(true)}
          onOpenMyReportsModal={() => setIsMyReportsOpen(true)}
        />
      </div>

      {/* 2C. DESKTOP EMERGENCY SOS BUTTON */}
      <div className="hidden md:block fixed top-4 right-4 z-30 pointer-events-auto">
        <EmergencyButton
          onTriggerSOS={handleTriggerSOS}
          is24JamActive={selectedCategory === "24 Jam"}
        />
      </div>

      {/* 3. SIDEBAR DESKTOP & BOTTOM SHEET MOBILE */}
      <BengkelSidebar
        bengkelList={filteredBengkelList}
        selectedBengkel={selectedBengkel}
        onSelectBengkel={(b) => setSelectedBengkel(b)}
        hasUserLocation={Boolean(userLocation)}
      />

      {/* 4. TOGGLE GROUP (DARK MODE, LEGENDA & LOGIN ADMIN) */}
      <div className="fixed top-24 md:top-20 right-3 md:right-4 z-30 flex flex-col gap-2 pointer-events-auto">
        <Link
          href="/admin"
          title="Masuk ke Portal Administrator"
          className="p-2.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xl text-[#1B4EF5] dark:text-cyan-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
        >
          <Shield className="w-4 h-4 md:w-5 md:h-5" />
        </Link>

        <button
          onClick={() => {
            const nextMode = !isDarkMode;
            setIsDarkMode(nextMode);
            setCurrentBasemap(nextMode ? "dark" : "positron");
          }}
          title="Ganti Mode Terang / Gelap"
          className="p-2.5 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-xl text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          {isDarkMode ? (
            <Sun className="w-4 h-4 md:w-5 md:h-5 text-amber-400" />
          ) : (
            <Moon className="w-4 h-4 md:w-5 md:h-5 text-slate-700" />
          )}
        </button>

        <button
          onClick={() => setShowLegend(!showLegend)}
          title="Tampilkan Legenda Peta"
          className={`p-2.5 rounded-2xl backdrop-blur-md border shadow-xl transition-colors cursor-pointer ${
            showLegend
              ? "bg-[#1B4EF5] text-white border-[#1B4EF5]"
              : "bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          }`}
        >
          <Info className="w-4 h-4 md:w-5 md:h-5" />
        </button>

        {showLegend && (
          <div className="absolute right-0 top-36 w-52 md:w-56 p-3 rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 shadow-2xl text-xs space-y-2 animate-in fade-in zoom-in-95 duration-200">
            <h4 className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
              Legenda Simbol Peta
            </h4>
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-amber-500 ring-2 ring-amber-400/50 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300">
                Siaga 24 Jam (Darurat)
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300">
                Buka Sekarang
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300">
                Tutup / Hari Libur
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-3.5 h-3.5 rounded-full bg-[#1B4EF5] ring-2 ring-blue-400/50 shrink-0" />
              <span className="text-slate-700 dark:text-slate-300">
                Posisi GPS / Rute
              </span>
            </div>
          </div>
        )}
      </div>

      {/* 5. MODAL DETAIL BENGKEL */}
      <BengkelDetailModal
        bengkel={selectedBengkel}
        onClose={() => setSelectedBengkel(null)}
        onRequestRoute={handleRequestRoute}
        isRouting={isRouting}
      />

      {/* 6. MODAL LAPOR / USUL BENGKEL WARGA */}
      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onOpenMyReports={() => setIsMyReportsOpen(true)}
      />

      {/* 7. MODAL STATUS USULAN WARGA */}
      <MyReportsModal
        isOpen={isMyReportsOpen}
        onClose={() => setIsMyReportsOpen(false)}
        onOpenNewProposal={() => setIsReportModalOpen(true)}
      />
    </main>
  );
}
