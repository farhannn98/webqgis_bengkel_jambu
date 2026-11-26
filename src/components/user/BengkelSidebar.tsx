'use client';

import React, { useState } from 'react';
import { BengkelWithDistance } from '@/types/bengkel';
import {
  MapPin,
  Clock,
  ChevronUp,
  ChevronDown,
  Navigation,
  Compass,
} from 'lucide-react';

interface BengkelSidebarProps {
  bengkelList: BengkelWithDistance[];
  selectedBengkel: BengkelWithDistance | null;
  onSelectBengkel: (bengkel: BengkelWithDistance) => void;
  hasUserLocation: boolean;
}

export default function BengkelSidebar({
  bengkelList,
  selectedBengkel,
  onSelectBengkel,
  hasUserLocation,
}: BengkelSidebarProps) {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);

  return (
    <>
      {/* DESKTOP FLOATING SIDEBAR (MD+) */}
      <div className="hidden md:flex flex-col absolute top-32 left-4 bottom-8 w-[400px] z-20 pointer-events-auto">
        <div className="flex flex-col h-full rounded-2xl bg-white/95 dark:bg-[#121316]/95 backdrop-blur-2xl border border-black/5 dark:border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.18)] dark:shadow-[0_25px_60px_rgba(0,0,0,0.7)] overflow-hidden transition-colors">
          {/* Header */}
          <div className="px-5 py-4 border-b border-zinc-100 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#16171b]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-zinc-900 dark:bg-zinc-800 border border-transparent dark:border-white/10 flex items-center justify-center text-white">
                <Compass className="w-4 h-4 text-zinc-100 dark:text-cyan-400" />
              </div>
              <div>
                <h2 className="font-bold text-[14px] text-zinc-900 dark:text-white tracking-tight leading-tight">
                  Daftar Bengkel
                </h2>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  Wilayah Desa Jambu & Sekitarnya
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-100 dark:bg-white/10 text-zinc-700 dark:text-zinc-200">
                {bengkelList.length}
              </span>
              {hasUserLocation && (
                <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-500/30">
                  <Navigation className="w-2.5 h-2.5" />
                  GPS
                </span>
              )}
            </div>
          </div>

          {/* List Content */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-zinc-50/60 dark:bg-[#0d0e11]/90">
            {bengkelList.length === 0 ? (
              <div className="text-center py-16 px-4 text-zinc-400 dark:text-zinc-500">
                <p className="text-xs font-medium">Tidak ada bengkel yang sesuai filter.</p>
                <p className="text-[11px] mt-1 text-zinc-400 dark:text-zinc-500">Coba ganti kata kunci pencarian Anda.</p>
              </div>
            ) : (
              bengkelList.map((item) => (
                <BengkelCard
                  key={item.id}
                  bengkel={item}
                  isSelected={selectedBengkel?.id === item.id}
                  onClick={() => onSelectBengkel(item)}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM SHEET (< MD) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-20 pointer-events-auto">
        <div
          className={`flex flex-col bg-white dark:bg-[#121316] border-t border-black/5 dark:border-white/10 rounded-t-3xl shadow-[0_-15px_30px_rgba(0,0,0,0.15)] dark:shadow-[0_-20px_40px_rgba(0,0,0,0.8)] transition-all duration-300 ease-in-out ${
            isMobileExpanded ? 'h-[75vh]' : 'h-36'
          }`}
        >
          {/* Handle bar toggle */}
          <button
            onClick={() => setIsMobileExpanded(!isMobileExpanded)}
            className="w-full flex flex-col items-center pt-2.5 pb-2 text-zinc-400 focus:outline-none"
          >
            <div className="w-10 h-1 rounded-full bg-zinc-200 dark:bg-zinc-700 mb-2" />
            <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span>{bengkelList.length} Bengkel Terdekat</span>
              {isMobileExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronUp className="w-3.5 h-3.5" />
              )}
            </div>
          </button>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-4 pb-6 pt-1 space-y-2 bg-zinc-50/60 dark:bg-[#0d0e11]/90">
            {bengkelList.map((item) => (
              <BengkelCard
                key={item.id}
                bengkel={item}
                isSelected={selectedBengkel?.id === item.id}
                onClick={() => {
                  onSelectBengkel(item);
                  setIsMobileExpanded(false);
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function BengkelCard({
  bengkel,
  isSelected,
  onClick,
}: {
  bengkel: BengkelWithDistance;
  isSelected: boolean;
  onClick: () => void;
}) {
  const status = bengkel.statusRealtime || 'tutup';
  const is24Jam = status === 'buka_24_jam';
  const isOpen = status === 'buka';

  return (
    <div
      onClick={onClick}
      className={`p-3.5 rounded-xl cursor-pointer transition-all duration-200 border ${
        isSelected
          ? 'bg-white dark:bg-[#1c1d22] border-zinc-900 dark:border-white/40 shadow-md ring-1 ring-zinc-900 dark:ring-white/20'
          : 'bg-white dark:bg-[#15161a] hover:bg-zinc-50 dark:hover:bg-[#1a1b20] border-zinc-200/80 dark:border-white/5 hover:border-zinc-300 dark:hover:border-white/10 shadow-xs'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-[13px] text-zinc-900 dark:text-zinc-100 line-clamp-1 tracking-tight">
          {bengkel.nama_bengkel}
        </h3>

        {/* Status Badge */}
        <span
          className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
            is24Jam
              ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-300/60 dark:border-amber-500/30'
              : isOpen
              ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-500/30'
              : 'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-200/60 dark:border-rose-500/30'
          }`}
        >
          {bengkel.statusLabel || (is24Jam ? '24 Jam' : isOpen ? 'Buka' : 'Tutup')}
        </span>
      </div>

      <p className="flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 line-clamp-1">
        <MapPin className="w-3 h-3 shrink-0 text-zinc-400 dark:text-zinc-500" />
        <span>{bengkel.alamat}</span>
      </p>

      {/* Operasional & Jarak */}
      <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-600 dark:text-zinc-400 pt-2 border-t border-zinc-100 dark:border-white/5">
        <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
          <Clock className="w-3 h-3 text-zinc-400 dark:text-zinc-500" />
          <span className="truncate max-w-[190px]">{bengkel.jam_operasional}</span>
        </div>

        {bengkel.distanceFormatted ? (
          <span className="font-semibold text-zinc-900 dark:text-zinc-200 bg-zinc-100 dark:bg-white/10 px-2 py-0.5 rounded-md text-[10px]">
            {bengkel.distanceFormatted}
          </span>
        ) : null}
      </div>

      {/* Tag Layanan */}
      <div className="mt-2 flex flex-wrap gap-1">
        {bengkel.layanan.slice(0, 3).map((layanan, i) => (
          <span
            key={i}
            className="text-[9px] font-medium px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-white/5 text-zinc-600 dark:text-zinc-300 border border-zinc-200/50 dark:border-white/5"
          >
            {layanan}
          </span>
        ))}
        {bengkel.layanan.length > 3 && (
          <span className="text-[9px] text-zinc-400 dark:text-zinc-500 self-center font-medium">
            +{bengkel.layanan.length - 3}
          </span>
        )}
      </div>
    </div>
  );
}
