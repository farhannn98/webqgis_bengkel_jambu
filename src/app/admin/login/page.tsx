"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Shield,
  Lock,
  Mail,
  ArrowRight,
  Loader2,
  ArrowLeft,
  AlertCircle,
  Eye,
  EyeOff,
  Sun,
  Moon,
  Navigation,
  Wrench,
  Radio,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const hasDark = document.documentElement.classList.contains("dark");
    setIsDarkMode(hasDark);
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data?.session) {
        router.refresh();
        router.push("/admin");
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Login gagal. Periksa kembali email dan kata sandi Anda.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-[#090D16] text-slate-900 dark:text-slate-100 font-sans transition-colors">
      {/* KOLOM KIRI: FORM AUTENTIKASI (6 Kolom / 50% di Desktop agar lebih lega) */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0B0F19]">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors"
          >
            <span className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 group-hover:border-slate-300 dark:group-hover:border-slate-600 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </span>
            <span>Peta Web GIS</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title="Ganti Mode Terang / Gelap"
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>
        </div>

        {/* Form Center Container (Diperbesar menjadi max-w-[440px]) */}
        <div className="w-full max-w-[440px] mx-auto my-12 lg:my-0">
          {/* Brand Mark */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-[#1B4EF5] flex items-center justify-center text-white shadow-sm shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-[#1B4EF5] dark:text-blue-400 font-semibold">
                ADMIN CONSOLE
              </div>
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-950 dark:text-white leading-tight mt-0.5">
                GIS Bengkel Jambu
              </h1>
            </div>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-7">
            Masuk menggunakan akun pengelola resmi untuk memperbarui titik
            koordinat bengkel, jadwal operasional, dan verifikasi laporan warga.
          </p>

          {/* Error Alert */}
          {errorMsg && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-sm mb-6">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <span className="font-semibold block">Autentikasi Gagal</span>
                <span className="break-words text-xs">{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2"
              >
                Email Administrator
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-4 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@desajambu.go.id"
                  required
                  autoComplete="email"
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:bg-white dark:focus:bg-[#151E32] focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/25 focus:border-[#1B4EF5] transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Kata Sandi
                </label>
                <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500">
                  SUPABASE AUTH
                </span>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-4 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full pl-11 pr-12 py-3.5 rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:bg-white dark:focus:bg-[#151E32] focus:outline-none focus:ring-2 focus:ring-[#1B4EF5]/25 focus:border-[#1B4EF5] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                  }
                  className="absolute right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-xl bg-[#1B4EF5] hover:bg-[#153ECC] active:scale-[0.99] text-white font-semibold text-sm shadow-sm transition-all disabled:opacity-50 mt-3 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Sesi...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Console</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Bottom Metadata */}
        <div className="flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 pt-5 border-t border-slate-100 dark:border-slate-800/70">
          <span>Desa Jambu, Kec. Mlonggo</span>
          <span className="font-mono">KAB. JEPARA</span>
        </div>
      </div>

      {/* KOLOM KANAN: TACTICAL CARTOGRAPHIC SHOWCASE (6 Kolom di Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-[#F1F5F9] dark:bg-[#070A12] flex-col justify-between p-12 xl:p-14">
        {/* Topographic Grid Pattern */}
        <div
          className="absolute inset-0 opacity-[0.45] dark:opacity-[0.22] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(100, 116, 139, 0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(100, 116, 139, 0.2) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {/* Vector Map Route Illustration */}
        <svg
          viewBox="0 0 800 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-80 dark:opacity-70"
        >
          <path
            d="M-40 140 L220 210 L460 175 L840 260"
            className="stroke-slate-300 dark:stroke-slate-800"
            strokeWidth="2"
          />
          <path
            d="M160 -20 L220 210 L195 430 L270 620"
            className="stroke-slate-300 dark:stroke-slate-800"
            strokeWidth="2"
          />
          <path
            d="M520 -20 L460 175 L540 390 L490 620"
            className="stroke-slate-300 dark:stroke-slate-800"
            strokeWidth="2"
          />
          <path
            d="M-40 460 L195 430 L540 390 L840 450"
            className="stroke-slate-300 dark:stroke-slate-800"
            strokeWidth="2"
          />

          <path
            d="M195 430 L220 210 L460 175 L540 390"
            stroke="#1B4EF5"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 6"
          />

          <circle cx="195" cy="430" r="6" fill="#1B4EF5" />
          <circle
            cx="195"
            cy="430"
            r="14"
            stroke="#1B4EF5"
            strokeOpacity="0.3"
            strokeWidth="2"
          />

          <circle cx="220" cy="210" r="5" fill="#10B981" />
          <circle cx="460" cy="175" r="5" fill="#F59E0B" />
          <circle cx="540" cy="390" r="6" fill="#1B4EF5" />
          <circle
            cx="540"
            cy="390"
            r="14"
            stroke="#1B4EF5"
            strokeOpacity="0.3"
            strokeWidth="2"
          />
        </svg>

        {/* Top Telemetry Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#111827]/90 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-600 dark:text-slate-300 shadow-xs">
            <Radio className="w-3.5 h-3.5 text-emerald-500" />
            <span>SISTEM SPASIAL AKTIF • OSRM ROUTING</span>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#111827]/90 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-500 dark:text-slate-400">
            -6.5260° S, 110.7108° E
          </div>
        </div>

        {/* Center Floating Telemetry Cards */}
        <div className="relative z-10 max-w-lg mx-auto w-full space-y-4">
          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#111827]/95 border border-slate-200 dark:border-slate-800 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  SIAGA DARURAT 24 JAM
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                TERVERIFIKASI
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Bengkel Motor
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Koordinat
                </span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  -6.5290, 110.7107
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Estimasi Rute
                </span>
                <span className="font-mono font-semibold text-[#1B4EF5] dark:text-blue-400">
                  1.2 km • 3 mnt
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Layanan
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Tambal & Darurat
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/90 dark:bg-[#111827]/90 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1B4EF5]/10 text-[#1B4EF5] flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Click-to-Pin GIS
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Kalibrasi titik spasial akurat
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/90 dark:bg-[#111827]/90 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Moderasi Laporan
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Validasi usulan warga desa
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Caption */}
        <div className="relative z-10 max-w-md">
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            Manajemen Data Spasial & Layanan Darurat Otomotif
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Terintegrasi langsung dengan peta interaktif publik, status jam buka
            real-time, dan navigasi jalur OSRM untuk masyarakat serta wisatawan
            di Desa Jambu.
          </p>
        </div>
      </div>
    </div>
  );
}
