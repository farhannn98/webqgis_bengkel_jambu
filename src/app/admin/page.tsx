"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Bengkel, LaporanBengkel } from "@/types/bengkel";
import AdminStats from "@/components/admin/AdminStats";
import BengkelTable from "@/components/admin/BengkelTable";
import BengkelFormModal from "@/components/admin/BengkelFormModal";
import LaporanList from "@/components/admin/LaporanList";
import {
  Shield,
  LogOut,
  RefreshCw,
  LayoutDashboard,
  Wrench,
  MessageSquareWarning,
  MapPin,
  Sun,
  Moon,
  Menu,
  X,
  Plus,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

type AdminTab = "overview" | "bengkel" | "laporan";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [bengkelList, setBengkelList] = useState<Bengkel[]>([]);
  const [laporanList, setLaporanList] = useState<LaporanBengkel[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Navigation & Theme State
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Form modal state ( mendukung Edit Bengkel maupun Kalibrasi Usulan Laporan Warga )
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBengkel, setSelectedBengkel] = useState<Bengkel | null>(null);
  const [draftLaporan, setDraftLaporan] = useState<LaporanBengkel | null>(null);

  useEffect(() => {
    setIsDarkMode(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    if (next) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  // Fetch Bengkel & Laporan
  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [resBengkel, resLaporan] = await Promise.all([
        fetch("/api/bengkel"),
        fetch("/api/laporan"),
      ]);

      if (resBengkel.ok) {
        const jsonBengkel = await resBengkel.json();
        setBengkelList(jsonBengkel.data || []);
      }

      if (resLaporan.ok) {
        const jsonLaporan = await resLaporan.json();
        setLaporanList(jsonLaporan.data || []);
      }
    } catch (err) {
      console.error("Error fetching admin data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  };

  const handleDeleteBengkel = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus data bengkel ini?")) return;

    try {
      const res = await fetch(`/api/bengkel/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchData();
      } else {
        const json = await res.json();
        alert(
          "Gagal menghapus bengkel: " + (json.error || "Terjadi kesalahan"),
        );
      }
    } catch (err) {
      alert(
        "Error saat menghapus data: " +
          (err instanceof Error ? err.message : "Error"),
      );
    }
  };

  const openCreateModal = () => {
    setSelectedBengkel(null);
    setDraftLaporan(null);
    setIsModalOpen(true);
  };

  const openEditModal = (b: Bengkel) => {
    setDraftLaporan(null);
    setSelectedBengkel(b);
    setIsModalOpen(true);
  };

  const openApproveLaporanModal = (laporan: LaporanBengkel) => {
    setSelectedBengkel(null);
    setDraftLaporan(laporan);
    setIsModalOpen(true);
  };

  const closeFormModal = () => {
    setIsModalOpen(false);
    setSelectedBengkel(null);
    setDraftLaporan(null);
  };

  const totalBengkel = bengkelList.length;
  const total24Jam = bengkelList.filter((b) => b.is_24_jam).length;
  const totalPendingLaporan = laporanList.filter(
    (l) => l.status === "pending",
  ).length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ElementType;
    badge?: number;
  }[] = [
    { id: "overview", label: "Ringkasan Operasional", icon: LayoutDashboard },
    {
      id: "bengkel",
      label: "Database Bengkel",
      icon: Wrench,
      badge: totalBengkel,
    },
    {
      id: "laporan",
      label: "Laporan Warga",
      icon: MessageSquareWarning,
      badge: totalPendingLaporan > 0 ? totalPendingLaporan : undefined,
    },
  ];

  const pageTitles: Record<AdminTab, { title: string; subtitle: string }> = {
    overview: {
      title: "Ringkasan Operasional",
      subtitle:
        "Pantau sebaran bengkel sepeda motor & antrean verifikasi warga Desa Jambu",
    },
    bengkel: {
      title: "Database Bengkel Motor",
      subtitle:
        "Kelola titik koordinat spasial, layanan servis, dan jam operasional",
    },
    laporan: {
      title: "Moderasi Laporan Warga",
      subtitle: "Tinjau usulan bengkel baru maupun koreksi data lapangan",
    },
  };

  return (
    <div className="min-h-[100dvh] w-full flex bg-[#F8FAFC] dark:bg-[#090D16] text-slate-900 dark:text-slate-100 font-sans transition-colors">
      {/* MOBILE OVERLAY BACKDROP */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* SIDEBAR KIRI (Fixed Desktop / Drawer Mobile) */}
      <aside
        className={`fixed top-0 left-0 z-50 h-[100dvh] w-64 shrink-0 flex flex-col bg-white dark:bg-[#0B0F19] border-r border-slate-200 dark:border-slate-800/90 transition-transform duration-200 ease-out ${
          isMobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#1B4EF5] flex items-center justify-center text-white shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-tight text-slate-950 dark:text-white truncate">
                GIS Bengkel Jambu
              </div>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                ADMIN CONSOLE
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Workspace Area Info */}
        <div className="px-3 pt-4 pb-2">
          <div className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#1B4EF5] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                Desa Jambu, Mlonggo
              </div>
              <div className="text-[10px] font-mono text-slate-400 truncate">
                -6.5260, 110.7108
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Menu Utama
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setIsMobileSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[#1B4EF5]/10 dark:bg-[#1B4EF5]/15 text-[#1B4EF5] dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? "text-[#1B4EF5] dark:text-blue-400"
                        : "text-slate-400 dark:text-slate-500"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge !== undefined && (
                  <span
                    className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                      item.id === "laporan"
                        ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                        : isActive
                          ? "bg-[#1B4EF5] text-white"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80">
            <div className="px-3 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Akses Cepat
            </div>
            <Link
              href="/"
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
            >
              <span>Buka Peta Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>
          </div>
        </nav>

        {/* Sidebar Footer Logout */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/70 text-xs font-semibold transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Sesi Admin</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Topbar Tetap (Fixed) 56px */}
        <header className="fixed top-0 left-0 lg:left-64 right-0 z-30 h-14 px-4 sm:px-6 lg:px-8 bg-white/95 dark:bg-[#0B0F19]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Buka Menu"
              className="lg:hidden p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
              <span className="hidden sm:inline">Admin</span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {pageTitles[activeTab].title}
              </span>
            </div>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchData}
              title="Segarkan Data"
              className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isLoading ? "animate-spin text-[#1B4EF5]" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Ganti Mode Terang / Gelap"
              className="p-2 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1B4EF5] hover:bg-[#153ECC] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tambah Bengkel</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-8 space-y-6">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-950 dark:text-white">
                {pageTitles[activeTab].title}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {pageTitles[activeTab].subtitle}
              </p>
            </div>

            <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
              PEMDES JAMBU • KAB. JEPARA
            </div>
          </div>

          {/* 1. Ringkasan Statistik */}
          {activeTab === "overview" && (
            <AdminStats
              totalBengkel={totalBengkel}
              total24Jam={total24Jam}
              totalPendingLaporan={totalPendingLaporan}
            />
          )}

          {/* 2. Tabel Manajemen Data Bengkel */}
          {(activeTab === "overview" || activeTab === "bengkel") && (
            <BengkelTable
              bengkelList={bengkelList}
              onAddNew={openCreateModal}
              onEdit={openEditModal}
              onDelete={handleDeleteBengkel}
            />
          )}

          {/* 3. Antrean Laporan Warga */}
          {(activeTab === "overview" || activeTab === "laporan") && (
            <LaporanList
              laporanList={laporanList}
              bengkelList={bengkelList}
              onRefresh={fetchData}
              onApproveNewBengkel={openApproveLaporanModal}
              onEditRelatedBengkel={openEditModal}
            />
          )}
        </main>
      </div>

      {/* Modal Form Tambah / Edit Bengkel / Kalibrasi Usulan Laporan Warga */}
      <BengkelFormModal
        isOpen={isModalOpen}
        onClose={closeFormModal}
        bengkel={selectedBengkel}
        draftFromLaporan={draftLaporan}
        onSuccess={fetchData}
      />
    </div>
  );
}
