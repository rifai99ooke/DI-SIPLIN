import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../lib/supabase";

const FIELDS = "id, student_username, name, subject, given, deadline, date, status, tone";

export async function GET(req) {
  try {
    const username = normalizeUsername(new URL(req.url).searchParams.get("username"));
    let query = getSupabase().from("tasks").select(FIELDS).order("id", { ascending: false });
    if (username) query = query.ilike("student_username", username);
    const tasks = await unwrap(query);
    return NextResponse.json({ ok: true, tasks });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const body = await req.json();
    const student_username = normalizeUsername(body.student_username || "ahmad");
    const name = String(body.name || "").trim();
    const subject = String(body.subject || "Matematika");
    const given = String(body.given || "");
    const deadline = String(body.deadline || "");
    const date = Number(body.date) || 20;
    const status = String(body.status || "Belum dikerjakan");
    const tone = String(body.tone || "soon");
    if (!name || !deadline) return NextResponse.json({ ok: false, error: "Nama tugas dan deadline wajib diisi." }, { status: 400 });
    const task = await unwrap(getSupabase().from("tasks").insert({
      student_username, name, subject, given, deadline, date, status, tone,
    }).select(FIELDS).single());
    return NextResponse.json({ ok: true, task }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
