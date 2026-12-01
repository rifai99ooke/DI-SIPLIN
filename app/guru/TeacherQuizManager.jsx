"use client";

import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";

async function read(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Permintaan gagal.");
  return data;
}

function choiceText(quizzes, result, answerKey = false) {
  const quiz = quizzes.find(item => Number(item.id) === Number(result.quiz_id));
  const question = quiz?.questions?.[0];
  const index = answerKey ? Number(question?.answerIndex) : Number(result.answers?.[0]);
  const option = question?.options?.[index];
  return option == null ? "—" : `${String.fromCharCode(65 + index)}. ${option}`;
}

export function TeacherQuizManager({ onToast }) {
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [edit, setEdit] = useState(null);
  const [kind, setKind] = useState("multiple_choice");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [grades, setGrades] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [gradeError, setGradeError] = useState("");

  const load = () => fetch("/api/quizzes?teacher=1").then(read).then(data => {
    setQuizzes(data.quizzes || []);
    setResults(data.results || []);
  }).catch(err => onToast?.(err.message, "warning"));
  useEffect(() => { load(); }, []);

  const open = quiz => {
    setEdit(quiz || {});
    setKind(quiz?.questions?.[0]?.type === "essay" ? "essay" : "multiple_choice");
    setError("");
  };

  const save = async event => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const prompt = String(form.get("prompt") || "").trim();
    const options = ["a", "b", "c", "d", "e"].map(key => String(form.get(key) || "").trim());
    while (options.length > 2 && !options[options.length - 1]) options.pop();
    const question = kind === "essay" ? { type: "essay", prompt } : {
      type: "multiple_choice", prompt,
      options,
      answerIndex: Number(form.get("answer")),
    };
    const payload = {
      title: prompt.slice(0, 80) || "Kuis baru",
      description: "",
      questions: [question], is_published: form.get("is_published") === "on",
    };
    setBusy(true); setError("");
    try {
      await read(await fetch(edit.id ? `/api/quizzes/${edit.id}` : "/api/quizzes", {
        method: edit.id ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      }));
      setEdit(null); await load(); onToast?.("Kuis berhasil disimpan.");
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const updateQuiz = async (quiz, payload, success) => {
    try { await read(await fetch(`/api/quizzes/${quiz.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })); await load(); onToast?.(success); }
    catch (err) { onToast?.(err.message, "warning"); }
  };
  const remove = quiz => setConfirmDelete(quiz);
  const confirmRemove = async () => {
    if (!confirmDelete) return;
    try { await read(await fetch(`/api/quizzes/${confirmDelete.id}`, { method: "DELETE" })); setConfirmDelete(null); await load(); onToast?.("Kuis dihapus."); }
    catch (err) { onToast?.(err.message, "warning"); }
  };
  const grade = async result => {
    const fields = grades[result.id] || {};
    setBusy(true); setGradeError("");
    try {
      const data = await read(await fetch(`/api/quiz-results/${result.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ score: Number(fields.score), feedback: fields.feedback || "" }) }));
      setResults(old => old.map(row => row.id === result.id ? { ...row, score: data.result.score, feedback: data.result.answers?.feedback || "", is_graded: true } : row));
      onToast?.("Nilai uraian tersimpan.");
    } catch (err) { setGradeError(err.message); onToast?.(err.message, "warning"); } finally { setBusy(false); }
  };

  return <main className="teacher-quiz-manager">
    <header className="page-heading"><div><span className="eyebrow">EVALUASI BELAJAR</span><h1>Kuis dan Evaluasi</h1><p>Buat kuis pilihan ganda atau uraian, lalu tinjau jawaban siswa.</p></div><button className="button button-primary" onClick={() => open(null)}><Plus size={18}/> Buat kuis</button></header>
    <div className="resource-grid">{quizzes.map(quiz => <section className="resource-card" key={quiz.id}>
      <span className="status-badge">{quiz.is_published ? "Ditampilkan" : "Disembunyikan"}</span>
      <h3>{quiz.title}</h3><p>{quiz.description || ""}</p><small>{quiz.questions?.[0]?.type === "essay" ? "Uraian" : "Pilihan ganda"} · {quiz.questions?.length || 0} soal</small>
      <div className="resource-actions"><button onClick={() => open(quiz)}><Pencil size={16}/> Edit</button><button onClick={() => updateQuiz(quiz, { is_published: !quiz.is_published }, quiz.is_published ? "Kuis disembunyikan." : "Kuis ditampilkan.")}>{quiz.is_published ? <EyeOff size={16}/> : <Eye size={16}/>} {quiz.is_published ? "Sembunyikan" : "Tampilkan"}</button><button aria-label="Hapus kuis" onClick={() => remove(quiz)}><Trash2 size={16}/></button></div>
    </section>)}</div>
    <section className="content-panel"><span className="eyebrow">DAFTAR KUIS</span><h2>Ringkasan kuis</h2><div className="table-scroll"><table><thead><tr><th>Kuis</th><th>Jenis</th><th>Soal</th><th>Pembaruan</th></tr></thead><tbody>{quizzes.map(q=><tr key={q.id}><td>{q.title}</td><td>{q.questions?.[0]?.type === "essay" ? "Uraian" : "Pilihan ganda"}</td><td>{q.questions?.length || 0}</td><td>{q.updated_at ? new Date(q.updated_at).toLocaleDateString("id-ID") : "—"}</td></tr>)}</tbody></table></div></section>
    <section className="content-panel"><span className="eyebrow">HASIL SISWA</span><h2>{results.length} respons kuis</h2>{gradeError && <p className="form-error">{gradeError}</p>}{!results.length ? <p>Belum ada jawaban siswa.</p> : <div className="table-scroll"><table><thead><tr><th>Nama siswa</th><th>Kelas</th><th>Kuis</th><th>Jawaban siswa</th><th>Kunci jawaban</th><th>Nilai</th><th>Dikirim</th><th>Penilaian</th></tr></thead><tbody>{results.map(result => <tr key={result.id}><td>{result.student_name}</td><td>{result.cls || "—"}</td><td>{result.quiz_title}</td><td>{result.question_type === "essay" ? <><div className="essay-answer">{result.essay_answer || "(jawaban kosong)"}</div><div className="essay-result-status"><span className={result.is_graded ? "essay-status-badge is-graded" : "essay-status-badge is-pending"}>{result.is_graded ? "Sudah dinilai" : "Menunggu penilaian"}</span>{result.is_graded && result.feedback && <span className="essay-feedback-note"><span>Catatan Guru BK</span>{result.feedback}</span>}</div></> : <span className="choice-answer">{choiceText(quizzes, result)}</span>}</td><td>{result.question_type === "essay" ? "—" : <span className="choice-answer answer-key">{choiceText(quizzes, result, true)}</span>}</td><td>{result.question_type === "essay" && !result.is_graded ? "—" : `${result.score}%`}</td><td>{result.created_at ? new Date(result.created_at).toLocaleDateString("id-ID") : "—"}</td><td>{result.question_type === "essay" ? (result.is_graded ? <span className="grade-saved"><Check size={16}/> Nilai tersimpan</span> : <div className="essay-grade-form"><input aria-label="Nilai 0 sampai 100" type="number" min="0" max="100" placeholder="Nilai 0–100" value={grades[result.id]?.score ?? ""} onChange={e=>setGrades(old=>({...old,[result.id]:{...old[result.id],score:e.target.value}}))}/><input aria-label="Umpan balik" placeholder="Umpan balik (opsional)" value={grades[result.id]?.feedback ?? ""} onChange={e=>setGrades(old=>({...old,[result.id]:{...old[result.id],feedback:e.target.value}}))}/><button disabled={busy || grades[result.id]?.score === "" || grades[result.id]?.score == null} onClick={()=>grade(result)}><Check size={15}/> Simpan nilai</button></div>) : "Otomatis"}</td></tr>)}</tbody></table></div>}</section>
    {edit && <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setEdit(null);}}><form className="modal-card quiz-editor" onSubmit={save}><button className="modal-close" type="button" onClick={()=>setEdit(null)}><X/></button><h2>{edit.id ? "Edit kuis" : "Buat kuis"}</h2><p>{kind === "essay" ? "Jawaban uraian akan dinilai secara manual oleh Guru BK." : "Kunci jawaban digunakan untuk menghitung nilai secara otomatis."}</p>
      <label>Jenis soal<select value={kind} onChange={e=>setKind(e.target.value)} disabled={Boolean(edit.id && results.some(r=>Number(r.quiz_id)===Number(edit.id)))}><option value="multiple_choice">Pilihan ganda</option><option value="essay">Uraian</option></select>{edit.id && results.some(r=>Number(r.quiz_id)===Number(edit.id)) && <small>Jenis soal dikunci karena kuis ini sudah memiliki jawaban siswa.</small>}</label>
      <label>Pertanyaan<textarea name="prompt" required defaultValue={edit.questions?.[0]?.prompt || ""}/></label>
      {kind === "multiple_choice" && <>{["a","b","c","d","e"].map((key,index)=><label key={key}>Pilihan {key.toUpperCase()}<input name={key} required={index<4} defaultValue={edit.questions?.[0]?.options?.[index] || ""}/></label>)}<label>Kunci jawaban<select name="answer" defaultValue={String(edit.questions?.[0]?.answerIndex ?? 0)}>{["A","B","C","D","E"].map((x,i)=><option key={x} value={i} disabled={Boolean(edit.id && i >= (edit.questions?.[0]?.options?.length || 4))}>{x}</option>)}</select></label></>}
      <label className="checkbox-label"><input name="is_published" type="checkbox" defaultChecked={edit.is_published ?? true}/> Tampilkan kepada siswa</label>{error&&<p className="form-error">{error}</p>}<footer><button type="button" className="button" onClick={()=>setEdit(null)}>Batal</button><button type="submit" className="button button-primary" disabled={busy}>{busy?"Menyimpan…":"Simpan kuis"}</button></footer>
    </form></div>}
    {confirmDelete && <div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setConfirmDelete(null);}}><section className="quiz-delete-dialog" role="dialog" aria-modal="true" aria-labelledby="quiz-delete-title"><span className="delete-dialog-icon"><Trash2 size={21}/></span><h2 id="quiz-delete-title">Hapus kuis ini?</h2><p>Kuis <strong>{confirmDelete.title}</strong> beserta seluruh jawaban dan nilai siswanya akan dihapus.</p><footer><button type="button" className="button" onClick={()=>setConfirmDelete(null)}>Batal</button><button type="button" className="button button-danger" onClick={confirmRemove}>Hapus kuis</button></footer></section></div>}
  </main>;
}
