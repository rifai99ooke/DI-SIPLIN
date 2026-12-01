"use client";
import { useEffect, useState } from "react";
import { flash } from "@/components/Toast";
import { Users, Plus, BookOpen, CalendarDays, CheckCircle2 } from "lucide-react";

export default function GuruDashboardNew() {
  const [students, setStudents] = useState([]);
  const [tasks, setTasks] = useState([]);

  // load data once
  useEffect(() => {
    (async () => {
      const store = await import("@/components/store");
      const s = await store.loadStudents();
      setStudents(s);
      const t = await store.loadStudentTasks(); // all tasks (no username filter)
      setTasks(t);
    })();
  }, []);

  const recentTasks = tasks.slice(0, 5);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <h2 className="text-2xl font-bold">Dashboard Guru BK</h2>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4 flex items-center">
          <Users className="text-indigo-600 mr-3" size={24} />
          <div>
            <p className="text-sm text-gray-500">Jumlah Siswa</p>
            <p className="text-xl font-semibold">{students.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 flex items-center">
          <BookOpen className="text-green-600 mr-3" size={24} />
          <div>
            <p className="text-sm text-gray-500">Tugas Aktif</p>
            <p className="text-xl font-semibold">{tasks.filter(t => t.status !== "Selesai").length}</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 flex items-center">
          <CalendarDays className="text-amber-600 mr-3" size={24} />
          <div>
            <p className="text-sm text-gray-500">Deadline Terdekat</p>
            <p className="text-xl font-semibold">{tasks.length ? tasks.reduce((a,b)=> new Date(a.deadline) < new Date(b.deadline) ? a : b).deadline : "-"}</p>
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          onClick={() => flash("Buka modal Tambah Kelas (belum ada)")}
        >
          <Plus size={16} className="mr-2" /> Tambah Kelas
        </button>
        <button
          className="flex items-center px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          onClick={() => flash("Buka modal Tambah Tugas (belum ada)")}
        >
          <Plus size={16} className="mr-2" /> Tambah Tugas
        </button>
      </div>

      {/* Recent tasks table */}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white rounded-lg shadow">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-left">Nama Tugas</th>
              <th className="p-2 text-left">Kelas / Siswa</th>
              <th className="p-2 text-left">Deadline</th>
              <th className="p-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {recentTasks.map(t => (
              <tr key={t.id} className="border-t">
                <td className="p-2">{t.name}</td>
                <td className="p-2">{t.student_username}</td>
                <td className="p-2">{t.deadline}</td>
                <td className="p-2">
                  <span className={`badge ${t.status === "Selesai" ? "bg-green-200" : "bg-yellow-200"}`}> {t.status} </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
