-- Keep SERIAL/identity sequences usable after importing rows with explicit IDs.
CREATE OR REPLACE FUNCTION public.sync_si_disiplin_sequences()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'teachers', 'classes', 'students', 'tasks', 'reflections', 'learning_content',
    'student_targets', 'self_assessments', 'quizzes', 'quiz_results'
  ] LOOP
    EXECUTE format(
      'SELECT setval(pg_get_serial_sequence(%L, %L), COALESCE(MAX(id), 1), MAX(id) IS NOT NULL) FROM public.%I',
      'public.' || table_name,
      'id',
      table_name
    );
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_si_disiplin_sequences() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sync_si_disiplin_sequences() TO service_role;
