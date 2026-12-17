// Local JSON-backed data store. Seed data lives in ./data/db.json and the working
// copy is persisted in localStorage so every create / edit / delete survives reloads.
import seed from "./data/db.json";

const KEY = "bsw_demo_db_v1";
const SEED_VERSION = "2026-12-17.4";

let db = null;

const clone = (o) => JSON.parse(JSON.stringify(o));

export function getDb() {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.__v === SEED_VERSION && Object.keys(seed).every((k) => !Array.isArray(seed[k]) || Array.isArray(parsed[k]))) {
        db = parsed;
        return db;
      }
    }
  } catch (_) {
    /* ignore corrupt storage */
  }
  db = clone(seed);
  db.__v = SEED_VERSION;
  persist();
  return db;
}

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch (_) {
    /* storage full / blocked - app keeps working in memory */
  }
}

export function resetDemoData() {
  try {
    localStorage.removeItem(KEY);
  } catch (_) {
    /* noop */
  }
  db = null;
  getDb();
}

export function exportDemoData() {
  return JSON.stringify(getDb(), null, 2);
}

export function newId() {
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < 24; i++) s += hex[Math.floor(Math.random() * 16)];
  return s;
}

export const nowIso = () => new Date().toISOString();
