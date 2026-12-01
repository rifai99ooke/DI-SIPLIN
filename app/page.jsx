"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck, Sparkles, GraduationCap, Users, ArrowRight,
  UserRound, Eye, EyeOff, Check,
} from "lucide-react";

function Brand({ light = false }) {
  return (
    <div className={`brand ${light ? "brand-light" : ""}`}>
      <img className="brand-logo" src="/si-disiplin-logo.png" alt="Logo SI-DISIPLIN" />
      <span className="brand-caption"><strong>Teman disiplin belajarmu</strong><small>Belajar teratur, tumbuh percaya diri.</small></span>
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState("Siswa");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, username, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal masuk. Periksa username & password.");
        return;
      }
      sessionStorage.setItem("role", data.role);
      sessionStorage.setItem("user", JSON.stringify(data.user));
      router.push(data.role === "guru" ? "/guru" : "/siswa");
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      {/* ─── LEFT PANEL ─── */}
      <div className="login-left">
        <div className="login-brand"><Brand light /></div>
        <div className="login-message">
          <span className="login-kicker"><Sparkles size={14} /> TEMAN BELAJAR HARIANMU</span>
          <h1>Bangun Disiplin,<br />Raih Prestasi<span>.</span></h1>
          <p>Kebiasaan kecil hari ini, membawa prestasi besar esok hari. Yuk mulai perjalanan disiplinmu!</p>

          {/* Illustration */}
          <div className="student-illustration">
            <div className="illus-sun" />
            <div className="illus-window"><i /><i /><i /><i /></div>
            <div className="illus-desk" />
            <div className="illus-book b1" />
            <div className="illus-book b2" />
            <div className="illus-person">
              <div className="illus-hair" />
              <div className="illus-head" />
              <div className="illus-body" />
              <div className="illus-arm" />
            </div>
            <div className="illus-plant"><i /><i /><i /><b /></div>
            <span className="illus-star star-one">✦</span>
            <span className="illus-star star-two">✧</span>
            <div className="illus-note">
              <span><Check size={12} /></span>
              <b>Belajar hari ini</b>
              <small>Progres kamu makin baik!</small>
            </div>
          </div>

          <div className="login-quote">
            <span>"</span>
            <p>Disiplin adalah jembatan antara cita-cita dan pencapaian.</p>
          </div>
        </div>

        {/* Feature chips */}
        <div className="login-features">
          <span className="feature-chip"><Check size={12} /> Pantau tugas harian</span>
          <span className="feature-chip"><Check size={12} /> Kalender deadline</span>
          <span className="feature-chip"><Check size={12} /> Grafik kedisiplinan</span>
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="login-right">
        <div className="login-card">
          <div className="mobile-brand"><Brand /></div>

          <span className="login-welcome">Selamat datang kembali 👋</span>
          <h2>Masuk ke akunmu</h2>
          <p className="login-subtitle">Lanjutkan kebiasaan baikmu hari ini.</p>

          {/* Role Switcher */}
          <div className="role-tabs">
            <button
              type="button"
              className={`role-tab ${role === "Siswa" ? "active" : ""}`}
              onClick={() => { setRole("Siswa"); setError(""); setUsername(""); setPassword(""); }}
            >
              <GraduationCap size={16} />
              <span>Siswa</span>
            </button>
            <button
              type="button"
              className={`role-tab ${role === "Guru BK" ? "active" : ""}`}
              onClick={() => { setRole("Guru BK"); setError(""); setUsername(""); setPassword(""); }}
            >
              <Users size={16} />
              <span>Guru BK</span>
            </button>
          </div>

          <form onSubmit={handleLogin}>
            <label>
              Username
              <div className="login-input">
                <UserRound size={17} />
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder={role === "Siswa" ? "contoh: ahmad" : "contoh: bu.rina"}
                  required
                />
              </div>
            </label>
            <label>
              Password
              <div className="login-input">
                <ShieldCheck size={17} />
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  required
                />
                <button type="button" className="forgot" onClick={() => setShowPass(v => !v)}>
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </label>

            {error && <div className="login-error">{error}</div>}

            <button className="btn primary login-submit" disabled={loading}>
              {loading ? "Memverifikasi..." : <>Masuk ke SI-DISIPLIN <ArrowRight size={17} /></>}
            </button>
          </form>

          <div className="login-help">
            Belum punya akun? <button onClick={() => alert("Hubungi guru BK atau admin sekolah.")}>Hubungi guru BK</button>
          </div>
          <div className="login-privacy"><ShieldCheck size={14} /> Data belajarmu tersimpan dengan aman</div>
        </div>
        <div className="login-copyright">© 2024 SI-DISIPLIN <span>·</span> Sistem Digital Monitoring Kedisiplinan Siswa</div>
      </div>
    </div>
  );
}
