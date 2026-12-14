// Fase de la Luna por cálculo astronómico estándar (sin servicios externos).
// Época: luna nueva conocida del 2000-01-06 18:14 UTC.
// Período sinódico medio: 29,530588853 días. Precisión típica: ~±0,5 días.

const SYNODIC_DAYS = 29.530588853;
const EPOCH_MS = Date.UTC(2000, 0, 6, 18, 14);

const PHASE_NAMES = [
  "Luna nueva",
  "Cuarto creciente inicial",
  "Cuarto creciente",
  "Gibosa creciente",
  "Luna llena",
  "Gibosa menguante",
  "Cuarto menguante",
  "Menguante final",
];

export function moonAgeDays(date = new Date()) {
  const days = (date.getTime() - EPOCH_MS) / 86400000;
  return ((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
}

export function moonPhase(date = new Date()) {
  const age = moonAgeDays(date);
  const progress = age / SYNODIC_DAYS; // 0..1 dentro del ciclo
  const illumination = (1 - Math.cos(2 * Math.PI * progress)) / 2;
  const index = Math.floor(progress * 8 + 0.5) % 8;
  const waxing = age < SYNODIC_DAYS / 2;
  const daysToFull = ((SYNODIC_DAYS / 2 - age) % SYNODIC_DAYS + SYNODIC_DAYS) % SYNODIC_DAYS;
  const daysToNew = ((SYNODIC_DAYS - age) % SYNODIC_DAYS + SYNODIC_DAYS) % SYNODIC_DAYS;
  return {
    ageDays: age,
    illumination, // 0 (nueva) .. 1 (llena)
    name: PHASE_NAMES[index],
    waxing,
    daysToFull,
    daysToNew,
  };
}
