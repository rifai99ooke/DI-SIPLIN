-- SI-DISIPLIN initial schema for Supabase PostgreSQL.
-- Applied through the Supabase Management API migration endpoint.

CREATE TABLE IF NOT EXISTS public.teachers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.classes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE CHECK (name IN ('VII', 'VIII', 'IX')),
  teacher_id INTEGER REFERENCES public.teachers(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.students (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  cls TEXT NOT NULL DEFAULT 'VIII' CHECK (cls IN ('VII', 'VIII', 'IX')),
  score INTEGER NOT NULL DEFAULT 80,
  done INTEGER NOT NULL DEFAULT 0,
  late INTEGER NOT NULL DEFAULT 0,
  avatar TEXT NOT NULL DEFAULT 'SW',
  color TEXT NOT NULL DEFAULT 'blue',
  email TEXT DEFAULT '',
  keterangan TEXT DEFAULT '',
  class_id INTEGER REFERENCES public.classes(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tasks (
  id SERIAL PRIMARY KEY,
  student_username TEXT NOT NULL REFERENCES public.students(username) ON UPDATE CASCADE ON DELETE CASCADE,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  given TEXT NOT NULL,
  deadline TEXT NOT NULL,
  date INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Belum dikerjakan',
  tone TEXT NOT NULL DEFAULT 'soon',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.reflections (
  id SERIAL PRIMARY KEY,
  student_username TEXT NOT NULL UNIQUE REFERENCES public.students(username) ON UPDATE CASCADE ON DELETE CASCADE,
  q1 TEXT DEFAULT '',
  q2 TEXT DEFAULT '',
  q3 TEXT DEFAULT '',
  q4 TEXT DEFAULT '',
  teacher_note TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learning_content (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('material', 'video', 'tip')),
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.student_targets (
  id SERIAL PRIMARY KEY,
  student_username TEXT NOT NULL REFERENCES public.students(username) ON UPDATE CASCADE ON DELETE CASCADE,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Berjalan',
  teacher_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.self_assessments (
  id SERIAL PRIMARY KEY,
  student_username TEXT NOT NULL REFERENCES public.students(username) ON UPDATE CASCADE ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quizzes (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.quiz_results (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  student_username TEXT NOT NULL REFERENCES public.students(username) ON UPDATE CASCADE ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  score INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT quiz_results_one_attempt UNIQUE (quiz_id, student_username)
);

CREATE INDEX IF NOT EXISTS tasks_student_username_idx ON public.tasks (LOWER(student_username));
CREATE INDEX IF NOT EXISTS student_targets_student_username_idx ON public.student_targets (LOWER(student_username));
CREATE INDEX IF NOT EXISTS self_assessments_student_created_idx ON public.self_assessments (LOWER(student_username), created_at DESC);
CREATE INDEX IF NOT EXISTS quiz_results_student_username_idx ON public.quiz_results (LOWER(student_username));
CREATE INDEX IF NOT EXISTS quiz_results_quiz_id_idx ON public.quiz_results (quiz_id);
CREATE INDEX IF NOT EXISTS reflections_updated_at_idx ON public.reflections (updated_at DESC);
CREATE INDEX IF NOT EXISTS learning_content_kind_active_idx ON public.learning_content (kind, is_active, created_at DESC);

INSERT INTO public.classes (name)
VALUES ('VII'), ('VIII'), ('IX')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.teachers (name, email)
VALUES ('Bu Rina Amalia', 'b.rina@sekolah.id')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.app_settings (setting_key, setting_value) VALUES
  ('self_assessment_open', 'true'),
  ('reflection_questions', '["Apakah saya sudah mengerjakan tugas tepat waktu?","Apa kendala saya dalam menyelesaikan tugas?","Apa yang perlu saya perbaiki?","Apa rencana saya agar lebih disiplin?"]'),
  ('self_assessment_questions', '["Saya menyiapkan waktu khusus untuk belajar.","Saya berusaha mengumpulkan tugas sesuai jadwal.","Saat menemui kendala, saya mencoba mencari bantuan.","Saya mengurangi hal yang mengganggu fokus belajar.","Saya mengevaluasi kebiasaan belajar saya."]')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.learning_content (kind, title, description, url)
SELECT 'material', 'Panduan Membangun Disiplin Belajar', 'Materi ringkas tentang kebiasaan belajar, pengaturan waktu, dan target yang realistis.', '/materi/panduan-disiplin.pdf'
WHERE NOT EXISTS (SELECT 1 FROM public.learning_content WHERE kind = 'material');

INSERT INTO public.learning_content (kind, title, description)
SELECT 'tip', 'Mulai dari 20 menit belajar', 'Pilih satu waktu yang nyaman, jauhkan gangguan, lalu fokus belajar selama 20 menit.'
WHERE NOT EXISTS (SELECT 1 FROM public.learning_content WHERE kind = 'tip' AND title = 'Mulai dari 20 menit belajar');

INSERT INTO public.learning_content (kind, title, description)
SELECT 'tip', 'Siapkan perlengkapan dari malam hari', 'Menyiapkan buku dan alat tulis lebih awal membuat pagi terasa lebih tenang.'
WHERE NOT EXISTS (SELECT 1 FROM public.learning_content WHERE kind = 'tip' AND title = 'Siapkan perlengkapan dari malam hari');

INSERT INTO public.learning_content (kind, title, description)
SELECT 'tip', 'Bagi tugas menjadi langkah kecil', 'Tulis tiga langkah sederhana dan selesaikan satu demi satu.'
WHERE NOT EXISTS (SELECT 1 FROM public.learning_content WHERE kind = 'tip' AND title = 'Bagi tugas menjadi langkah kecil');

ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reflections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.self_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_results ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.teachers, public.classes, public.students, public.tasks,
  public.reflections, public.learning_content, public.app_settings, public.student_targets,
  public.self_assessments, public.quizzes, public.quiz_results TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
