import { test } from "node:test";
import assert from "node:assert/strict";

// Stub mínimo de localStorage para probar la capa de persistencia en Node.
const memory = new Map();
globalThis.localStorage = {
  getItem: (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: (k) => memory.delete(k),
  clear: () => memory.clear(),
};

const { TAROT_DECK, MAJOR_ARCANA, MINOR_ARCANA, SPREADS, cardById, drawReading } =
  await import("../src/data/tarot.js");
const { SIGNS, signFromDate } = await import("../src/data/signs.js");
const { BODIES } = await import("../src/data/planets.js");
const { dailyHoroscope } = await import("../src/lib/daily.js");
const { moonPhase } = await import("../src/lib/moon.js");
const { getTodayConsultCount, recordConsultation } = await import("../src/lib/store.js");

test("tarot: mazo completo de 78 cartas con ids únicos", () => {
  assert.equal(TAROT_DECK.length, 78);
  assert.equal(MAJOR_ARCANA.length, 22);
  assert.equal(MINOR_ARCANA.length, 56);
  assert.equal(new Set(TAROT_DECK.map((c) => c.id)).size, 78);
  for (const card of TAROT_DECK) {
    assert.ok(card.name, card.id);
    assert.ok(card.upright?.trim(), card.id);
    assert.ok(card.reversed?.trim(), card.id);
    assert.ok(card.keywords.length >= 1, card.id);
  }
});

test("tarot: las tiradas reparten la cantidad correcta sin repetir", () => {
  for (const spread of SPREADS) {
    assert.equal(spread.positions.length, spread.count);
    for (let i = 0; i < 25; i++) {
      const draw = drawReading(spread);
      assert.equal(draw.length, spread.count);
      assert.equal(new Set(draw.map((d) => d.cardId)).size, spread.count);
      assert.ok(draw.every((d) => cardById.has(d.cardId)));
      assert.ok(draw.every((d) => typeof d.reversed === "boolean"));
    }
  }
});

test("astrología: 12 signos y signo solar por fecha", () => {
  assert.equal(SIGNS.length, 12);
  assert.equal(signFromDate("1990-08-15")?.id, "leo");
  assert.equal(signFromDate("2000-01-05")?.id, "capricornio");
  assert.equal(signFromDate("2000-03-25")?.id, "aries");
  assert.equal(signFromDate("2000-12-25")?.id, "capricornio");
  assert.equal(signFromDate(""), null);
});

test("horóscopo: determinista por fecha y signo", () => {
  const a = dailyHoroscope("leo", new Date("2026-12-14T12:00:00Z"));
  const b = dailyHoroscope("leo", new Date("2026-12-14T12:00:00Z"));
  assert.deepEqual(a, b);
  assert.ok(a.general && a.love && a.work && a.wellbeing);
  assert.ok(a.luckyNumber >= 1 && a.luckyNumber <= 99);
});

test("tienda local: contador diario de consultas persiste", () => {
  memory.clear();
  assert.equal(getTodayConsultCount(), 0);
  assert.equal(recordConsultation(), 1);
  assert.equal(recordConsultation(), 2);
  assert.equal(getTodayConsultCount(), 2);
});

test("universo: catálogo con datos completos", () => {
  assert.ok(BODIES.length >= 10);
  for (const body of BODIES) {
    assert.ok(body.name && body.description && body.diameter, body.id);
  }
});

test("luna: fases conocidas (nueva y llena)", () => {
  const newMoon = moonPhase(new Date("2024-01-11T12:00:00Z"));
  assert.equal(newMoon.name, "Luna nueva");
  assert.ok(newMoon.illumination < 0.1);
  const fullMoon = moonPhase(new Date("2000-01-21T05:00:00Z"));
  assert.equal(fullMoon.name, "Luna llena");
  assert.ok(fullMoon.illumination > 0.9);
});
