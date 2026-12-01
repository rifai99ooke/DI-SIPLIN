import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";
import { normalizeClass } from "../../../lib/classes";

export async function GET(req) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(req.url);
    if (searchParams.get("all") === "1") {
      const rows = await unwrap(
        supabase.from("reflections")
          .select("id, student_username, q1, q2, q3, q4, teacher_note, updated_at")
          .order("updated_at", { ascending: false })
      );
      const usernames = [...new Set(rows.map((row) => row.student_username).filter(Boolean))];
      const students = usernames.length
        ? await unwrap(supabase.from("students").select("username, name, cls").in("username", usernames))
        : [];
      const byUsername = new Map(students.map((student) => [student.username.toLowerCase(), student]));
      return NextResponse.json({
        ok: true,
        entries: rows.map((row) => {
          const student = byUsername.get(row.student_username.toLowerCase());
          return { ...row, student_name: student?.name || row.student_username, cls: normalizeClass(student?.cls) };
        }),
      });
    }

    const username = normalizeUsername(searchParams.get("username") || "ahmad");
    const [row, questionSetting] = await Promise.all([
      unwrap(supabase.from("reflections").select("q1, q2, q3, q4, teacher_note, updated_at")
        .ilike("student_username", username).maybeSingle()
      ),
      unwrap(supabase.from("app_settings").select("setting_value")
        .eq("setting_key", "reflection_questions").maybeSingle()),
    ]);
    let questions = [];
    try { questions = JSON.parse(questionSetting?.setting_value || "[]"); } catch {}
    questions = (Array.isArray(questions) ? questions : []).filter((question) => String(question || "").trim()).slice(0, 4);
    const complete = Boolean(row && questions.length && questions.every((_, index) => String(row[`q${index + 1}`] || "").trim()));
    return NextResponse.json({
      ok: true,
      reflections: row ? [row.q1, row.q2, row.q3, row.q4] : ["", "", "", ""],
      saved: complete,
      has_response: Boolean(row),
      teacher_note: row?.teacher_note || "",
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const supabase = getSupabase();
    const body = await req.json();
    if (body.action === "teacher_note") {
      const username = normalizeUsername(body.username);
      const note = String(body.teacher_note || "").trim();
      if (!username) return NextResponse.json({ ok: false, error: "Username siswa diperlukan." }, { status: 400 });
      const entry = await unwrap(
        supabase.from("reflections").update({ teacher_note: note, updated_at: new Date().toISOString() })
          .ilike("student_username", username).select("student_username, teacher_note").maybeSingle()
      );
      if (!entry) return NextResponse.json({ ok: false, error: "Jurnal siswa belum tersedia." }, { status: 404 });
      return NextResponse.json({ ok: true, entry });
    }

    const username = normalizeUsername(body.username);
    const answers = Array.isArray(body.reflections)
      ? body.reflections.slice(0, 4).map((answer) => String(answer || "").trim())
      : [];
    if (!username) return NextResponse.json({ ok: false, error: "Akun siswa tidak ditemukan." }, { status: 400 });

    const settings = await unwrap(
      supabase.from("app_settings").select("setting_value").eq("setting_key", "reflection_questions").maybeSingle()
    );
    let questions = [];
    try { questions = JSON.parse(settings?.setting_value || "[]"); } catch {}
    questions = (Array.isArray(questions) ? questions : []).filter((question) => String(question || "").trim()).slice(0, 4);
    const questionCount = questions.length;
    if (!questionCount) return NextResponse.json({ ok: false, error: "Belum ada pertanyaan jurnal dari Guru BK." }, { status: 403 });
    if (answers.length < questionCount || answers.slice(0, questionCount).some((answer) => !answer)) {
      return NextResponse.json({ ok: false, error: "Jawab semua pertanyaan jurnal sebelum mengirim." }, { status: 400 });
    }

    const current = await unwrap(supabase.from("reflections")
      .select("student_username, q1, q2, q3, q4, updated_at")
      .ilike("student_username", username).maybeSingle());
    if (current && questions.every((_, index) => String(current[`q${index + 1}`] || "").trim())) {
      return NextResponse.json({ ok: false, error: "Jurnal refleksi untuk pertanyaan ini sudah dikirim." }, { status: 409 });
    }

    const reflection = {
      q1: answers[0] || "", q2: answers[1] || "", q3: answers[2] || "", q4: answers[3] || "",
      updated_at: new Date().toISOString(),
    };
    const entry = current
      ? await unwrap(supabase.from("reflections").update(reflection)
          .ilike("student_username", username).eq("updated_at", current.updated_at)
          .select("student_username, q1, q2, q3, q4, updated_at").maybeSingle())
      : await unwrap(supabase.from("reflections").insert({ student_username: username, ...reflection })
          .select("student_username, q1, q2, q3, q4, updated_at").single());
    if (!entry) return NextResponse.json({ ok: false, error: "Jurnal berubah. Muat ulang halaman lalu coba lagi." }, { status: 409 });
    return NextResponse.json({ ok: true, saved: true });
  } catch (err) {
    if (err.code === "23505") {
      return NextResponse.json({ ok: false, error: "Jurnal refleksi sudah pernah dikirim dan tidak dapat diubah." }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
