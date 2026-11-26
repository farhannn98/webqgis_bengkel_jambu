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
    <div className="w-full h-56 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center gap-2 text-slate-400">
      <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
      <span className="text-xs">Memuat Mini-Map Click-to-Pin...</span>
    </div>
  ),
});

export default function PinPickerMap(props: PinPickerMapProps) {
  return <PinPickerCanvas {...props} />;
}
