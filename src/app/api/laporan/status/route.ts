import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleCorsOptions, jsonResponse } from "@/lib/cors";
import { parseLaporanRecord } from "@/lib/laporan-metadata";
import { LaporanBengkel } from "@/types/bengkel";

export async function OPTIONS() {
  return handleCorsOptions();
}

function toPublicStatusItem(raw: LaporanBengkel) {
  const parsed = parseLaporanRecord(raw);
  return {
    id: parsed.id,
    kode_usulan: parsed.kode_usulan || null,
    nama_bengkel: parsed.nama_bengkel,
    alamat: parsed.alamat,
    jenis_laporan: parsed.jenis_laporan,
    status: parsed.status,
    alasan_penolakan: parsed.alasan_penolakan || null,
    created_at: parsed.created_at,
  };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("ids") || "";
    const codeParam = (searchParams.get("code") || "").trim().toUpperCase();

    const ids = idsParam
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^[0-9a-fA-F-]{36}$/.test(s))
      .slice(0, 20);

    if (ids.length === 0 && !codeParam) {
      return jsonResponse({ data: [] });
    }

    if (codeParam) {
      if (!/^JMB-[A-Z0-9]{4,8}$/.test(codeParam)) {
        return jsonResponse(
          { error: "Format kode usulan tidak valid (contoh: JMB-4A2K)." },
          { status: 400 },
        );
      }

      // Cari berdasarkan kolom kode_usulan jika tersedia, atau fallback dari keterangan GIS_META
      let result = await supabase
        .from("laporan_bengkel")
        .select("*")
        .or(`kode_usulan.eq.${codeParam},keterangan.ilike.%${codeParam}%`)
        .order("created_at", { ascending: false })
        .limit(5);

      if (result.error) {
        const msg = result.error.message.toLowerCase();
        if (msg.includes("column") || msg.includes("schema cache")) {
          result = await supabase
            .from("laporan_bengkel")
            .select("*")
            .ilike("keterangan", `%${codeParam}%`)
            .order("created_at", { ascending: false })
            .limit(5);
        }
      }

      if (result.error) {
        return jsonResponse({ error: result.error.message }, { status: 500 });
      }

      const matched = ((result.data || []) as LaporanBengkel[])
        .map(parseLaporanRecord)
        .filter((r) => (r.kode_usulan || "").toUpperCase() === codeParam)
        .map(toPublicStatusItem);

      return jsonResponse({ data: matched });
    }

    const { data, error } = await supabase
      .from("laporan_bengkel")
      .select("*")
      .in("id", ids)
      .order("created_at", { ascending: false });

    if (error) {
      return jsonResponse({ error: error.message }, { status: 500 });
    }

    const result = ((data || []) as LaporanBengkel[]).map(toPublicStatusItem);
    return jsonResponse({ data: result });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal Server Error";
    return jsonResponse({ error: message }, { status: 500 });
  }
}
