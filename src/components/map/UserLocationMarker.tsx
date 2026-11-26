'use client';

import { useEffect } from 'react';
import { Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';

interface UserLocationMarkerProps {
  position: [number, number];
  accuracy?: number;
}

export function createUserLocationIcon(): L.DivIcon {
  const html = `
    <div class="relative flex items-center justify-center cursor-pointer">
      <div class="absolute -inset-3 rounded-full bg-cyan-500/30 animate-pulse-ring"></div>
      <div class="relative flex items-center justify-center w-6 h-6 rounded-full bg-cyan-500 border-2 border-white shadow-lg shadow-cyan-500/50">
        <div class="w-2.5 h-2.5 rounded-full bg-white"></div>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
}

export default function UserLocationMarker({ position }: UserLocationMarkerProps) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.flyTo(position, 15, { animate: true, duration: 1.5 });
    }
  }, [position, map]);

  const userIcon = createUserLocationIcon();

  return (
    <Marker position={position} icon={userIcon}>
      <Popup className="glassmorphism-popup">
        <div className="p-2 text-xs font-medium text-slate-800 dark:text-slate-100">
          <p className="font-semibold text-cyan-600 dark:text-cyan-400">Lokasi Anda Saat Ini</p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Jarak bengkel dihitung dari titik ini.
          </p>
        </div>
      </Popup>
    </Marker>
  );
}
