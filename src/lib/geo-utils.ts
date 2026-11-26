import { Bengkel } from '@/types/bengkel';

/**
 * Menghitung jarak antara dua koordinat geospasial menggunakan rumus Haversine.
 * @returns Jarak dalam meter
 */
export function calculateHaversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Radius bumi dalam meter
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Memformat jarak dalam meter ke tampilan yang mudah dibaca (misal '450 m' atau '1.2 km').
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Mengestimasi waktu tempuh berkendara sepeda motor (kecepatan rata-rata ~30-40 km/jam di jalan desa/antarkota).
 * @param distanceInMeters Jarak dalam meter
 * @returns Estimasi waktu dalam format teks, misal '3 mnt'
 */
export function estimateDriveTime(distanceInMeters: number): string {
  // Asumsi kecepatan rata-rata sepeda motor di jalan lokal = 30 km/jam (~500 m/menit)
  const minutes = Math.max(1, Math.round(distanceInMeters / 500));
  return `${minutes} mnt`;
}

/**
 * Konversi daftar data bengkel menjadi format standar GeoJSON FeatureCollection
 */
export function bengkelListToGeoJSON(bengkelList: Bengkel[]): GeoJSON.FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: bengkelList.map((item) => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [item.longitude, item.latitude],
      },
      properties: {
        id: item.id,
        nama_bengkel: item.nama_bengkel,
        alamat: item.alamat,
        jam_operasional: item.jam_operasional,
        jam_buka: item.jam_buka,
        jam_tutup: item.jam_tutup,
        hari_libur: item.hari_libur,
        is_24_jam: item.is_24_jam,
        penggunaan_lahan: item.penggunaan_lahan,
        layanan: Array.isArray(item.layanan) ? item.layanan.join(', ') : item.layanan,
        kontak: item.kontak,
        status_verifikasi: item.status_verifikasi,
        foto_url: item.foto_url,
        created_at: item.created_at,
        updated_at: item.updated_at,
      },
    })),
  };
}

/**
 * Konversi daftar data bengkel menjadi string CSV yang aman diimpor ke QGIS atau Excel
 */
export function bengkelListToCSV(bengkelList: Bengkel[]): string {
  const headers = [
    'id',
    'nama_bengkel',
    'latitude',
    'longitude',
    'alamat',
    'jam_operasional',
    'jam_buka',
    'jam_tutup',
    'hari_libur',
    'is_24_jam',
    'penggunaan_lahan',
    'layanan',
    'kontak',
    'foto_url',
    'status_verifikasi',
  ];

  const escapeCSV = (value: unknown): string => {
    if (value === null || value === undefined) return '""';
    const str = Array.isArray(value) ? value.join('; ') : String(value);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = bengkelList.map((item) =>
    [
      escapeCSV(item.id),
      escapeCSV(item.nama_bengkel),
      item.latitude,
      item.longitude,
      escapeCSV(item.alamat),
      escapeCSV(item.jam_operasional),
      escapeCSV(item.jam_buka),
      escapeCSV(item.jam_tutup),
      escapeCSV(item.hari_libur),
      item.is_24_jam ? 'true' : 'false',
      escapeCSV(item.penggunaan_lahan),
      escapeCSV(item.layanan),
      escapeCSV(item.kontak),
      escapeCSV(item.foto_url),
      escapeCSV(item.status_verifikasi),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
