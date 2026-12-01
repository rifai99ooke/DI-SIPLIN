-- Keep activity records attached when a teacher changes a student's username.
ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_student_username_fkey;
ALTER TABLE public.tasks ADD CONSTRAINT tasks_student_username_fkey
  FOREIGN KEY (student_username) REFERENCES public.students(username)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE public.reflections DROP CONSTRAINT IF EXISTS reflections_student_username_fkey;
ALTER TABLE public.reflections ADD CONSTRAINT reflections_student_username_fkey
  FOREIGN KEY (student_username) REFERENCES public.students(username)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE public.student_targets DROP CONSTRAINT IF EXISTS student_targets_student_username_fkey;
ALTER TABLE public.student_targets ADD CONSTRAINT student_targets_student_username_fkey
  FOREIGN KEY (student_username) REFERENCES public.students(username)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE public.self_assessments DROP CONSTRAINT IF EXISTS self_assessments_student_username_fkey;
ALTER TABLE public.self_assessments ADD CONSTRAINT self_assessments_student_username_fkey
  FOREIGN KEY (student_username) REFERENCES public.students(username)
  ON UPDATE CASCADE ON DELETE CASCADE;

ALTER TABLE public.quiz_results DROP CONSTRAINT IF EXISTS quiz_results_student_username_fkey;
ALTER TABLE public.quiz_results ADD CONSTRAINT quiz_results_student_username_fkey
  FOREIGN KEY (student_username) REFERENCES public.students(username)
  ON UPDATE CASCADE ON DELETE CASCADE;
