"use client";

import dynamic from "next/dynamic";
import React from "react";
import { BengkelWithDistance } from "@/types/bengkel";
import { BasemapType } from "./MapControls";
import { Loader2 } from "lucide-react";

export interface MapContainerProps {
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

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 gap-3">
      <Loader2 className="w-8 h-8 animate-spin text-[#1B4EF5]" />
      <span className="text-xs font-medium tracking-wide">
        Memuat Peta Spasial Desa Jambu...
      </span>
    </div>
  ),
});

export default function MapContainer(props: MapContainerProps) {
  return <MapCanvas {...props} />;
}
