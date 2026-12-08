import { LaporanBengkel } from "@/types/bengkel";

const META_PREFIX = "<!--GIS_META:";
const META_SUFFIX = "-->";

export interface LaporanExtendedMeta {
  kode_usulan?: string | null;
  alasan_penolakan?: string | null;
  is_24_jam?: boolean;
  jam_buka?: string | null;
  jam_tutup?: string | null;
  hari_libur?: string | null;
  jam_operasional?: string | null;
  layanan?: string[];
  foto_url?: string | null;
}

export function extractRawMeta(rawKeterangan: string): {
  cleanKeterangan: string;
  meta: LaporanExtendedMeta;
} {
  const startIdx = rawKeterangan.indexOf(META_PREFIX);
  let cleanKeterangan = rawKeterangan;
  let meta: LaporanExtendedMeta = {};

  if (startIdx !== -1) {
    const endIdx = rawKeterangan.indexOf(META_SUFFIX, startIdx);
    if (endIdx !== -1) {
      const jsonStr = rawKeterangan.slice(
        startIdx + META_PREFIX.length,
        endIdx,
      );
      try {
        meta = JSON.parse(jsonStr) as LaporanExtendedMeta;
        cleanKeterangan = (
          rawKeterangan.slice(0, startIdx) +
          rawKeterangan.slice(endIdx + META_SUFFIX.length)
        ).trim();
      } catch {
        // Biarkan keterangan asli jika JSON korup
      }
    }
  }

  return { cleanKeterangan, meta };
}

export function encodeKeteranganWithMeta(
  keterangan: string,
  meta: LaporanExtendedMeta,
): string {
  const cleanText = keterangan.trim();
  const hasAnyMeta =
    Boolean(meta.kode_usulan) ||
    Boolean(meta.alasan_penolakan) ||
    meta.is_24_jam !== undefined ||
    Boolean(meta.jam_buka) ||
    Boolean(meta.jam_tutup) ||
    Boolean(meta.hari_libur) ||
    Boolean(meta.jam_operasional) ||
    (Array.isArray(meta.layanan) && meta.layanan.length > 0) ||
    Boolean(meta.foto_url);

  if (!hasAnyMeta) return cleanText;

  const compactMeta: LaporanExtendedMeta = {};
  if (meta.kode_usulan) compactMeta.kode_usulan = meta.kode_usulan;
  if (meta.alasan_penolakan) compactMeta.alasan_penolakan = meta.alasan_penolakan;
  if (meta.is_24_jam !== undefined) compactMeta.is_24_jam = meta.is_24_jam;
  if (meta.jam_buka) compactMeta.jam_buka = meta.jam_buka;
  if (meta.jam_tutup) compactMeta.jam_tutup = meta.jam_tutup;
  if (meta.hari_libur) compactMeta.hari_libur = meta.hari_libur;
  if (meta.jam_operasional) compactMeta.jam_operasional = meta.jam_operasional;
  if (Array.isArray(meta.layanan) && meta.layanan.length > 0) {
    compactMeta.layanan = meta.layanan;
  }
  if (meta.foto_url) compactMeta.foto_url = meta.foto_url;

  return `${cleanText}\n\n${META_PREFIX}${JSON.stringify(compactMeta)}${META_SUFFIX}`;
}

export function parseLaporanRecord(raw: LaporanBengkel): LaporanBengkel {
  const { cleanKeterangan, meta } = extractRawMeta(raw.keterangan || "");
  const fallbackKode = raw.id
    ? `JMB-${raw.id.replace(/-/g, "").slice(0, 4).toUpperCase()}`
    : null;

  return {
    ...raw,
    keterangan: cleanKeterangan,
    kode_usulan: raw.kode_usulan ?? meta.kode_usulan ?? fallbackKode,
    alasan_penolakan: raw.alasan_penolakan ?? meta.alasan_penolakan ?? null,
    is_24_jam: raw.is_24_jam ?? meta.is_24_jam ?? false,
    jam_buka: raw.jam_buka ?? meta.jam_buka ?? null,
    jam_tutup: raw.jam_tutup ?? meta.jam_tutup ?? null,
    hari_libur: raw.hari_libur ?? meta.hari_libur ?? null,
    jam_operasional: raw.jam_operasional ?? meta.jam_operasional ?? null,
    layanan:
      Array.isArray(raw.layanan) && raw.layanan.length > 0
        ? raw.layanan
        : meta.layanan || [],
    foto_url: raw.foto_url ?? meta.foto_url ?? null,
  };
}
