import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getSupabase } from "../../../../lib/supabase";

export const runtime = "nodejs";
const MAX_PDF_SIZE = 20 * 1024 * 1024;
const BUCKET = "si-disiplin-materi";

async function ensureMaterialsBucket(storage) {
  const { data, error } = await storage.getBucket(BUCKET);
  if (data && !error) return;
  const notFound = error && String(error.statusCode) === "404";
  if (!notFound) throw error || new Error("Bucket materi tidak dapat diperiksa.");
  const { error: createError } = await storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: MAX_PDF_SIZE,
    allowedMimeTypes: ["application/pdf"],
  });
  if (createError && String(createError.statusCode) !== "409") throw createError;
}

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json({ ok: false, error: "Pilih file PDF terlebih dahulu." }, { status: 400 });
    }
    if (file.size > MAX_PDF_SIZE) {
      return NextResponse.json({ ok: false, error: "Ukuran PDF maksimal 20 MB." }, { status: 413 });
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ ok: false, error: "File yang diunggah harus berformat PDF." }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length < 5 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
      return NextResponse.json({ ok: false, error: "Isi file tidak dikenali sebagai dokumen PDF." }, { status: 400 });
    }

    const supabase = getSupabase();
    const storage = supabase.storage;
    await ensureMaterialsBucket(storage);
    const filePath = `${randomUUID()}.pdf`;
    const { error } = await storage.from(BUCKET).upload(filePath, bytes, {
      contentType: "application/pdf",
      upsert: false,
    });
    if (error) throw error;
    const { data } = storage.from(BUCKET).getPublicUrl(filePath);
    return NextResponse.json({ ok: true, url: data.publicUrl }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "PDF gagal diunggah. Coba kembali." }, { status: 500 });
  }
}
