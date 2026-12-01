export function normalizeClass(value) {
  const cls = String(value || "").trim();
  const grade = cls.match(/^(VIII|VII|IX)\b/i)?.[1];
  return grade ? grade.toUpperCase() : cls;
}
