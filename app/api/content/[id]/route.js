import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../../lib/supabase";

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const supabase = getSupabase();
    const itemId = Number(id);
    if (!itemId) return NextResponse.json({ ok: false, error: "ID konten tidak valid." }, { status: 400 });

    if (body.url != null) {
      const current = await unwrap(supabase.from("learning_content").select("kind").eq("id", itemId).maybeSingle());
      if (!current) return NextResponse.json({ ok: false, error: "Konten tidak ditemukan." }, { status: 404 });
      const url = String(body.url).trim();
      let valid = current.kind === "tip" && !url;
      if (url.startsWith("/")) valid = current.kind === "material" && url.toLowerCase().endsWith(".pdf");
      else if (url) {
        try {
          const parsed = new URL(url);
          valid = parsed.protocol === "https:" && (current.kind === "video"
            ? ["youtube.com", "www.youtube.com", "youtu.be", "m.youtube.com"].includes(parsed.hostname)
            : current.kind !== "material" || parsed.pathname.toLowerCase().endsWith(".pdf"));
        } catch { valid = false; }
      }
      if (!valid) return NextResponse.json({ ok: false, error: "Tautan tidak sesuai dengan jenis konten." }, { status: 400 });
    }

    const changes = { updated_at: new Date().toISOString() };
    for (const key of ["title", "description", "url", "is_active"]) {
      if (body[key] !== undefined && body[key] !== null) changes[key] = body[key];
    }
    const item = await unwrap(
      supabase.from("learning_content").update(changes).eq("id", itemId)
        .select("id, kind, title, description, url, is_active").maybeSingle()
    );
    if (!item) return NextResponse.json({ ok: false, error: "Konten tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, item });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    await unwrap(getSupabase().from("learning_content").delete().eq("id", Number(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
