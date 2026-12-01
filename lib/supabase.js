import "server-only";
import { createClient } from "@supabase/supabase-js";
import ws from "ws";

let adminClient;

export function getSupabase() {
  const projectRef = process.env.SUPABASE_PROJECT_REF?.trim();
  const url = process.env.SUPABASE_URL?.trim()
    || (projectRef ? `https://${projectRef}.supabase.co` : "");
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secretKey) {
    throw new Error(
      "Supabase belum dikonfigurasi. Isi SUPABASE_PROJECT_REF dan SUPABASE_SECRET_KEY di .env.local."
    );
  }

  if (!adminClient) {
    adminClient = createClient(url, secretKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      realtime: { transport: ws },
    });
  }

  return adminClient;
}

export async function unwrap(result) {
  const { data, error } = await result;
  if (error) {
    const failure = new Error(error.message || "Permintaan database Supabase gagal.");
    failure.code = error.code;
    failure.details = error.details;
    throw failure;
  }
  return data;
}

export function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}
