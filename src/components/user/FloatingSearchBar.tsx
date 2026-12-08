'use client';

import React from 'react';
import {
  Search,
  X,
  Sparkles,
  Clock,
  Wrench,
  ShieldAlert,
  FileSearch,
  Gauge,
  Cog,
  Disc,
  Zap,
  Droplets,
  LifeBuoy,
} from 'lucide-react';

interface FloatingSearchBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  onOpenReportModal: () => void;
  onOpenMyReportsModal: () => void;
}

const CATEGORIES = [
  { id: 'Semua', label: 'Semua', icon: Sparkles },
  { id: 'Buka Sekarang', label: 'Buka Sekarang', icon: Clock },
  { id: '24 Jam', label: 'Siaga 24 Jam', icon: ShieldAlert },
  { id: 'Servis Rutin', label: 'Servis Rutin', icon: Wrench },
  { id: 'Ganti Oli', label: 'Ganti Oli', icon: Droplets },
  { id: 'Tambal Ban', label: 'Tambal Ban', icon: Wrench },
  { id: 'Tune Up', label: 'Tune Up', icon: Gauge },
  { id: 'Sparepart', label: 'Sparepart', icon: Cog },
  { id: 'Perbaikan Rem', label: 'Perbaikan Rem', icon: Disc },
  { id: 'Servis Darurat', label: 'Servis Darurat', icon: LifeBuoy },
  { id: 'Kelistrikan Motor', label: 'Kelistrikan Motor', icon: Zap },
];

export default function FloatingSearchBar({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onOpenReportModal,
  onOpenMyReportsModal,
}: FloatingSearchBarProps) {
  return (
    <div className="flex flex-col gap-2 w-full">
      {/* Search Input Bar - Adaptive Clean Light & Deep Titanium Glass Dark */}
      <div className="relative flex items-center w-full px-3.5 py-2.5 md:px-4 md:py-3 rounded-2xl bg-white/95 dark:bg-[#121316]/95 backdrop-blur-2xl border border-black/5 dark:border-white/10 shadow-[0_15px_35px_rgba(0,0,0,0.12)] dark:shadow-[0_20px_45px_rgba(0,0,0,0.6)] text-zinc-900 dark:text-zinc-100 transition-all focus-within:ring-2 focus-within:ring-zinc-900 dark:focus-within:ring-white/30 focus-within:border-transparent">
        <Search className="w-4 h-4 text-zinc-400 dark:text-zinc-500 mr-2.5 md:mr-3 shrink-0" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari bengkel atau jalan di Desa Jambu..."
          className="w-full bg-transparent text-xs md:text-[13px] font-normal text-zinc-900 dark:text-zinc-100 focus:outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-500 tracking-tight"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="p-1 rounded-full text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Category Chips Horizontal Scroll */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isActive = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => onCategoryChange(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-all shadow-xs cursor-pointer ${
                isActive
                  ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 shadow-md font-bold'
                  : 'bg-white/90 dark:bg-[#16171b]/90 backdrop-blur-md text-zinc-600 dark:text-zinc-300 border border-black/5 dark:border-white/10 hover:bg-white dark:hover:bg-[#1e2025] hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3 h-3" />
              <span>{cat.label}</span>
            </button>
          );
        })}

        {/* Usul Bengkel & Status Usulan Quick Chips */}
        <button
          onClick={onOpenReportModal}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap bg-zinc-900/5 dark:bg-white/5 text-zinc-800 dark:text-zinc-300 border border-black/10 dark:border-white/10 backdrop-blur-md hover:bg-zinc-900/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <span>+ Usul Bengkel</span>
        </button>

        <button
          onClick={onOpenMyReportsModal}
          className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap bg-zinc-900/5 dark:bg-white/5 text-zinc-800 dark:text-zinc-300 border border-black/10 dark:border-white/10 backdrop-blur-md hover:bg-zinc-900/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <FileSearch className="w-3 h-3" />
          <span>Status Usulan</span>
        </button>
      </div>
    </div>
  );
}
