import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";
import { normalizeClass } from "../../../lib/classes";

export async function GET(req) {
  try {
    const supabase = getSupabase();
    const username = normalizeUsername(new URL(req.url).searchParams.get("username"));
    if (username) {
      const targets = await unwrap(supabase.from("student_targets")
        .select("id, student_username, title, status, teacher_note, created_at, updated_at")
        .ilike("student_username", username).order("id", { ascending: false }));
      return NextResponse.json({ ok: true, targets });
    }

    const rows = await unwrap(supabase.from("student_targets")
      .select("id, student_username, title, status, teacher_note, created_at, updated_at")
      .order("updated_at", { ascending: false }));
    const usernames = [...new Set(rows.map((row) => row.student_username).filter(Boolean))];
    const students = usernames.length
      ? await unwrap(supabase.from("students").select("username, name, cls").in("username", usernames))
      : [];
    const byUsername = new Map(students.map((student) => [student.username.toLowerCase(), student]));
    return NextResponse.json({
      ok: true,
      targets: rows.map((row) => {
        const student = byUsername.get(row.student_username.toLowerCase());
        return { ...row, student_name: student?.name || row.student_username, cls: normalizeClass(student?.cls) };
      }),
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const username = normalizeUsername(body.username);
    const title = String(body.title || "").trim();
    if (!username || !title) return NextResponse.json({ ok: false, error: "Siswa dan target wajib diisi." }, { status: 400 });
    const target = await unwrap(getSupabase().from("student_targets")
      .insert({ student_username: username, title })
      .select("id, student_username, title, status, teacher_note, created_at, updated_at").single());
    return NextResponse.json({ ok: true, target }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
