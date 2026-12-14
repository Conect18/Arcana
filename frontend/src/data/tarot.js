// Catálogo completo del tarot Rider-Waite (78 cartas).
// Contenido simbólico y de entretenimiento: no es una predicción científica.
// Los arcanos menores se componen desde los temas del palo + el rango,
// con frases por palo escritas aquí (sin servicios externos).

const M = (id, name, numeral, keywords, upright, reversed, desc) => ({
  id,
  name,
  numeral,
  arcana: "Mayor",
  suit: null,
  suitGlyph: "✦",
  keywords,
  upright,
  reversed,
  desc,
});

export const MAJOR_ARCANA = [
  M("mayor-0", "El Loco", "0", ["inicio", "libertad", "salto de fe"],
    "Comienzas algo nuevo con curiosidad y confianza. Hay espacio para experimentar, equivocarte y aprender sin exigirte un mapa perfecto.",
    "Impulsividad o miedo a empezar: revisa qué te detiene y da un primer paso pequeño y seguro.",
    "El viajero que parte sin equipaje pesado: representa el comienzo abierto de un camino."),

  M("mayor-1", "El Mago", "I", ["voluntad", "recursos", "acción"],
    "Tienes herramientas y capacidad para transformar una idea en algo concreto. Es momento de concentrar tu energía en un objetivo claro.",
    "Dispersión o sensación de no dar abasto: ordena tus recursos y evita prometer más de lo que puedes sostener.",
    "La voluntad aplicada: conecta cielo y tierra para crear."),

  M("mayor-2", "La Sacerdotisa", "II", ["intuición", "paciencia", "lo oculto"],
    "Escucha tu intuición y observa antes de actuar. No todo necesita una respuesta inmediata; hay información que madura en silencio.",
    "Información que se pasa por alto o decisiones apuradas: baja el ritmo y vuelve a mirar los detalles.",
    "El saber interior que se guarda y se revela en el momento justo."),

  M("mayor-3", "La Emperatriz", "III", ["abundancia", "crecimiento", "cuidado"],
    "Una etapa fértil para crear, nutrir proyectos y vínculos. El crecimiento pide constancia y cuidado diario.",
    "Exceso de entrega o proyectos descuidados: redistribuye tu energía y vuelve a lo esencial.",
    "La naturaleza abundante: cuidar para que algo florezca."),

  M("mayor-4", "El Emperador", "IV", ["estructura", "responsabilidad", "orden"],
    "Construye bases sólidas: rutinas, límites y acuerdos claros dan estabilidad a lo que quieres lograr.",
    "Rigidez o control excesivo: la estructura sirve si se adapta; si oprime, conviene flexibilizarla.",
    "El orden que sostiene: autoridad entendida como responsabilidad."),

  M("mayor-5", "El Hierofante", "V", ["tradición", "aprendizaje", "valores"],
    "Aprender de quienes tienen experiencia y revisar tus valores ayuda a decidir con criterio compartido.",
    "Cuestiona reglas heredadas sin romper puentes: tu camino puede dialogar con la tradición sin copiarla.",
    "El puente entre lo establecido y el sentido personal."),

  M("mayor-6", "Los Enamorados", "VI", ["elección", "vínculo", "coherencia"],
    "Una decisión importante pide coherencia entre lo que sientes y lo que eliges. La armonía nace de elegir con conciencia.",
    "Dudas entre opciones o valores en tensión: aclara qué es prioritario antes de comprometerte.",
    "La elección que nace del corazón y se sostiene con responsabilidad."),

  M("mayor-7", "El Carro", "VII", ["dirección", "determinación", "avance"],
    "Avanza con dirección: une fuerzas opuestas bajo un propósito claro y sostén el rumbo con disciplina.",
    "Rumbo confuso o esfuerzo disperso: redefine el destino y simplifica el próximo paso.",
    "La conducción decidida hacia una meta elegida."),

  M("mayor-8", "La Fuerza", "VIII", ["templanza", "valor", "autodominio"],
    "La verdadera fuerza aquí es la calma: paciencia y autocontrol logran más que la confrontación directa.",
    "Autocrítica dura o agotamiento: trata tus propias fuerzas con respeto y pide apoyo si lo necesitas.",
    "Dominar sin dominar: firmeza suave frente a los impulsos."),

  M("mayor-9", "El Ermitaño", "IX", ["reflexión", "búsqueda", "silencio"],
    "Un tiempo de pausa y reflexión ordena lo vivido. Buscar en soledad puede iluminar la siguiente etapa.",
    "Aislamiento prolongado o respuestas postergadas: equilibra el retiro con conversación y movimiento.",
    "La linterna interior que alumbra cuando el ruido baja."),

  M("mayor-10", "La Rueda de la Fortuna", "X", ["ciclos", "cambio", "oportunidad"],
    "Los ciclos cambian: una oportunidad puede abrirse cuando aceptas moverte con el tiempo en lugar de resistirlo.",
    "Sensación de estar en pausa: revisa qué depende de ti y acepta lo que se ordena en su propio ritmo.",
    "El giro de los ciclos y las oportunidades que llegan con él."),

  M("mayor-11", "La Justicia", "XI", ["equilibrio", "veracidad", "decisión"],
    "Decide con honestidad y mide consecuencias. La claridad en los hechos equilibra cualquier situación.",
    "Sesgo o información incompleta: verifica antes de juzgar o firmar acuerdos importantes.",
    "La balanza entre lo que se dice, lo que se hace y lo que se asume."),

  M("mayor-12", "El Colgado", "XII", ["pausa", "mirada nueva", "aceptación"],
    "Detenerte a mirar desde otro ángulo puede mostrar una salida que el esfuerzo directo no revela.",
    "Estancamiento por inercia: identifica si la pausa te nutre o solo posterga una decisión necesaria.",
    "Suspender para comprender: el valor de esperar con intención."),

  M("mayor-13", "La Muerte", "XIII", ["cierre", "transformación", "renovación"],
    "Un ciclo se cierra para dar lugar a algo nuevo. Soltar lo que terminó libera energía para lo que sigue.",
    "Resistencia al cambio: aferrarte a lo concluido retrasa lo nuevo; haz el duelo de la etapa anterior.",
    "El final como parte del ciclo, no como amenaza."),

  M("mayor-14", "La Templanza", "XIV", ["equilibrio", "armonía", "mesura"],
    "Mezclar con mesura: combinar opuestos con paciencia produce un resultado estable y duradero.",
    "Excesos en cualquier dirección: vuelve a una medida sostenible y revisa tus ritmos diarios.",
    "El arte de combinar sin perder el centro."),

  M("mayor-15", "El Diablo", "XV", ["apegos", "tentación", "conciencia"],
    "Observa a qué estás apegado por costumbre o miedo. Nombrar la cadena es el primer paso para soltarla.",
    "Liberación progresiva: estás recuperando margen de decisión sobre hábitos que te limitaban.",
    "Los apegos materiales y emocionales que atan sin que se note."),

  M("mayor-16", "La Torre", "XVI", ["ruptura", "revelación", "cambio brusco"],
    "Algo que parecía sólido se revela frágil. Puede incomodar, pero muestra dónde reconstruir con mejores bases.",
    "Evitar un problema evidente: cuanto antes lo mires, menor será el ajuste necesario.",
    "La estructura que cae porque no estaba bien fundada."),

  M("mayor-17", "La Estrella", "XVII", ["esperanza", "calma", "renovación"],
    "Después de un tiempo difícil, la calma devuelve claridad. Confía en el proceso de recuperación y en tu criterio.",
    "Cansancio o dudas sobre el futuro: recupera lo simple y lo constante antes de exigirte grandes saltos.",
    "La luz serena que orienta cuando el cielo despeja."),

  M("mayor-18", "La Luna", "XVIII", ["incertidumbre", "imaginación", "sueños"],
    "Hay niebla: escucha tus sueños e intuición, pero verifica los hechos antes de actuar sobre suposiciones.",
    "La niebla empieza a disiparse: nueva información ordena lo que antes parecía confuso.",
    "El paisaje nocturno de la intuición y lo no dicho."),

  M("mayor-19", "El Sol", "XIX", ["claridad", "vitalidad", "alegría"],
    "Claridad y energía para avanzar: muestra tu trabajo, celebra lo logrado y comparte lo bueno con otros.",
    "Ánimo bajo la superficie: busca luz pequeña y cotidiana — descanso, movimiento y compañía — para recargar.",
    "La claridad plena del día: ver las cosas como son."),

  M("mayor-20", "El Juicio", "XX", ["despertar", "balance", "llamada interior"],
    "Revisa el camino recorrido y reconoce lo aprendido. Una decisión madura puede abrir una etapa más alineada contigo.",
    "Autoexigencia excesiva: el balance sirve para aprender, no para castigarte; integra y sigue.",
    "El momento de responder a una llamada interna largamente intuida."),

  M("mayor-21", "El Mundo", "XXI", ["cierre", "integración", "logro"],
    "Un ciclo se integra con éxito: reconoce lo completado y celebra antes de emprender lo siguiente.",
    "Algo quedó abierto: identifica el último paso pendiente para cerrar la etapa con serenidad.",
    "La totalidad alcanzada al integrar todas las experiencias del viaje."),
];

const SUITS = [
  {
    suit: "Bastos", glyph: "♣", element: "Fuego",
    theme: "la acción, la energía y el impulso creativo",
    up: "tu iniciativa y entusiasmo encuentran cauce en un plan concreto",
    rev: "la energía se dispersa o se apaga: define un objetivo pequeño y muévete hoy",
    desc: "Palo de Fuego: voluntad, trabajo y crecimiento activo.",
  },
  {
    suit: "Copas", glyph: "♥", element: "Agua",
    theme: "las emociones, los vínculos y la intuición",
    up: "un intercambio afectivo o creativo aporta claridad emocional",
    rev: "una emoción pide ser nombrada antes de seguir; escucha sin juzgarte",
    desc: "Palo de Agua: afectos, memoria emocional y relaciones.",
  },
  {
    suit: "Espadas", glyph: "♠", element: "Aire",
    theme: "la mente, la verdad y las decisiones",
    up: "pensar con claridad ordena una situación confusa",
    rev: "rumia o palabras dichas sin cuidado: verifica hechos y elige el tono",
    desc: "Palo de Aire: ideas, comunicación y decisiones difíciles.",
  },
  {
    suit: "Oros", glyph: "♦", element: "Tierra",
    theme: "el cuerpo, el trabajo y los recursos materiales",
    up: "constancia práctica: lo construido con paciencia se vuelve recurso real",
    rev: "revisa gastos, tiempos o rutinas: lo material pide orden concreto",
    desc: "Palo de Tierra: dinero, oficio, salud y resultados tangibles.",
  },
];

const PIPS = [
  [1, "As", "una semilla nueva: potencial que pide primer paso", "un comienzo postergado o confundido con una urgencia"],
  [2, "2", "equilibrio entre dos opciones o personas: coordinación", "tensión entre polos que conviene negociar con calma"],
  [3, "3", "crecimiento compartido: cooperación que multiplica", "desajustes en equipo: aclara roles y expectativas"],
  [4, "4", "estabilidad y pausa merecida para consolidar", "rutina que se vuelve encierro: introduce un cambio amable"],
  [5, "5", "tensión y aprendizaje: el conflicto muestra qué ajustar", "repetir el mismo roce sin cambiar nada: busca salida nueva"],
  [6, "6", "intercambio y armonía: dar y recibir con equilibrio", "desequilibrio entre dar y recibir que conviene revisar"],
  [7, "7", "perseverancia defensiva: sostener lo logrado con criterio", "dispersión de intentos: elige una defensa y sostenla"],
  [8, "8", "movimiento sostenido: avanzar paso a paso con maestría creciente", "rutina sin sentido o prisa innecesaria: ajusta el ritmo"],
  [9, "9", "casi culminación: resistencia final antes del cierre", "cansancio acumulado: descansa y pide apoyo para terminar"],
  [10, "10", "cierre de ciclo: responsabilidad final y liberación", "carga excesiva: delega o suelta lo que ya no te corresponde"],
];

const COURTS = [
  ["Sota", "aprendizaje curioso", "llega una noticia o propuesta que pide estudio antes de aceptar"],
  ["Caballo", "impulso en movimiento", "avanza con rumbo claro; el entusiasmo se ordena con un plan"],
  ["Reina", "madurez receptiva y criterio propio", "confía en tu criterio sereno para decidir en tu ámbito"],
  ["Rey", "responsabilidad y liderazgo", "asume el mando con responsabilidad y ejemplo medible"],
];

const COURT_REV = {
  Sota: "curiosidad sin práctica: convierte la idea en un ejercicio concreto esta semana",
  Caballo: "impulso sin rumbo: define destino y próximo paso antes de acelerar",
  Reina: "criterio nublado por otros: vuelve a tu experiencia y decide desde ahí",
  Rey: "autoridad rígida o evadida: lidera con acuerdos claros y escucha real",
};

function buildMinors() {
  const out = [];
  for (const s of SUITS) {
    for (const [value, rank, rankUp, rankRev] of PIPS) {
      out.push({
        id: `menor-${s.suit.toLowerCase()}-${value}`,
        name: `${rank} de ${s.suit}`,
        numeral: rank,
        arcana: "Menor",
        suit: s.suit,
        suitGlyph: s.glyph,
        keywords: [s.element.toLowerCase(), "palo de " + s.suit.toLowerCase()],
        upright: `En ${s.theme}, ${rankUp}; por el palo, ${s.up}.`,
        reversed: `En ${s.theme}, ${rankRev}; por el palo, ${s.rev}.`,
        desc: s.desc,
      });
    }
    for (const [rank, essence, up] of COURTS) {
      out.push({
        id: `menor-${s.suit.toLowerCase()}-${rank.toLowerCase()}`,
        name: `${rank} de ${s.suit}`,
        numeral: rank,
        arcana: "Menor",
        suit: s.suit,
        suitGlyph: s.glyph,
        keywords: [s.element.toLowerCase(), "corte", essence],
        upright: `Figura de corte: ${essence}. En ${s.theme}, ${up}.`,
        reversed: `Figura de corte: ${essence}. Al revés, ${COURT_REV[rank]}.`,
        desc: s.desc,
      });
    }
  }
  return out;
}

export const MINOR_ARCANA = buildMinors();

export const TAROT_DECK = [...MAJOR_ARCANA, ...MINOR_ARCANA];

export const cardById = new Map(TAROT_DECK.map((c) => [c.id, c]));

export const SPREADS = [
  {
    id: "consejo",
    name: "Consejo del día",
    count: 1,
    positions: ["Tu consejo"],
    description: "Una carta para enfocar el día.",
  },
  {
    id: "tres",
    name: "Pasado · Presente · Futuro",
    count: 3,
    positions: ["Pasado", "Presente", "Futuro"],
    description: "El hilo de una situación a través de tres momentos.",
  },
  {
    id: "cruz",
    name: "Cruz de equilibrio",
    count: 5,
    positions: ["Presente", "Obstáculo", "Origen", "Potencial", "Consejo"],
    description: "Una mirada amplia: centro, tensión, raíz, recurso y consejo.",
  },
];

// Baraja y reparte: devuelve posiciones con carta y orientación.
export function drawReading(spread) {
  const deck = [...TAROT_DECK];
  // Mezcla Fisher-Yates.
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return spread.positions.map((position, i) => ({
    position,
    cardId: deck[i].id,
    reversed: Math.random() < 0.35,
  }));
}
