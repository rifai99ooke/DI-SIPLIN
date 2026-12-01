import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../../lib/supabase";

const FIELDS = "id, student_username, name, subject, given, deadline, date, status, tone";

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const taskId = Number(id);
    const body = await req.json();
    if (!taskId) return NextResponse.json({ ok: false, error: "ID tugas tidak valid." }, { status: 400 });
    const current = await unwrap(getSupabase().from("tasks").select(FIELDS).eq("id", taskId).maybeSingle());
    if (!current) return NextResponse.json({ ok: false, error: "Tugas tidak ditemukan." }, { status: 404 });
    const changes = {};
    for (const key of ["name", "subject", "deadline", "date", "status", "tone"]) {
      if (body[key] !== undefined) changes[key] = body[key];
    }
    const task = await unwrap(getSupabase().from("tasks").update(changes).eq("id", taskId).select(FIELDS).single());
    return NextResponse.json({ ok: true, task });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    await unwrap(getSupabase().from("tasks").delete().eq("id", Number(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
