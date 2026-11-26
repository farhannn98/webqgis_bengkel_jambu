import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleCorsOptions, jsonResponse } from '@/lib/cors';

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

    return jsonResponse({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    if (!body.nama_bengkel || !body.jenis_laporan || !body.keterangan) {
      return jsonResponse(
        { error: 'Field nama_bengkel, jenis_laporan, dan keterangan wajib diisi' },
        { status: 400 }
      );
    }

    const payload = {
      bengkel_id: body.bengkel_id || null,
      jenis_laporan: body.jenis_laporan,
      nama_bengkel: body.nama_bengkel,
      alamat: body.alamat || null,
      latitude: body.latitude ? parseFloat(body.latitude) : null,
      longitude: body.longitude ? parseFloat(body.longitude) : null,
      kontak: body.kontak || null,
      keterangan: body.keterangan,
      nama_pelapor: body.nama_pelapor || null,
      status: 'pending',
    };

    const { data, error } = await supabase
      .from('laporan_bengkel')
      .insert(payload)
      .select()
      .single();

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    return jsonResponse(
      { data, message: 'Laporan berhasil dikirim dan menunggu verifikasi admin' },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}
