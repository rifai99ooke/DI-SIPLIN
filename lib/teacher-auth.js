import "server-only";
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { normalizeUsername, unwrap } from "./supabase";

const scrypt = promisify(scryptCallback);

export async function getTeacherAccount(supabase) {
  const rows = await unwrap(
    supabase.from("app_settings").select("setting_key, setting_value")
      .in("setting_key", ["teacher_username", "teacher_password"])
  );
  const settings = new Map(rows.map((row) => [row.setting_key, row.setting_value]));
  return {
    username: normalizeUsername(settings.get("teacher_username") || process.env.TEACHER_USERNAME || "bu.rina"),
    password: settings.get("teacher_password") || process.env.TEACHER_PASSWORD || "guru123",
  };
}

export async function verifyTeacherPassword(encoded, password) {
  if (!encoded.startsWith("scrypt$")) return encoded === password;
  const [, salt, expectedHex] = encoded.split("$");
  if (!salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, Buffer.from(salt, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function hashTeacherPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
