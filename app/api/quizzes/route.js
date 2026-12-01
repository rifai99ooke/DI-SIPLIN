import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";
import { normalizeClass } from "../../../lib/classes";

function hideAnswerKey(quiz) {
  return {
    ...quiz,
    questions: (quiz.questions || []).map(({ prompt, options, type }) => ({ prompt, options, type: type || "multiple_choice" })),
  };
}

export async function GET(req) {
  try {
    const supabase = getSupabase();
    const { searchParams } = new URL(req.url);
    const teacher = searchParams.get("teacher") === "1";
    const username = normalizeUsername(searchParams.get("username"));
    const quizRows = await unwrap(
      supabase.from("quizzes").select("id, title, description, questions, is_published, updated_at")
        .order("updated_at", { ascending: false })
    );
    const quizzes = teacher ? quizRows : quizRows.filter((quiz) => quiz.is_published).map(hideAnswerKey);

    if (teacher) {
      const results = await unwrap(
        supabase.from("quiz_results").select("id, quiz_id, student_username, answers, score, created_at").order("created_at", { ascending: false })
      );
      const usernames = [...new Set(results.map((result) => result.student_username).filter(Boolean))];
      const students = usernames.length
        ? await unwrap(supabase.from("students").select("username, name, cls").in("username", usernames))
        : [];
      const studentByUsername = new Map(students.map((student) => [student.username.toLowerCase(), student]));
      const quizById = new Map(quizRows.map((quiz) => [quiz.id, quiz]));
      return NextResponse.json({
        ok: true,
        quizzes,
        results: results.map((result) => {
          const student = studentByUsername.get(result.student_username.toLowerCase());
          const quiz = quizById.get(result.quiz_id);
          const questionType = quiz?.questions?.[0]?.type === "essay" ? "essay" : "multiple_choice";
          return {
            ...result,
            quiz_title: quiz?.title || "Kuis dihapus",
            student_name: student?.name || result.student_username,
            cls: normalizeClass(student?.cls),
            question_type: questionType,
            essay_answer: questionType === "essay" ? result.answers?.response || "" : "",
            is_graded: questionType === "essay" ? Boolean(result.answers?.graded) : true,
            feedback: questionType === "essay" ? result.answers?.feedback || "" : "",
          };
        }),
      });
    }

    if (!username) return NextResponse.json({ ok: true, quizzes });
    const results = await unwrap(
      supabase.from("quiz_results").select("quiz_id, answers, score, created_at").ilike("student_username", username)
    );
    return NextResponse.json({ ok: true, quizzes, results });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const supabase = getSupabase();
    const body = await req.json();
    if (body.action === "submit") {
      const username = normalizeUsername(body.username);
      const quizId = Number(body.quiz_id);
      const quiz = await unwrap(
        supabase.from("quizzes").select("id, questions").eq("id", quizId).eq("is_published", true).maybeSingle()
      );
      if (!username || !quiz) return NextResponse.json({ ok: false, error: "Kuis tidak tersedia." }, { status: 404 });
      const questions = quiz.questions || [];
      if (!questions.length) return NextResponse.json({ ok: false, error: "Kuis ini belum memiliki pertanyaan." }, { status: 400 });
      const essay = questions.some((question) => question.type === "essay");
      if (essay && questions.some((question) => question.type !== "essay")) {
        return NextResponse.json({ ok: false, error: "Jenis soal uraian dan pilihan ganda harus dipisah dalam kuis berbeda." }, { status: 400 });
      }
      let answers;
      let score;
      if (essay) {
        const response = String(body.answers ?? "").trim();
        if (!response) return NextResponse.json({ ok: false, error: "Isi jawaban uraian sebelum mengirim." }, { status: 400 });
        answers = { type: "essay", response, graded: false, feedback: "" };
        score = 0;
      } else {
        answers = Array.isArray(body.answers) ? body.answers.map((value) => Number(value)) : [];
        if (answers.length !== questions.length || questions.some((question, index) => !Number.isInteger(answers[index]) || answers[index] < 0 || answers[index] >= (question.options || []).length)) {
          return NextResponse.json({ ok: false, error: "Jawab semua pertanyaan kuis." }, { status: 400 });
        }
        const correct = questions.filter((question, index) => Number(question.answerIndex) === answers[index]).length;
        score = Math.round((correct / questions.length) * 100);
      }
      const inserted = await supabase.from("quiz_results")
        .insert({ quiz_id: quizId, student_username: username, answers, score })
        .select("quiz_id, created_at")
        .single();
      if (inserted.error?.code === "23505") {
        return NextResponse.json({ ok: false, error: "Kuis ini sudah pernah dikerjakan dan hanya dapat dijawab satu kali." }, { status: 409 });
      }
      if (inserted.error) throw new Error(inserted.error.message);
      return NextResponse.json({ ok: true, result: { quiz_id: inserted.data.quiz_id, submitted_at: inserted.data.created_at } });
    }

    const title = String(body.title || "").trim();
    const questions = Array.isArray(body.questions) ? body.questions.slice(0, 20) : [];
    const validQuestion = (question) => {
      if (!String(question?.prompt || "").trim()) return false;
      if (question.type === "essay") return !question.options && question.answerIndex === undefined;
      return (!question.type || question.type === "multiple_choice") && Array.isArray(question.options) && question.options.length >= 2 && Number.isInteger(Number(question.answerIndex)) && Number(question.answerIndex) >= 0 && Number(question.answerIndex) < question.options.length && question.options.every((option) => String(option || "").trim());
    };
    if (!title || questions.length === 0 || questions.some((question) => !validQuestion(question)) || new Set(questions.map((question) => question.type || "multiple_choice")).size > 1) {
      return NextResponse.json({ ok: false, error: "Lengkapi judul dan isi soal sesuai jenis kuis yang dipilih." }, { status: 400 });
    }
    const quiz = await unwrap(
      supabase.from("quizzes")
        .insert({ title, description: String(body.description || ""), questions, is_published: Boolean(body.is_published) })
        .select("id, title, description, questions, is_published, updated_at")
        .single()
    );
    return NextResponse.json({ ok: true, quiz }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
