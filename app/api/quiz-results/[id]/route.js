import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || process.env.SUPABASE_PROJECT_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_SERVICE_ROLE || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Konfigurasi database belum tersedia.");
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const { score, feedback = "" } = await request.json();
    const value = Number(score);
    if (!Number.isInteger(value) || value < 0 || value > 100) {
      return NextResponse.json({ error: "Nilai harus bilangan bulat 0 sampai 100." }, { status: 400 });
    }
    const supabase = db();
    const { data: result, error: resultError } = await supabase
      .from("quiz_results").select("id, quiz_id, answers").eq("id", id).single();
    if (resultError || !result) return NextResponse.json({ error: "Jawaban tidak ditemukan." }, { status: 404 });
    const { data: quiz, error: quizError } = await supabase
      .from("quizzes").select("questions").eq("id", result.quiz_id).single();
    if (quizError || !quiz || quiz.questions?.[0]?.type !== "essay") {
      return NextResponse.json({ error: "Penilaian manual hanya tersedia untuk kuis uraian." }, { status: 400 });
    }
    const answers = result.answers && !Array.isArray(result.answers) ? result.answers : {};
    const updatedAnswers = { ...answers, graded: true, feedback: String(feedback).trim() };
    const { data, error } = await supabase.from("quiz_results")
      .update({ score: value, answers: updatedAnswers }).eq("id", id)
      .select("id, score, answers").single();
    if (error) throw error;
    return NextResponse.json({ result: data });
  } catch (error) {
    return NextResponse.json({ error: error.message || "Gagal menyimpan nilai." }, { status: 500 });
  }
}
