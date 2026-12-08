"use client";

import React, { useState, useEffect, useCallback } from "react";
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
  RefreshCw,
  ShieldCheck,
  KeyRound,
} from "lucide-react";
import Link from "next/link";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // CAPTCHA State
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaImage, setCaptchaImage] = useState("");
  const [captchaInput, setCaptchaInput] = useState("");
  const [isLoadingCaptcha, setIsLoadingCaptcha] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem("webgis-theme");
    const shouldBeDark = savedTheme
      ? savedTheme === "dark"
      : document.documentElement.classList.contains("dark");
    setIsDarkMode(shouldBeDark);
    if (shouldBeDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDarkMode;
    setIsDarkMode(next);
    localStorage.setItem("webgis-theme", next ? "dark" : "light");
    if (next) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const fetchCaptcha = useCallback(async () => {
    try {
      setIsLoadingCaptcha(true);
      const res = await fetch("/api/auth/captcha", {
        method: "GET",
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Gagal memuat kode CAPTCHA");
      }
      const data = await res.json();
      setCaptchaToken(data.token || "");
      setCaptchaImage(data.imageDataUrl || "");
      setCaptchaInput("");
    } catch (err) {
      console.error("[CAPTCHA Load Error]", err);
    } finally {
      setIsLoadingCaptcha(false);
    }
  }, []);

  useEffect(() => {
    fetchCaptcha();
  }, [fetchCaptcha]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();
    const trimmedCaptcha = captchaInput.trim();

    if (!trimmedCaptcha) {
      setErrorMsg("Silakan masukkan kode CAPTCHA yang tertera terlebih dahulu.");
      return;
    }

    setIsLoading(true);

    try {
      // 1. Verifikasi CAPTCHA di server terlebih dahulu
      const captchaRes = await fetch("/api/auth/captcha", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          captchaToken,
          captchaCode: trimmedCaptcha,
        }),
      });

      const captchaJson = await captchaRes.json();

      if (!captchaRes.ok || !captchaJson.valid) {
        await fetchCaptcha();
        throw new Error(
          captchaJson.error || "Kode CAPTCHA tidak sesuai. Silakan coba lagi.",
        );
      }

      // 2. Autentikasi Supabase Auth (parameterized & aman dari SQL Injection)
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      });

      if (error) {
        console.error("[Admin Login Error]", error);
        await fetchCaptcha();
        throw new Error(error.message);
      }

      if (data?.session) {
        router.refresh();
        router.push("/admin");
      }
    } catch (err: unknown) {
      console.error("[Admin Login Exception]", err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Login gagal. Periksa kembali email, kata sandi, dan kode CAPTCHA Anda.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full grid grid-cols-1 lg:grid-cols-12 bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 font-sans transition-colors">
      {/* KOLOM KIRI: FORM AUTENTIKASI */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-14 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0c0c0e]">
        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white transition-colors"
          >
            <span className="p-2 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 group-hover:border-zinc-300 dark:group-hover:border-zinc-700 transition-colors">
              <ArrowLeft className="w-4 h-4" />
            </span>
            <span>Peta Web GIS</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            title="Ganti Mode Terang / Gelap"
            className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-zinc-700" />
            )}
          </button>
        </div>

        {/* Form Center Container */}
        <div className="w-full max-w-[440px] mx-auto my-10 lg:my-0">
          {/* Brand Mark */}
          <div className="flex items-center gap-4 mb-7">
            <div className="w-12 h-12 rounded-2xl bg-zinc-900 dark:bg-white flex items-center justify-center text-white dark:text-zinc-950 shadow-sm shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-600 dark:text-emerald-400 font-semibold">
                ADMIN CONSOLE
              </div>
              <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-zinc-950 dark:text-white leading-tight mt-0.5">
                GIS Bengkel Jambu
              </h1>
            </div>
          </div>

          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed mb-6">
            Masuk menggunakan akun pengelola resmi untuk memperbarui titik
            koordinat bengkel, jadwal operasional, dan verifikasi laporan warga.
          </p>

          {/* Error Alert */}
          {errorMsg && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300 text-sm mb-5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-relaxed">
                <span className="font-semibold block">Autentikasi Gagal</span>
                <span className="break-words text-xs">{errorMsg}</span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
              >
                Email Administrator
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@desajambu.go.id"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-50 dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:bg-white dark:focus:bg-[#16161a] focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:focus:ring-white/15 focus:border-zinc-900 dark:focus:border-zinc-500 transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  Kata Sandi
                </label>
                <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                  SUPABASE AUTH
                </span>
              </div>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-zinc-50 dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 focus:bg-white dark:focus:bg-[#16161a] focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:focus:ring-white/15 focus:border-zinc-900 dark:focus:border-zinc-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"
                  }
                  className="absolute right-3 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Security Verification: Kode CAPTCHA */}
            <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-captcha"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Verifikasi Kode CAPTCHA</span>
                </label>
                <span className="text-[10px] font-mono text-zinc-400 dark:text-zinc-500">
                  ANTI-BOT & SQLi GUARD
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="relative h-14 flex-1 rounded-lg bg-[#141417] border border-zinc-300 dark:border-zinc-700 overflow-hidden flex items-center justify-center">
                  {isLoadingCaptcha || !captchaImage ? (
                    <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Memuat kode...</span>
                    </div>
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={captchaImage}
                      alt="Kode CAPTCHA Keamanan Login"
                      className="h-full w-full object-contain select-none pointer-events-none"
                      draggable={false}
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={fetchCaptcha}
                  disabled={isLoadingCaptcha || isLoading}
                  title="Muat Ulang Kode CAPTCHA"
                  className="h-14 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${isLoadingCaptcha ? "animate-spin" : ""}`}
                  />
                </button>
              </div>

              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3.5 pointer-events-none" />
                <input
                  id="admin-captcha"
                  type="text"
                  value={captchaInput}
                  onChange={(e) =>
                    setCaptchaInput(
                      e.target.value.replace(/[^A-Za-z0-9]/g, "").toUpperCase(),
                    )
                  }
                  placeholder="Ketik 6 karakter kode di atas"
                  maxLength={6}
                  required
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 text-sm font-mono tracking-widest uppercase text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-600 placeholder:tracking-normal placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-zinc-900/15 dark:focus:ring-white/15 focus:border-zinc-900 dark:focus:border-zinc-500 transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || isLoadingCaptcha}
              className="w-full flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-950 font-semibold text-sm shadow-sm active:scale-[0.99] transition-all disabled:opacity-50 mt-2 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Keamanan...</span>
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
        <div className="flex items-center justify-between text-xs text-zinc-400 dark:text-zinc-500 pt-5 border-t border-zinc-100 dark:border-zinc-800/70">
          <span>Desa Jambu, Kec. Mlonggo</span>
          <span className="font-mono">KAB. JEPARA</span>
        </div>
      </div>

      {/* KOLOM KANAN: TACTICAL CARTOGRAPHIC SHOWCASE */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden bg-zinc-100 dark:bg-[#09090b] flex-col justify-between p-12 xl:p-14">
        {/* Topographic Grid Pattern */}
        <div
          className="absolute inset-0 opacity-[0.45] dark:opacity-[0.2] pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(113, 113, 122, 0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(113, 113, 122, 0.2) 1px, transparent 1px)",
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
            className="stroke-zinc-300 dark:stroke-zinc-800"
            strokeWidth="2"
          />
          <path
            d="M160 -20 L220 210 L195 430 L270 620"
            className="stroke-zinc-300 dark:stroke-zinc-800"
            strokeWidth="2"
          />
          <path
            d="M520 -20 L460 175 L540 390 L490 620"
            className="stroke-zinc-300 dark:stroke-zinc-800"
            strokeWidth="2"
          />
          <path
            d="M-40 460 L195 430 L540 390 L840 450"
            className="stroke-zinc-300 dark:stroke-zinc-800"
            strokeWidth="2"
          />

          <path
            d="M195 430 L220 210 L460 175 L540 390"
            stroke="#10B981"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="8 6"
          />

          <circle cx="195" cy="430" r="6" fill="#10B981" />
          <circle
            cx="195"
            cy="430"
            r="14"
            stroke="#10B981"
            strokeOpacity="0.3"
            strokeWidth="2"
          />

          <circle cx="220" cy="210" r="5" fill="#22D3EE" />
          <circle cx="460" cy="175" r="5" fill="#F59E0B" />
          <circle cx="540" cy="390" r="6" fill="#10B981" />
          <circle
            cx="540"
            cy="390"
            r="14"
            stroke="#10B981"
            strokeOpacity="0.3"
            strokeWidth="2"
          />
        </svg>

        {/* Top Telemetry Bar */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#111114]/90 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-600 dark:text-zinc-300 shadow-2xs">
            <Radio className="w-3.5 h-3.5 text-emerald-500" />
            <span>SISTEM SPASIAL AKTIF • OSRM ROUTING</span>
          </div>

          <div className="px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#111114]/90 border border-zinc-200 dark:border-zinc-800 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            -6.5260° S, 110.7108° E
          </div>
        </div>

        {/* Center Floating Telemetry Cards */}
        <div className="relative z-10 max-w-lg mx-auto w-full space-y-4">
          <div className="p-5 rounded-2xl bg-white/95 dark:bg-[#111114]/95 border border-zinc-200 dark:border-zinc-800 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  SIAGA DARURAT 24 JAM
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
                TERVERIFIKASI
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                  Mbah Marjan Garage
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 text-xs">
              <div>
                <span className="text-[10px] text-zinc-400 block">
                  Koordinat
                </span>
                <span className="font-mono font-semibold text-zinc-800 dark:text-zinc-200">
                  -6.5290, 110.7107
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block">
                  Estimasi Rute
                </span>
                <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                  1.2 km • 3 mnt
                </span>
              </div>
              <div>
                <span className="text-[10px] text-zinc-400 block">
                  Layanan
                </span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  Tambal & Darurat
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/90 dark:bg-[#111114]/90 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white">
                  Click-to-Pin GIS
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Kalibrasi titik spasial akurat
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/90 dark:bg-[#111114]/90 border border-zinc-200 dark:border-zinc-800 flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-900 dark:text-white">
                  Moderasi Laporan
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Validasi usulan warga desa
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Caption */}
        <div className="relative z-10 max-w-md">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white tracking-tight">
            Manajemen Data Spasial & Layanan Darurat Otomotif
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
            Terintegrasi langsung dengan peta interaktif publik, status jam buka
            real-time, dan navigasi jalur OSRM untuk masyarakat serta wisatawan
            di Desa Jambu.
          </p>
        </div>
      </div>
    </div>
  );
}
