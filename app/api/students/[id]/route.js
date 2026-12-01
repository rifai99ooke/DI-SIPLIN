import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../../lib/supabase";
import { normalizeClass } from "../../../../lib/classes";

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const studentId = Number(id);
    const body = await req.json();
    const supabase = getSupabase();
    const name = String(body.name || "").trim();
    const username = normalizeUsername(body.username);
    const password = String(body.password || "").trim();
    const cls = normalizeClass(body.cls || "VII");
    if (!studentId) return NextResponse.json({ ok: false, error: "ID siswa tidak valid." }, { status: 400 });
    if (!["VII", "VIII", "IX"].includes(cls)) return NextResponse.json({ ok: false, error: "Pilih kelas VII, VIII, atau IX." }, { status: 400 });
    if (!name || !username || /\s/.test(username) || password.length < 4) {
      return NextResponse.json({ ok: false, error: "Nama, username (tanpa spasi), dan password (min. 4 karakter) wajib diisi." }, { status: 400 });
    }

    const duplicates = await unwrap(supabase.from("students").select("id").ilike("username", username).neq("id", studentId).limit(1));
    if (duplicates.length) return NextResponse.json({ ok: false, error: `Username "${username}" sudah dipakai siswa lain.` }, { status: 409 });
    const classRows = await unwrap(supabase.from("classes").select("id").eq("name", cls).limit(1));
    const updated = await unwrap(supabase.from("students").update({
      name, username, password, cls, class_id: classRows[0]?.id || null,
      email: String(body.email || "").trim(), keterangan: String(body.keterangan || "").trim(),
    }).eq("id", studentId).select("id, name, username, password, cls, class_id, score, done, late, avatar, color, email, keterangan").maybeSingle());
    if (!updated) return NextResponse.json({ ok: false, error: "Siswa tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, student: updated });
  } catch (err) {
    const conflict = /duplicate key/i.test(err.message || "");
    return NextResponse.json({ ok: false, error: conflict ? "Username siswa sudah dipakai." : err.message }, { status: conflict ? 409 : 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    const deleted = await unwrap(getSupabase().from("students").delete().eq("id", Number(id)).select("id").maybeSingle());
    if (!deleted) return NextResponse.json({ ok: false, error: "Siswa tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
