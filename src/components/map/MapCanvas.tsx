"use client";

import React from "react";
import {
  MapContainer as LeafletMap,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import { BengkelWithDistance } from "@/types/bengkel";
import { createBengkelIcon } from "./CustomMarker";
import UserLocationMarker from "./UserLocationMarker";
import MapControls, { BasemapType } from "./MapControls";
import RouteLayer from "./RouteLayer";
import { MapPin, Navigation, ArrowUpRight } from "lucide-react";

interface MapCanvasProps {
  bengkelList: BengkelWithDistance[];
  selectedBengkel: BengkelWithDistance | null;
  onSelectBengkel: (bengkel: BengkelWithDistance) => void;
  userLocation: [number, number] | null;
  currentBasemap: BasemapType;
  onBasemapChange: (basemap: BasemapType) => void;
  onLocateMe: () => void;
  isLocating: boolean;
  routeCoordinates?: [number, number][];
  routeOrigin?: [number, number] | null;
}

const DEFAULT_CENTER: [number, number] = [-6.523, 110.708];
const DEFAULT_ZOOM = 14;

const BASEMAP_URLS: Record<BasemapType, { url: string; attribution: string }> =
  {
    dark: {
      // <-- UBAH INI: Pakai OpenStreetMap standar (diubah jadi gelap lewat CSS filter)
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
    positron: {
      url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
    satellite: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution:
        "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community",
    },
  };

function MapPanController({ target }: { target: [number, number] | null }) {
  const map = useMap();
  React.useEffect(() => {
    if (target) {
      map.flyTo(target, 16, { animate: true, duration: 1.2 });
    }
  }, [target, map]);
  return null;
}

export default function MapCanvas({
  bengkelList,
  selectedBengkel,
  onSelectBengkel,
  userLocation,
  currentBasemap,
  onBasemapChange,
  onLocateMe,
  isLocating,
  routeCoordinates = [],
  routeOrigin = null,
}: MapCanvasProps) {
  const activeTile = BASEMAP_URLS[currentBasemap] || BASEMAP_URLS.dark;

  return (
    <div className="relative w-full h-full">
      <LeafletMap
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        // <-- UBAH INI: Aktifkan class dark-map-tiles khusus saat mode dark dipilih
        className={`w-full h-full ${currentBasemap === "dark" ? "dark-map-tiles" : ""}`}
      >
        <TileLayer
          key={currentBasemap}
          url={activeTile.url}
          attribution={activeTile.attribution}
          maxZoom={19}
        />{" "}
        {/* In-App OSRM Route Polyline */}
        {routeCoordinates.length > 0 && (
          <RouteLayer coordinates={routeCoordinates} origin={routeOrigin} />
        )}
        {/* User Location GPS Pin */}
        {userLocation && <UserLocationMarker position={userLocation} />}
        {/* Pan Camera to Selected Bengkel (hanya jika tidak sedang menampilkan rute) */}
        {selectedBengkel && routeCoordinates.length === 0 && (
          <MapPanController
            target={[selectedBengkel.latitude, selectedBengkel.longitude]}
          />
        )}
        {/* Bengkel Markers */}
        {bengkelList.map((bengkel) => {
          const isSelected = selectedBengkel?.id === bengkel.id;
          const status = bengkel.statusRealtime || "tutup";
          const markerIcon = createBengkelIcon(status, isSelected);

          return (
            <Marker
              key={bengkel.id}
              position={[bengkel.latitude, bengkel.longitude]}
              icon={markerIcon}
              eventHandlers={{
                click: () => onSelectBengkel(bengkel),
              }}
            >
              <Popup className="glassmorphism-popup">
                <div className="p-3.5 min-w-[210px] max-w-[260px] text-zinc-900 dark:text-zinc-100">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h4 className="font-semibold text-[13px] text-zinc-900 dark:text-white tracking-tight leading-snug">
                      {bengkel.nama_bengkel}
                    </h4>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                        status === "buka_24_jam"
                          ? "bg-amber-100 dark:bg-amber-500/20 text-amber-900 dark:text-amber-400 border border-amber-300 dark:border-amber-500/30"
                          : status === "buka"
                            ? "bg-emerald-50 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30"
                            : "bg-rose-50 dark:bg-rose-500/20 text-rose-800 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30"
                      }`}
                    >
                      {bengkel.statusLabel ||
                        (status === "buka_24_jam"
                          ? "24 Jam"
                          : status === "buka"
                            ? "Buka"
                            : "Tutup")}
                    </span>
                  </div>

                  <p className="flex items-start gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 leading-normal line-clamp-2 mb-3">
                    <MapPin className="w-3 h-3 shrink-0 text-zinc-400 dark:text-zinc-500 mt-0.5" />
                    <span>{bengkel.alamat}</span>
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-white/10 text-[11px]">
                    <span className="text-zinc-500 dark:text-zinc-400 font-medium">
                      {bengkel.distanceFormatted ? (
                        <span className="text-zinc-900 dark:text-white font-semibold flex items-center gap-1">
                          <Navigation className="w-2.5 h-2.5 text-zinc-500 dark:text-zinc-400" />
                          {bengkel.distanceFormatted}
                        </span>
                      ) : (
                        bengkel.jam_operasional
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectBengkel(bengkel);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-900 dark:text-white hover:text-[#1B4EF5] dark:hover:text-zinc-300 underline underline-offset-2 transition-colors cursor-pointer"
                    >
                      <span>Detail</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
        {/* Custom Map Controls */}
        <MapControls
          currentBasemap={currentBasemap}
          onBasemapChange={onBasemapChange}
          onLocateMe={onLocateMe}
          isLocating={isLocating}
          defaultCenter={DEFAULT_CENTER}
          defaultZoom={DEFAULT_ZOOM}
        />
      </LeafletMap>
    </div>
  );
}
