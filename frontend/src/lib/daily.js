// Horóscopo diario determinista por fecha + signo.
// Determinista: el mismo día y signo siempre dan el mismo texto,
// sin necesidad de servidor. Contenido simbólico de entretenimiento.

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GENERAL = [
  "Hoy rinde más lo simple y constante que lo espectacular: una tarea pequeña bien terminada ordena el resto del día.",
  "Una conversación breve puede destrabar algo que venías postergando. Escucha sin interrumpir la primera respuesta.",
  "El día pide ritmo propio: avanza, pero deja huecos para respirar entre una cosa y la siguiente.",
  "Un detalle que ayer parecía menor hoy se vuelve útil. Presta atención a lo práctico y cercano.",
  "Buen momento para ordenar espacios — físicos o mentales — antes de empezar algo nuevo.",
  "Tu criterio ordena más de lo que crees: confía en una primera lectura tranquila antes de decidir.",
];

const LOVE = [
  "La calidez se construye hoy con gestos concretos y disponibles, más que con grandes declaraciones.",
  "Escuchar sin defenderte abre espacio: alguien cercano puede mostrarte algo valioso si le das tiempo.",
  "Un recuerdo compartido puede renovar un vínculo: nombrar lo bueno también es cuidar.",
  "Si estás en pareja, un plan sencillo y sin pantallas puede valer oro. Si no, notar quién te hace bien es el primer paso.",
  "Hoy conviene decir lo que aprecias en voz alta, aunque parezca obvio: lo obvio también se necesita.",
  "La paciencia afectiva rinde: no todo vínculo se define en un solo día.",
];

const WORK = [
  "Enfoca tu energía en una prioridad y protégela de interrupciones: el avance compuesto suma.",
  "Un borrador o prototipo rápido vale más hoy que un plan perfecto que no empieza.",
  "Pedir una segunda mirada —sin vergüenza— mejora un resultado y ahorra retrabajo.",
  "Si surge un imprevisto, úsalo como información: ajusta el plan en vez de exigir que no pase nada.",
  "Tu experiencia práctica es un activo: compártela con claridad y sin prisa.",
  "Cierra un pendiente chico antes de abrir otro grande: el orden mental también es productividad.",
];

const WELLBEING = [
  "Descanso breve y movimiento suave hacen más hoy que exigirte rendimiento completo.",
  "Hidratarte, salir unos minutos al aire y respirar profundo no es un extra: es la base del día.",
  "Baja el volumen de noticias y sube el de lo que te calma: música, lectura o silencio elegido.",
  "Dormir bien empieza hoy: cierra pantallas un rato antes y deja el día escrito en tres líneas.",
  "Tu cuerpo avisa antes que tu agenda: escucha cansancios pequeños antes de que crezcan.",
  "Una pausa real —sin culpa— recarga más que seguir forzando.",
];

const MOODS = ["sereno", "lúcido", "activo", "reflexivo", "cálido", "enfocado", "creativo"];

export function dailyHoroscope(signId, date = new Date()) {
  const dayKey = date.toISOString().slice(0, 10);
  const rand = mulberry32(hashSeed(`${dayKey}-${signId}`));
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  return {
    date: dayKey,
    mood: pick(MOODS),
    luckyNumber: 1 + Math.floor(rand() * 99),
    general: pick(GENERAL),
    love: pick(LOVE),
    work: pick(WORK),
    wellbeing: pick(WELLBEING),
  };
}
