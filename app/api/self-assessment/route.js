import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";
import { normalizeClass } from "../../../lib/classes";

const SETTING_KEYS = ["self_assessment_open", "reflection_questions", "self_assessment_questions"];

async function getSettings(supabase) {
  const rows = await unwrap(supabase.from("app_settings").select("setting_key, setting_value").in("setting_key", SETTING_KEYS));
  return new Map(rows.map((row) => [row.setting_key, row.setting_value]));
}

function parseQuestions(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function GET(req) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(req.url);
    const teacher = searchParams.get("teacher") === "1";
    const settings = await getSettings(supabase);
    const isOpen = settings.get("self_assessment_open") !== "false";
    const reflectionQuestions = parseQuestions(settings.get("reflection_questions")).slice(0, 4);
    const assessmentQuestions = parseQuestions(settings.get("self_assessment_questions"));

    if (teacher) {
      const rows = await unwrap(
        supabase.from("self_assessments")
          .select("id, student_username, answers, score, created_at")
          .order("created_at", { ascending: false })
      );
      const usernames = [...new Set(rows.map((row) => row.student_username).filter(Boolean))];
      const students = usernames.length
        ? await unwrap(supabase.from("students").select("username, name, cls").in("username", usernames))
        : [];
      const byUsername = new Map(students.map((student) => [student.username.toLowerCase(), student]));
      return NextResponse.json({
        ok: true, is_open: isOpen, reflection_questions: reflectionQuestions, assessment_questions: assessmentQuestions,
        assessments: rows.map((row) => {
          const student = byUsername.get(row.student_username.toLowerCase());
          return { ...row, student_name: student?.name || row.student_username, cls: normalizeClass(student?.cls) };
        }),
      });
    }

    const username = normalizeUsername(searchParams.get("username"));
    const assessmentRows = username
      ? await unwrap(supabase.from("self_assessments").select("id, answers, score, created_at")
        .ilike("student_username", username).order("created_at", { ascending: false }).limit(1))
      : [];
    return NextResponse.json({
      ok: true, is_open: isOpen, reflection_questions: reflectionQuestions,
      assessment_questions: assessmentQuestions, assessment: assessmentRows[0] || null,
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const supabase = getSupabase();
    const body = await req.json();
    if (body.action === "set_reflection_questions") {
      const questions = Array.isArray(body.questions) ? body.questions.map((question) => String(question || "").trim()).filter(Boolean).slice(0, 4) : [];
      if (questions.length < 1) return NextResponse.json({ ok: false, error: "Masukkan minimal satu pertanyaan refleksi." }, { status: 400 });
      await unwrap(supabase.from("app_settings").upsert({
        setting_key: "reflection_questions", setting_value: JSON.stringify(questions), updated_at: new Date().toISOString(),
      }, { onConflict: "setting_key" }));
      return NextResponse.json({ ok: true, reflection_questions: questions });
    }

    if (body.action === "set_assessment_questions") {
      const questions = Array.isArray(body.questions) ? body.questions.map((question) => String(question || "").trim()).filter(Boolean).slice(0, 10) : [];
      await unwrap(supabase.from("app_settings").upsert({
        setting_key: "self_assessment_questions", setting_value: JSON.stringify(questions), updated_at: new Date().toISOString(),
      }, { onConflict: "setting_key" }));
      return NextResponse.json({ ok: true, assessment_questions: questions });
    }

    if (body.action === "set_open") {
      const isOpen = Boolean(body.is_open);
      await unwrap(supabase.from("app_settings").upsert({
        setting_key: "self_assessment_open", setting_value: String(isOpen), updated_at: new Date().toISOString(),
      }, { onConflict: "setting_key" }));
      return NextResponse.json({ ok: true, is_open: isOpen });
    }

    const username = normalizeUsername(body.username);
    const settings = await getSettings(supabase);
    const questions = parseQuestions(settings.get("self_assessment_questions"))
      .filter((question) => String(question || "").trim()).slice(0, 10);
    const rawAnswers = Array.isArray(body.answers) ? body.answers : [];
    const complete = rawAnswers.length === questions.length &&
      questions.every((_, index) => {
        const value = rawAnswers[index];
        return value !== undefined && value !== null && value !== "" &&
          Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 3;
      });
    if (!username || !questions.length) return NextResponse.json({ ok: false, error: "Self-assessment belum memiliki pertanyaan aktif." }, { status: 400 });
    if (!complete) return NextResponse.json({ ok: false, error: "Jawab seluruh pertanyaan sebelum menyimpan." }, { status: 400 });
    if (settings.get("self_assessment_open") === "false") return NextResponse.json({ ok: false, error: "Self-assessment sedang ditutup oleh Guru BK." }, { status: 403 });

    const priorRows = await unwrap(supabase.from("self_assessments").select("id, answers")
      .ilike("student_username", username).order("created_at", { ascending: false }).limit(1));
    const prior = priorRows[0];
    const priorComplete = Array.isArray(prior?.answers) && questions.every((_, index) => {
      const value = prior.answers[index];
      return value !== null && value !== undefined && value !== "" &&
        Number.isInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 3;
    });
    if (prior && priorComplete) {
      return NextResponse.json({ ok: false, error: "Self-assessment hanya dapat diisi satu kali." }, { status: 409 });
    }

    const answers = rawAnswers.map(Number);
    const score = Math.round((answers.reduce((sum, answer) => sum + answer, 0) / (answers.length * 3)) * 100);
    const query = prior
      ? supabase.from("self_assessments").update({ answers, score }).eq("id", prior.id)
      : supabase.from("self_assessments").insert({ student_username: username, answers, score });
    const assessment = await unwrap(query.select("id, answers, score, created_at").single());
    return NextResponse.json({ ok: true, assessment }, { status: 201 });
  } catch (err) {
    if (err.code === "23505") {
      return NextResponse.json({ ok: false, error: "Self-assessment hanya dapat diisi satu kali." }, { status: 409 });
    }
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
