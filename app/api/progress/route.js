import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";

export async function GET(req) {
  try {
    const username = normalizeUsername(new URL(req.url).searchParams.get("username"));
    if (!username) return NextResponse.json({ ok: false, error: "Username siswa wajib diisi." }, { status: 400 });
    const supabase = getSupabase();
    const [targets, assessments, quizResults, reflection] = await Promise.all([
      unwrap(supabase.from("student_targets").select("status").ilike("student_username", username)),
      unwrap(supabase.from("self_assessments").select("score, created_at").ilike("student_username", username).order("created_at", { ascending: false }).limit(1)),
      unwrap(supabase.from("quiz_results").select("score").ilike("student_username", username)),
      unwrap(supabase.from("reflections").select("q1, q2, q3, q4").ilike("student_username", username).maybeSingle()),
    ]);

    const targetSummary = {
      total: targets.length,
      completed: targets.filter((target) => target.status === "Tercapai").length,
    };
    const reflectionCount = reflection && [reflection.q1, reflection.q2, reflection.q3, reflection.q4].some((answer) => String(answer || "").trim()) ? 1 : 0;
    const quizAverage = quizResults.length
      ? Math.round(quizResults.reduce((sum, result) => sum + Number(result.score || 0), 0) / quizResults.length)
      : 0;

    const parts = [];
    if (targetSummary.total) parts.push({ value: Math.round((targetSummary.completed / targetSummary.total) * 100), weight: 0.35 });
    if (assessments.length) parts.push({ value: Number(assessments[0].score) || 0, weight: 0.30 });
    if (quizResults.length) parts.push({ value: quizAverage, weight: 0.20 });
    if (reflectionCount) parts.push({ value: 100, weight: 0.15 });
    const weight = parts.reduce((sum, part) => sum + part.weight, 0);
    const score = weight ? Math.round(parts.reduce((sum, part) => sum + part.value * part.weight, 0) / weight) : 0;

    return NextResponse.json({
      ok: true,
      score,
      has_data: parts.length > 0,
      components: {
        targets: targetSummary,
        assessment: assessments[0] || null,
        quizzes: { total: quizResults.length },
        reflection: { total: reflectionCount },
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
