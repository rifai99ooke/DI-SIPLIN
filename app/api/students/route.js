import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";
import { normalizeClass } from "../../../lib/classes";

function summarizeStudent(student, activity) {
  const tasks = activity.tasks;
  const targets = activity.targets;
  const latestAssessment = activity.assessment;
  const quizScores = activity.quizScores;
  const hasReflection = activity.reflection && [
    activity.reflection.q1, activity.reflection.q2, activity.reflection.q3, activity.reflection.q4,
  ].some((answer) => String(answer || "").trim());
  const completedTargets = targets.filter((target) => target.status === "Tercapai").length;
  const quizAverage = quizScores.length
    ? quizScores.reduce((sum, score) => sum + Number(score || 0), 0) / quizScores.length
    : 0;
  const parts = [];
  if (targets.length) parts.push({ value: (completedTargets / targets.length) * 100, weight: 0.35 });
  if (latestAssessment) parts.push({ value: Number(latestAssessment.score) || 0, weight: 0.30 });
  if (quizScores.length) parts.push({ value: quizAverage, weight: 0.20 });
  if (hasReflection) parts.push({ value: 100, weight: 0.15 });
  const totalWeight = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = totalWeight
    ? Math.round(parts.reduce((sum, part) => sum + part.value * part.weight, 0) / totalWeight)
    : 0;

  return {
    ...student,
    cls: normalizeClass(student.cls),
    done: tasks.filter((task) => task.status === "Selesai").length,
    late: tasks.filter((task) => task.status === "Terlambat").length,
    activities: targets.length + (latestAssessment ? 1 : 0) + quizScores.length + (hasReflection ? 1 : 0),
    score,
  };
}

export async function GET() {
  try {
    const supabase = getSupabase();
    const [students, tasks, targets, assessments, quizResults, reflections] = await Promise.all([
      unwrap(supabase.from("students").select("id, name, username, password, cls, class_id, avatar, color, email, keterangan").order("id", { ascending: false })),
      unwrap(supabase.from("tasks").select("student_username, status")),
      unwrap(supabase.from("student_targets").select("student_username, status")),
      unwrap(supabase.from("self_assessments").select("student_username, score, created_at").order("created_at", { ascending: false })),
      unwrap(supabase.from("quiz_results").select("student_username, score")),
      unwrap(supabase.from("reflections").select("student_username, q1, q2, q3, q4")),
    ]);

    const byUsername = new Map(students.map((student) => [student.username.toLowerCase(), {
      tasks: [], targets: [], assessment: null, quizScores: [], reflection: null,
    }]));
    const forStudent = (username) => byUsername.get(String(username || "").toLowerCase());
    for (const row of tasks) forStudent(row.student_username)?.tasks.push(row);
    for (const row of targets) forStudent(row.student_username)?.targets.push(row);
    for (const row of assessments) {
      const activity = forStudent(row.student_username);
      if (activity && !activity.assessment) activity.assessment = row;
    }
    for (const row of quizResults) forStudent(row.student_username)?.quizScores.push(row.score);
    for (const row of reflections) {
      const activity = forStudent(row.student_username);
      if (activity) activity.reflection = row;
    }

    return NextResponse.json({
      ok: true,
      students: students.map((student) => summarizeStudent(student, byUsername.get(student.username.toLowerCase()))),
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const supabase = getSupabase();
    const body = await req.json();
    const name = String(body.name || "").trim();
    const username = normalizeUsername(body.username);
    const password = String(body.password || "").trim();
    const cls = normalizeClass(body.cls || "VII");
    if (!["VII", "VIII", "IX"].includes(cls)) return NextResponse.json({ ok: false, error: "Pilih kelas VII, VIII, atau IX." }, { status: 400 });
    const email = String(body.email || "").trim();
    const keterangan = String(body.keterangan || "").trim();

    if (!name || !username || /\s/.test(username) || password.length < 4) {
      return NextResponse.json({ ok: false, error: "Nama, username (tanpa spasi), dan password (min. 4 karakter) wajib diisi." }, { status: 400 });
    }

    const duplicate = await unwrap(supabase.from("students").select("id").ilike("username", username).limit(1));
    if (duplicate.length) return NextResponse.json({ ok: false, error: `Username "${username}" sudah dipakai siswa lain.` }, { status: 409 });

    const classRows = await unwrap(supabase.from("classes").select("id").eq("name", cls).limit(1));
    const initials = name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase() || "SW";
    const colors = ["blue", "pink", "green", "purple", "orange"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const student = await unwrap(supabase.from("students").insert({
      name, username, password, cls, class_id: Number(body.class_id) || classRows[0]?.id || null,
      score: 0, done: 0, late: 0, avatar: initials, color, email, keterangan,
    }).select("id, name, username, password, cls, class_id, score, done, late, avatar, color, email, keterangan").single());
    return NextResponse.json({ ok: true, student }, { status: 201 });
  } catch (err) {
    const conflict = err.code === "23505" || /duplicate key/i.test(err.message || "");
    return NextResponse.json({ ok: false, error: conflict ? "Username siswa sudah dipakai." : err.message }, { status: conflict ? 409 : 500 });
  }
}
