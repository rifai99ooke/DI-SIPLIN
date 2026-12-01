import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../../lib/supabase";

export async function PATCH(req, { params }) {
  try {
    const { id } = await params;
    const quizId = Number(id);
    const body = await req.json();
    if (!quizId) return NextResponse.json({ ok: false, error: "ID kuis tidak valid." }, { status: 400 });
    const changes = { updated_at: new Date().toISOString() };
    for (const key of ["title", "description", "questions", "is_published"]) {
      if (body[key] !== undefined && body[key] !== null) changes[key] = body[key];
    }
    const quiz = await unwrap(
      getSupabase().from("quizzes").update(changes).eq("id", quizId)
        .select("id, title, description, questions, is_published, updated_at").maybeSingle()
    );
    if (!quiz) return NextResponse.json({ ok: false, error: "Kuis tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, quiz });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  try {
    const { id } = await params;
    await unwrap(getSupabase().from("quizzes").delete().eq("id", Number(id)));
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
