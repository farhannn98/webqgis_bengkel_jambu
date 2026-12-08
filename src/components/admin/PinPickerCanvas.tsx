'use client';

import React, { useRef, useMemo, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { MapPin } from 'lucide-react';

interface PinPickerCanvasProps {
  latitude: number;
  longitude: number;
  onChangeLocation: (lat: number, lng: number) => void;
}

function LocationPickerEvents({
  onChangeLocation,
}: {
  onChangeLocation: (lat: number, lng: number) => void;
}) {
  useMapEvents({
    click(e) {
      onChangeLocation(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Controller agar peta otomatis pan ke posisi baru jika diinput/paste manual
function MapCenterUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    if (
      !isNaN(center[0]) &&
      !isNaN(center[1]) &&
      center[0] >= -90 &&
      center[0] <= 90 &&
      center[1] >= -180 &&
      center[1] <= 180
    ) {
      map.panTo(center, { animate: true });
    }
  }, [center, map]);
  return null;
}

const pinIcon = L.divIcon({
  html: `
    <div class="relative flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform">
      <div class="w-9 h-9 rounded-2xl bg-cyan-500 border-2 border-white shadow-xl shadow-cyan-500/30 flex items-center justify-center text-white">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
      </div>
      <div class="absolute -bottom-1.5 w-2 h-2 rotate-45 bg-cyan-500 border-r border-b border-white"></div>
    </div>
  `,
  className: 'custom-leaflet-marker',
  iconSize: [36, 42],
  iconAnchor: [18, 40],
});

export default function PinPickerCanvas({
  latitude,
  longitude,
  onChangeLocation,
}: PinPickerCanvasProps) {
  const markerRef = useRef<L.Marker | null>(null);

  const isValidCoord =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    !isNaN(latitude) &&
    !isNaN(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  const center: [number, number] = isValidCoord
    ? [latitude, longitude]
    : [-6.526, 110.7108];

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latLng = marker.getLatLng();
          onChangeLocation(latLng.lat, latLng.lng);
        }
      },
    }),
    [onChangeLocation]
  );

  return (
    <div className="relative w-full h-64 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-inner">
      <MapContainer
        center={center}
        zoom={15}
        zoomControl={true}
        className="w-full h-full"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
        />
        <LocationPickerEvents onChangeLocation={onChangeLocation} />
        <MapCenterUpdater center={center} />

        {isValidCoord ? (
          <Marker
            draggable={true}
            eventHandlers={eventHandlers}
            position={[latitude, longitude]}
            ref={markerRef}
            icon={pinIcon}
          />
        ) : null}
      </MapContainer>

      {/* Floating Info Pill */}
      <div className="absolute bottom-2 left-2 right-2 z-20 flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/90 dark:bg-[#111114]/90 backdrop-blur-md text-[11px] text-zinc-700 dark:text-zinc-300 border border-zinc-200/80 dark:border-zinc-800 pointer-events-none">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
          <span>Klik peta atau geser (drag) pin untuk mengubah posisi</span>
        </span>
        <span className="font-mono text-cyan-600 dark:text-cyan-400 font-semibold hidden sm:inline">
          {isValidCoord ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` : 'Koordinat tidak valid'}
        </span>
      </div>
    </div>
  );
}
