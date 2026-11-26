import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { bengkelListToGeoJSON, bengkelListToCSV } from '@/lib/geo-utils';
import { corsHeaders, handleCorsOptions, jsonResponse } from '@/lib/cors';
import { Bengkel } from '@/types/bengkel';

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const format = (searchParams.get('format') || 'geojson').toLowerCase();

    const { data, error } = await supabase
      .from('bengkel')
      .select('*')
      .order('nama_bengkel', { ascending: true });

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    const bengkelList = (data || []) as Bengkel[];

    if (format === 'csv') {
      const csvData = bengkelListToCSV(bengkelList);
      return new NextResponse(csvData, {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="bengkel_jambu_mlonggo.csv"',
        },
      });
    }

    // Default to GeoJSON
    const geojsonData = bengkelListToGeoJSON(bengkelList);
    return new NextResponse(JSON.stringify(geojsonData, null, 2), {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/geo+json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="bengkel_jambu_mlonggo.geojson"',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return jsonResponse({ error: message }, { status: 500 });
  }
}
