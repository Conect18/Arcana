import { useMemo, useState } from "react";
import { Sun, Heart, Briefcase, Sparkles, Clock } from "lucide-react";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { SIGNS, signById } from "../data/signs.js";
import { dailyHoroscope } from "../lib/daily.js";
import { getProfile } from "../lib/store.js";

export default function HoroscopoModule() {
  const [signId, setSignId] = useState(() => getProfile().signId || "aries");
  const sign = signById.get(signId) ?? SIGNS[0];
  const [today] = useState(() => new Date());
  const reading = useMemo(() => dailyHoroscope(signId, today), [signId, today]);

  const fecha = today.toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <section className="module-content">
      <ModuleHeader
        icon={Sun}
        eyebrow="HORÓSCOPO DIARIO"
        title="La energía del día"
        intro="Un texto breve y simbólico para cada día, generado en tu dispositivo de forma determinista: el mismo día, el mismo mensaje. Para leer, reflexionar y seguir con tu criterio."
      />

      <div className="panel">
        <label className="field" htmlFor="horo-sign">
          <span>Tu signo</span>
          <select id="horo-sign" value={signId} onChange={(e) => setSignId(e.target.value)}>
            {SIGNS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.glyph} {s.name} ({s.dates})
              </option>
            ))}
          </select>
        </label>
        <div className="horo-meta">
          <span className="meta-cell">
            <Clock size={15} /> {fecha}
          </span>
          <span className="meta-cell">
            <Sparkles size={15} /> Clima del día: {reading.mood}
          </span>
          <span className="meta-cell">
            <span className="lucky-dot">{reading.luckyNumber}</span> Número del día
          </span>
        </div>
      </div>

      <div className="horo-grid">
        <article className="panel">
          <h3><Sun size={17} /> General · {sign.name}</h3>
          <p>{reading.general}</p>
        </article>
        <article className="panel">
          <h3><Heart size={17} /> Amor y vínculos</h3>
          <p>{reading.love}</p>
        </article>
        <article className="panel">
          <h3><Briefcase size={17} /> Trabajo y estudios</h3>
          <p>{reading.work}</p>
        </article>
        <article className="panel">
          <h3><Clock size={17} /> Bienestar</h3>
          <p>{reading.wellbeing}</p>
        </article>
      </div>

      <p className="disclaimer">
        Horóscopo simbólico de entretenimiento. No sustituye criterio, información verificable ni consejo
        profesional. Tu signo del perfil se usa por defecto; puedes cambiarlo arriba o en Astrología.
      </p>
    </section>
  );
}
