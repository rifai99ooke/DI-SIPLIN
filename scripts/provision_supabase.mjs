import process from "node:process";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(scriptDir, "..");

try {
  process.loadEnvFile(path.join(projectDir, ".env.local"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
const accessToken = process.env.SUPABASE_ACCESS_TOKEN?.trim();
if (!projectRef || !accessToken) {
  console.error("Isi SUPABASE_PROJECT_REF dan SUPABASE_ACCESS_TOKEN di .env.local.");
  process.exit(1);
}
if (!/^[a-z0-9]+$/i.test(projectRef)) {
  console.error("SUPABASE_PROJECT_REF tidak valid.");
  process.exit(1);
}

const migrationsDir = path.join(projectDir, "supabase", "migrations");
const files = (await readdir(migrationsDir))
  .filter((file) => file.endsWith(".sql"))
  .sort((a, b) => a.localeCompare(b));
const api = `https://api.supabase.com/v1/projects/${projectRef}/database/migrations`;
const headers = { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" };

const historyResponse = await fetch(api, { headers });
if (!historyResponse.ok) {
  console.error(`Tidak dapat memeriksa riwayat migrasi (${historyResponse.status}): ${await historyResponse.text()}`);
  process.exit(1);
}
const historyBody = await historyResponse.json();
const history = Array.isArray(historyBody) ? historyBody : historyBody.migrations || historyBody.data || [];
const appliedNames = new Set(history.map((item) => item.name).filter(Boolean));

for (const file of files) {
  const name = file.replace(/^\d+_/, "").replace(/\.sql$/, "");
  if (appliedNames.has(name)) {
    console.log(`Sudah diterapkan: ${name}`);
    continue;
  }
  const query = await readFile(path.join(migrationsDir, file), "utf8");
  const response = await fetch(api, {
    method: "POST",
    headers,
    body: JSON.stringify({ name, query }),
  });
  if (!response.ok) {
    console.error(`Migrasi ${name} gagal (${response.status}): ${await response.text()}`);
    process.exit(1);
  }
  appliedNames.add(name);
  console.log(`Migrasi berhasil: ${name}`);
}
