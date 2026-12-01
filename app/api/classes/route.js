import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../lib/supabase";

const ALLOWED_CLASSES = new Set(["VII", "VIII", "IX"]);

export async function GET() {
  try {
    const classes = await unwrap(
      getSupabase().from("classes").select("id, name, teacher_id").order("id", { ascending: false })
    );
    return NextResponse.json({ ok: true, classes });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const supabase = getSupabase();
    const body = await req.json();
    const name = String(body.name || "").trim().toUpperCase();
    if (!ALLOWED_CLASSES.has(name)) {
      return NextResponse.json({ ok: false, error: "Nama kelas harus VII, VIII, atau IX." }, { status: 400 });
    }

    const inserted = await unwrap(
      supabase.from("classes")
        .insert({ name, teacher_id: Number(body.teacher_id) || null })
        .select("id, name, teacher_id")
        .single()
    );
    return NextResponse.json({ ok: true, class: inserted }, { status: 201 });
  } catch (err) {
    const conflict = err.code === "23505" || /duplicate key/i.test(err.message || "");
    return NextResponse.json(
      { ok: false, error: conflict ? "Kelas tersebut sudah tersedia." : err.message },
      { status: conflict ? 409 : 500 }
    );
  }
}

export async function PATCH(req) {
  try {
    const supabase = getSupabase();
    const { id, name: rawName, teacher_id } = await req.json();
    const classId = Number(id);
    const name = rawName == null ? null : String(rawName).trim().toUpperCase();
    if (!classId) return NextResponse.json({ ok: false, error: "ID kelas diperlukan." }, { status: 400 });
    if (name != null && !ALLOWED_CLASSES.has(name)) {
      return NextResponse.json({ ok: false, error: "Nama kelas harus VII, VIII, atau IX." }, { status: 400 });
    }

    const changes = {};
    if (name != null) changes.name = name;
    if (teacher_id !== undefined) changes.teacher_id = Number(teacher_id) || null;
    const updated = await unwrap(
      supabase.from("classes").update(changes).eq("id", classId).select("id, name, teacher_id").maybeSingle()
    );
    if (!updated) return NextResponse.json({ ok: false, error: "Kelas tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, class: updated });
  } catch (err) {
    const conflict = err.code === "23505" || /duplicate key/i.test(err.message || "");
    return NextResponse.json(
      { ok: false, error: conflict ? "Kelas tersebut sudah tersedia." : err.message },
      { status: conflict ? 409 : 500 }
    );
  }
}

export async function DELETE(req) {
  try {
    const { id } = await req.json();
    if (!Number(id)) return NextResponse.json({ ok: false, error: "ID kelas diperlukan." }, { status: 400 });
    await unwrap(getSupabase().from("classes").delete().eq("id", Number(id)));
    return NextResponse.json({ ok: true, message: "Kelas dihapus." });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
