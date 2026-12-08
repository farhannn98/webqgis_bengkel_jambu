export type StatusVerifikasi = 'terverifikasi' | 'belum_terverifikasi';

export type StatusLaporan = 'pending' | 'disetujui' | 'ditolak';

export type JenisLaporan = 'bengkel_baru' | 'koreksi_data' | 'tutup_permanen';

export type StatusOperasionalRealtime = 'buka_24_jam' | 'buka' | 'tutup';

export interface Bengkel {
  id: string;
  nama_bengkel: string;
  latitude: number;
  longitude: number;
  alamat: string;
  jam_operasional: string;
  jam_buka: string | null;
  jam_tutup: string | null;
  hari_libur: string;
  is_24_jam: boolean;
  penggunaan_lahan: string;
  layanan: string[];
  kontak: string;
  foto_url: string | null;
  status_verifikasi: StatusVerifikasi;
  created_at: string;
  updated_at: string;
}

export interface BengkelWithDistance extends Bengkel {
  distance?: number; // dalam meter
  distanceFormatted?: string; // misal '450 m' atau '1.2 km'
  statusRealtime?: StatusOperasionalRealtime;
  statusLabel?: string; // 'Buka 24 Jam', 'Buka', 'Tutup'
}

export interface LaporanBengkel {
  id: string;
  bengkel_id: string | null;
  jenis_laporan: JenisLaporan;
  nama_bengkel: string;
  alamat: string | null;
  latitude: number | null;
  longitude: number | null;
  kontak: string | null;
  keterangan: string;
  nama_pelapor: string | null;
  kode_usulan?: string | null;
  alasan_penolakan?: string | null;
  is_24_jam?: boolean;
  jam_buka?: string | null;
  jam_tutup?: string | null;
  hari_libur?: string | null;
  jam_operasional?: string | null;
  layanan?: string[];
  foto_url?: string | null;
  status: StatusLaporan;
  created_at: string;
}

export interface FilterState {
  searchQuery: string;
  selectedCategory: string; // 'Semua', 'Buka Sekarang', '24 Jam', 'Tambal Ban', dll.
}
