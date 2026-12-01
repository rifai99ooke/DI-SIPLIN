"use client";
import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CurrentWeekLabel, getIndonesiaDateParts, getRecentMonthLabels, TodayDate } from "../DateLabels";
import { StudentResourcePage, StudentTargetsPage, StudentAssessmentPage, StudentQuizPage, StudentProgressPage } from "./StudentModules";
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CalendarDays,
  Check, CheckCheck, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardCheck, Clock3, Download, Ellipsis, FileText, Filter,
  Flame, GraduationCap, LayoutDashboard, LogOut, Menu, MessageSquareText,
  Pencil, Plus, Search, Settings, ShieldCheck, Sparkles, Target, TrendingUp,
  Trash2, UserRound, X, XCircle, Video, Lightbulb, Flag, ClipboardList, FileQuestion,
  Trophy, UserCircle, PlayCircle,
} from "lucide-react";

/* â”€â”€â”€ NAV â”€â”€â”€ */
const navItems = [
  { label: "Dashboard Utama", icon: LayoutDashboard },
  { label: "Materi Pembelajaran", icon: BookOpen },
  { label: "Video Pembelajaran", icon: Video },
  { label: "Self-Assessment", icon: ClipboardCheck },
  { label: "Tips Disiplin", icon: Lightbulb },
  { label: "Target Disiplin", icon: Flag },
  { label: "Jurnal Refleksi", icon: MessageSquareText },
  { label: "Kuis dan Evaluasi", icon: FileQuestion },
  { label: "Hasil dan Progres", icon: Trophy },
  { label: "Profil Saya", icon: UserCircle },
];

/* â”€â”€â”€ HELPERS â”€â”€â”€ */
function fmt(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  const months = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Ags","Sep","Okt","Nov","Des"];
  return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
}
const subjectColor = s => s === "IPA" ? "green" : s === "Matematika" ? "blue" : s === "IPS" ? "orange" : "violet";
const statusTone  = s => s === "Selesai" ? "done" : s === "Terlambat" ? "late" : s === "Dikerjakan" ? "working" : "soon";

function gradeLabel(value) { const match = String(value || "VII").trim().match(/^(VIII|VII|IX)\b/i); return match ? match[1].toUpperCase() : "VII"; }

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
export default function SiswaPage() {
  const router = useRouter();
  const [user, setUser] = useState({ name: "Ahmad Fauzan", kelas: "VIII" });
  const [page, setPage]       = useState("Dashboard Utama");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [tasks, setTasks]     = useState([]);
  const [search, setSearch]   = useState("");
  const [filter, setFilter]   = useState("Semua status");
  const [showModal, setShowModal]   = useState(false);
  const [editTask, setEditTask]     = useState(null);    // null = add, object = edit
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toast, setToast]     = useState("");
  const [toastType, setToastType] = useState("success");
  const [selectedDate, setSelectedDate] = useState(() => getIndonesiaDateParts().day);
  const [month, setMonth]     = useState(() => getIndonesiaDateParts().month);
  const [calendarYear, setCalendarYear] = useState(() => getIndonesiaDateParts().year);
  const [reflections, setReflections] = useState(["", "", "", ""]);
  const [savedReflection, setSavedReflection] = useState(false);
  const [savingReflection, setSavingReflection] = useState(false);
  const [reflectionQuestions, setReflectionQuestions] = useState([]);
  const [teacherNote, setTeacherNote] = useState("");

  /* Auth guard & load student tasks + reflections from the application API */
  useEffect(() => {
    const role = sessionStorage.getItem("role");
    const u    = sessionStorage.getItem("user");
    if (role !== "siswa") { router.replace("/"); return; }
    if (u) {
      const parsed = JSON.parse(u);
      setUser(parsed);
      const uname = encodeURIComponent(parsed.username || "ahmad");
      fetch(`/api/tasks?username=${uname}`)
        .then(r => r.json())
        .then(data => { if (data.ok && Array.isArray(data.tasks)) setTasks(data.tasks); })
        .catch(() => flash("Gagal memuat tugas dari database.", "warning"));
      fetch(`/api/reflections?username=${uname}`)
        .then(r => r.json())
        .then(data => {
          if (data.ok && Array.isArray(data.reflections)) {
            setReflections(data.reflections);
            setSavedReflection(Boolean(data.saved));
            setTeacherNote(data.teacher_note || "");
          }
        })
        .catch(() => {});
      fetch("/api/self-assessment?username=" + uname).then(r => r.json()).then(data => { if (data.ok && Array.isArray(data.reflection_questions)) setReflectionQuestions(data.reflection_questions); }).catch(() => {});
    }
  }, [router]);

  const filteredTasks = useMemo(() =>
    tasks.filter(t =>
      (filter === "Semua status" || t.status === filter) &&
      `${t.name} ${t.subject}`.toLowerCase().includes(search.toLowerCase())
    ), [tasks, filter, search]);

  const flash = (msg, type = "success") => { setToast(msg); setToastType(type); setTimeout(() => setToast(""), 2800); };

  /* â”€â”€ CRUD handlers â”€â”€ */
  const openAdd  = () => { setEditTask(null); setShowModal(true); };
  const openEdit = (task) => { setEditTask(task); setShowModal(true); };

  const handleSave = async (e) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const name     = String(d.get("name") || "").trim();
    const subject  = String(d.get("subject") || "Matematika");
    const deadline = String(d.get("deadline") || "");
    const status   = String(d.get("status") || "Belum dikerjakan");
    const dateNum  = deadline ? parseInt(deadline.split("-")[2]) : 20;
    const givenFmt = fmt(new Date().toISOString().split("T")[0]);

    try {
      if (editTask) {
        const res = await fetch(`/api/tasks/${editTask.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, subject, deadline, date: dateNum, status, tone: statusTone(status) }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) { flash(data.error || "Gagal memperbarui tugas.", "warning"); return; }
        setTasks(ts => ts.map(t => t.id === editTask.id ? data.task : t));
        flash("Tugas berhasil diperbarui!");
      } else {
        const res = await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            student_username: user.username || "ahmad",
            name,
            subject,
            given: givenFmt,
            deadline,
            date: dateNum,
            status: "Belum dikerjakan",
            tone: "soon",
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) { flash(data.error || "Gagal menambah tugas.", "warning"); return; }
        setTasks(ts => [data.task, ...ts]);
        flash("Tugas baru berhasil ditambahkan! ðŸŽ‰");
      }
      setShowModal(false);
      setEditTask(null);
    } catch {
      flash("Gagal terhubung ke server.", "warning");
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok || !data.ok) { flash(data.error || "Gagal menghapus tugas.", "warning"); return; }
      setTasks(ts => ts.filter(t => t.id !== id));
      setConfirmDelete(null);
      flash("Tugas berhasil dihapus.", "warning");
    } catch {
      flash("Gagal terhubung ke server.", "warning");
    }
  };

  const toggleTask = async (id) => {
    const cur = tasks.find(t => t.id === id);
    if (!cur) return;
    const nextStatus = cur.status === "Selesai" ? "Belum dikerjakan" : "Selesai";
    const nextTone = statusTone(nextStatus);
    setTasks(ts => ts.map(t => t.id === id ? { ...t, status: nextStatus, tone: nextTone } : t));
    try {
      await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, tone: nextTone }),
      });
    } catch {
      flash("Gagal menyinkronkan status tugas.", "warning");
    }
  };

  const saveReflection = async () => {
    if (savedReflection || savingReflection) return;
    const requiredAnswers = reflectionQuestions.slice(0, 4);
    if (requiredAnswers.some((_, index) => !String(reflections[index] || "").trim())) {
      flash("Jawab semua pertanyaan sebelum mengirim refleksi.", "warning");
      return;
    }
    setSavingReflection(true);
    try {
      const res = await fetch("/api/reflections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user.username || "ahmad", reflections }),
      });
      const data = await res.json();
      if (res.status === 409) {
        const latest = await fetch(`/api/reflections?username=${encodeURIComponent(user.username || "")}`).then(r => r.json()).catch(() => null);
        if (latest?.ok && Array.isArray(latest.reflections)) {
          setReflections(latest.reflections);
          setTeacherNote(latest.teacher_note || "");
          setSavedReflection(Boolean(latest.saved));
        }
        flash(data.error || "Jurnal refleksi sudah pernah dikirim.", "warning");
        return;
      }
      if (!res.ok || !data.ok) { flash(data.error || "Gagal menyimpan refleksi.", "warning"); return; }
      setSavedReflection(true);
      flash("Refleksi berhasil dikirim. Jawaban sudah terkunci.");
    } catch {
      flash("Gagal terhubung ke server.", "warning");
    } finally {
      setSavingReflection(false);
    }
  };

  const handleLogout = () => { sessionStorage.clear(); router.push("/"); };

  const initials = user.name ? user.name.split(" ").map(w => w[0]).slice(0, 2).join("") : "AF";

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
          <div className="sidebar-role-badge sidebar-role-siswa">
            <GraduationCap size={14} />
            <span>Siswa kelas {gradeLabel(user.kelas)}</span>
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
                {item.label === "Daftar Tugas" && <span className="nav-count">{tasks.length}</span>}
              </button>
            ))}
          </nav>

          <div className="streak-card">
            <div className="streak-icon"><Flame size={17} /></div>
            <div>
              <strong>Semangat, {user.name?.split(" ")[0]}!</strong>
              <p>3 hari konsisten belajar</p>
              <div className="streak-dots"><i /><i /><i /><i className="muted" /><i className="muted" /><i className="muted" /><i className="muted" /></div>
            </div>
          </div>

          <div className="sidebar-bottom">
            <div className="profile-mini" role="button" tabIndex={0} onClick={() => setPage("Profil Saya")} onKeyDown={e => e.key === "Enter" && setPage("Profil Saya")}>
              <Avatar initials={initials} />
              <span><b>{user.name}</b><small>Siswa kelas {gradeLabel(user.kelas)}</small></span>
            </div>
          </div>
        </aside>

        {mobileMenu && <button className="scrim" aria-label="Tutup menu" onClick={() => setMobileMenu(false)} />}

        {/* â”€â”€â”€ MAIN â”€â”€â”€ */}
        <main className="main-area">
          <header className="topbar">
            <div className="top-left">
              <button className="mobile-menu icon-button" onClick={() => setMobileMenu(true)}><Menu size={20} /></button>
              <div className="breadcrumbs">
                Beranda <ChevronRight size={14} /> <b>{page}</b>
              </div>
            </div>
            <div className="top-actions">
              <span className="today-label"><CalendarDays size={15} /> <TodayDate /></span>
              <div className="role-switch">
                <span className="role-dot" style={{ background: "#4c89eb" }} />
                Siswa
              </div>
            </div>
          </header>

          <div className="content-wrap">
            {page === "Dashboard Utama"       && <StudentDashboard tasks={tasks} setShowModal={openAdd} setPage={setPage} user={user} />}
            {page === "Daftar Tugas"          && <TaskList tasks={filteredTasks} allTasks={tasks} search={search} setSearch={setSearch} filter={filter} setFilter={setFilter} onAdd={openAdd} onEdit={openEdit} onDelete={id => setConfirmDelete(id)} toggleTask={toggleTask} />}
            {page === "Kalender Deadline"     && <CalendarPage tasks={tasks} selectedDate={selectedDate} setSelectedDate={setSelectedDate} month={month} setMonth={setMonth} year={calendarYear} setYear={setCalendarYear} />}
            {page === "Checklist Kedisiplinan"&& <Checklist tasks={tasks} toggleTask={toggleTask} />}
            {page === "Grafik Perkembangan"   && <ProgressPage tasks={tasks} />}
            {page === "Jurnal Refleksi"        && <Reflection reflections={reflections} setReflections={setReflections} saved={savedReflection} saving={savingReflection} save={saveReflection} questions={reflectionQuestions} teacherNote={teacherNote} />}
            {page === "Profil Saya"            && <StudentProfile user={user} onLogout={handleLogout} />}
            {page === "Materi Pembelajaran" && <StudentResourcePage kind="material" onToast={flash} />}
            {page === "Video Pembelajaran" && <StudentResourcePage kind="video" onToast={flash} />}
            {page === "Tips Disiplin" && <StudentResourcePage kind="tip" onToast={flash} />}
            {page === "Self-Assessment" && <StudentAssessmentPage onToast={flash} />}
            {page === "Target Disiplin" && <StudentTargetsPage onToast={flash} />}
            {page === "Kuis dan Evaluasi" && <StudentQuizPage onToast={flash} />}
            {page === "Hasil dan Progres" && <StudentProgressPage tasks={tasks} onToast={flash} />}
          </div>
        </main>

        {/* â”€â”€â”€ TASK MODAL (Add / Edit) â”€â”€â”€ */}
        {showModal && (
          <div className="modal-backdrop" onClick={() => { setShowModal(false); setEditTask(null); }}>
            <form className="modal" onSubmit={handleSave} onClick={e => e.stopPropagation()}>
              <div className="modal-head">
                <div>
                  <span className="modal-icon"><BookOpen size={19} /></span>
                  <h3>{editTask ? "Edit tugas" : "Tambah tugas baru"}</h3>
                  <p>{editTask ? "Perbarui detail tugasmu." : "Catat tugasmu agar tidak terlewat."}</p>
                </div>
                <button type="button" className="icon-button" onClick={() => { setShowModal(false); setEditTask(null); }}><X size={19} /></button>
              </div>

              <label>Nama tugas
                <input name="name" placeholder="Contoh: Rangkuman bab 3" defaultValue={editTask?.name || ""} required />
              </label>
              <label>Mata pelajaran
                <select name="subject" defaultValue={editTask?.subject || "Matematika"}>
                  <option>Matematika</option><option>IPA</option><option>Bahasa Indonesia</option>
                  <option>Bahasa Inggris</option><option>IPS</option>
                </select>
              </label>
              <label>Deadline
                <input name="deadline" type="date" defaultValue={editTask?.deadline || ""} required />
              </label>
              {editTask && (
                <label>Status
                  <select name="status" defaultValue={editTask.status}>
                    <option>Belum dikerjakan</option><option>Dikerjakan</option>
                    <option>Selesai</option><option>Terlambat</option>
                  </select>
                </label>
              )}
              <div className="modal-actions">
                <button type="button" className="btn secondary" onClick={() => { setShowModal(false); setEditTask(null); }}>Batal</button>
                <button className="btn primary"><Plus size={16} />{editTask ? "Simpan perubahan" : "Simpan tugas"}</button>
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
                  <h3>Hapus tugas?</h3>
                  <p>Tindakan ini tidak bisa dibatalkan.</p>
                </div>
                <button className="icon-button" onClick={() => setConfirmDelete(null)}><X size={19} /></button>
              </div>
              <div className="modal-actions">
                <button className="btn secondary" onClick={() => setConfirmDelete(null)}>Batal</button>
                <button className="btn primary" style={{ background: "#d75a63", borderColor: "#d75a63" }} onClick={() => handleDelete(confirmDelete)}>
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

/* â•â•â• SUB-COMPONENTS â•â•â• */

function StudentDashboard({ tasks, setPage, user }) {
  const completed = tasks.filter(t => t.status === "Selesai").length;
  const [targets, setTargets] = useState([]);
  const [progress, setProgress] = useState(null);
  const [assessment, setAssessment] = useState(null);
  useEffect(() => {
    const username = user.username || "ahmad";
    fetch(`/api/targets?username=${encodeURIComponent(username)}`).then(r => r.json()).then(d => { if (d.ok) setTargets(d.targets || []); }).catch(() => {});
    fetch(`/api/progress?username=${encodeURIComponent(username)}`).then(r => r.json()).then(d => { if (d.ok) setProgress(d); }).catch(() => {});
    fetch(`/api/self-assessment?username=${encodeURIComponent(username)}`).then(r => r.json()).then(d => { if (d.ok) setAssessment(d.assessment); }).catch(() => {});
  }, [user.username]);
  const achievedTargets = targets.filter(t => t.status === "Tercapai").length;
  return <>
    <div className="welcome-row"><div><div className="eyebrow"><span className="sun-dot"/> DASHBOARD SISWA</div><h1>Halo, {user.name?.split(" ")[0]}! <span className="wave">✦</span></h1><p>Kenali kebiasaanmu, susun target, dan rayakan setiap kemajuan kecil.</p></div><span className="soft-chip"><GraduationCap size={15}/>Kelas {gradeLabel(user.kelas)}</span></div>
    <div className="stats-grid">
      <StatCard label="Aktivitas pembelajaran" value="4" icon={BookOpen} iconTone="blue" detail={<span className="trend neutral">modul tersedia</span>}/>
      <StatCard label="Target tercapai" value={`${achievedTargets} / ${targets.length}`} icon={Target} iconTone="green" detail={<span className="trend up">Dari target yang kamu buat</span>}/>
      <StatCard label="Self-assessment" value={assessment ? `${assessment.score}%` : "Belum diisi"} icon={ClipboardCheck} iconTone="amber" detail={<span className="trend neutral">Hasil penilaian diri</span>}/>
      <StatCard label="Progres disiplin" value={progress?.has_data ? `${progress.score}%` : "—"} icon={TrendingUp} iconTone="violet" detail={<span className="trend neutral">Dihitung dari kebiasaanmu</span>}/>
    </div>
    <div className="overview-grid">
      <section className="panel learning-activity-panel"><div className="panel-heading"><div><div className="eyebrow">LANJUTKAN BELAJAR</div><h3>Aktivitas pembelajaran</h3></div><button className="text-link" onClick={() => setPage("Materi Pembelajaran")}>Lihat materi <ArrowRight size={15}/></button></div><div className="learning-feature"><span className="learning-feature-icon"><BookOpen size={22}/></span><div><span className="eyebrow">MATERI BERIKUTNYA 8 MENIT</span><h3>Mengenali kebiasaan disiplin</h3><p>Pelajari langkah sederhana membangun rutinitas belajar yang konsisten.</p><button className="btn primary" onClick={() => setPage("Materi Pembelajaran")}>Mulai belajar <ArrowRight size={15}/></button></div></div><div className="learning-steps"><span><i className="done"/><b>Pengertian disiplin</b><small>Selesai</small></span><span><i className="current"/><b>Manfaat kebiasaan baik</b><small>Sedang dipelajari</small></span><span><i/><b>Membuat rutinitas</b><small>Berikutnya</small></span></div></section>
      <section className="panel student-goals-panel"><div className="panel-heading"><div><div className="eyebrow">TARGET DISIPLIN</div><h3>Progres minggu ini</h3></div><button className="icon-button" onClick={() => setPage("Target Disiplin")}><ArrowRight size={18}/></button></div><div className="target-progress-summary"><div className="score-ring"><div><strong>{achievedTargets}</strong><small>/ {targets.length}</small></div></div><div><b>{targets.length ? "Target berjalan" : "Mulai dengan satu target"}</b><small>{targets.length ? `${achievedTargets} dari ${targets.length} target tercapai.` : "Buat target kebiasaan yang ingin kamu bangun."}</small></div></div>{targets.slice(0,3).map(target=><div className="dashboard-goal" key={target.id}><span className={`goal-check ${target.status === "Tercapai" ? "done" : ""}`}>{target.status === "Tercapai" && <Check size={13}/>}</span><span><b>{target.title}</b><small>{target.teacher_note || target.status}</small></span></div>)}{!targets.length && <div className="dashboard-goal"><span className="goal-check"/><span><b>Targetmu akan muncul di sini</b><small>Kamu bisa membuatnya dari menu Target Disiplin.</small></span></div>}</section>
    </div>
    <div className="lower-grid"><section className="panel task-panel"><div className="panel-heading"><div><div className="eyebrow">KENALI DIRI</div><h3>Evaluasi kebiasaanmu</h3></div><button className="text-link" onClick={() => setPage("Self-Assessment")}>Mulai evaluasi <ArrowRight size={15}/></button></div><p className="dashboard-copy">Self-assessment membantumu melihat kebiasaan yang sudah baik dan hal yang bisa ditingkatkan.</p><button className="assessment-preview" onClick={() => setPage("Self-Assessment")}><span className="assessment-preview-icon"><ClipboardCheck size={20}/></span><span><b>Penilaian kebiasaan belajar</b><small>5 pertanyaan sekitar 3 menit</small></span><ArrowRight size={17}/></button></section><section className="panel activity-panel"><div className="panel-heading"><div><div className="eyebrow">KEBIASAAN BAIK</div><h3>Tips disiplin hari ini</h3></div><span className="activity-icon amber"><Sparkles size={15}/></span></div><div className="activity-list"><ActivityRow icon={Clock3} tone="blue" title="Mulai dari yang kecil" detail="Pilih satu kegiatan belajar yang bisa kamu selesaikan hari ini." time="1 menit"/><ActivityRow icon={Target} tone="green" title="Tentukan waktu khusus" detail="Jadwalkan belajar di jam yang paling nyaman untukmu." time="2 menit"/><ActivityRow icon={Check} tone="amber" title="Catat kemajuanmu" detail={`${completed} tugas sudah selesai. Setiap progres patut diapresiasi!`} time="Hari ini"/></div><button className="all-tasks-link" onClick={() => setPage("Tips Disiplin")}>Lihat semua tips <ArrowRight size={15}/></button></section></div>
    <div className="motivation"><span className="motivation-icon"><Sparkles size={19}/></span><span><b>Satu langkah kecil, perubahan besar.</b><small>Tuliskan pengalaman dan kemajuanmu di Jurnal Refleksi.</small></span><button className="icon-button" onClick={() => setPage("Jurnal Refleksi")}><ArrowRight size={18}/></button></div>
  </>;
}

function LegacyStudentDashboard({ tasks, setShowModal, setPage, user }) {
  const nextTasks = tasks.filter(t => t.status !== "Selesai").slice(0, 3);
  const doneCount = tasks.filter(t => t.status === "Selesai").length;
  const lateCount = tasks.filter(t => t.status === "Terlambat").length;
  const pendingCount = tasks.filter(t => t.status !== "Selesai" && t.status !== "Terlambat").length;
  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow"><span className="sun-dot" /> <TodayDate className="date-uppercase" /></div>
          <h1>Selamat pagi, {user.name?.split(" ")[0]}!</h1>
          <p>Siap jadi lebih disiplin hari ini? Selesaikan tugas satu per satu, ya.</p>
        </div>
        <button className="btn primary" onClick={setShowModal}><Plus size={17} />Tambah tugas</button>
      </div>
      <div className="stats-grid">
        <StatCard label="Total tugas" value={tasks.length} icon={BookOpen} iconTone="blue" detail={<><span className="trend up"><ArrowUpRight size={14} /> +2</span><span>dari minggu lalu</span></>} />
        <StatCard label="Tugas selesai" value={doneCount} icon={CheckCircle2} iconTone="green" detail={<><span className="trend up"><ArrowUpRight size={14} /> {tasks.length ? Math.round(doneCount/tasks.length*100) : 0}%</span><span>dari total tugas</span></>} />
        <StatCard label="Belum selesai" value={pendingCount} icon={Clock3} iconTone="amber" detail={<><span className="trend neutral">Perlu dikerjakan</span></>} />
        <StatCard label="Tugas terlambat" value={lateCount} icon={XCircle} iconTone="red" detail={<><span className="trend down"><ArrowDownRight size={14} /> -1</span><span>dari minggu lalu</span></>} />
      </div>
      <div className="overview-grid">
        <section className="panel chart-panel">
          <div className="panel-heading">
            <div><div className="eyebrow">PERFORMA MINGGUAN</div><h3>Perkembangan kedisiplinan</h3></div>
            <button className="select-chip">7 hari terakhir <ChevronDown size={14} /></button>
          </div>
          <div className="chart-metric"><strong>86<span>%</span></strong><span className="metric-up"><TrendingUp size={14} /> +8,2%</span><small>dibanding minggu lalu</small></div>
          <DisciplineChart />
        </section>
        <section className="panel score-panel">
          <div className="panel-heading"><div><div className="eyebrow">SKOR KAMU</div><h3>Indeks kedisiplinan</h3></div><button className="icon-button"><Ellipsis size={20} /></button></div>
          <div className="score-ring"><div><strong>86</strong><small>/ 100</small></div></div>
          <div className="score-caption"><span className="score-dot" /> Sangat baik <span>Â·</span> Top 15% kelas</div>
          <p>Kebiasaan baikmu mulai terlihat. Pertahankan, ya!</p>
          <div className="score-footer"><span>Target minggu ini</span><strong>90 <small>/ 100</small></strong></div>
          <Progress value={86} />
        </section>
      </div>
      <div className="lower-grid">
        <section className="panel task-panel">
          <div className="panel-heading">
            <div><div className="eyebrow">JANGAN SAMPAI TERLEWAT</div><h3>Tugas terdekat</h3></div>
            <button className="text-link" onClick={() => setPage("Daftar Tugas")}>Lihat semua <ArrowRight size={15} /></button>
          </div>
          {nextTasks.map((t, i) => (
            <div className="upcoming-task" key={t.id}>
              <span className={`subject-icon ${["blue", "violet", "orange"][i % 3]}`}><BookOpen size={17} /></span>
              <div className="task-main"><b>{t.name}</b><small>{t.subject} <span>Â·</span> Dikumpulkan {fmt(t.deadline)}</small></div>
              <Badge tone={t.tone}>{t.status}</Badge>
            </div>
          ))}
          <button className="all-tasks-link" onClick={() => setPage("Daftar Tugas")}>Lihat semua tugas <ArrowRight size={15} /></button>
        </section>
        <section className="panel activity-panel">
          <div className="panel-heading"><div><div className="eyebrow">CATATAN HARI INI</div><h3>Aktivitas terbaru</h3></div><button className="icon-button"><Ellipsis size={20} /></button></div>
          <div className="activity-list">
            <ActivityRow icon={Check} tone="green" title="Tugas dikumpulkan" detail="Latihan soal Bahasa Indonesia" time="Hari ini, 09.24" />
            <ActivityRow icon={BookOpen} tone="blue" title="Tugas baru ditambahkan" detail="Rangkuman sistem pencernaan IPA" time="Kemarin, 14.10" />
            <ActivityRow icon={Sparkles} tone="amber" title="Streak 3 hari!" detail="Kamu konsisten belajar minggu ini" time="Kemarin, 08.30" />
          </div>
          <button className="all-tasks-link" onClick={() => setPage("Grafik Perkembangan")}>Lihat semua aktivitas <ArrowRight size={15} /></button>
        </section>
      </div>
      <div className="motivation">
        <span className="motivation-icon"><Sparkles size={19} /></span>
        <span><b>Satu langkah kecil, perubahan besar.</b><small>Mulai dari tugas yang paling dekat deadline-nya, yuk!</small></span>
        <ArrowRight size={18} />
      </div>
    </>
  );
}

function StudentProfile({ user, onLogout }) {
  return <><SectionTitle eyebrow="IDENTITAS SISWA" title="Profil Saya" text="Informasi akun dan identitas belajarmu."/><section className="panel settings-panel"><div className="settings-user"><Avatar initials={user.name?.split(" ").map(w => w[0]).slice(0,2).join("") || "AF"} size="large"/><div><h3>{user.name}</h3><p>Siswa · Kelas {gradeLabel(user.kelas)}</p></div></div><div className="setting-row"><span><b>Nama lengkap</b><small>{user.name || "Ahmad Fauzan"}</small></span><UserRound size={17}/></div><div className="setting-row"><span><b>Username</b><small>{user.username || "ahmad"}</small></span><span className="soft-chip">Akun siswa</span></div><div className="setting-row"><span><b>Kelas</b><small>{gradeLabel(user.kelas)}</small></span><GraduationCap size={18}/></div><div className="setting-row"><span><b>Keluar dari akun</b><small>Akhiri sesi belajar ini</small></span><button className="btn danger-outline" onClick={onLogout}><LogOut size={15}/>Keluar</button></div></section></>;
}

function StudentLearningPage({ page, tasks, flash }) {
  const [goals, setGoals] = useState([true, true, false]);
  const [quizChoice, setQuizChoice] = useState("");
  const [answersSaved, setAnswersSaved] = useState(false);
  const intro = {
    "Materi Pembelajaran": ["BELAJAR DENGAN LANGKAH KECIL", "Baca materi singkat dan pilih satu kebiasaan baik untuk dicoba hari ini."],
    "Video Pembelajaran": ["BELAJAR LEWAT VIDEO", "Tonton video edukasi singkat tentang disiplin dan kebiasaan belajar."],
    "Self-Assessment": ["KENALI KEBIASAAN DIRI", "Pilih jawaban yang paling sesuai dengan kebiasaanmu selama minggu ini."],
    "Tips Disiplin": ["IDE KECIL, DAMPAK BESAR", "Coba tips yang terasa paling mudah untuk diterapkan hari ini."],
    "Target Disiplin": ["LANGKAH MENUJU KEBIASAAN BAIK", "Tentukan target yang realistis, lalu tandai kemajuanmu."],
    "Kuis dan Evaluasi": ["UJI PEMAHAMANMU", "Jawab kuis singkat tentang cara membangun kebiasaan disiplin."],
    "Hasil dan Progres": ["LIHAT USAHAMU BERTUMBUH", "Pantau hasil belajar, asesmen, dan target disiplinmu."],
  }[page];
  const topics = [["01", "Apa arti disiplin?", "Kenali disiplin sebagai kebiasaan memilih hal baik secara konsisten.", "5 menit"], ["02", "Manfaat disiplin untuk diri sendiri", "Lihat bagaimana rutinitas sederhana membantu belajar dan mencapai tujuan.", "7 menit"], ["03", "Membuat jadwal belajar", "Susun waktu belajar dan istirahat yang sesuai dengan keseharianmu.", "6 menit"]];
  const tips = [[Clock3,"Atur waktu dengan sederhana","Pilih waktu belajar yang realistis, lalu mulai dari 15–20 menit."],[Target,"Bagi tugas menjadi langkah kecil","Tugas besar terasa lebih mudah saat dikerjakan sedikit demi sedikit."],[Sparkles,"Siapkan kebutuhan dari malam hari","Buku dan alat tulis yang siap membuat pagi lebih tenang."],[CheckCircle2,"Rayakan usahamu","Beri apresiasi pada dirimu setiap kali berhasil menjaga komitmen."]];
  return <><SectionTitle eyebrow={intro[0]} title={page} text={intro[1]}/>
    {page === "Materi Pembelajaran" && <div className="resource-grid">{topics.map(([n,title,desc,time],i)=><section className="panel resource-card" key={n}><span className={`resource-number ${["blue","green","violet"][i]}`}>{n}</span><span className="soft-chip"><BookOpen size={13}/>{time} membaca</span><h3>{title}</h3><p>{desc}</p><button className="text-link" onClick={()=>flash(`Materi "${title}" siap dibaca.`)}>Buka materi <ArrowRight size={15}/></button></section>)}</div>}
    {page === "Video Pembelajaran" && <div className="resource-grid">{[["Rutinitas belajar yang ringan","4:32","Susun kebiasaan harian tanpa merasa kewalahan."],["Fokus dan mengatur waktu","6:15","Coba teknik fokus saat belajar di rumah."],["Berani mulai, konsisten melangkah","3:48","Atasi kebiasaan menunda dengan target kecil."]].map(([title,duration,desc],i)=><section className="panel video-card" key={title}><button className={`video-thumb tone-${i+1}`} onClick={()=>flash(`Video "${title}" diputar.`)}><PlayCircle size={42}/><span>{duration}</span></button><div className="video-copy"><span className="eyebrow">VIDEO {String(i+1).padStart(2,"0")}</span><h3>{title}</h3><p>{desc}</p><button className="text-link" onClick={()=>flash(`Video "${title}" diputar.`)}>Tonton video <ArrowRight size={15}/></button></div></section>)}</div>}
    {page === "Self-Assessment" && <form className="panel learning-form" onSubmit={e=>{e.preventDefault();setAnswersSaved(true);flash("Self-assessment tersimpan. Terima kasih sudah jujur pada diri sendiri!");}}><div className="assessment-intro"><ClipboardCheck size={20}/><span><b>Penilaian kebiasaan belajar</b><small>Gunakan jawaban yang paling menggambarkan dirimu. Tidak ada jawaban salah.</small></span></div>{["Saya menyiapkan waktu khusus untuk belajar.","Saya berusaha mengumpulkan tugas sesuai jadwal.","Saat menemui kendala, saya mencoba mencari bantuan.","Saya mengurangi hal yang mengganggu fokus belajar.","Saya mengevaluasi kebiasaan belajar saya."].map((q,i)=><fieldset className="assessment-question" key={q}><legend><b>{String(i+1).padStart(2,"0")}</b>{q}</legend><div>{["Belum pernah","Kadang-kadang","Sering","Hampir selalu"].map(v=><label key={v}><input type="radio" name={`q${i}`} value={v} required/>{v}</label>)}</div></fieldset>)}<button className="btn primary"><Check size={16}/>{answersSaved ? "Simpan perubahan" : "Simpan penilaian"}</button></form>}
    {page === "Tips Disiplin" && <div className="resource-grid">{tips.map(([Icon,title,desc],i)=><section className="panel tip-card" key={title}><span className={`stat-icon ${["blue","green","amber","violet"][i]}`}><Icon size={19}/></span><div className="eyebrow">TIPS {String(i+1).padStart(2,"0")}</div><h3>{title}</h3><p>{desc}</p><button className="text-link" onClick={()=>flash("Tips ditandai untuk dicoba.")}>Coba hari ini <ArrowRight size={15}/></button></section>)}</div>}
    {page === "Target Disiplin" && <div className="target-page-grid"><section className="panel checklist-panel"><div className="panel-heading"><div><div className="eyebrow">TARGET MINGGU INI</div><h3>Perubahan kecil yang ingin kucapai</h3></div><span className="soft-chip">{goals.filter(Boolean).length} dari {goals.length} tercapai</span></div>{["Belajar 20 menit setiap hari","Mengumpulkan tugas tepat waktu","Menyiapkan perlengkapan sekolah malam hari"].map((goal,i)=><button className={`check-row goal-row ${goals[i]?"checked":""}`} key={goal} onClick={()=>setGoals(gs=>gs.map((v,n)=>n===i?!v:v))}><span className={`check-box ${goals[i]?"on":""}`}>{goals[i]&&<Check size={14}/>}</span><span className="check-task"><b>{goal}</b><small>{goals[i]?"Target tercapai minggu ini":"Tandai jika berhasil dilakukan"}</small></span><Badge tone={goals[i]?"done":"soon"}>{goals[i]?"Tercapai":"Berjalan"}</Badge></button>)}</section><section className="panel goal-side"><span className="stat-icon blue"><Flag size={19}/></span><h3>Target realistis itu kuat</h3><p>Pilih target yang bisa kamu ukur dan lakukan. Kamu boleh mulai dari satu kebiasaan saja.</p><button className="btn secondary" onClick={()=>flash("Kamu bisa mulai dengan memilih satu target di daftar.")}><Plus size={15}/>Tambah target</button></section></div>}
    {page === "Kuis dan Evaluasi" && <section className="panel quiz-card"><div className="quiz-meta"><span className="soft-chip"><FileQuestion size={14}/>Kuis singkat 1 soal</span><span className="eyebrow">TOPIK: KEBIASAAN DISIPLIN</span></div><h3>Apa langkah terbaik untuk memulai kebiasaan belajar yang konsisten?</h3><div className="quiz-options">{["Menunggu sampai semua tugas menumpuk","Membuat target kecil dan jadwal yang realistis","Belajar hanya saat akan ada ujian","Membandingkan kebiasaan dengan teman"].map((v,i)=><label className={quizChoice===v?"selected":""} key={v}><input type="radio" name="quiz" checked={quizChoice===v} onChange={()=>setQuizChoice(v)}/><span>{String.fromCharCode(65+i)}</span>{v}</label>)}</div><button className="btn primary" disabled={!quizChoice} onClick={()=>flash(quizChoice.includes("target kecil")?"Benar! Target kecil membantu kita tetap konsisten.":"Belum tepat. Coba ingat materi tentang rutinitas.")}>Periksa jawaban <ArrowRight size={15}/></button></section>}
    {page === "Hasil dan Progres" && <><div className="stats-grid"><StatCard label="Progres kedisiplinan" value="86%" icon={TrendingUp} iconTone="green" detail={<span className="trend up">Naik 8% bulan ini</span>}/><StatCard label="Self-assessment terakhir" value="Baik" icon={ClipboardCheck} iconTone="blue" detail={<span className="trend neutral">Diperbarui minggu ini</span>}/><StatCard label="Tugas diselesaikan" value={tasks.filter(t=>t.status==="Selesai").length} icon={CheckCircle2} iconTone="violet" detail={<span className="trend neutral">Terpantau di akunmu</span>}/><StatCard label="Target tercapai" value={`${goals.filter(Boolean).length} / ${goals.length}`} icon={Target} iconTone="amber" detail={<span className="trend up">Tetap semangat!</span>}/></div><div className="overview-grid"><section className="panel monthly-panel"><div className="eyebrow">PERKEMBANGAN BULANAN</div><h3>Konsistensi tumbuh dari usaha</h3>{[["September",62],["Oktober",74],["November",86]].map(([m,v])=><div className="month-progress" key={m}><span>{m} 2024</span><Progress value={v}/><b>{v}%</b></div>)}</section><section className="panel achievement-panel"><span className="achievement-art"><Trophy size={24}/></span><div className="eyebrow">PENCAPAIAN</div><h3>{tasks.length?`${tasks.filter(t=>t.status==="Selesai").length} tugas diselesaikan`:"Mulai langkah pertamamu"}</h3><p>Usaha kecil yang diulang akan menjadi kebiasaan baik. Lanjutkan progresmu dengan menetapkan target.</p></section></div></>}
  </>;
}

function TaskList({ tasks, allTasks, search, setSearch, filter, setFilter, onAdd, onEdit, onDelete, toggleTask }) {
  const doneCount = allTasks.filter(t => t.status === "Selesai").length;
  const pendingCount = allTasks.filter(t => t.status !== "Selesai" && t.status !== "Terlambat").length;
  const lateCount = allTasks.filter(t => t.status === "Terlambat").length;
  return (
    <>
      <SectionTitle eyebrow="RUANG BELAJARMU" title="Daftar Tugas" text="Semua tugasmu, tercatat rapi di satu tempat."
        action={<button className="btn primary" onClick={onAdd}><Plus size={17} />Tambah tugas</button>} />
      <div className="stats-strip">
        <span><b>{allTasks.length}</b> Total tugas</span>
        <span><b className="green-text">{doneCount}</b> Selesai</span>
        <span><b className="amber-text">{pendingCount}</b> Belum selesai</span>
        <span><b className="red-text">{lateCount}</b> Terlambat</span>
      </div>
      <section className="panel table-panel">
        <div className="table-toolbar">
          <div className="searchbox">
            <Search size={17} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama tugas atau mapel..." />
            {search && <button className="icon-button" style={{ padding: 2 }} onClick={() => setSearch("")}><X size={15} /></button>}
          </div>
          <label className="filter-select">
            <Filter size={15} />
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              <option>Semua status</option><option>Selesai</option>
              <option>Belum dikerjakan</option><option>Dikerjakan</option><option>Terlambat</option>
            </select>
            <ChevronDown size={14} />
          </label>
        </div>
        <div className="table-scroll">
          <table>
            <thead><tr>
              <th>NAMA TUGAS</th><th>MATA PELAJARAN</th><th>TANGGAL DIBERIKAN</th>
              <th>DEADLINE</th><th>STATUS</th><th>AKSI</th>
            </tr></thead>
            <tbody>
              {tasks.length ? tasks.map(t => (
                <tr key={t.id}>
                  <td><div className="table-task"><span className={`subject-icon ${subjectColor(t.subject)}`}><BookOpen size={16} /></span><b>{t.name}</b></div></td>
                  <td>{t.subject}</td>
                  <td>{t.given}</td>
                  <td className={t.tone === "late" ? "red-text" : ""}>{fmt(t.deadline)}</td>
                  <td><Badge tone={t.tone}>{t.status}</Badge></td>
                  <td>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button className="icon-button" onClick={() => toggleTask(t.id)} title="Tandai selesai"><CheckCircle2 size={18} /></button>
                      <button className="icon-button" onClick={() => onEdit(t)} title="Edit tugas"><Pencil size={16} /></button>
                      <button className="icon-button" onClick={() => onDelete(t.id)} title="Hapus tugas" style={{ color: "#d75a63" }}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td colSpan="6">
                  <div className="empty-state">
                    <span><Search size={22} /></span>
                    <b>Tugas tidak ditemukan</b>
                    <small>Coba ubah kata pencarian atau filter status.</small>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>Menampilkan <b>{tasks.length}</b> tugas</span>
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
    setMonth(next.getMonth());
    setYear(next.getFullYear());
    setSelectedDate(1);
  };
  return (
    <>
      <SectionTitle eyebrow="ATUR WAKTU, RAIH HASIL" title="Kalender Deadline" text="Lihat jadwal tugasmu dan siapkan semuanya dari jauh hari." />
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
              <div className="date-task-card"><Badge tone={t.tone}>{t.status}</Badge><b>{t.name}</b><small>{t.subject} Batas pengumpulan</small></div>
            </div>
          )) : (
            <div className="calendar-empty">
              <span><CalendarDays size={22} /></span><b>Belum ada deadline</b>
              <small>Nikmati waktu luangmu atau kerjakan tugas lebih awal.</small>
            </div>
          )}
          <div className="nearest-box">
            <span className="nearest-icon"><Clock3 size={17} /></span>
            <span><b>Deadline terdekat</b><small>{tasks.filter(t => t.status !== "Selesai")[0]?.name || "Semua tugas selesai!"} {tasks.filter(t => t.status !== "Selesai")[0] ? "2 hari lagi" : ""}</small></span>
          </div>
        </section>
      </div>
    </>
  );
}

function Checklist({ tasks, toggleTask }) {
  const doneCount = tasks.filter(t => t.status === "Selesai").length;
  return (
    <>
      <SectionTitle eyebrow="LANGKAH KECIL SETIAP HARI" title="Checklist Kedisiplinan" text="Centang tugas yang sudah kamu selesaikan. Kamu pasti bisa!" />
      <div className="checklist-summary">
        <span className="check-summary-icon"><Target size={22} /></span>
        <div><b>Progres hari ini</b><small>Terus bergerak, setiap centang adalah kemajuan.</small></div>
        <strong>{doneCount}<small> / {tasks.length}</small></strong>
      </div>
      <section className="panel checklist-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">MINGGU INI</div><h3>Tugas yang perlu diselesaikan</h3></div>
          <span className="soft-chip"><Clock3 size={14} /> {tasks.filter(t => t.status !== "Selesai").length} tugas tersisa</span>
        </div>
        {tasks.map(t => (
          <div className={`check-row ${t.status === "Selesai" ? "checked" : ""}`} key={t.id}>
            <button className={`check-box ${t.status === "Selesai" ? "on" : ""}`} onClick={() => toggleTask(t.id)} aria-label="Tandai selesai">
              {t.status === "Selesai" && <Check size={14} />}
            </button>
            <div className="check-task">
              <b>{t.name}</b>
              <small>{t.subject} <span>Â·</span> Deadline {fmt(t.deadline)}</small>
            </div>
            <span className="check-date"><CalendarDays size={14} />{t.status === "Selesai" ? "Dikumpulkan 18 Nov" : `Deadline ${t.date} Nov`}</span>
            <Badge tone={t.tone}>{t.status === "Selesai" ? "Tepat waktu" : t.status === "Terlambat" ? "Terlambat" : "Perlu dikerjakan"}</Badge>
          </div>
        ))}
      </section>
      <div className="tip-box"><Sparkles size={18} /><p><b>Tips disiplin:</b> Kerjakan tugas sedikit demi sedikit setiap hari. Kamu tidak harus sempurna, cukup konsisten!</p></div>
    </>
  );
}

function ProgressPage({ tasks }) {
  const doneCount = tasks.filter(t => t.status === "Selesai").length;
  const score = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  return (
    <>
      <SectionTitle eyebrow="KAMU BERKEMBANG SETIAP HARI" title="Grafik Perkembangan" text="Lihat perjalanan disiplinmu. Setiap usaha itu berarti!"
        action={<button className="btn secondary"><Download size={16} />Unduh laporan</button>} />
      <div className="stats-grid progress-stats">
        <StatCard label="Skor kedisiplinan" value={`${score}%`} icon={Target} iconTone="blue" detail={<><span className="trend up"><ArrowUpRight size={14} /> +8,2%</span><span>bulan ini</span></>} />
        <StatCard label="Tugas tepat waktu" value="92%" icon={CheckCheck} iconTone="green" detail={<><span className="trend up"><ArrowUpRight size={14} /> +5%</span><span>bulan ini</span></>} />
        <StatCard label="Tugas diselesaikan" value={doneCount} icon={BookOpen} iconTone="violet" detail={<><span className="trend neutral">dari {tasks.length} tugas</span></>} />
        <StatCard label="Streak terbaik" value="7 hari" icon={Flame} iconTone="amber" detail={<><span className="trend neutral">Pertahankan!</span></>} />
      </div>
      <section className="panel progress-chart-panel">
        <div className="panel-heading">
          <div><div className="eyebrow">TREN KEDISIPLINAN</div><h3>Ketepatan waktu pengumpulan</h3></div>
          <button className="select-chip">30 hari terakhir <ChevronDown size={14} /></button>
        </div>
        <div className="chart-metric"><strong>92<span>%</span></strong><span className="metric-up"><TrendingUp size={14} /> +5,4%</span><small>dibanding bulan lalu</small></div>
        <DisciplineChart />
      </section>
      <div className="lower-grid">
        <section className="panel monthly-panel">
          <div className="panel-heading"><div><div className="eyebrow">RINGKASAN</div><h3>Perkembangan bulanan</h3></div></div>
          {getRecentMonthLabels().map((name, index) => {
            const val = [72, 78, score || 86][index];
            return <div className="month-progress" key={name}><span>{name}</span><Progress value={val} color="blue" /><b>{val}%</b></div>;
          })}
        </section>
        <section className="panel achievement-panel">
          <span className="achievement-art"><Sparkles size={25} /></span>
          <div className="eyebrow">PENCAPAIAN TERBARU</div>
          <h3>Si Konsisten</h3>
          <p>Kamu mengumpulkan tugas tepat waktu selama 3 hari berturut-turut.</p>
          <span className="soft-chip">Pencapaianmu terus berkembang</span>
        </section>
      </div>
    </>
  );
}

function Reflection({ reflections, setReflections, saved, saving, save, questions = [], teacherNote = "" }) {
  const qs = questions;
  return (
    <>
      <SectionTitle eyebrow="KENALI DIRI, TUMBUH LEBIH BAIK" title="Jurnal Refleksi" text="Luangkan waktu sebentar untuk memahami kebiasaan belajarmu." />
      <div className="reflection-banner">
        <span className="reflection-art"><MessageSquareText size={23} /></span>
        <span><b>Refleksi mingguan</b><small>Jujur pada diri sendiri adalah langkah pertama untuk berkembang.</small></span>
        <span className="reflection-date"><CurrentWeekLabel /></span>
      </div>
      <section className="panel reflection-panel">
        {qs.length ? qs.map((q, i) => (
          <label className="reflection-question" key={q}>
            <span className="question-num">0{i + 1}</span>
            <span className="question-body">
              <b>{q}</b>
              <textarea
                value={reflections[i]}
                onChange={e => { const next = [...reflections]; next[i] = e.target.value; setReflections(next); }}
                placeholder={i === 0 ? "Ceritakan bagaimana kamu mengatur waktu minggu ini..." : "Tulis jawabanmu di sini..."}
                rows="3"
                readOnly={saved}
              />
            </span>
          </label>
        )) : <div className="module-empty"><span><MessageSquareText size={22} /></span><b>Belum ada pertanyaan jurnal</b><small>Guru BK akan menambahkan pertanyaan untuk refleksi berikutnya.</small></div>}
        {qs.length > 0 && <div className="reflection-footer">
          <span className={saved ? "reflection-submit-state is-saved" : "reflection-submit-state"}>{saved ? <><CheckCircle2 size={16} /> Refleksi sudah dikirim dan tidak dapat diubah.</> : <><Clock3 size={16} /> Lengkapi semua jawaban, lalu kirim refleksimu.</>}</span>
          {!saved && <button className="btn primary" onClick={save} disabled={saving}><Check size={16} />{saving ? "Mengirim..." : "Kirim refleksi"}</button>}
        </div>}
      </section>
      {teacherNote && <aside className="teacher-feedback"><span className="feedback-icon"><MessageSquareText size={19}/></span><div className="feedback-copy"><span className="eyebrow">UMPAN BALIK PERSONAL</span><h3>Catatan Guru BK</h3><p>{teacherNote}</p></div></aside>}
      <div className="tip-box"><ShieldCheck size={18} /><p>Refleksimu bersifat pribadi dan hanya digunakan untuk membantumu bertumbuh. Tetap semangat!</p></div>
    </>
  );
}

function SettingsPage({ flash, onLogout, user }) {
  const [notif, setNotif] = useState(true);
  const [reminder, setReminder] = useState(true);
  return (
    <>
      <SectionTitle eyebrow="AKUNMU" title="Pengaturan" text="Kelola preferensi dan informasi akunmu." />
      <div className="panel settings-panel">
        <div className="settings-user">
          <Avatar initials={user.name?.split(" ").map(w => w[0]).slice(0,2).join("") || "AF"} size="large" />
          <div><h3>{user.name}</h3><p>Siswa Kelas {user.kelas} </p></div>
          <button className="btn secondary" onClick={() => flash("Fitur ubah profil segera hadir.")}>Ubah profil</button>
        </div>
        <div className="setting-row">
          <span><b>Notifikasi deadline</b><small>Ingatkan saya sebelum tugas jatuh tempo</small></span>
          <button className={`toggle-switch ${notif ? "on" : ""}`} onClick={() => setNotif(v => !v)} aria-label="Toggle notifikasi"><i /></button>
        </div>
        <div className="setting-row">
          <span><b>Pengingat refleksi mingguan</b><small>Pengingat setiap hari Minggu</small></span>
          <button className={`toggle-switch ${reminder ? "on" : ""}`} onClick={() => setReminder(v => !v)} aria-label="Toggle pengingat"><i /></button>
        </div>
        <div className="setting-row">
          <span><b>Bantuan &amp; panduan</b><small>Pelajari cara menggunakan SI-DISIPLIN</small></span>
          <button className="icon-button" onClick={() => flash("Panduan penggunaan SI-DISIPLIN")}><CircleHelp size={19} /></button>
        </div>
        <div className="setting-row">
          <span><b>Keluar dari akun</b><small>Keluar dari sesi belajarmu</small></span>
          <button className="btn danger-outline" onClick={onLogout}><LogOut size={15} />Keluar</button>
        </div>
      </div>
    </>
  );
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
        <defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#4387f5" stopOpacity=".18" /><stop offset="1" stopColor="#4387f5" stopOpacity="0" /></linearGradient></defs>
        <path className="gridline" d="M0 18H620 M0 57H620 M0 96H620 M0 135H620" />
        <path d="M0 107 C36 105 55 92 88 97 S144 116 177 82 S232 92 266 75 S319 82 354 60 S413 72 443 50 S498 58 531 38 S579 52 620 22 L620 145 L0 145Z" fill="url(#fill)" />
        <path className="line" d="M0 107 C36 105 55 92 88 97 S144 116 177 82 S232 92 266 75 S319 82 354 60 S413 72 443 50 S498 58 531 38 S579 52 620 22" />
        <circle cx="620" cy="22" r="5" className="chart-point" />
      </svg>
      <div className="chart-x"><span>Sen, 11</span><span>Sel, 12</span><span>Rab, 13</span><span>Kam, 14</span><span>Jum, 15</span><span>Sab, 16</span><span>Min, 17</span></div>
    </div>
  );
}
function ActivityRow({ icon: Icon, tone, title, detail, time }) {
  return (
    <div className="activity-row">
      <span className={`activity-icon ${tone}`}><Icon size={15} /></span>
      <span className="activity-text"><b>{title}</b><small>{detail}</small></span>
      <time>{time}</time>
    </div>
  );
}



