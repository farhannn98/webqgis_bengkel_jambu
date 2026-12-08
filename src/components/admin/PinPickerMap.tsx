'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

interface PinPickerMapProps {
  latitude: number;
  longitude: number;
  onChangeLocation: (lat: number, lng: number) => void;
}

// Dynamic import Leaflet component with ssr: false
const PinPickerCanvas = dynamic(() => import('./PinPickerCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-64 rounded-xl bg-zinc-100 dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center gap-2 text-zinc-500 dark:text-zinc-400">
      <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
      <span className="text-xs">Memuat Mini-Map Click-to-Pin...</span>
    </div>
  ),
});

export default function PinPickerMap(props: PinPickerMapProps) {
  return <PinPickerCanvas {...props} />;
}
