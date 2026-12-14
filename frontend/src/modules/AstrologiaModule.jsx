import { useState } from "react";
import { Stars, Check } from "lucide-react";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { SIGNS, signById } from "../data/signs.js";
import { getProfile, saveProfile } from "../lib/store.js";

export default function AstrologiaModule() {
  const [selectedId, setSelectedId] = useState(() => getProfile().signId || "aries");
  const [saved, setSaved] = useState(false);
  const sign = signById.get(selectedId) ?? SIGNS[0];

  function choose(id) {
    setSelectedId(id);
    const profile = getProfile();
    saveProfile({ ...profile, signId: id });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <section className="module-content">
      <ModuleHeader
        icon={Stars}
        eyebrow="ASTROLOGÍA · 12 SIGNOS"
        title="Astrología"
        intro="Explora los doce signos: sus fechas, elementos y energías simbólicas. Marca el tuyo y quedará guardado en tu perfil para personalizar tu horóscopo. La carta natal calculada con efemérides llegará en una fase posterior."
      />

      <div className="signs-grid">
        {SIGNS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`sign-card ${s.id === selectedId ? "active" : ""}`}
            aria-pressed={s.id === selectedId}
            onClick={() => choose(s.id)}
          >
            <span className="sign-glyph">{s.glyph}</span>
            <span className="sign-name">{s.name}</span>
            <span className="sign-dates">{s.dates}</span>
            <span className="sign-element">{s.element} · {s.modality}</span>
          </button>
        ))}
      </div>

      <article className="panel detail-panel" aria-live="polite">
        <span className="sign-glyph large">{sign.glyph}</span>
        <h2>{sign.name}</h2>
        <p className="detail-meta">
          {sign.dates} · {sign.element} · Modalidad {sign.modality} · Regente: {sign.ruler}
        </p>
        <div className="keyword-row">
          {sign.keywords.map((k) => (
            <span key={k} className="keyword">{k}</span>
          ))}
        </div>
        <p>{sign.description}</p>
        <div className="two-col">
          <div>
            <h3>Fortalezas</h3>
            <ul className="plain-list">
              {sign.strengths.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Sombra a trabajar</h3>
            <p>{sign.shadow}</p>
          </div>
        </div>
        <p className="saved-note" aria-live="polite">
          {saved ? (
            <>
              <Check size={15} /> «{sign.name}» guardado como tu signo en Mi Camino.
            </>
          ) : (
            "Selecciona un signo para guardarlo en tu perfil."
          )}
        </p>
        <p className="disclaimer">
          Contenido simbólico y de entretenimiento. La astrología no es astronomía: aquí se trabaja el lenguaje
          simbólico de los signos; la ciencia del cielo está en el módulo Universo.
        </p>
      </article>
    </section>
  );
}
