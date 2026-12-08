import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { handleCorsOptions, jsonResponse } from "@/lib/cors";
import {
  encodeKeteranganWithMeta,
  extractRawMeta,
  parseLaporanRecord,
} from "@/lib/laporan-metadata";
import { LaporanBengkel } from "@/types/bengkel";

export async function OPTIONS() {
  return handleCorsOptions();
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse(
        { error: "Unauthorized: Admin authentication required" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const allowedStatuses = ["pending", "disetujui", "ditolak"];

    if (!body?.status || !allowedStatuses.includes(body.status)) {
      return jsonResponse(
        { error: "Status laporan tidak valid" },
        { status: 400 },
      );
    }

    const alasanPenolakan =
      body.status === "ditolak" && typeof body.alasan_penolakan === "string"
        ? body.alasan_penolakan.trim() || null
        : null;

    // Ambil row saat ini agar metadata (jam, layanan, foto, kode_usulan) tetap terjaga
    const { data: existing, error: fetchError } = await supabase
      .from("laporan_bengkel")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError || !existing) {
      return jsonResponse(
        { error: fetchError?.message || "Laporan tidak ditemukan" },
        { status: 404 },
      );
    }

    const { cleanKeterangan, meta } = extractRawMeta(
      (existing as LaporanBengkel).keterangan || "",
    );

    const updatedMeta = {
      ...meta,
      alasan_penolakan:
        body.status === "ditolak" ? alasanPenolakan : null,
    };

    const updatePayload = {
      status: body.status,
      alasan_penolakan: body.status === "ditolak" ? alasanPenolakan : null,
      keterangan: encodeKeteranganWithMeta(cleanKeterangan, updatedMeta),
    };

    let result = await supabase
      .from("laporan_bengkel")
      .update(updatePayload)
      .eq("id", id)
      .select()
      .single();

    if (result.error) {
      const msg = result.error.message.toLowerCase();
      const isSchemaColumnError =
        msg.includes("column") ||
        msg.includes("schema cache") ||
        result.error.code === "PGRST204" ||
        result.error.code === "42703";

      if (isSchemaColumnError) {
        result = await supabase
          .from("laporan_bengkel")
          .update({
            status: body.status,
            keterangan: encodeKeteranganWithMeta(cleanKeterangan, updatedMeta),
          })
          .eq("id", id)
          .select()
          .single();
      }
    }

    if (result.error) {
      return jsonResponse({ error: result.error.message }, { status: 500 });
    }

    return jsonResponse({
      data: parseLaporanRecord(result.data as LaporanBengkel),
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal Server Error";
    return jsonResponse({ error: message }, { status: 500 });
  }
}
