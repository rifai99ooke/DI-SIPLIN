export const STUDENTS_KEY = "si_disiplin_students_v1";

export const initialStudents = [
  { id: 1, name: "Ahmad Fauzan", username: "ahmad", password: "siswa123", cls: "VIII", score: 92, done: 12, late: 1, avatar: "AF", color: "blue", email: "ahmad@sekolah.id", keterangan: "" },
  { id: 2, name: "Nadia Putri", username: "nadia", password: "nadia123", cls: "VIII", score: 88, done: 11, late: 2, avatar: "NP", color: "pink", email: "nadia@sekolah.id", keterangan: "" },
  { id: 3, name: "Rizky Pratama", username: "rizky", password: "rizky123", cls: "VIII", score: 76, done: 9, late: 3, avatar: "RP", color: "green", email: "rizky@sekolah.id", keterangan: "Perlu pendampingan" },
  { id: 4, name: "Siti Aisyah", username: "siti", password: "siti123", cls: "VIII", score: 95, done: 14, late: 0, avatar: "SA", color: "purple", email: "siti@sekolah.id", keterangan: "" },
  { id: 5, name: "Dimas Saputra", username: "dimas", password: "dimas123", cls: "VIII", score: 68, done: 8, late: 4, avatar: "DS", color: "orange", email: "dimas@sekolah.id", keterangan: "Perlu perhatian khusus" },
];

export const initialTasks = [
  { id: 1, name: "Membuat rangkuman sistem pencernaan", subject: "IPA", given: "12 Nov 2024", deadline: "2024-11-20", date: 20, status: "Belum dikerjakan", tone: "soon" },
  { id: 2, name: "Latihan soal persamaan linear", subject: "Matematika", given: "10 Nov 2024", deadline: "2024-11-19", date: 19, status: "Dikerjakan", tone: "working" },
  { id: 3, name: "Menulis pengalaman liburan", subject: "Bahasa Indonesia", given: "08 Nov 2024", deadline: "2024-11-18", date: 18, status: "Selesai", tone: "done" },
  { id: 4, name: "Menghafal kosakata Unit 3", subject: "Bahasa Inggris", given: "07 Nov 2024", deadline: "2024-11-17", date: 17, status: "Terlambat", tone: "late" },
  { id: 5, name: "Menggambar peta Indonesia", subject: "IPS", given: "14 Nov 2024", deadline: "2024-11-22", date: 22, status: "Belum dikerjakan", tone: "soon" },
];

// Load students from Neon via API. Falls back to initial data if fetch fails.
export async function loadStudents() {
  if (typeof window === "undefined") return initialStudents;
  try {
    const res = await fetch('/api/students');
    if (!res.ok) throw new Error('Failed to fetch students');
    const data = await res.json();
    return Array.isArray(data) && data.length ? data : initialStudents;
  } catch (e) {
    console.error('loadStudents error:', e);
    return initialStudents;
  }
}
export async function loadStudents() {
  if (typeof window === "undefined") return initialStudents;
  try {
    const res = await fetch('/api/students');
    if (!res.ok) throw new Error('Failed to fetch students');
    const data = await res.json();
    return Array.isArray(data.students) && data.students.length ? data.students : initialStudents;
  } catch (e) {
    console.error('loadStudents error:', e);
    return initialStudents;
  }
}

export async function saveStudents(students) {
  // No‑op: UI directly calls API when saving a student.
  return Promise.resolve();
}

export async function loadStudentTasks(username) {
  if (typeof window === "undefined") return initialTasks;
  try {
    const res = await fetch(`/api/tasks?username=${encodeURIComponent(username)}`);
    if (!res.ok) throw new Error('Failed to fetch tasks');
    const data = await res.json();
    return Array.isArray(data.tasks) && data.tasks.length ? data.tasks : initialTasks;
  } catch (e) {
    console.error('loadStudentTasks error:', e);
    return initialTasks;
  }
}

export async function saveStudentTasks(username, tasks) {
  // No‑op: UI directly uses task API for create/update/delete.
  return Promise.resolve();
}
