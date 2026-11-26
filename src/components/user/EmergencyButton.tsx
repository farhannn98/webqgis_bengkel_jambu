'use client';

import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface EmergencyButtonProps {
  onTriggerSOS: () => void;
  is24JamActive?: boolean;
}

export default function EmergencyButton({
  onTriggerSOS,
  is24JamActive = false,
}: EmergencyButtonProps) {
  return (
    <button
      onClick={onTriggerSOS}
      className={`relative group flex items-center gap-2 px-3.5 py-2.5 md:px-4 md:py-3 rounded-2xl shadow-xl transition-all duration-300 ${
        is24JamActive
          ? 'bg-amber-500 text-slate-950 font-bold ring-4 ring-amber-400/40'
          : 'bg-rose-600 hover:bg-rose-700 text-white font-semibold shadow-rose-600/30'
      }`}
    >
      {/* Animated Pulse Ring */}
      <span className="absolute -inset-1 rounded-2xl bg-rose-500/40 animate-ping group-hover:opacity-100 opacity-60 pointer-events-none" />

      <ShieldAlert className="w-4 h-4 md:w-5 md:h-5 relative z-10 shrink-0" />
      <div className="relative z-10 flex flex-col text-left">
        <span className="text-[9px] uppercase font-bold tracking-wider leading-none text-rose-200">
          Layanan Siaga
        </span>
        <span className="text-[11px] md:text-xs font-extrabold tracking-tight whitespace-nowrap">
          {is24JamActive ? 'Mode Darurat Aktif' : 'SOS 24 Jam'}
        </span>
      </div>
    </button>
  );
}
