import { NextResponse } from "next/server";
import { getSupabase, unwrap } from "../../../../lib/supabase";
import { normalizeClass } from "../../../../lib/classes";
import { getTeacherAccount, verifyTeacherPassword } from "../../../../lib/teacher-auth";

export async function POST(req) {
  try {
    const { role, username, password } = await req.json();
    const uname = String(username || "").trim().toLowerCase();
    const pass = String(password || "");

    if (role === "Guru BK") {
      const supabase = getSupabase();
      const teacher = await getTeacherAccount(supabase);
      if (uname === teacher.username && await verifyTeacherPassword(teacher.password, pass)) {
        return NextResponse.json({
          ok: true,
          role: "guru",
          user: {
            username: teacher.username,
            name: "Bu Rina Amalia",
            jabatan: "Guru BK",
          },
        });
      }
      return NextResponse.json(
        { ok: false, error: "Username atau password Guru BK salah." },
        { status: 401 }
      );
    }

    const supabase = getSupabase();
    const rows = await unwrap(
      supabase.from("students")
        .select("id, name, username, cls, email")
        .eq("username", uname)
        .eq("password", pass)
        .limit(1)
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Username atau password salah. Gunakan akun yang terdaftar dari Guru BK." },
        { status: 401 }
      );
    }

    const s = rows[0];
    return NextResponse.json({
      ok: true,
      role: "siswa",
      user: {
        id: s.id,
        username: s.username,
        name: s.name,
        kelas: normalizeClass(s.cls),
        email: s.email || "",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Gagal memproses login" },
      { status: 500 }
    );
  }
}
