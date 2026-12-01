import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../lib/supabase";

const allowedKinds = new Set(["material", "video", "tip"]);
const validUrl = (kind, value) => {
  if (!value) return kind === "tip";
  if (value.startsWith("/")) return kind === "material" && value.toLowerCase().endsWith(".pdf");
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    if (kind === "video") return ["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(url.hostname);
    return kind !== "material" || url.pathname.toLowerCase().endsWith(".pdf");
  } catch { return false; }
};

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const kind = searchParams.get("kind");
    const includeInactive = searchParams.get("manage") === "1";
    if (kind && !allowedKinds.has(kind)) return NextResponse.json({ ok: false, error: "Jenis konten tidak dikenal." }, { status: 400 });

    let query = getSupabase().from("learning_content")
      .select("id, kind, title, description, url, is_active, created_at, updated_at");
    if (kind) query = query.eq("kind", kind);
    if (!includeInactive) query = query.eq("is_active", true);
    query = kind
      ? query.order("created_at", { ascending: false })
      : query.order("kind", { ascending: true }).order("created_at", { ascending: false });
    const content = await unwrap(query);
    return NextResponse.json({ ok: true, content });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const kind = String(body.kind || "");
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const url = String(body.url || "").trim();
    if (!allowedKinds.has(kind) || !title) return NextResponse.json({ ok: false, error: "Jenis konten dan judul wajib diisi." }, { status: 400 });
    if (!validUrl(kind, url)) return NextResponse.json({ ok: false, error: kind === "video" ? "Gunakan tautan YouTube yang valid." : "Materi harus memakai tautan berkas PDF." }, { status: 400 });

    const item = await unwrap(
      getSupabase().from("learning_content")
        .insert({ kind, title, description, url })
        .select("id, kind, title, description, url, is_active, created_at")
        .single()
    );
    return NextResponse.json({ ok: true, item }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
