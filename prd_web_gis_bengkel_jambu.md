# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Web GIS Pemetaan & Layanan Darurat Bengkel Sepeda Motor Desa Jambu, Kecamatan Mlonggo, Jepara

**Versi Dokumen:** 1.0  
**Target Platform:** Web Application (Desktop & Mobile Responsive) + REST API Ready untuk Integrasi Android  
**Arsitektur:** Modular Feature-Based Next.js App Router + Supabase (PostgreSQL, Storage, Auth)  
**Target Deployment:** Vercel  

---

## 1. Ringkasan Proyek & Tujuan
Membangun aplikasi **Web GIS (Geographic Information System)** interaktif untuk memetakan lokasi bengkel sepeda motor di wilayah Desa Jambu, Kecamatan Mlonggo, Kabupaten Jepara. Sistem ini dirancang untuk membantu pengendara menemukan bengkel terdekat secara *real-time* (termasuk bengkel siaga 24 jam saat kondisi darurat), memeriksa status operasional saat ini, mendapatkan navigasi rute, serta menghubungi montir via WhatsApp.

### Target Pengguna
1. **Pengguna Umum (Pengendara / Masyarakat):** Mengakses peta interaktif tanpa perlu login, mencari bengkel terdekat berdasarkan GPS, memfilter jenis layanan, melihat detail operasional, navigasi rute, panggilan darurat, dan mengirimkan laporan pembaruan data.
2. **Administrator (Pengelola Data):** Login ke dashboard terproteksi untuk mengelola data geospasial bengkel (CRUD dengan fitur *Click-to-Pin*), mengunggah foto lokasi, memverifikasi laporan warga, dan mengekspor dataset ke format **GeoJSON / CSV** untuk analisis lanjutan di QGIS.

---

## 2. Tech Stack & Dependensi Utama
* **Framework Utama:** Next.js 15+ (App Router, TypeScript)
* **Styling & Animasi:** Tailwind CSS, Framer Motion (transisi UI halus & *drawer* animasi), Lucide React (ikon modern tanpa emoji)
* **Peta & Spasial:** `leaflet`, `react-leaflet`, `@types/leaflet`
* **Backend & Database:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) — PostgreSQL, Storage Bucket, dan Auth
* **Hosting:** Vercel (Production Web & API Endpoint)

---

## 3. Arsitektur Folder & File (Modular)
Gunakan struktur direktori berikut agar setiap fitur terisolasi dan mudah dimodifikasi secara terpisah:

```text
webgis-bengkel-jambu/
├── public/
│   ├── images/                        # Fallback foto lokal (bengkel_1.jpg - bengkel_5.jpg)
│   └── geojson/                       # Opsional: batas_kecamatan_mlonggo.geojson
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── bengkel/
│   │   │   │   ├── route.ts           # GET semua bengkel (CORS enabled) & POST tambah bengkel
│   │   │   │   └── [id]/
│   │   │   │       └── route.ts       # GET detail, PUT update, DELETE hapus bengkel
│   │   │   ├── laporan/
│   │   │   │   └── route.ts           # GET laporan warga & POST kirim usulan/koreksi baru
│   │   │   └── export/
│   │   │       └── route.ts           # GET unduh dataset format GeoJSON / CSV
│   │   ├── admin/
│   │   │   ├── login/
│   │   │   │   └── page.tsx           # Halaman Login Admin (Supabase Auth)
│   │   │   └── page.tsx               # Dashboard Admin (Statistik, CRUD, Approval Laporan)
│   │   ├── globals.css                # Tailwind + override styling Leaflet & glassmorphism
│   │   ├── layout.tsx                 # Root layout, konfigurasi font & Dark/Light mode
│   │   └── page.tsx                   # Halaman utama Full-Bleed Web GIS
│   │
│   ├── components/
│   │   ├── map/
│   │   │   ├── MapWrapper.tsx         # Dynamic import wrapper (ssr: false) untuk Leaflet
│   │   │   ├── MapCanvas.tsx          # Kanvas utama MapContainer + TileLayer (Light/Dark/Satelit)
│   │   │   ├── BengkelMarkers.tsx     # Custom SVG Marker (Hijau Buka, Oranye Pulse 24 Jam, Abu Tutup)
│   │   │   ├── UserLocationPin.tsx    # Penanda titik biru posisi GPS user + radius akurasi
│   │   │   ├── MapLegend.tsx          # Legenda warna marker & kontrol switcher Basemap
│   │   │   └── PinPickerMap.tsx       # Peta mini Click-to-Pin khusus form Tambah/Edit Admin
│   │   │
│   │   ├── user/
│   │   │   ├── SearchFilterBar.tsx    # Floating search bar + filter chips kategori/status
│   │   │   ├── BengkelSidebar.tsx     # Floating sidebar desktop & swipeable bottom sheet mobile
│   │   │   ├── BengkelDetailModal.tsx # Kartu detail bengkel + tombol Rute & WhatsApp Darurat
│   │   │   ├── SosEmergencyBtn.tsx    # Tombol aksi cepat SOS menuju bengkel 24 jam terdekat
│   │   │   └── LaporModal.tsx         # Modal form lapor koreksi data / usulan bengkel warga
│   │   │
│   │   └── admin/
│   │       ├── StatsOverview.tsx      # Kartu statistik ringkasan (Total, Aktif, 24 Jam, Laporan)
│   │       ├── BengkelTable.tsx       # Tabel manajemen data bengkel + aksi Edit/Hapus/Export
│   │       ├── BengkelFormModal.tsx   # Modal Tambah/Edit bengkel + upload foto Supabase Storage
│   │       └── LaporanQueue.tsx       # Antrean verifikasi laporan warga (Setujui / Tolak)
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts              # Supabase browser client
│   │   │   └── server.ts              # Supabase server client
│   │   ├── geo-utils.ts               # Kalkulasi jarak Haversine & converter GeoJSON/CSV
│   │   └── schedule-utils.ts          # Evaluasi status Buka/Tutup real-time (WIB / UTC+7)
│   │
│   └── types/
│       └── bengkel.ts                 # TypeScript interfaces (Bengkel, Laporan, FilterState)
```

---

## 4. Skema Database & Seed Data (Supabase PostgreSQL)
Jalankan skrip SQL berikut pada **SQL Editor** di dashboard Supabase untuk membuat struktur tabel, kebijakan keamanan (RLS), dan memasukkan 5 data master bengkel Desa Jambu:

```sql
-- 1. Tabel Utama Bengkel
CREATE TABLE IF NOT EXISTS public.bengkel (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  nama_bengkel TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  alamat TEXT NOT NULL,
  jam_operasional TEXT NOT NULL,
  jam_buka TIME,
  jam_tutup TIME,
  hari_libur TEXT DEFAULT '',
  is_24_jam BOOLEAN DEFAULT FALSE,
  penggunaan_lahan TEXT DEFAULT 'Jasa / Komersial',
  layanan TEXT[] NOT NULL DEFAULT ARRAY['Servis Rutin'],
  kontak TEXT NOT NULL,
  foto_url TEXT,
  status_verifikasi TEXT DEFAULT 'terverifikasi' CHECK (status_verifikasi IN ('terverifikasi', 'belum_terverifikasi')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Tabel Laporan / Usulan Warga
CREATE TABLE IF NOT EXISTS public.laporan_bengkel (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  bengkel_id UUID REFERENCES public.bengkel(id) ON DELETE SET NULL,
  jenis_laporan TEXT NOT NULL CHECK (jenis_laporan IN ('bengkel_baru', 'koreksi_data', 'tutup_permanen')),
  nama_bengkel TEXT NOT NULL,
  alamat TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  kontak TEXT,
  keterangan TEXT NOT NULL,
  nama_pelapor TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'disetujui', 'ditolak')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Row Level Security (RLS)
ALTER TABLE public.bengkel ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laporan_bengkel ENABLE ROW LEVEL SECURITY;

-- Publik bisa membaca data bengkel & mengirim laporan warga
CREATE POLICY "Publik baca bengkel" ON public.bengkel FOR SELECT USING (true);
CREATE POLICY "Publik kirim laporan" ON public.laporan_bengkel FOR INSERT WITH CHECK (true);

-- Hanya Admin terautentikasi yang bisa CRUD bengkel & mengelola laporan
CREATE POLICY "Admin kelola bengkel" ON public.bengkel FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin kelola laporan" ON public.laporan_bengkel FOR ALL USING (auth.role() = 'authenticated');

-- 4. Seed Data 5 Bengkel Desa Jambu, Mlonggo, Jepara
INSERT INTO public.bengkel (
  nama_bengkel, latitude, longitude, alamat, jam_operasional, jam_buka, jam_tutup, hari_libur, is_24_jam, penggunaan_lahan, layanan, kontak, foto_url
) VALUES
(
  'MRJ GARAGE',
  -6.519723,
  110.710722,
  'Jl. Jepara - Bangsri RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara',
  '08:30 - 17:00 WIB',
  '08:30',
  '17:00',
  '',
  FALSE,
  'Jasa / Komersial',
  ARRAY['Servis Rutin', 'Ganti Oli', 'Tune Up', 'Sparepart'],
  '6281200000001',
  '/images/bengkel_1.jpg'
),
(
  'Mbah Marjan Garage',
  -6.529024,
  110.710795,
  'RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara',
  'Buka 24 Jam (Siaga Darurat)',
  NULL,
  NULL,
  '',
  TRUE,
  'Jasa / Komersial',
  ARRAY['Buka 24 Jam', 'Tambal Ban', 'Servis Darurat', 'Ganti Oli'],
  '6281200000002',
  '/images/bengkel_2.jpg'
),
(
  'Bengkel Amanda Motor',
  -6.526603,
  110.710349,
  'RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara',
  '08:00 - 17:00 WIB',
  '08:00',
  '17:00',
  '',
  FALSE,
  'Jasa / Komersial',
  ARRAY['Servis Ringan', 'Tambal Ban', 'Ganti Oli', 'Perbaikan Rem'],
  '6281200000003',
  '/images/bengkel_3.jpg'
),
(
  'Polo Motor',
  -6.526209,
  110.715718,
  'RW 1, Desa Jambu, Kec. Mlonggo, Kab. Jepara',
  '08:00 - 17:00 WIB (Minggu Tutup)',
  '08:00',
  '17:00',
  'Minggu',
  FALSE,
  'Jasa / Komersial',
  ARRAY['Servis Rutin', 'Sparepart', 'Ganti Oli'],
  '6281200000004',
  '/images/bengkel_4.jpg'
),
(
  'Bengkel Motor AJM',
  -6.503634,
  110.673497,
  'Blebak RT 34 RW 07, Sekuro, Kec. Mlonggo, Kab. Jepara',
  '08:00 - 17:00 WIB',
  '08:00',
  '17:00',
  '',
  FALSE,
  'Jasa / Komersial',
  ARRAY['Servis Rutin', 'Ganti Oli', 'Sparepart', 'Tune Up'],
  '6281200000005',
  '/images/bengkel_5.jpg'
);
```

---

## 5. Spesifikasi Fungsional Detail

### 5.1 Modul Pengguna Umum (Web GIS Interaktif)
1. **Peta Interaktif & Basemap Switcher:**
   * Titik tengah awal peta (*initial center*): `[-6.5230, 110.7080]` dengan *zoom level* `14`.
   * Mendukung 3 pilihan basemap yang dapat diganti pengguna:
     * **Clean Light (CartoDB Positron)** — mode terang bersih.
     * **Sleek Dark (CartoDB Dark Matter)** — otomatis aktif saat user mengaktifkan Dark Mode.
     * **Satelit (Esri World Imagery)** — tampilan citra satelit aktual wilayah Desa Jambu.
   * **Legenda Peta Interaktif:** Kotak informasi mengambang di pojok peta yang menjelaskan arti warna marker.
2. **Custom Marker & Status Real-Time (`schedule-utils.ts`):**
   * Sistem mengevaluasi waktu perangkat pengguna terhadap `jam_buka`, `jam_tutup`, `hari_libur`, dan `is_24_jam`:
     * **Oranye Amber + Animasi Pulse (`animate-ping`):** Bengkel `is_24_jam = true` (*Mbah Marjan Garage*).
     * **Hijau Emerald:** Bengkel sedang beroperasi pada jam/hari saat ini.
     * **Abu-abu Slate:** Bengkel sedang tutup atau sedang hari libur (misal *Polo Motor* pada hari Minggu).
3. **Deteksi GPS & Kalkulasi Jarak Terdekat (`geo-utils.ts`):**
   * Tombol **"Lokasi Saya"** meminta izin `navigator.geolocation`.
   * Menghitung jarak lurus menggunakan **Rumus Haversine** dari koordinat user ke setiap titik bengkel, menampilkan jarak dalam satuan meter (jika kurang dari 1 km) atau kilometer (misal `450 m` atau `1.2 km`), lalu mengurutkan kartu bengkel dari yang terdekat.
   * Jika izin GPS ditolak, sistem tetap berjalan normal tanpa error dengan urutan default.
4. **Pencarian & Quick Filter Chips:**
   * Input pencarian *real-time* berdasarkan `nama_bengkel` atau `alamat`.
   * Filter chips sekali klik: `Semua`, `Buka Sekarang`, `24 Jam`, `Tambal Ban`, `Servis Rutin`, `Ganti Oli`, `Sparepart`.
5. **Kartu Detail Bengkel & Tombol Aksi Darurat:**
   * Klik marker atau kartu daftar akan menjalankan animasi kamera `map.flyTo([lat, lng], 16)` dan membuka `BengkelDetailModal`.
   * Menampilkan foto bengkel, nama, badge status real-time, jarak dari user, alamat lengkap, jam operasional, penggunaan lahan, dan tag layanan.
   * **Tombol Rute Google Maps:** Membuka URL `https://www.google.com/maps/dir/?api=1&destination={lat},{lng}` di tab baru.
   * **Tombol Hubungi WhatsApp:** Membuka `https://wa.me/{kontak}?text={encoded_message}` berisi pesan darurat otomatis.
   * **Tombol SOS Darurat 24 Jam:** Tombol mengambang dengan aksen oranye-merah di layar utama yang langsung menyorot dan membuka detail bengkel 24 jam terdekat.
6. **Form Lapor / Koreksi Data Warga:**
   * Modal form (`LaporModal.tsx`) agar masyarakat dapat mengusulkan penambahan bengkel baru atau melaporkan perubahan jam operasional/nomor kontak.

---

### 5.2 Modul Administrator (`/admin`)
1. **Autentikasi Terproteksi (`/admin/login`):**
   * Login menggunakan email & password melalui **Supabase Auth**. Middleware/pengecekan sesi mencegah akses tanpa login ke rute `/admin`.
2. **Dashboard Statistik (`StatsOverview.tsx`):**
   * Menampilkan 4 kartu metrik: Total Bengkel, Bengkel Terverifikasi, Bengkel Siaga 24 Jam, dan Laporan Warga Menunggu Verifikasi (`pending`).
3. **Manajemen CRUD Bengkel + Click-to-Pin (`BengkelFormModal.tsx` & `PinPickerMap.tsx`):**
   * Admin dapat menambah, mengubah, dan menghapus data bengkel.
   * Form dilengkapi **peta mini interaktif (*Click-to-Pin*)**: saat Admin mengklik titik lokasi pada peta mini, input `latitude` dan `longitude` terisi otomatis.
   * **Upload Foto:** Unggah gambar bengkel langsung ke bucket Supabase Storage (`bengkel-photos`) dan menyimpan URL publiknya ke kolom `foto_url`.
4. **Antrean Verifikasi Laporan Warga (`LaporanQueue.tsx`):**
   * Menampilkan daftar laporan berstatus `pending`. Admin dapat menekan **Setujui** (otomatis memperbarui/menambah data ke tabel `bengkel` dan mengubah status laporan menjadi `disetujui`) atau **Tolak**.
5. **Ekspor Data Geospasial (`/api/export`):**
   * Tombol unduh dataset terbaru dalam format **`.geojson`** (kompatibel langsung dengan QGIS) dan **`.csv`**.

---

### 5.3 Spesifikasi REST API (Siap Konsumsi Web & Android)
Semua endpoint API menyertakan header CORS (`Access-Control-Allow-Origin: *`, `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS`) agar dapat dikonsumsi langsung oleh aplikasi Android di tahap pengembangan berikutnya.

* `GET /api/bengkel`: Mengembalikan daftar seluruh bengkel dalam format JSON standar.
* `POST /api/bengkel`: Menambahkan data bengkel baru (memerlukan sesi Admin terautentikasi).
* `PUT /api/bengkel/[id]`: Memperbarui data bengkel berdasarkan `id` (memerlukan sesi Admin).
* `DELETE /api/bengkel/[id]`: Menghapus data bengkel berdasarkan `id` (memerlukan sesi Admin).
* `GET /api/laporan` & `POST /api/laporan`: Mengambil daftar laporan (Admin) dan menerima pengiriman laporan baru dari publik.
* `GET /api/export?format=geojson|csv`: Mengunduh file `bengkel_jambu_mlonggo.geojson` atau `bengkel_jambu_mlonggo.csv`.

---

## 6. Panduan Desain UI/UX (Modern Glassmorphism Map)
* **Full-Bleed Map Viewport (`h-screen w-screen overflow-hidden`):** Kanvas peta memenuhi seluruh layar tanpa *navbar* statis yang memakan ruang vertikal.
* **Floating Glassmorphism Panels:** Semua elemen overlay (Search bar, Filter chips, Legenda, dan Sidebar daftar bengkel) menggunakan efek kaca transparan (`bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border border-white/20 dark:border-slate-700/50 shadow-xl`).
* **Responsive Adaptif:**
  * **Desktop (`>= 768px`):** Daftar bengkel tampil sebagai *floating left sidebar* (`w-96`) di bawah search bar.
  * **Mobile (`< 768px`):** Daftar bengkel tampil sebagai *bottom sheet* interaktif yang dapat diperluas atau diciutkan agar peta tetap lega.
* **Tipografi & Ikonografi:** Menggunakan font bersih (`Plus Jakarta Sans` atau `Inter`) dan ikon konsisten dari **Lucide React** (dilarang menggunakan emoji di elemen UI).

---

## 7. Variabel Environment (`.env.local`)
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

---

## 8. Kriteria Keberhasilan (Acceptance Criteria)
1. Aplikasi berhasil di-build tanpa error SSR pada Leaflet (`window is not defined` teratasi via `dynamic(..., { ssr: false })`).
2. Kelima data bengkel Desa Jambu tampil akurat di peta beserta perbedaan warna marker berdasarkan status real-time (Buka, 24 Jam, Tutup).
3. Fitur GPS berhasil menghitung dan mengurutkan jarak terdekat, serta tombol Rute Google Maps dan WhatsApp Darurat berfungsi dengan format tautan yang valid.
4. Admin dapat login, menambah/mengedit titik bengkel via *Click-to-Pin*, mengunggah foto ke Supabase Storage, memverifikasi laporan warga, serta mengunduh file `.geojson` yang valid dibuka di QGIS.
5. Proyek siap di-deploy ke **Vercel** dan endpoint `/api/bengkel` mengembalikan JSON yang dapat diakses lintas-origin (CORS) untuk integrasi aplikasi Android.