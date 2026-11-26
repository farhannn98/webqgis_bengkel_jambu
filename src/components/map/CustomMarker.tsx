import L from 'leaflet';
import { StatusOperasionalRealtime } from '@/types/bengkel';

/**
 * Membuat custom Leaflet DivIcon berbentuk pin peta elegan
 * dengan status animasi pulse.
 */
export function createBengkelIcon(
  status: StatusOperasionalRealtime,
  isSelected: boolean = false
): L.DivIcon {
  const is24Jam = status === 'buka_24_jam';
  const isOpen = status === 'buka';

  // Warna aksen berdasarkan status operasional
  // Buka 24 Jam: Oranye / Gold ring
  // Buka biasa: Hijau Emerald
  // Tutup: Merah Rose / Abu
  const primaryBg = is24Jam
    ? 'bg-amber-500 text-slate-950'
    : isOpen
    ? 'bg-emerald-500 text-white'
    : 'bg-rose-600 text-white';

  const pulseRingColor = is24Jam
    ? 'bg-amber-400'
    : isOpen
    ? 'bg-emerald-400'
    : 'bg-rose-400';

  const goldHalo = is24Jam
    ? '<div class="absolute -inset-2 rounded-full border-2 border-amber-400/80 animate-gold-beacon pointer-events-none"></div>'
    : '';

  const selectionHalo = isSelected
    ? '<div class="absolute -inset-3 rounded-full border-2 border-cyan-400 animate-ping pointer-events-none"></div>'
    : '';

  const pulseBadge = is24Jam
    ? `<span class="absolute -top-1 -right-1 flex h-3.5 w-3.5">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pulseRingColor} opacity-75"></span>
        <span class="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-400 border border-slate-950 text-[8px] font-black items-center justify-center text-slate-900 leading-none">24</span>
      </span>`
    : isOpen
    ? `<span class="absolute -top-1 -right-1 flex h-3 w-3">
        <span class="animate-ping absolute inline-flex h-full w-full rounded-full ${pulseRingColor} opacity-75"></span>
        <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-400 border border-slate-950"></span>
      </span>`
    : `<span class="absolute -top-1 -right-1 flex h-3 w-3">
        <span class="relative inline-flex rounded-full h-3 w-3 bg-rose-500 border border-slate-950"></span>
      </span>`;

  // SVG Ikon Wrench / Motor
  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
    </svg>
  `;

  const html = `
    <div class="relative flex items-center justify-center cursor-pointer transition-transform duration-300 hover:scale-110">
      ${goldHalo}
      ${selectionHalo}
      <div class="relative flex items-center justify-center w-10 h-10 rounded-2xl ${primaryBg} shadow-xl border-2 border-white/80 dark:border-slate-900/80 shadow-black/40">
        ${svgIcon}
        ${pulseBadge}
      </div>
      <div class="absolute -bottom-1.5 w-2 h-2 rotate-45 ${primaryBg} border-r border-b border-white/60 dark:border-slate-900/60"></div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: [40, 48],
    iconAnchor: [20, 44],
    popupAnchor: [0, -44],
  });
}
