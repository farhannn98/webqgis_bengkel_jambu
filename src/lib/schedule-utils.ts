import { Bengkel, StatusOperasionalRealtime } from '@/types/bengkel';

/**
 * Mendapatkan hari dan waktu saat ini dalam zona Waktu Indonesia Barat (WIB / UTC+7).
 */
export function getWIBDateTime(date: Date = new Date()): { dayName: string; currentTimeMinutes: number } {
  // Ambil waktu UTC dan tambahkan offset +7 jam (420 menit)
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const wibDate = new Date(utc + 7 * 60 * 60 * 1000);

  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const dayName = days[wibDate.getDay()];

  const hours = wibDate.getHours();
  const minutes = wibDate.getMinutes();
  const currentTimeMinutes = hours * 60 + minutes;

  return { dayName, currentTimeMinutes };
}

/**
 * Konversi string waktu "HH:mm" atau "HH:mm:ss" menjadi total menit sejak 00:00
 */
function parseTimeToMinutes(timeStr: string | null): number | null {
  if (!timeStr) return null;
  const parts = timeStr.trim().split(':');
  if (parts.length < 2) return null;
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);
  if (isNaN(hours) || isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

/**
 * Mengevaluasi status operasional bengkel secara real-time berdasarkan WIB (UTC+7).
 */
export function getBengkelRealtimeStatus(
  bengkel: Pick<Bengkel, 'is_24_jam' | 'hari_libur' | 'jam_buka' | 'jam_tutup'>,
  date: Date = new Date()
): { status: StatusOperasionalRealtime; label: string } {
  if (bengkel.is_24_jam) {
    return { status: 'buka_24_jam', label: 'Buka 24 Jam' };
  }

  const { dayName, currentTimeMinutes } = getWIBDateTime(date);

  // Periksa apakah hari ini adalah hari libur bengkel
  if (bengkel.hari_libur) {
    const holidays = bengkel.hari_libur
      .toLowerCase()
      .split(/[,/ ]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (holidays.includes(dayName.toLowerCase())) {
      return { status: 'tutup', label: `Tutup (${dayName} Libur)` };
    }
  }

  const openMinutes = parseTimeToMinutes(bengkel.jam_buka);
  const closeMinutes = parseTimeToMinutes(bengkel.jam_tutup);

  if (openMinutes === null || closeMinutes === null) {
    // Jika tidak ada data spesifik jam buka/tutup, anggap buka standar jika bukan hari libur
    return { status: 'buka', label: 'Buka' };
  }

  if (openMinutes <= closeMinutes) {
    // Normal operasional pada hari yang sama (misal 08:00 - 17:00)
    if (currentTimeMinutes >= openMinutes && currentTimeMinutes < closeMinutes) {
      return { status: 'buka', label: 'Buka' };
    }
  } else {
    // Melewati tengah malam (misal 20:00 - 04:00)
    if (currentTimeMinutes >= openMinutes || currentTimeMinutes < closeMinutes) {
      return { status: 'buka', label: 'Buka' };
    }
  }

  return { status: 'tutup', label: 'Tutup' };
}
