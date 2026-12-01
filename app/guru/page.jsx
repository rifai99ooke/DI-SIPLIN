"use client";
import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getIndonesiaDateParts, TodayDate } from "../DateLabels";
import { TeacherAssessmentManager, TeacherJournalManager, TeacherResourceManager, TeacherTargetsManager } from "./TeacherModules";
import { TeacherQuizManager } from "./TeacherQuizManager";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CalendarDays,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  Clock3, Download, Ellipsis, Eye, EyeOff, FileText, Filter, GraduationCap, KeyRound, LayoutDashboard,
  LogOut, Menu, MessageSquareText, Pencil, Plus, Search,
  Settings, ShieldCheck, Sparkles, Target, Trash2, TrendingUp, UserRound, Users, X, XCircle,
  Video, ClipboardCheck, Flag, FileQuestion, School, Library, CirclePlay,
  Lightbulb,
} from "lucide-react";

/* â”€â”€â”€ NAV â”€â”€â”€ */
const navItems = [
  { label: "Dashboard Utama", icon: LayoutDashboard },
  { label: "Manajemen Kelas", icon: School },
  { label: "Data Siswa", icon: Users },
  { label: "Materi Pembelajaran", icon: BookOpen },
  { label: "Video Pembelajaran", icon: Video },
  { label: "Tips Disiplin", icon: Lightbulb },
  { label: "Self-Assessment", icon: ClipboardCheck },
  { label: "Target Disiplin", icon: Flag },
  { label: "Jurnal Refleksi", icon: MessageSquareText },
  { label: "Kuis dan Evaluasi", icon: FileQuestion },
  { label: "Laporan", icon: FileText },
  { label: "Pengaturan", icon: Settings },
];

/* â”€â”€â”€ INITIAL DATA â”€â”€â”€ */
const sampleTasks = [
  { id: 1, name: "Membuat rangkuman sistem pencernaan", subject: "IPA", deadline: "2024-11-20", date: 20, status: "Belum dikerjakan", tone: "soon" },
  { id: 2, name: "Latihan soal persamaan linear",       subject: "Matematika", deadline: "2024-11-19", date: 19, status: "Dikerjakan",    tone: "working" },
  { id: 3, name: "Menulis pengalaman liburan",           subject: "Bahasa Indonesia", deadline: "2024-11-18", date: 18, status: "Selesai",   tone: "done" },
  { id: 4, name: "Menghafal kosakata Unit 3",            subject: "Bahasa Inggris",   deadline: "2024-11-17", date: 17, status: "Terlambat", tone: "late" },
  { id: 5, name: "Menggambar peta Indonesia",            subject: "IPS",  deadline: "2024-11-22", date: 22, status: "Belum dikerjakan", tone: "soon" },
];

/* â”€â”€â”€ HELPERS â”€â”€â”€ */
function fmt(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Ags","Sep","Okt","Nov","Des"];
  return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
}

function Brand() {
  return (
    <div className="brand">
      <img className="brand-logo" src="/si-disiplin-logo.png" alt="Logo SI-DISIPLIN" />
      <span className="brand-caption"><strong>Teman disiplin belajarmu</strong><small>Belajar teratur, tumbuh percaya diri.</small></span>
    </div>
  );
}
function Avatar({ initials = "AF", color = "blue", size = "" }) { return <span className={`avatar ${color} ${size}`}>{initials}</span>; }
function Badge({ children, tone = "neutral" }) { return <span className={`badge ${tone}`}><i />{children}</span>; }
function Progress({ value, color = "blue" }) { return <div className={`progress ${color}`}><span style={{ width: `${value}%` }} /></div>; }
function SectionTitle({ eyebrow, title, text, action }) {
  return (
    <div className="section-title">
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2>{text && <p>{text}</p>}</div>
      {action}
    </div>
  );
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   MAIN EXPORT
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
export default function GuruPage() {
  const router = useRouter();
  const [user, setUser]       = useState({ name: "Bu Rina Amalia", jabatan: "Guru BK" });
  const [page, setPage]       = useState("Dashboard Utama");
  const [mobileMenu, setMobileMenu] = useState(false);

  /* Students CRUD */
  const [students, setStudents]           = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editStudent, setEditStudent]     = useState(null);
  const [showPw, setShowPw]               = useState(false);
  const [modalError, setModalError]       = useState("");
  const [savingStudent, setSavingStudent] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch]   = useState("");
  const [filterCls, setFilterCls] = useState("Semua kelas");

  /* Calendar */
  const [selectedDate, setSelectedDate] = useState(() => getIndonesiaDateParts().day);
  const [month, setMonth]     = useState(() => getIndonesiaDateParts().month);
  const [calendarYear, setCalendarYear] = useState(() => getIndonesiaDateParts().year);

  const [toast, setToast]     = useState("");
  const [toastType, setToastType] = useState("success");

  /* Auth guard & load students from the application API */
  useEffect(() => {
    const role = sessionStorage.getItem("role");
    const u    = sessionStorage.getItem("user");
    if (role !== "guru") { router.replace("/"); return; }
    if (u) { const account = JSON.parse(u); const displayName = localStorage.getItem(`si-disiplin-guru-name:${account.username || ""}`); setUser({ ...account, name: displayName || account.name }); }

    fetch("/api/students")
      .then(r => r.json())
      .then(data => {
        if (data.ok && Array.isArray(data.students)) setStudents(data.students);
        else flash(data.error || "Gagal memuat data siswa.", "warning");
      })
      .catch(() => flash("Gagal terhubung ke database.", "warning"))
      .finally(() => setLoadingStudents(false));
  }, [router]);

  const flash = (msg, type = "success") => { setToast(msg); setToastType(type); setTimeout(() => setToast(""), 2800); };

  const filteredStudents = useMemo(() =>
    students.filter(s =>
      (filterCls === "Semua kelas" || s.cls === filterCls) &&
      `${s.name} ${s.username || ""}`.toLowerCase().includes(search.toLowerCase())
    ), [students, search, filterCls]);

  /* â”€â”€ Students CRUD â”€â”€ */
  const openAddStudent  = () => { setEditStudent(null); setModalError(""); setShowPw(false); setShowStudentModal(true); };
  const openEditStudent = (s) => { setEditStudent(s); setModalError(""); setShowPw(false); setShowStudentModal(true); };

  const handleSaveStudent = async (e) => {
    e.preventDefault();
    setModalError("");
    const d = new FormData(e.currentTarget);
    const payload = {
      name: String(d.get("name") || "").trim(),
      username: String(d.get("username") || "").trim().toLowerCase(),
      password: String(d.get("password") || "").trim(),
      cls: String(d.get("cls") || "VII"),
    };

    if (!payload.username || /\s/.test(payload.username)) {
      setModalError("Username tidak boleh kosong atau mengandung spasi.");
      return;
    }
    if (payload.password.length < 4) {
      setModalError("Password minimal 4 karakter.");
      return;
    }

    setSavingStudent(true);
    try {
      const url = editStudent ? `/api/students/${editStudent.id}` : "/api/students";
      const method = editStudent ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setModalError(data.error || "Gagal menyimpan data siswa.");
        return;
      }

      if (editStudent) {
        setStudents(ss => ss.map(s => s.id === editStudent.id ? data.student : s));
        flash("Data & akun siswa berhasil diperbarui!");
      } else {
        setStudents(ss => [data.student, ...ss]);
        flash(`Siswa "${data.student.name}" (@${data.student.username}) berhasil dibuat! ðŸŽ‰`);
      }
      setShowStudentModal(false);
      setEditStudent(null);
    } catch {
      setModalError("Gagal terhubung ke server.");
    } finally {
      setSavingStudent(false);
    }
  };

  const handleDeleteStudent = async (id) => {
    try {
      const res = await fetch(`/api/students/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        flash(data.error || "Gagal menghapus siswa.", "warning");
        return;
      }
      setStudents(ss => ss.filter(s => s.id !== id));
      setConfirmDelete(null);
      flash("Data siswa berhasil dihapus.", "warning");
    } catch {
      flash("Gagal terhubung ke server.", "warning");
    }
  };

  const handleLogout = () => { sessionStorage.clear(); router.push("/"); };
  const initials = user.name ? user.name.split(" ").map(w => w[0]).slice(0, 2).join("") : "RA";

  const avgScore = students.length ? Math.round(students.reduce((a, s) => a + s.score, 0) / students.length) : 0;
  const needAttention = students.filter(s => s.late >= 3).length;

  return (
    <>
      <div className="app-shell">
        {/* â”€â”€â”€ SIDEBAR â”€â”€â”€ */}
        <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
          <div className="sidebar-head">
            <Brand />
            <button className="close-menu icon-button" onClick={() => setMobileMenu(false)}><X size={19} /></button>
          </div>

          {/* Role badge */}
          <div className="sidebar-role-badge sidebar-role-guru">
            <Users size={14} />
            <span>Guru BK</span>
          </div>

          <div className="nav-caption">MENU UTAMA</div>
          <nav>
            {navItems.map(item => (
              <button key={item.label}
                onClick={() => { setPage(item.label); setMobileMenu(false); }}
                className={`nav-item ${page === item.label ? "active" : ""}`}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
                {item.label === "Data Siswa" && <span className="nav-count">{students.length}</span>}
              </button>
            ))}
          </nav>

          <div className="sidebar-bottom">
            <div className="profile-mini">
              <Avatar initials={initials} color="purple" />
              <span><b>{user.name}</b><small>{user.jabatan || "Guru BK"}</small></span>
            </div>
          </div>
        </aside>

        {mobileMenu && <button className="scrim" aria-label="Tutup menu" onClick={() => setMobileMenu(false)} />}

        {/* â”€â”€â”€ MAIN â”€â”€â”€ */}
        <main className="main-area">
          <header className="topbar">
            <div className="top-left">
              <button className="mobile-menu icon-button" onClick={() => setMobileMenu(true)}><Menu size={20} /></button>
              <div className="breadcrumbs">Beranda <ChevronRight size={14} /> <b>{page}</b></div>
            </div>
            <div className="top-actions">
              <span className="today-label"><CalendarDays size={15} /> <TodayDate /></span>
              <div className="role-switch">
                <span className="role-dot" style={{ background: "#8068d7" }} />
                Guru BK
              </div>
            </div>
          </header>

          <div className="content-wrap">
            {page === "Dashboard Utama"       && <TeacherDashboard students={students} avgScore={avgScore} needAttention={needAttention} setPage={setPage} user={user} flash={flash} />}
            {page === "Manajemen Kelas"        && <TeacherManagementPage students={students} setPage={setPage} flash={flash} />}
            {page === "Data Siswa"            && <DataSiswa students={filteredStudents} allStudents={students} search={search} setSearch={setSearch} filterCls={filterCls} setFilterCls={setFilterCls} onAdd={openAddStudent} onEdit={openEditStudent} onDelete={id => setConfirmDelete(id)} />}
            {page === "Laporan"               && <LaporanKedisiplinan students={students} flash={flash} />}
            {page === "Pengaturan"            && <SettingsPage flash={flash} onLogout={handleLogout} user={user} onUserChange={setUser} />}
            {page === "Materi Pembelajaran" && <TeacherResourceManager kind="material" onToast={flash} />}
            {page === "Video Pembelajaran" && <TeacherResourceManager kind="video" onToast={flash} />}
            {page === "Tips Disiplin" && <TeacherResourceManager kind="tip" onToast={flash} />}
            {page === "Self-Assessment" && <TeacherAssessmentManager onToast={flash} />}
            {page === "Target Disiplin" && <TeacherTargetsManager onToast={flash} />}
            {page === "Jurnal Refleksi" && <TeacherJournalManager onToast={flash} />}
            {page === "Kuis dan Evaluasi" && <TeacherQuizManager onToast={flash} />}
          </div>
        </main>

        {/* â”€â”€â”€ STUDENT MODAL (Add / Edit) â”€â”€â”€ */}
        {showStudentModal && (
          <div className="modal-backdrop" onClick={() => { setShowStudentModal(false); setEditStudent(null); }}>
            <form className="modal" onSubmit={handleSaveStudent} onClick={e => e.stopPropagation()}>
              <div className="modal-head">
                <div>
                  <span className="modal-icon"><Users size={19} /></span>
                  <h3>{editStudent ? "Edit data & akun siswa" : "Tambah siswa baru"}</h3>
                  <p>{editStudent ? "Perbarui profil atau kredensial login siswa." : "Daftarkan siswa beserta username & password untuk login."}</p>
                </div>
                <button type="button" className="icon-button" onClick={() => { setShowStudentModal(false); setEditStudent(null); }}><X size={19} /></button>
              </div>
              <label>Nama lengkap
                <input name="name" placeholder="Contoh: Budi Santoso" defaultValue={editStudent?.name || ""} required />
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label style={{ margin: 0 }}>Username login
                  <input name="username" placeholder="contoh: budi" defaultValue={editStudent?.username || ""} required />
                </label>
                <label style={{ margin: 0 }}>Password login
                  <div style={{ position: "relative", marginTop: 7 }}>
                    <input
                      name="password"
                      type={showPw ? "text" : "password"}
                      placeholder="Min. 4 karakter"
                      defaultValue={editStudent?.password || ""}
                      style={{ marginTop: 0, paddingRight: 34 }}
                      required
                    />
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => setShowPw(v => !v)}
                      style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", padding: 4 }}
                      title={showPw ? "Sembunyikan password" : "Lihat password"}
                    >
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>
              </div>
              <label>Kelas
                <select name="cls" defaultValue={["VII", "VIII", "IX"].includes(editStudent?.cls) ? editStudent.cls : "VII"} required>
                  <option value="VII">VII</option><option value="VIII">VIII</option><option value="IX">IX</option>
                </select>
              </label>
              {modalError && <div className="login-error">{modalError}</div>}
              <div className="modal-actions">
                <button type="button" className="btn secondary" onClick={() => { setShowStudentModal(false); setEditStudent(null); }}>Batal</button>
                <button className="btn primary" disabled={savingStudent}><Plus size={16} />{savingStudent ? "Menyimpan..." : editStudent ? "Simpan perubahan" : "Tambah siswa"}</button>
              </div>
            </form>
          </div>
        )}

        {/* â”€â”€â”€ DELETE CONFIRM â”€â”€â”€ */}
        {confirmDelete && (
          <div className="modal-backdrop" onClick={() => setConfirmDelete(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-head">
                <div>
                  <span className="modal-icon" style={{ background: "#fff0f0", color: "#d75a63" }}><Trash2 size={19} /></span>
                  <h3>Hapus data siswa?</h3>
                  <p>Semua data siswa ini akan dihapus permanen.</p>
                </div>
                <button className="icon-button" onClick={() => setConfirmDelete(null)}><X size={19} /></button>
              </div>
              <div className="modal-actions">
                <button className="btn secondary" onClick={() => setConfirmDelete(null)}>Batal</button>
                <button className="btn primary" style={{ background: "#d75a63", borderColor: "#d75a63" }} onClick={() => handleDeleteStudent(confirmDelete)}>
                  <Trash2 size={16} />Ya, hapus
                </button>
              </div>
            </div>
          </div>
        )}

        {/* â”€â”€â”€ TOAST â”€â”€â”€ */}
        {toast && (
          <div className={`toast ${toastType === "warning" ? "toast-warning" : ""}`}>
            {toastType === "warning" ? <Trash2 size={18} /> : <CheckCircle2 size={18} />}
            {toast}
          </div>
        )}
      </div>
    </>
  );
}

/* â•â•â• SUB-PAGES â•â•â• */

function TeacherDashboard({ students, avgScore, needAttention, setPage, user, flash }) {
  const classes = new Set(students.map(s => s.cls).filter(Boolean)).size;
  const activities = students.reduce((sum, student) => sum + (student.activities || 0), 0);
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><span className="sun-dot"/> DASHBOARD GURU BK</div><h1>Selamat datang, {user.name?.split(" ").slice(0,2).join(" ")}!</h1><p>Pusat pengelolaan pembelajaran dan pemantauan kedisiplinan siswa lintas kelas.</p></div><button className="btn secondary" onClick={() => setPage("Data Siswa")}><Users size={16}/>Kelola siswa</button></div>
    <div className="stats-grid teacher-stats"><StatCard label="Jumlah kelas" value={classes} icon={School} iconTone="blue" detail={<span className="trend neutral">Kelas aktif dipantau</span>}/><StatCard label="Jumlah siswa" value={students.length} icon={Users} iconTone="green" detail={<span className="trend neutral">Terdaftar di sistem</span>}/><StatCard label="Aktivitas disiplin" value={activities} icon={BookOpen} iconTone="amber" detail={<span className="trend neutral">Target, asesmen, kuis, dan jurnal</span>}/><StatCard label="Perkembangan disiplin" value={`${avgScore}%`} icon={Target} iconTone="violet" detail={<span className="trend up"><ArrowUpRight size={14}/>Rata-rata seluruh kelas</span>}/></div>
    <div className="overview-grid teacher-overview"><section className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">STATISTIK PERKEMBANGAN</div><h3>Kedisiplinan seluruh siswa</h3></div><span className="soft-chip">Semua kelas</span></div><div className="chart-metric"><strong>{avgScore}<span>%</span></strong><span className="metric-up"><TrendingUp size={14}/> +6,1%</span><small>dibanding bulan lalu</small></div><DisciplineChart/></section><section className="panel class-card"><div className="panel-heading"><div><div className="eyebrow">RINGKASAN KELAS</div><h3>Per kelas</h3></div><button className="text-link" onClick={() => setPage("Manajemen Kelas")}>Kelola <ArrowRight size={14}/></button></div>{["VII","VIII","IX"].map(name=>{const members=students.filter(s=>s.cls===name);const score=members.length?Math.round(members.reduce((a,s)=>a+s.score,0)/members.length):0;return <div className="class-row" key={name}><span><b>{name}</b><small>{members.length} siswa</small></span><Progress value={score}/><strong>{score}%</strong></div>;})}</section></div>
    <section className="panel teacher-table-panel" style={{marginTop:16}}><div className="panel-heading" style={{padding:"17px 17px 0"}}><div><div className="eyebrow">AKTIVITAS SISWA</div><h3>Siswa yang perlu dipantau</h3></div><button className="text-link" onClick={() => setPage("Data Siswa")}>Lihat semua siswa <ArrowRight size={15}/></button></div><StudentTableCompact students={students.filter(s=>s.late>=2).slice(0,4)}/></section>
  </>;
}

function LegacyTeacherDashboard({ students, avgScore, needAttention, setPage, user, flash }) {
  const totalLate = students.reduce((a, s) => a + s.late, 0);
  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="sun-dot" /> <TodayDate className="date-uppercase" /></div>
          <h1>Selamat pagi, {user.name?.split(" ").slice(0, 2).join(" ")}!</h1>
          <p>Berikut ringkasan perkembangan kedisiplinan siswa minggu ini.</p>
        </div>
        <button className="btn secondary" onClick={() => flash("Laporan berhasil diunduh.")}><Download size={16} />Unduh laporan</button>
      </div>
      <div className="stats-grid teacher-stats">
        <StatCard label="Siswa terdaftar" value={students.length} icon={Users} iconTone="blue" detail={<><span className="trend up"><ArrowUpRight size={14} /> 4</span><span>siswa baru bulan ini</span></>} />
        <StatCard label="Rata-rata kedisiplinan" value={`${avgScore}%`} icon={Target} iconTone="green" detail={<><span className="trend up"><ArrowUpRight size={14} /> +6,1%</span><span>dibanding bulan lalu</span></>} />
        <StatCard label="Tugas terlambat" value={totalLate} icon={Clock3} iconTone="amber" detail={<><span className="trend down"><ArrowDownRight size={14} /> -5</span><span>minggu ini</span></>} />
        <StatCard label="Perlu pendampingan" value={needAttention} icon={Users} iconTone="red" detail={<><span className="trend neutral">Siswa dengan 3+ tugas terlambat</span></>} />
      </div>
      <div className="overview-grid teacher-overview">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><div className="eyebrow">SELURUH SISWA</div><h3>Perkembangan kedisiplinan</h3></div>
            <button className="select-chip">7 hari terakhir <ChevronDown size={14} /></button>
          </div>
          <div className="chart-metric"><strong>{avgScore}<span>%</span></strong><span className="metric-up"><TrendingUp size={14} /> +6,1%</span><small>dibanding minggu lalu</small></div>
          <DisciplineChart />
        </section>
        <section className="panel class-card">
          <div className="panel-heading">
            <div><div className="eyebrow">RINGKASAN KELAS</div><h3>Kelas VIII</h3></div>
            <button className="icon-button"><Ellipsis size={20} /></button>
          </div>
          {[["VII", 0, 0], ["VIII", 0, 0], ["IX", 0, 0]].map(([name, score, count]) => (
            <div className="class-row" key={name}>
              <span><b>{name}</b><small>{count} siswa</small></span>
              <Progress value={score} />
              <strong>{score}%</strong>
            </div>
          ))}
        </section>
      </div>
      <section className="panel teacher-table-panel" style={{ marginTop: 16 }}>
        <div className="panel-heading" style={{ padding: "17px 17px 0" }}>
          <div><div className="eyebrow">PEMANTAUAN SISWA</div><h3>Perlu perhatian</h3></div>
          <button className="text-link" onClick={() => setPage("Data Siswa")}>Lihat semua siswa <ArrowRight size={15} /></button>
        </div>
        <StudentTableCompact students={students.filter(s => s.late >= 2).slice(0, 4)} />
      </section>
    </>
  );
}

function TeacherManagementPage({ students, setPage, flash }) {
  const [classes, setClasses] = useState([]);
  const [editClass, setEditClass] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = () => fetch("/api/classes").then(r => r.json()).then(d => { if (d.ok) setClasses(d.classes || []); else flash(d.error || "Gagal memuat kelas.", "warning"); }).catch(() => flash("Gagal memuat kelas.", "warning"));
  useEffect(() => { load(); }, []);
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setError("");
    const name = String(new FormData(e.currentTarget).get("name") || "").trim();
    try {
      const res = await fetch("/api/classes", { method: editClass?.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editClass?.id ? { id: editClass.id, name } : { name }) });
      const data = await res.json(); if (!res.ok || !data.ok) throw new Error(data.error || "Gagal menyimpan kelas.");
      setEditClass(null); await load(); flash("Data kelas berhasil disimpan.");
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const remove = async (id) => { try { const res = await fetch("/api/classes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); const data = await res.json(); if (!res.ok || !data.ok) throw new Error(data.error || "Gagal menghapus kelas."); await load(); flash("Kelas dihapus."); } catch (e) { flash(e.message, "warning"); } };
  return <><SectionTitle eyebrow="PENGELOLAAN AKADEMIK" title="Manajemen Kelas" text="Tambahkan kelas dan pantau ringkasan kedisiplinannya." action={<button className="btn primary" onClick={() => { setError(""); setEditClass({}); }}><Plus size={16}/>Tambah kelas</button>}/><div className="resource-grid class-management-grid">{classes.map(c=>{const roster=students.filter(s=>s.cls===c.name);const average=roster.length?Math.round(roster.reduce((a,s)=>a+s.score,0)/roster.length):0;return <section className="panel managed-class" key={c.id}><span className="school-logo"><School size={19}/></span><span className="soft-chip">Kelas aktif</span><h3>{c.name}</h3><p>{roster.length} siswa terdaftar</p><div className="class-score"><span>Rata-rata kedisiplinan</span><b>{average}%</b></div><Progress value={average}/><div className="resource-admin-actions"><button className="text-link" onClick={()=>setPage("Data Siswa")}>Lihat siswa <ArrowRight size={14}/></button><button className="icon-button" onClick={()=>{setError("");setEditClass(c);}} aria-label="Ubah nama kelas"><Pencil size={15}/></button><button className="icon-button" onClick={()=>remove(c.id)} aria-label="Hapus kelas"><Trash2 size={15}/></button></div></section>;})}{!classes.length&&<div className="panel module-empty"><span><School size={22}/></span><b>Belum ada kelas</b><small>Tambahkan kelas untuk mulai mengelola daftar siswa.</small></div>}</div>{editClass&&<div className="modal-backdrop" onClick={()=>setEditClass(null)}><form className="modal" onSubmit={save} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="modal-icon"><School size={19}/></span><h3>{editClass.id?"Ubah kelas":"Tambah kelas"}</h3><p>Nama kelas ditampilkan pada data siswa.</p></div><button type="button" className="icon-button" onClick={()=>setEditClass(null)}><X size={19}/></button></div><label>Tingkat kelas<select name="name" defaultValue={editClass.name||["VII","VIII","IX"].find(name=>!classes.some(item=>item.name===name))||"VII"} required>{["VII","VIII","IX"].map(name=><option key={name} value={name}>{name}</option>)}</select></label>{error&&<p className="form-error">{error}</p>}<div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>setEditClass(null)}>Batal</button><button className="btn primary" disabled={busy}><Check size={15}/>{busy?"Menyimpan…":"Simpan kelas"}</button></div></form></div>}</>;
}

function LegacyTeacherManagementPage({ students, setPage, flash }) {
  const classes = ["VII","VIII","IX"];
  return <><SectionTitle eyebrow="PENGELOLAAN AKADEMIK" title="Manajemen Kelas" text="Kelola kelompok kelas dan pantau ringkasan kedisiplinannya." action={<button className="btn primary" onClick={() => flash("Form kelas baru siap dibuka.")}><Plus size={16}/>Tambah kelas</button>}/><div className="resource-grid class-management-grid">{classes.map((name,i)=>{const roster=students.filter(s=>s.cls===name);const average=roster.length?Math.round(roster.reduce((a,s)=>a+s.score,0)/roster.length):[82,86,92,81,78,88,84][i];return <section className="panel managed-class" key={name}><span className="school-logo"><School size={19}/></span><span className="soft-chip">Tahun ajaran 2024/2025</span><h3>Kelas {name}</h3><p>{roster.length} siswa terdaftar Â· Wali kelas tersedia</p><div className="class-score"><span>Rata-rata kedisiplinan</span><b>{average}%</b></div><Progress value={average}/><button className="text-link" onClick={()=>setPage("Data Siswa")}>Lihat siswa kelas <ArrowRight size={15}/></button></section>;})}</div></>;
}

function TeacherLearningPage({ page, students, flash }) {
  const copy={"Materi Pembelajaran":["Kelola materi edukasi tentang pengertian, manfaat, dan penerapan disiplin.","MATERI SISWA"],"Video Pembelajaran":["Atur video edukasi yang dapat digunakan siswa untuk belajar mandiri.","VIDEO SISWA"],"Self-Assessment":["Pantau hasil penilaian diri siswa mengenai kebiasaan disiplin.","RINGKASAN ASESMEN"],"Target Disiplin":["Pantau target disiplin yang dibuat siswa dan perkembangan pencapaiannya.","TARGET SISWA"],"Jurnal Refleksi":["Baca catatan refleksi, kendala, dan pengalaman siswa.","JURNAL TERBARU"],"Kuis dan Evaluasi":["Buat soal dan kuis, lalu lihat hasil evaluasi siswa.","EVALUASI BELAJAR"]}[page];
  const manageContent=["Materi Pembelajaran","Video Pembelajaran","Kuis dan Evaluasi"].includes(page);
  return <><SectionTitle eyebrow={copy[1]} title={page} text={copy[0]} action={manageContent&&<button className="btn primary" onClick={()=>flash(`Form tambah ${page.toLowerCase()} siap dibuka.`)}><Plus size={16}/>{page==="Kuis dan Evaluasi"?"Buat kuis":"Tambah konten"}</button>}/>
    {page==="Materi Pembelajaran"&&<div className="resource-grid">{[["Pengertian disiplin","Memahami konsep disiplin dan penerapannya dalam keseharian.","Materi bacaan · 5 menit"],["Manfaat kebiasaan disiplin","Mengenali pengaruh rutinitas belajar pada proses dan hasil belajar.","Materi bacaan · 7 menit"],["Menyusun jadwal belajar","Panduan membuat target belajar yang realistis dan terukur.","Lembar aktivitas · 10 menit"]].map(([title,desc,meta])=><section className="panel resource-card" key={title}><span className="resource-number blue"><BookOpen size={18}/></span><span className="soft-chip">{meta}</span><h3>{title}</h3><p>{desc}</p><button className="text-link" onClick={()=>flash(`Materi "${title}" siap diedit.`)}>Edit materi <ArrowRight size={15}/></button></section>)}</div>}
    {page==="Video Pembelajaran"&&<div className="resource-grid">{[["Rutinitas belajar yang ringan","4:32","Video edukasi"],["Fokus dan mengatur waktu","6:15","Video edukasi"],["Berani mulai, konsisten melangkah","3:48","Video edukasi"]].map(([title,duration,meta],i)=><section className="panel video-card" key={title}><div className={`video-thumb tone-${i+1}`}><CirclePlay size={42}/><span>{duration}</span></div><div className="video-copy"><span className="eyebrow">{meta.toUpperCase()}</span><h3>{title}</h3><p>Video pembelajaran kedisiplinan untuk siswa SMP/MTs.</p><button className="text-link" onClick={()=>flash(`Detail video "${title}".`)}>Kelola video <ArrowRight size={15}/></button></div></section>)}</div>}
    {page==="Self-Assessment"&&<section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>NAMA SISWA</th><th>KELAS</th><th>SKOR ASESMEN</th><th>HASIL TERAKHIR</th><th>TINDAKAN</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.name}</td><td>{s.cls}</td><td><div className="score-cell"><Progress value={s.score}/><b>{s.score}%</b></div></td><td><Badge tone={s.score>=85?"done":s.score<75?"late":"soon"}>{s.score>=85?"Sangat baik":s.score<75?"Perlu dukungan":"Cukup baik"}</Badge></td><td><button className="text-link" onClick={()=>flash(`Detail asesmen ${s.name}.`)}>Lihat detail <ArrowRight size={14}/></button></td></tr>)}</tbody></table></div></section>}
    {page==="Target Disiplin"&&<section className="panel table-panel"><div className="panel-heading"><div><div className="eyebrow">PEMANTAUAN TARGET</div><h3>Target dan kemajuan siswa</h3></div><span className="soft-chip">{students.length} siswa dipantau</span></div><div className="table-scroll"><table><thead><tr><th>NAMA SISWA</th><th>KELAS</th><th>TARGET DISIPLIN</th><th>KEMAJUAN</th><th>STATUS</th></tr></thead><tbody>{students.map(s=><tr key={s.id}><td>{s.name}</td><td>{s.cls}</td><td>Pengumpulan tugas tepat waktu</td><td><div className="score-cell"><Progress value={s.score}/><b>{s.score}%</b></div></td><td><Badge tone={s.score>=85?"done":s.score<75?"late":"soon"}>{s.score>=85?"Tercapai":"Berjalan"}</Badge></td></tr>)}</tbody></table></div></section>}
    {page==="Jurnal Refleksi"&&<div className="resource-grid">{students.slice(0,6).map((s,i)=><section className="panel journal-card" key={s.id}><span className="eyebrow">{s.cls} Â· MINGGU INI</span><h3>{s.name}</h3><blockquote>{["Saya mulai membagi waktu belajar menjadi bagian-bagian kecil.","Saya masih perlu mengurangi kebiasaan menunda saat pulang sekolah.","Saya merasa lebih percaya diri setelah menyelesaikan target mingguan."][i%3]}</blockquote><button className="text-link" onClick={()=>flash(`Membuka jurnal refleksi ${s.name}.`)}>Baca refleksi <ArrowRight size={15}/></button></section>)}</div>}
    {page==="Kuis dan Evaluasi"&&<div className="resource-grid">{[["Kuis Kebiasaan Disiplin","8 soal · 12 menit","Aktif untuk kelas VII–IX"],["Evaluasi Pengaturan Waktu","5 soal · 8 menit","Draf kuis"],["Refleksi Akhir Bulan","6 pertanyaan","Hasil tersedia"]].map(([title,meta,status])=><section className="panel resource-card" key={title}><span className="resource-number violet"><FileQuestion size={18}/></span><span className="soft-chip">{status}</span><h3>{title}</h3><p>{meta} · Dibuat oleh Guru BK</p><button className="text-link" onClick={()=>flash(`Mengelola "${title}".`)}>Kelola evaluasi <ArrowRight size={15}/></button></section>)}</div>}
  </>;
}

function DataSiswa({ students, allStudents, search, setSearch, filterCls, setFilterCls, onAdd, onEdit, onDelete }) {
  const doneAvg = allStudents.length ? Math.round(allStudents.reduce((a, s) => a + s.score, 0) / allStudents.length) : 0;
  return (
    <>
      <SectionTitle eyebrow="PANTAU DAN DAMPINGI" title="Data Siswa" text="Lihat dan kelola data kedisiplinan siswa di kelasmu."
        action={<button className="btn primary" onClick={onAdd}><Plus size={17} />Tambah siswa</button>} />
      <div className="stats-strip">
        <span><b>{allStudents.length}</b> Total siswa</span>
        <span><b className="green-text">{allStudents.filter(s => s.score >= 85).length}</b> Sangat baik</span>
        <span><b className="amber-text">{allStudents.filter(s => s.score >= 75 && s.score < 85).length}</b> Cukup baik</span>
        <span><b className="red-text">{allStudents.filter(s => s.score < 75).length}</b> Perlu perhatian</span>
        <span><b>{doneAvg}%</b> Rata-rata skor</span>
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="searchbox">
            <Search size={17} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama siswa..." />
            {search && <button className="icon-button" style={{ padding: 2 }} onClick={() => setSearch("")}><X size={15} /></button>}
          </div>
          <label className="filter-select">
            <Filter size={15} />
            <select value={filterCls} onChange={e => setFilterCls(e.target.value)}>
              <option>Semua kelas</option><option>VII</option><option>VIII</option><option>IX</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr>
              <th>NAMA SISWA</th><th>AKUN LOGIN</th><th>KELAS</th><th>SKOR DISIPLIN</th>
              <th>TUGAS SELESAI</th><th>TERLAMBAT</th><th>STATUS</th><th>AKSI</th>
            </tr></thead>
            <tbody>
              {students.length ? students.map(s => (
                <tr key={s.id}>
                  <td><div className="student-name"><Avatar initials={s.avatar} color={s.color} /><b>{s.name}</b></div></td>
                  <td><span className="soft-chip" style={{ padding: "3px 7px", fontSize: 9 }}><KeyRound size={11} /> @{s.username || "â€”"}</span></td>
                  <td>{s.cls}</td>
                  <td><div className="score-cell"><Progress value={s.score} color={s.score < 75 ? "amber" : "blue"} /><b>{s.score}%</b></div></td>
                  <td>{s.done} tugas</td>
                  <td className={s.late > 2 ? "red-text" : ""}>{s.late} tugas</td>
                  <td><Badge tone={s.score >= 85 ? "done" : s.score < 75 ? "late" : "soon"}>{s.score >= 85 ? "Sangat baik" : s.score < 75 ? "Perlu perhatian" : "Cukup baik"}</Badge></td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="icon-button" onClick={() => onEdit(s)} title="Edit siswa & akun"><Pencil size={16} /></button>
                      <button className="icon-button" onClick={() => onDelete(s.id)} title="Hapus siswa" style={{ color: "#d75a63" }}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="8">
                  <div className="empty-state"><span><Search size={22} /></span><b>Siswa tidak ditemukan</b><small>Coba ubah pencarian atau filter kelas.</small></div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Menampilkan <b>{students.length}</b> dari {allStudents.length} siswa</span>
          <div className="pagination">
            <button disabled><ChevronLeft size={16} /></button>
            <button className="current">1</button>
            <button><ChevronRight size={16} /></button>
          </div>
        </div>
      </section>
    </>
  );
}

function StudentTableCompact({ students }) {
  return (
    <div className="table-scroll" style={{ marginTop: 10 }}>
      <table>
        <thead><tr><th>NAMA SISWA</th><th>KELAS</th><th>SKOR DISIPLIN</th><th>TERLAMBAT</th><th>STATUS</th></tr></thead>
        <tbody>{students.map(s => (
          <tr key={s.id}>
            <td><div className="student-name"><Avatar initials={s.avatar} color={s.color} style={{ width: 28, height: 28 }} /><b>{s.name}</b></div></td>
            <td>{s.cls}</td>
            <td><div className="score-cell"><Progress value={s.score} color={s.score < 75 ? "amber" : "blue"} /><b>{s.score}%</b></div></td>
            <td className={s.late > 2 ? "red-text" : ""}>{s.late} tugas</td>
            <td><Badge tone={s.score >= 85 ? "done" : s.score < 75 ? "late" : "soon"}>{s.score >= 85 ? "Sangat baik" : s.score < 75 ? "Perlu perhatian" : "Cukup baik"}</Badge></td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function LaporanKedisiplinan({ students, flash }) {
  const [assessments,setAssessments]=useState([]);const [quizResults,setQuizResults]=useState([]);const [month,setMonth]=useState("");const [cls,setCls]=useState("Semua kelas");
  useEffect(()=>{let active=true;Promise.all([fetch("/api/self-assessment?teacher=1").then(r=>r.json()),fetch("/api/quizzes?teacher=1").then(r=>r.json())]).then(([assessmentData,quizData])=>{if(!active)return;if(!assessmentData.ok||!quizData.ok)throw new Error(assessmentData.error||quizData.error||"Gagal memuat hasil evaluasi.");setAssessments(assessmentData.assessments||[]);setQuizResults(quizData.results||[]);}).catch(error=>{if(active)flash(error.message||"Gagal memuat hasil evaluasi.","warning");});return()=>{active=false;};},[]);
  const monthKey=value=>{const date=new Date(value);return Number.isNaN(date.getTime())?"":`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;};
  const allResults=[...assessments.map(item=>({...item,kind:"Self-assessment",item_title:"Penilaian kebiasaan belajar"})),...quizResults.map(item=>({...item,kind:"Kuis",item_title:item.quiz_title||"Kuis"}))];
  const months=[...new Set(allResults.map(item=>monthKey(item.created_at)).filter(Boolean))].sort((a,b)=>b.localeCompare(a));
  const monthNames=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const labelMonth=value=>{if(!value)return "Semua bulan";const [year,num]=value.split("-");return `${monthNames[Number(num)-1]} ${year}`;};
  const visibleResults=allResults.filter(item=>(!month||monthKey(item.created_at)===month)&&(cls==="Semua kelas"||item.cls===cls)).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  const visibleAssessments=visibleResults.filter(item=>item.kind==="Self-assessment");
  const visibleQuizzes=visibleResults.filter(item=>item.kind==="Kuis");
  const average=items=>items.length?Math.round(items.reduce((sum,item)=>sum+(Number(item.score)||0),0)/items.length):0;
  const assessmentAverage=average(visibleAssessments);const quizAverage=average(visibleQuizzes);
  const reached=new Set(visibleResults.map(item=>String(item.student_username||"").toLowerCase()).filter(Boolean));
  const classStudents=students.filter(student=>cls==="Semua kelas"||student.cls===cls);
  const download=()=>{const quote=value=>`"${String(value??"").replaceAll('"','""')}"`;const rows=[["Jenis evaluasi","Nama siswa","Kelas","Evaluasi/kuis","Nilai","Tanggal"],...visibleResults.map(item=>[item.kind,item.student_name||item.student_username,item.cls||"",item.item_title,item.score,new Date(item.created_at).toLocaleDateString("id-ID")])];const blob=new Blob(["\uFEFF"+rows.map(row=>row.map(quote).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"});const href=URL.createObjectURL(blob);const link=document.createElement("a");link.href=href;link.download=`laporan-si-disiplin-${month||"semua-bulan"}-${cls.replaceAll(" ","-").toLowerCase()}.csv`;link.click();URL.revokeObjectURL(href);flash("Laporan CSV berhasil diunduh.");};
  return <>
    <SectionTitle eyebrow="RINGKASAN BULANAN" title="Laporan" text="Rekap hasil self-assessment dan kuis berdasarkan bulan dan kelas." action={<button className="btn secondary" onClick={download}><Download size={16}/>Unduh laporan</button>}/>
    <div className="panel report-filters"><label>Bulan<select value={month} onChange={e=>setMonth(e.target.value)}><option value="">Semua bulan</option>{months.map(value=><option value={value} key={value}>{labelMonth(value)}</option>)}</select></label><label>Kelas<select value={cls} onChange={e=>setCls(e.target.value)}><option>Semua kelas</option><option>VII</option><option>VIII</option><option>IX</option></select></label></div>
    <div className="report-grid"><div className="report-big"><span>Self-assessment</span><b>{visibleAssessments.length}</b><small>Rata-rata nilai {assessmentAverage}%</small></div><div className="report-big"><span>Kuis dikerjakan</span><b>{visibleQuizzes.length}</b><small>Rata-rata nilai {quizAverage}%</small></div><div className="report-big"><span>Siswa berpartisipasi</span><b>{reached.size} <small>siswa</small></b><small>Dari {classStudents.length} siswa di filter ini</small></div></div>
    <div className="overview-grid teacher-overview"><section className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">{cls==="Semua kelas"?"SELURUH KELAS":`KELAS ${cls}`}</div><h3>Rata-rata hasil evaluasi</h3><p className="report-period">{labelMonth(month)}</p></div></div><div className="report-bars"><div className="report-bar-label"><span>Self-assessment</span><b>{assessmentAverage}% · {visibleAssessments.length} respons</b></div><Progress value={assessmentAverage} color="green"/><div className="report-bar-label"><span>Kuis</span><b>{quizAverage}% · {visibleQuizzes.length} respons</b></div><Progress value={quizAverage} color="amber"/><small>Nilai dihitung dari hasil siswa yang masuk pada filter ini.</small></div></section><section className="panel teacher-note"><div className="eyebrow">CATATAN GURU BK</div><h3>Ringkasan evaluasi</h3><p>{reached.size} dari {classStudents.length} siswa berpartisipasi pada {labelMonth(month).toLowerCase()}.</p><div className="note-highlight"><Users size={17}/><span><b>{visibleAssessments.length} self-assessment</b><small>Dan {visibleQuizzes.length} jawaban kuis tercatat</small></span></div></section></div>
    <section className="panel table-panel quiz-result-table"><div className="panel-heading"><div><div className="eyebrow">HASIL SISWA</div><h3>Rincian evaluasi</h3></div></div><div className="table-scroll"><table><thead><tr><th>JENIS</th><th>NAMA SISWA</th><th>KELAS</th><th>EVALUASI / KUIS</th><th>NILAI</th><th>TANGGAL</th></tr></thead><tbody>{visibleResults.map((item,index)=><tr key={`${item.kind}-${item.id||item.student_username}-${item.created_at}-${index}`}><td>{item.kind}</td><td>{item.student_name||item.student_username}</td><td>{item.cls||"—"}</td><td>{item.item_title}</td><td><b>{item.score}%</b></td><td>{new Date(item.created_at).toLocaleDateString("id-ID")}</td></tr>)}{!visibleResults.length&&<tr><td colSpan="6">Belum ada hasil self-assessment atau kuis pada filter ini.</td></tr>}</tbody></table></div></section>
  </>;
}

function CalendarPage({ tasks, selectedDate, setSelectedDate, month, setMonth, year, setYear }) {
  const labels = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const offset = new Date(year, month, 1).getDay();
  const today = getIndonesiaDateParts();
  const matchesDate = (task, day) => {
    const match = String(task.deadline || "").match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    return match ? Number(match[1]) === year && Number(match[2]) - 1 === month && Number(match[3]) === day : Number(task.date) === day;
  };
  const dayTasks = tasks.filter(t => matchesDate(t, selectedDate));
  const changeMonth = delta => {
    const next = new Date(year, month + delta, 1);
    setMonth(next.getMonth());setYear(next.getFullYear());setSelectedDate(1);
  };
  return (
    <>
      <SectionTitle eyebrow="JADWAL PENGUMPULAN" title="Kalender Deadline" text="Pantau tenggat tugas seluruh siswa." />
      <div className="calendar-layout">
        <section className="panel calendar-panel">
          <div className="calendar-head">
            <div><div className="eyebrow">KALENDER AKADEMIK</div><h3>{labels[month]} {year}</h3></div>
            <div className="month-switch">
              <button onClick={() => changeMonth(-1)} aria-label="Bulan sebelumnya"><ChevronLeft size={17} /></button>
              <button onClick={() => changeMonth(1)} aria-label="Bulan berikutnya"><ChevronRight size={17} /></button>
            </div>
          </div>
          <div className="calendar-grid weekday">{["Min","Sen","Sel","Rab","Kam","Jum","Sab"].map(d => <span key={d}>{d}</span>)}</div>
          <div className="calendar-grid dates">
            {Array.from({ length: offset }, (_, i) => <span className="calendar-day blank" key={`b${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const task = tasks.find(t => matchesDate(t, day));
              return (
                <button onClick={() => setSelectedDate(day)} key={day}
                  className={`calendar-day ${selectedDate === day ? "selected" : ""} ${day === today.day && month === today.month && year === today.year ? "today" : ""}`}>
                  <span>{day}</span>{task && <i className={task.tone} />}
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span><i className="blue-dot" /> Ada tugas</span>
            <span><i className="green-dot" /> Selesai</span>
            <span><i className="yellow-dot" /> Segera deadline</span>
          </div>
        </section>
        <section className="panel date-detail">
          <div className="eyebrow">JADWAL HARIAN</div>
          <h3>{selectedDate} {labels[month]} {year}</h3>
          {dayTasks.length ? dayTasks.map(t => (
            <div className="date-task" key={t.id}>
              <div className="date-task-time"><span className={`date-line ${t.tone}`} /><span>23.59 WIB</span></div>
              <div className="date-task-card"><Badge tone={t.tone}>{t.status}</Badge><b>{t.name}</b><small>{t.subject} Â· Batas pengumpulan</small></div>
            </div>
          )) : (
            <div className="calendar-empty">
              <span><CalendarDays size={22} /></span><b>Belum ada deadline</b>
              <small>Tidak ada tugas yang jatuh tempo pada tanggal ini.</small>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function SettingsPage({ flash, onLogout, user, onUserChange }) {
  const [notif,setNotif]=useState(true);const [reminder,setReminder]=useState(false);
  const [profileOpen,setProfileOpen]=useState(false);const [credentialsOpen,setCredentialsOpen]=useState(false);const [helpOpen,setHelpOpen]=useState(false);
  const [credentialsError,setCredentialsError]=useState("");const [credentialsSaving,setCredentialsSaving]=useState(false);
  useEffect(()=>{try{const prefs=JSON.parse(localStorage.getItem("si-disiplin-guru-settings")||"{}");setNotif(prefs.lateNotifications??true);setReminder(prefs.weeklyReminder??false);}catch{}},[]);
  const savePreference=(key,value)=>{const next={lateNotifications:notif,weeklyReminder:reminder,[key]:value};localStorage.setItem("si-disiplin-guru-settings",JSON.stringify(next));if(key==="lateNotifications")setNotif(value);if(key==="weeklyReminder")setReminder(value);flash(value?"Preferensi diaktifkan.":"Preferensi dinonaktifkan.");};
  const saveProfile=e=>{e.preventDefault();const name=String(new FormData(e.currentTarget).get("name")||"").trim();if(!name)return;const next={...user,name};localStorage.setItem(`si-disiplin-guru-name:${user.username||""}`,name);sessionStorage.setItem("user",JSON.stringify(next));onUserChange(next);setProfileOpen(false);flash("Nama profil diperbarui.");};
  const saveCredentials=async e=>{
    e.preventDefault();setCredentialsError("");
    const data=new FormData(e.currentTarget);
    const currentPassword=String(data.get("current_password")||"");
    const username=String(data.get("username")||"").trim().toLowerCase();
    const password=String(data.get("password")||"");
    const confirmation=String(data.get("password_confirmation")||"");
    if(password!==confirmation){setCredentialsError("Konfirmasi password baru belum sama.");return;}
    setCredentialsSaving(true);
    try{
      const res=await fetch("/api/auth/teacher-credentials",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({current_username:user.username,current_password:currentPassword,username,password})});
      const result=await res.json();
      if(!res.ok||!result.ok){setCredentialsError(result.error||"Gagal memperbarui username dan password.");return;}
      const next={...user,username:result.username};
      localStorage.removeItem(`si-disiplin-guru-name:${user.username||""}`);
      localStorage.setItem(`si-disiplin-guru-name:${result.username}`,user.name||"");
      sessionStorage.setItem("user",JSON.stringify(next));onUserChange(next);
      setCredentialsOpen(false);flash("Username dan password berhasil diperbarui. Gunakan kredensial baru saat login berikutnya.");
    }catch{setCredentialsError("Tidak dapat terhubung ke server.");}
    finally{setCredentialsSaving(false);}
  };
  return <>
    <SectionTitle eyebrow="AKUNMU" title="Pengaturan" text="Kelola profil dan preferensi akun Guru BK."/>
    <div className="panel settings-panel"><div className="settings-user"><Avatar initials={user.name?.split(" ").map(w=>w[0]).slice(0,2).join("")||"RA"} color="purple" size="large"/><div><h3>{user.name}</h3><p>{user.jabatan||"Guru BK"} | SI-DISIPLIN</p></div><button className="btn secondary" onClick={()=>setProfileOpen(true)}>Ubah profil</button></div>
      <div className="setting-row"><span><b>Notifikasi siswa terlambat</b><small>{notif?"Aktif - preferensi tersimpan di perangkat ini.":"Nonaktif - preferensi tersimpan di perangkat ini."}</small></span><button className={`toggle-switch ${notif?"on":""}`} onClick={()=>savePreference("lateNotifications",!notif)} aria-label="Toggle notifikasi siswa terlambat" aria-pressed={notif}><i/></button></div>
      <div className="setting-row"><span><b>Pengingat laporan mingguan</b><small>{reminder?"Aktif - preferensi tersimpan di perangkat ini.":"Nonaktif - preferensi tersimpan di perangkat ini."}</small></span><button className={`toggle-switch ${reminder?"on":""}`} onClick={()=>savePreference("weeklyReminder",!reminder)} aria-label="Toggle pengingat laporan mingguan" aria-pressed={reminder}><i/></button></div>
      <div className="setting-row"><span><b>Reset username &amp; password</b><small>Perbarui kredensial login Guru BK.</small></span><button className="btn secondary" onClick={()=>{setCredentialsError("");setCredentialsOpen(true);}}><KeyRound size={15}/>Atur ulang</button></div>
      <div className="setting-row"><span><b>Bantuan &amp; panduan</b><small>Panduan singkat penggunaan SI-DISIPLIN untuk Guru BK</small></span><button className="icon-button" onClick={()=>setHelpOpen(true)} aria-label="Buka bantuan"><CircleHelp size={19}/></button></div>
      <div className="setting-row"><span><b>Keluar dari akun</b><small>Keluar dari sesi monitoring</small></span><button className="btn danger-outline" onClick={onLogout}><LogOut size={15}/>Keluar</button></div>
    </div>
    {profileOpen&&<div className="modal-backdrop" onClick={()=>setProfileOpen(false)}><form className="modal" onSubmit={saveProfile} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="modal-icon"><UserRound size={19}/></span><h3>Ubah profil</h3><p>Perbarui nama yang ditampilkan di ruang Guru BK.</p></div><button type="button" className="icon-button" onClick={()=>setProfileOpen(false)}><X size={19}/></button></div><label>Nama tampilan<input name="name" defaultValue={user.name||""} required maxLength={80}/></label><div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>setProfileOpen(false)}>Batal</button><button className="btn primary"><Check size={15}/>Simpan profil</button></div></form></div>}
    {credentialsOpen&&<div className="modal-backdrop" onClick={()=>!credentialsSaving&&setCredentialsOpen(false)}><form className="modal" onSubmit={saveCredentials} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="modal-icon"><KeyRound size={19}/></span><h3>Reset username &amp; password</h3><p>Masukkan password saat ini, lalu tentukan kredensial baru.</p></div><button type="button" className="icon-button" onClick={()=>setCredentialsOpen(false)} disabled={credentialsSaving}><X size={19}/></button></div><label>Password saat ini<input name="current_password" type="password" autoComplete="current-password" required/></label><label>Username baru<input name="username" defaultValue={user.username||""} autoComplete="username" minLength={3} maxLength={40} pattern="[a-zA-Z0-9._-]{3,40}" title="3 sampai 40 karakter: huruf, angka, titik, garis bawah, atau tanda hubung." required/></label><label>Password baru<input name="password" type="password" autoComplete="new-password" minLength={8} required/><small className="form-hint">Minimal 8 karakter.</small></label><label>Ulangi password baru<input name="password_confirmation" type="password" autoComplete="new-password" minLength={8} required/></label>{credentialsError&&<div className="login-error">{credentialsError}</div>}<div className="modal-actions"><button type="button" className="btn secondary" onClick={()=>setCredentialsOpen(false)} disabled={credentialsSaving}>Batal</button><button className="btn primary" disabled={credentialsSaving}><KeyRound size={15}/>{credentialsSaving?"Menyimpan...":"Simpan kredensial"}</button></div></form></div>}
    {helpOpen&&<div className="modal-backdrop" onClick={()=>setHelpOpen(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="modal-icon"><CircleHelp size={19}/></span><h3>Bantuan Guru BK</h3><p>Panduan cepat mengelola SI-DISIPLIN.</p></div><button type="button" className="icon-button" onClick={()=>setHelpOpen(false)}><X size={19}/></button></div><div className="settings-help"><p><b>Data Siswa</b><span>Tambahkan siswa, pilih kelas, dan kelola akun belajar.</span></p><p><b>Materi dan Video</b><span>Unggah PDF, bagikan tautan YouTube, dan atur tips disiplin.</span></p><p><b>Self-Assessment dan Jurnal</b><span>Atur pertanyaan dan pantau jawaban atau refleksi siswa.</span></p><p><b>Laporan</b><span>Gunakan filter bulan dan kelas lalu unduh rekap CSV.</span></p></div><div className="modal-actions"><button className="btn primary" onClick={()=>setHelpOpen(false)}>Mengerti</button></div></section></div>}
  </>;
}

/* â”€â”€â”€ Shared micro-components â”€â”€â”€ */
function StatCard({ label, value, icon: Icon, iconTone, detail }) {
  return (
    <div className="stat-card">
      <div className="stat-top"><span>{label}</span><span className={`stat-icon ${iconTone}`}><Icon size={18} /></span></div>
      <div className="stat-value">{value}</div>
      <div className="stat-detail">{detail}</div>
    </div>
  );
}
function DisciplineChart() {
  return (
    <div className="chart-wrap">
      <div className="chart-y"><span>100%</span><span>75%</span><span>50%</span><span>25%</span></div>
      <svg viewBox="0 0 620 160" preserveAspectRatio="none" className="line-chart" aria-label="Grafik perkembangan kedisiplinan">
        <defs><linearGradient id="fill2" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8068d7" stopOpacity=".18" /><stop offset="1" stopColor="#8068d7" stopOpacity="0" /></linearGradient></defs>
        <path className="gridline" d="M0 18H620 M0 57H620 M0 96H620 M0 135H620" />
        <path d="M0 115 C36 110 55 98 88 103 S144 118 177 88 S232 96 266 79 S319 85 354 65 S413 75 443 55 S498 62 531 44 S579 55 620 28 L620 145 L0 145Z" fill="url(#fill2)" />
        <path className="line" style={{ stroke: "#8068d7" }} d="M0 115 C36 110 55 98 88 103 S144 118 177 88 S232 96 266 79 S319 85 354 65 S413 75 443 55 S498 62 531 44 S579 55 620 28" />
        <circle cx="620" cy="28" r="5" className="chart-point" style={{ stroke: "#8068d7" }} />
      </svg>
      <div className="chart-x"><span>Sen, 11</span><span>Sel, 12</span><span>Rab, 13</span><span>Kam, 14</span><span>Jum, 15</span><span>Sab, 16</span><span>Min, 17</span></div>
    </div>
  );
}


