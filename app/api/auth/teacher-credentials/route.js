import { NextResponse } from "next/server";
import { getSupabase, normalizeUsername, unwrap } from "../../../../lib/supabase";
import { getTeacherAccount, hashTeacherPassword, verifyTeacherPassword } from "../../../../lib/teacher-auth";

export async function POST(req) {
  try {
    const body = await req.json();
    const supabase = getSupabase();
    const account = await getTeacherAccount(supabase);
    const currentUsername = normalizeUsername(body.current_username);
    const currentPassword = String(body.current_password || "");
    if (currentUsername !== account.username || !(await verifyTeacherPassword(account.password, currentPassword))) {
      return NextResponse.json({ ok: false, error: "Username atau password saat ini tidak sesuai." }, { status: 401 });
    }

    const username = normalizeUsername(body.username);
    const password = String(body.password || "");
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
      return NextResponse.json({ ok: false, error: "Username harus 3-40 karakter tanpa spasi." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ ok: false, error: "Password baru minimal 8 karakter." }, { status: 400 });
    }

    const hashedPassword = await hashTeacherPassword(password);
    await unwrap(supabase.from("app_settings").upsert([
      { setting_key: "teacher_username", setting_value: username, updated_at: new Date().toISOString() },
      { setting_key: "teacher_password", setting_value: hashedPassword, updated_at: new Date().toISOString() },
    ], { onConflict: "setting_key" }));
    return NextResponse.json({ ok: true, username });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Gagal memperbarui kredensial Guru BK." }, { status: 500 });
  }
}
