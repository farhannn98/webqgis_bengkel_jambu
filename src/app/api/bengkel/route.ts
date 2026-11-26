import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleCorsOptions, jsonResponse } from '@/lib/cors';

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status_verifikasi');

    let query = supabase
      .from('bengkel')
      .select('*')
      .order('nama_bengkel', { ascending: true });

    if (status) {
      query = query.eq('status_verifikasi', status);
    }

    const { data, error } = await query;

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    return jsonResponse({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
    }

    const body = await request.json();

    // Validasi field yang wajib
    if (!body.nama_bengkel || body.latitude === undefined || body.longitude === undefined || !body.alamat || !body.kontak) {
      return jsonResponse(
        { error: 'Field nama_bengkel, latitude, longitude, alamat, dan kontak wajib diisi' },
        { status: 400 }
      );
    }

    const payload = {
      nama_bengkel: body.nama_bengkel,
      latitude: parseFloat(body.latitude),
      longitude: parseFloat(body.longitude),
      alamat: body.alamat,
      jam_operasional: body.jam_operasional || '08:00 - 17:00 WIB',
      jam_buka: body.jam_buka || null,
      jam_tutup: body.jam_tutup || null,
      hari_libur: body.hari_libur || '',
      is_24_jam: Boolean(body.is_24_jam),
      penggunaan_lahan: body.penggunaan_lahan || 'Jasa / Komersial',
      layanan: Array.isArray(body.layanan) ? body.layanan : ['Servis Rutin'],
      kontak: body.kontak,
      foto_url: body.foto_url || null,
      status_verifikasi: body.status_verifikasi || 'terverifikasi',
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase.from('bengkel').insert(payload).select().single();

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    return jsonResponse({ data, message: 'Bengkel berhasil ditambahkan' }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}
