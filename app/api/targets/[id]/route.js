import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../../lib/supabase";

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const status = body.status == null ? null : (["Berjalan", "Tercapai"].includes(body.status) ? body.status : null);
    const changes = { updated_at: new Date().toISOString() };
    if (status !== null) changes.status = status;
    if (body.teacher_note != null) changes.teacher_note = body.teacher_note;
    const target = await unwrap(getSupabase().from("student_targets").update(changes).eq("id", Number(id))
      .select("id, student_username, title, status, teacher_note, updated_at").maybeSingle());
    if (!target) return NextResponse.json({ ok: false, error: "Target tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, target });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    await unwrap(getSupabase().from("student_targets").delete().eq("id", Number(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
