import { useState } from "react";
import { Telescope, Search, Info, Moon } from "lucide-react";
import { moonPhase } from "../lib/moon.js";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { BODIES } from "../data/planets.js";

const TYPES = ["Todos", "Planeta rocoso", "Gigante gaseoso", "Gigante de hielo", "Estrella", "Satélite natural", "Planeta enano"];

export default function UniversoModule() {
  const [moon] = useState(() => moonPhase());
  const [type, setType] = useState("Todos");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(BODIES.find((b) => b.id === "tierra"));

  const filtered = BODIES.filter((b) => {
    const typeOk = type === "Todos" || b.type === type;
    const qOk = !query.trim() || b.name.toLowerCase().includes(query.trim().toLowerCase());
    return typeOk && qOk;
  });

  return (
    <section className="module-content">
      <ModuleHeader
        icon={Telescope}
        eyebrow="ASTRONOMÍA · CIENCIA DEL CIELO"
        title="Universo"
        intro="Nuestro Sistema Solar contado con datos reales: tamaños, distancias y curiosidades. Esto es astronomía —ciencia observable—; el lenguaje simbólico de la astrología vive en su propio módulo."
      />

      <div className="panel moon-panel">
        <h2 className="panel-title"><Moon size={18} /> La Luna hoy</h2>
        <p className="moon-facts">
          <strong>{moon.name}</strong> · Iluminación: {(moon.illumination * 100).toFixed(0)}% ·{" "}
          {moon.waxing ? "Creciente" : "Menguante"} · Edad lunar: {moon.ageDays.toFixed(1)} días ·{" "}
          {moon.daysToFull <= moon.daysToNew
            ? `Próxima luna llena en ${moon.daysToFull.toFixed(0)} día(s)`
            : `Próxima luna nueva en ${moon.daysToNew.toFixed(0)} día(s)`}
        </p>
        <p className="field-hint">
          Calculado en tu dispositivo desde el ciclo sinódico real (sin conexión): la astronomía del cielo de hoy, no un símbolo.
        </p>
      </div>

      <div className="panel">
        <label className="field" htmlFor="uni-search">
          <span>Buscar un cuerpo celeste</span>
          <span className="search-wrap">
            <Search size={16} />
            <input
              id="uni-search"
              type="search"
              value={query}
              placeholder="Marte, Luna, Saturno…"
              onChange={(e) => setQuery(e.target.value)}
            />
          </span>
        </label>
        <div className="chip-row" role="group" aria-label="Filtro por tipo de cuerpo">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`chip ${type === t ? "active" : ""}`}
              aria-pressed={type === t}
              onClick={() => setType(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="bodies-grid">
        {filtered.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`body-card ${selected?.id === b.id ? "active" : ""}`}
            aria-pressed={selected?.id === b.id}
            onClick={() => setSelected(b)}
          >
            <span className="body-glyph">{b.glyph}</span>
            <span className="body-name">{b.name}</span>
            <span className="body-type">{b.type}</span>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="field-hint">Sin resultados para ese filtro. Prueba con «Todos».</p>
        )}
      </div>

      {selected && (
        <article className="panel detail-panel" aria-live="polite">
          <span className="sign-glyph large">{selected.glyph}</span>
          <h2>{selected.name}</h2>
          <p className="detail-meta">{selected.type}</p>
          <p>{selected.description}</p>
          <dl className="fact-list">
            <div><dt>Diámetro</dt><dd>{selected.diameter}</dd></div>
            <div><dt>Distancia</dt><dd>{selected.distance}</dd></div>
            <div><dt>Órbita</dt><dd>{selected.orbit}</dd></div>
            <div><dt>Lunas</dt><dd>{selected.moons}</dd></div>
            <div><dt>Temperatura</dt><dd>{selected.temp}</dd></div>
          </dl>
          <p className="fact-note">
            <Info size={15} /> {selected.fact}
          </p>
          <p className="disclaimer">
            Datos educativos redondeados, alineados con referencias públicas de la NASA. Próxima fase: efemérides
            y eventos del cielo en tiempo real desde servicios externos verificables.
          </p>
        </article>
      )}
    </section>
  );
}
