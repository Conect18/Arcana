// Los 12 signos zodiacales. Contenido simbólico/educativo de astrología;
// no confundir con astronomía (ver módulo Universo).
// La carta natal calculada requerirá efemérides en una fase posterior.

export const SIGNS = [
  { id: "aries", name: "Aries", glyph: "♈", dates: "21 mar – 19 abr", element: "Fuego", modality: "Cardinal", ruler: "Marte",
    keywords: ["inicio", "impulso", "valentía"],
    description: "Primer signo del zodíaco: inaugura el ciclo con energía de comienzo. Busca dirigir, estrenar y avanzar; aprende a sostener lo iniciado.",
    strengths: ["Iniciativa", "Directo", "Entusiasmo contagioso"],
    shadow: "Impaciencia y reacción rápida: el desafío es pensar antes de actuar." },
  { id: "tauro", name: "Tauro", glyph: "♉", dates: "20 abr – 20 may", element: "Tierra", modality: "Fijo", ruler: "Venus",
    keywords: ["constancia", "materia", "placer"],
    description: "Signo de Tierra regido por Venus: valora lo concreto, lo sensorial y lo sostenido. Construye despacio, con paciencia y buen criterio práctico.",
    strengths: ["Constancia", "Sentido práctico", "Lealtad"],
    shadow: "Resistencia al cambio: lo conocido puede volverse refugio más que base." },
  { id: "geminis", name: "Géminis", glyph: "♊", dates: "21 may – 20 jun", element: "Aire", modality: "Mutable", ruler: "Mercurio",
    keywords: ["mente", "palabra", "curiosidad"],
    description: "Signo de Aire de Mercurio: conecta ideas, personas y relatos. Su talento es traducir; su práctica, profundizar sin dispersarse.",
    strengths: ["Comunicación", "Adaptabilidad", "Curiosidad"],
    shadow: "Dispersión: muchas preguntas valiosas piden elegir una y sostenerla." },
  { id: "cancer", name: "Cáncer", glyph: "♋", dates: "21 jun – 22 jul", element: "Agua", modality: "Cardinal", ruler: "Luna",
    keywords: ["hogar", "memoria", "cuidado"],
    description: "Signo de Agua regido por la Luna: la memoria emocional y el hogar como base. Cuida primero para poder cuidar a otros.",
    strengths: ["Empatía", "Memoria afectiva", "Protección"],
    shadow: "Retraerse ante la vulnerabilidad: pedir apoyo también es una forma de cuidar." },
  { id: "leo", name: "Leo", glyph: "♌", dates: "23 jul – 22 ago", element: "Fuego", modality: "Fijo", ruler: "Sol",
    keywords: ["expresión", "corazón", "creación"],
    description: "Signo de Fuego del Sol: expresarse y crear con el corazón abierto. Brillar sin pedir permiso, reconociendo también el escenario de los demás.",
    strengths: ["Expresión", "Generosidad", "Presencia"],
    shadow: "Necesidad de reconocimiento: el valor propio no depende solo de la mirada ajena." },
  { id: "virgo", name: "Virgo", glyph: "♍", dates: "23 ago – 22 sep", element: "Tierra", modality: "Mutable", ruler: "Mercurio",
    keywords: ["detalle", "oficio", "orden"],
    description: "Signo de Tierra de Mercurio: observa, ordena y perfecciona lo cotidiano. Su servicio es el oficio bien hecho, paso a paso.",
    strengths: ["Análisis", "Oficio", "Utilidad"],
    shadow: "Autoexigencia: bajar el estándar de 'suficiente' libera energía real." },
  { id: "libra", name: "Libra", glyph: "♎", dates: "23 sep – 22 oct", element: "Aire", modality: "Cardinal", ruler: "Venus",
    keywords: ["armonía", "vínculo", "belleza"],
    description: "Signo de Aire de Venus: busca equilibrio entre lados y belleza en el trato. Decide considerando al otro sin olvidarse de sí.",
    strengths: ["Diplomacia", "Estética", "Justicia"],
    shadow: "Indecisión por complacer: la armonía dura nace de límites claros." },
  { id: "escorpio", name: "Escorpio", glyph: "♏", dates: "23 oct – 21 nov", element: "Agua", modality: "Fijo", ruler: "Plutón",
    keywords: ["profundidad", "transformación", "verdad"],
    description: "Signo de Agua intenso: atraviesa lo oculto con foco y resistencia. Lo que en otros se evita, aquí se trabaja hasta transformarlo.",
    strengths: ["Intensidad", "Resistencia", "Percepción"],
    shadow: "Control por miedo: sostener la verdad con flexibilidad aligera el peso." },
  { id: "sagitario", name: "Sagitario", glyph: "♐", dates: "22 nov – 21 dic", element: "Fuego", modality: "Mutable", ruler: "Júpiter",
    keywords: ["horizonte", "sentido", "confianza"],
    description: "Signo de Fuego de Júpiter: apunta lejos y busca sentido en el camino. Enseña con la experiencia vivida, no solo con teoría.",
    strengths: ["Visión", "Franqueza", "Optimismo realista"],
    shadow: "Prometer alcance y dispersar flechas: elegir un horizonte y caminarlo." },
  { id: "capricornio", name: "Capricornio", glyph: "♑", dates: "22 dic – 19 ene", element: "Tierra", modality: "Cardinal", ruler: "Saturno",
    keywords: ["meta", "estructura", "tiempo"],
    description: "Signo de Tierra de Saturno: planifica en largo plazo y construye con método. La cima se alcanza con pasos medidos, no con atajos.",
    strengths: ["Disciplina", "Estrategia", "Responsabilidad"],
    shadow: "Exigencia sin descanso: celebrar hitos intermedios sostiene la subida." },
  { id: "acuario", name: "Acuario", glyph: "♒", dates: "20 ene – 18 feb", element: "Aire", modality: "Fijo", ruler: "Urano",
    keywords: ["comunidad", "futuro", "originalidad"],
    description: "Signo de Aire de Urano: piensa en colectivo y en futuros posibles. Aporta mirada nueva a problemas viejos, con red de pares.",
    strengths: ["Visión de conjunto", "Originalidad", "Humanismo"],
    shadow: "Distancia afectiva: incluir lo emocional hace más fuerte lo colectivo." },
  { id: "piscis", name: "Piscis", glyph: "♓", dates: "19 feb – 20 mar", element: "Agua", modality: "Mutable", ruler: "Neptuno",
    keywords: ["intuición", "compasión", "imaginación"],
    description: "Signo de Agua de Neptuno que cierra el zodíaco: integra emoción e imaginación. Su práctica es dar forma amable a lo percibido.",
    strengths: ["Intuición", "Compasión", "Imaginación"],
    shadow: "Evasión ante lo incómodo: anclar sensibilidad en rutinas concretas ayuda." },
];

export const signById = new Map(SIGNS.map((s) => [s.id, s]));

// Signo solar aproximado desde una fecha (para el perfil local).
export function signFromDate(isoDate) {
  if (!isoDate) return null;
  const d = new Date(isoDate + "T12:00:00");
  if (Number.isNaN(d.getTime())) return null;
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const mmdd = m * 100 + day;
  const table = [
    [119, "capricornio"], [218, "acuario"], [320, "piscis"], [419, "aries"],
    [520, "tauro"], [620, "geminis"], [722, "cancer"], [822, "leo"],
    [922, "virgo"], [1022, "libra"], [1121, "escorpio"], [1221, "sagitario"],
    [1231, "capricornio"],
  ];
  for (const [limit, id] of table) {
    if (mmdd <= limit) return signById.get(id) ?? null;
  }
  return SIGNS[0];
}
