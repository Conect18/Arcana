// Persistencia local (localStorage).
// NOTA: esto NO es una cuenta de usuario. Los datos viven solo en este
// dispositivo hasta que se conecte Supabase (ver .env.example y README).
// La API de este módulo está pensada para migrar a Supabase sin cambiar
// la interfaz de los módulos.

const KEYS = {
  readings: "arcana.readings.v1",
  profile: "arcana.profile.v1",
  journal: "arcana.journal.v1",
};

const MAX_READINGS = 50;
const MAX_JOURNAL = 100;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cuota llena o modo privado: la app sigue funcionando sin guardar.
  }
}

export function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---- Historial de lecturas de tarot ----

export function getReadings() {
  const data = read(KEYS.readings, []);
  return Array.isArray(data) ? data : [];
}

export function saveReading(reading) {
  const next = [reading, ...getReadings()].slice(0, MAX_READINGS);
  write(KEYS.readings, next);
  return next;
}

export function deleteReading(id) {
  const next = getReadings().filter((r) => r.id !== id);
  write(KEYS.readings, next);
  return next;
}

export function clearReadings() {
  write(KEYS.readings, []);
  return [];
}

// ---- Perfil local (Mi Camino) ----

const EMPTY_PROFILE = { name: "", signId: "", birthdate: "" };

export function getProfile() {
  return { ...EMPTY_PROFILE, ...read(KEYS.profile, {}) };
}

export function saveProfile(profile) {
  const clean = {
    name: String(profile.name ?? "").slice(0, 60),
    signId: String(profile.signId ?? ""),
    birthdate: String(profile.birthdate ?? ""),
  };
  write(KEYS.profile, clean);
  return clean;
}

// ---- Diario personal (Mi Camino) ----

export function getJournal() {
  const data = read(KEYS.journal, []);
  return Array.isArray(data) ? data : [];
}

export function saveJournal(entries) {
  write(KEYS.journal, entries.slice(0, MAX_JOURNAL));
  return entries;
}

// ---- Contador diario de consultas de tarot (límite por membresía) ----
// Día UTC, alineado con el criterio de la Edge Function de IA.
// Cuando la cuenta sincronice, este contador local se complementará con
// el conteo en la nube; el límite de IA siempre se impone en el servidor.

const CONSULT_KEY = "arcana.consult.count.v1";

function consultDayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function getTodayConsultCount() {
  const data = read(CONSULT_KEY, {});
  if (data.date !== consultDayKey()) return 0;
  return Number.isInteger(data.count) && data.count >= 0 ? data.count : 0;
}

export function recordConsultation() {
  const next = getTodayConsultCount() + 1;
  write(CONSULT_KEY, { date: consultDayKey(), count: next });
  return next;
}
