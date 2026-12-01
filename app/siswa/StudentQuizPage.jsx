"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, Send } from "lucide-react";

async function read(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Permintaan gagal.");
  return data;
}

export function StudentQuizPageV2({ onToast }) {
  const [username, setUsername] = useState("");
  const [quizzes, setQuizzes] = useState([]);
  const [results, setResults] = useState([]);
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  const load = async user => {
    try {
      const byUser = user ? await read(await fetch(`/api/quizzes?username=${encodeURIComponent(user)}`)) : null;
      const all = await read(await fetch("/api/quizzes"));
      const data = byUser?.quizzes?.length ? byUser : all;
      setQuizzes(data.quizzes || []);
      setResults(data.results || []);
    } catch (err) { setError(err.message); }
  };

  useEffect(() => {
    const readUser = () => {
      const keys = ["si_disiplin_user", "si-disiplin-user", "si_disiplin_username", "si_disiplin_session", "si-disiplin-session", "siDisiplinUser", "siDisiplinUsername", "siDisiplinSession", "studentUser", "studentUsername", "currentUser", "current_user", "authUser", "user", "username"];
      let user = "";
      const stores = [localStorage, sessionStorage];
      for (const storage of stores) {
        for (const key of keys) {
          const stored = storage.getItem(key);
          if (!stored) continue;
          try {
            const parsed = JSON.parse(stored);
            user = typeof parsed === "string" ? parsed : (parsed.username || parsed.userName || parsed.user?.username || parsed.student?.username || "");
          } catch { user = stored; }
          if (user) break;
        }
        if (user) break;
      }
      if (!user) {
        for (let index = 0; index < localStorage.length; index += 1) {
          const stored = localStorage.getItem(localStorage.key(index));
          if (!stored) continue;
          try {
            const parsed = JSON.parse(stored);
            const candidate = parsed?.username || parsed?.userName || parsed?.user?.username || parsed?.student?.username;
            if (candidate) { user = String(candidate); break; }
          } catch { /* Ignore unrelated local storage values. */ }
        }
      }
      if (!user) {
        for (let index = 0; index < sessionStorage.length; index += 1) {
          const stored = sessionStorage.getItem(sessionStorage.key(index));
          if (!stored) continue;
          try {
            const parsed = JSON.parse(stored);
            const candidate = parsed?.username || parsed?.userName || parsed?.user?.username || parsed?.student?.username;
            if (candidate) { user = String(candidate); break; }
          } catch { /* Ignore unrelated session storage values. */ }
        }
      }
      setUsername(user);
      load(user);
    };
    readUser();
    window.addEventListener("storage", readUser);
    return () => window.removeEventListener("storage", readUser);
  }, []);

  const submit = async quiz => {
    setBusy(quiz.id);
    setError("");
    try {
      const isEssay = quiz.questions?.[0]?.type === "essay";
      const answer = answers[quiz.id] ?? (isEssay ? "" : []);
      const data = await read(await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit", username, quiz_id: quiz.id, answers: answer }),
      }));
      setResults(old => [...old.filter(row => Number(row.quiz_id) !== Number(quiz.id)), data.result]);
      onToast?.("Jawaban berhasil dikirim.");
    } catch (err) { setError(err.message); }
    finally { setBusy(null); }
  };

  return (
    <main className="student-quiz-page">
      <header className="page-heading">
        <div><span className="eyebrow">EVALUASI BELAJAR</span><h1>Kuis dan Evaluasi</h1><p>Jawab kuis yang diberikan Guru BK.</p></div>
      </header>
      {error && <p className="form-error">{error}</p>}
      {!quizzes.length && <section className="content-panel"><p>Belum ada kuis yang tersedia.</p></section>}
      <div className="resource-grid">
        {quizzes.map(quiz => {
          const questions = quiz.questions || [];
          const isEssay = questions[0]?.type === "essay";
          const result = results.find(row => Number(row.quiz_id) === Number(quiz.id));
          const value = answers[quiz.id] ?? (isEssay ? "" : []);
          const ready = isEssay ? Boolean(String(value).trim()) : value.length === questions.length && !value.some(item => item == null);

          return (
            <section className="resource-card student-quiz-card" key={quiz.id}>
              <span className="eyebrow">{isEssay ? "KUIS URAIAN" : "PILIHAN GANDA"}</span>
              {questions.map((question, index) => (
                <div className="student-question" key={index}>
                  <h3>{index + 1}. {question.prompt}</h3>
                  {isEssay ? (
                    result ? (
                      <>
                        <div className="essay-result-response"><span>Jawabanmu</span><p>{result.answers?.response || "(jawaban kosong)"}</p></div>
                        {result.answers?.graded ? <div className="essay-result-review"><div className="essay-result-score"><span>Nilai</span><strong>{result.score}%</strong></div>{result.answers?.feedback ? <div className="essay-result-feedback"><span>Catatan Guru BK</span><p>{result.answers.feedback}</p></div> : <p className="essay-result-thanks">Penilaian sudah disimpan. Terus semangat belajar!</p>}</div> : <p className="pending-grade"><Clock3 size={16} /> Jawaban menunggu penilaian Guru BK</p>}
                      </>
                    ) : <textarea rows={5} value={value} placeholder="Tuliskan jawabanmu" onChange={event => setAnswers(old => ({ ...old, [quiz.id]: event.target.value }))} />
                  ) : result ? (
                    <p className="quiz-score"><CheckCircle2 size={17} /> Jawaban berhasil dikirim</p>
                  ) : (
                    <div className="quiz-options">
                      {(question.options || []).map((option, optionIndex) => (
                        <label key={optionIndex}>
                          <input type="radio" name={`quiz-${quiz.id}-${index}`} checked={value[index] === optionIndex} onChange={() => setAnswers(old => ({ ...old, [quiz.id]: questions.map((_, questionIndex) => questionIndex === index ? optionIndex : (old[quiz.id]?.[questionIndex] ?? null)) }))} />
                          <span>{option}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {!result && <button className="button button-primary" disabled={busy === quiz.id || !ready} onClick={() => submit(quiz)}><Send size={16} /> {busy === quiz.id ? "Mengirim…" : "Kirim jawaban"}</button>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
