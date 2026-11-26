'use client';

import React from 'react';
import { useMap } from 'react-leaflet';
import { Layers, RotateCcw, Plus, Minus, Navigation } from 'lucide-react';

export type BasemapType = 'dark' | 'positron' | 'satellite';

interface MapControlsProps {
  currentBasemap: BasemapType;
  onBasemapChange: (basemap: BasemapType) => void;
  onLocateMe: () => void;
  isLocating?: boolean;
  defaultCenter: [number, number];
  defaultZoom: number;
}

export default function MapControls({
  currentBasemap,
  onBasemapChange,
  onLocateMe,
  isLocating = false,
  defaultCenter,
  defaultZoom,
}: MapControlsProps) {
  const map = useMap();
  const [showBasemapMenu, setShowBasemapMenu] = React.useState(false);

  const handleZoomIn = () => map.zoomIn();
  const handleZoomOut = () => map.zoomOut();

  const handleResetView = () => {
    map.flyTo(defaultCenter, defaultZoom, { animate: true, duration: 1.2 });
  };

  const basemapOptions: { id: BasemapType; label: string; desc: string }[] = [
    { id: 'dark', label: 'Dark Matter', desc: 'Kontras tinggi malam' },
    { id: 'positron', label: 'Positron Light', desc: 'Minimalis terang' },
    { id: 'satellite', label: 'Satelit Esri', desc: 'Citra foto udara nyata' },
  ];

  return (
    <div className="absolute right-4 bottom-24 md:bottom-8 z-30 flex flex-col items-end gap-2 pointer-events-auto">
      {/* Basemap Options Popover */}
      {showBasemapMenu && (
        <div className="mb-2 w-52 p-2 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-white/20 dark:border-slate-800 shadow-2xl space-y-1 animate-in fade-in zoom-in-95 duration-200">
          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" /> Pilih Jenis Peta
          </div>
          {basemapOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                onBasemapChange(opt.id);
                setShowBasemapMenu(false);
              }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                currentBasemap === opt.id
                  ? 'bg-cyan-500/15 text-cyan-500 dark:text-cyan-400 font-semibold border border-cyan-500/30'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <div>{opt.label}</div>
              <div className="text-[10px] text-slate-400 font-normal">{opt.desc}</div>
            </button>
          ))}
        </div>
      )}

      {/* Button Group Control */}
      <div className="flex flex-col bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-white/20 dark:border-slate-800/80 rounded-2xl shadow-xl overflow-hidden divide-y divide-slate-200/50 dark:divide-slate-800/60">
        {/* Switch Basemap Toggle */}
        <button
          onClick={() => setShowBasemapMenu(!showBasemapMenu)}
          title="Ganti Jenis Basemap"
          className="p-3 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
        >
          <Layers className="w-5 h-5" />
        </button>

        {/* GPS Locate Me */}
        <button
          onClick={onLocateMe}
          disabled={isLocating}
          title="Temukan Lokasi Saya (GPS)"
          className={`p-3 transition-colors ${
            isLocating
              ? 'text-cyan-500 animate-spin'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80'
          }`}
        >
          <Navigation className="w-5 h-5" />
        </button>

        {/* Reset View */}
        <button
          onClick={handleResetView}
          title="Reset Sudut Pandang Awal"
          className="p-3 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Zoom In */}
        <button
          onClick={handleZoomIn}
          title="Perbesar Peta"
          className="p-3 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* Zoom Out */}
        <button
          onClick={handleZoomOut}
          title="Perkecil Peta"
          className="p-3 text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 transition-colors"
        >
          <Minus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
