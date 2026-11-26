import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleCorsOptions, jsonResponse } from '@/lib/cors';

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('bengkel')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      return jsonResponse({ error: 'Bengkel tidak ditemukan atau terjadi kesalahan' }, { status: 404 });
    }

    return jsonResponse({ data });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
    }

    const body = await request.json();

    const updatePayload: Record<string, unknown> = {
      ...body,
      updated_at: new Date().toISOString(),
    };

    delete updatePayload.id;
    delete updatePayload.created_at;

    if (updatePayload.latitude !== undefined) {
      updatePayload.latitude = parseFloat(String(updatePayload.latitude));
    }
    if (updatePayload.longitude !== undefined) {
      updatePayload.longitude = parseFloat(String(updatePayload.longitude));
    }

    const { data, error } = await supabase
      .from('bengkel')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    return jsonResponse({ data, message: 'Bengkel berhasil diperbarui' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: 'Unauthorized: Admin authentication required' }, { status: 401 });
    }

    const { error } = await supabase.from('bengkel').delete().eq('id', id);

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    return jsonResponse({ message: 'Bengkel berhasil dihapus' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}
