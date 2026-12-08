import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@/lib/supabase/server';
import { handleCorsOptions, jsonResponse } from '@/lib/cors';
import { encodeKeteranganWithMeta, parseLaporanRecord } from '@/lib/laporan-metadata';
import { LaporanBengkel } from '@/types/bengkel';

const TICKET_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateKodeUsulan(): string {
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += TICKET_CHARS[bytes[i] % TICKET_CHARS.length];
  }
  return `JMB-${suffix}`;
}

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    let query = supabase
      .from('laporan_bengkel')
      .select('*')
      .order('created_at', { ascending: false });

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    const normalized = ((data || []) as LaporanBengkel[]).map(parseLaporanRecord);
    return jsonResponse({ data: normalized });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    if (!body.nama_bengkel || !String(body.nama_bengkel).trim()) {
      return jsonResponse(
        { error: 'Nama bengkel wajib diisi' },
        { status: 400 }
      );
    }

    const jenisLaporan = body.jenis_laporan || 'bengkel_baru';
    const rawKeterangan =
      typeof body.keterangan === 'string' && body.keterangan.trim()
        ? body.keterangan.trim()
        : 'Usulan bengkel baru oleh warga';
    const kodeUsulan = generateKodeUsulan();

    const is24Jam = Boolean(body.is_24_jam);
    const jamBuka = !is24Jam && body.jam_buka ? String(body.jam_buka).trim() : null;
    const jamTutup = !is24Jam && body.jam_tutup ? String(body.jam_tutup).trim() : null;
    const hariLibur = !is24Jam && body.hari_libur ? String(body.hari_libur).trim() : '';
    const jamOperasional = is24Jam
      ? 'Buka 24 Jam (Siaga Darurat)'
      : jamBuka && jamTutup
        ? `${jamBuka} - ${jamTutup} WIB${hariLibur ? ` (${hariLibur} Tutup)` : ''}`
        : null;
    const layanan = Array.isArray(body.layanan)
      ? body.layanan.filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
      : [];
    const fotoUrl = typeof body.foto_url === 'string' && body.foto_url.trim() ? body.foto_url.trim() : null;

    const basePayload = {
      bengkel_id: body.bengkel_id || null,
      jenis_laporan: jenisLaporan,
      nama_bengkel: String(body.nama_bengkel).trim(),
      alamat: body.alamat || null,
      latitude: body.latitude !== null && body.latitude !== undefined && body.latitude !== '' ? parseFloat(body.latitude) : null,
      longitude: body.longitude !== null && body.longitude !== undefined && body.longitude !== '' ? parseFloat(body.longitude) : null,
      kontak: body.kontak || null,
      keterangan: rawKeterangan,
      nama_pelapor: body.nama_pelapor || null,
      status: 'pending',
    };

    const extendedPayload = {
      ...basePayload,
      kode_usulan: kodeUsulan,
      is_24_jam: is24Jam,
      jam_buka: jamBuka,
      jam_tutup: jamTutup,
      hari_libur: hariLibur || null,
      jam_operasional: jamOperasional,
      layanan,
      foto_url: fotoUrl,
    };

    let result = await supabase
      .from('laporan_bengkel')
      .insert(extendedPayload)
      .select()
      .single();

    if (result.error) {
      const msg = result.error.message.toLowerCase();
      const isSchemaColumnError =
        msg.includes('column') ||
        msg.includes('schema cache') ||
        result.error.code === 'PGRST204' ||
        result.error.code === '42703';

      if (isSchemaColumnError) {
        const fallbackPayload = {
          ...basePayload,
          keterangan: encodeKeteranganWithMeta(basePayload.keterangan, {
            kode_usulan: kodeUsulan,
            is_24_jam: is24Jam,
            jam_buka: jamBuka,
            jam_tutup: jamTutup,
            hari_libur: hariLibur || null,
            jam_operasional: jamOperasional,
            layanan,
            foto_url: fotoUrl,
          }),
        };
        result = await supabase
          .from('laporan_bengkel')
          .insert(fallbackPayload)
          .select()
          .single();
      }
    }

    if (result.error) {
      return jsonResponse({ error: result.error.message }, { status: 500 });
    }

    const parsedData = parseLaporanRecord(result.data as LaporanBengkel);

    return jsonResponse(
      { data: parsedData, message: 'Laporan berhasil dikirim dan menunggu verifikasi admin' },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}
