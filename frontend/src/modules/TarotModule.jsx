import { useEffect, useMemo, useState } from "react";
import { Sparkles, Shuffle, RotateCcw, Search, Trash, ChevronRight } from "lucide-react";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { TAROT_DECK, SPREADS, cardById, drawReading } from "../data/tarot.js";
import { getReadings, saveReading, deleteReading, clearReadings, uid, getTodayConsultCount, recordConsultation } from "../lib/store.js";
import { fetchMyPlanId, planById, formatLimit } from "../lib/plans.js";
import { getSyncContext, fetchCloudReadings, insertCloudReading, deleteCloudReading, clearCloudReadings } from "../lib/cloud.js";
import { requestAiInterpretation } from "../services/aiService.js";

const SUIT_FILTERS = ["Todas", "Mayor", "Bastos", "Copas", "Espadas", "Oros"];

function TarotCard({ card, reversed, position, onOpen }) {
  return (
    <button type="button" className="tarot-card" onClick={() => onOpen(card)}>
      {position ? <span className="tarot-position">{position}</span> : null}
      <span className="tarot-numeral">{card.numeral}</span>
      <span className="tarot-glyph" aria-hidden="true">{card.suitGlyph}</span>
      <span className="tarot-name">{card.name}</span>
      <span className="tarot-meta">
        {card.arcana === "Mayor" ? "Arcano mayor" : `Palo de ${card.suit}`}
        {reversed ? " · Al revés" : ""}
      </span>
      <span className="tarot-open">Ver interpretación <ChevronRight size={14} /></span>
    </button>
  );
}

export default function TarotModule({ onGoCamino }) {
  const [view, setView] = useState("consulta"); // consulta | catalogo | historial
  const [spreadId, setSpreadId] = useState("tres");
  const [question, setQuestion] = useState("");
  const [reading, setReading] = useState(null);
  const [history, setHistory] = useState(() => getReadings());
  const [selected, setSelected] = useState(null);
  const [selectedReversed, setSelectedReversed] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Todas");
  const [aiState, setAiState] = useState({ status: "idle", text: "", error: "" });
  const [planId, setPlanId] = useState("gratuita");
  const [consultCount, setConsultCount] = useState(() => getTodayConsultCount());
  const [limitHit, setLimitHit] = useState(false);

  useEffect(() => {
    fetchMyPlanId().then(setPlanId);
  }, []);

  // Sincronización con la cuenta (solo con sesión + plan con nube).
  // Al activar: si la nube está vacía, sube el historial local existente.
  const [syncUserId, setSyncUserId] = useState(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      const ctx = await getSyncContext();
      if (!alive || !ctx.enabled || !ctx.user) return;
      setSyncUserId(ctx.user.id);
      try {
        let cloud = await fetchCloudReadings(ctx.user.id);
        if (cloud.length === 0) {
          for (const r of getReadings()) {
            try { await insertCloudReading(ctx.user.id, r); } catch { /* fila individual */ }
          }
          cloud = await fetchCloudReadings(ctx.user.id);
        }
        if (alive && cloud.length > 0) setHistory(cloud);
      } catch {
        // Sin conexión o sin permisos: se sigue en modo local.
      }
    })();
    return () => { alive = false; };
  }, []);

  async function handleClearHistory() {
    setHistory(clearReadings());
    if (syncUserId) {
      try { await clearCloudReadings(syncUserId); } catch { /* local ya actualizado */ }
    }
  }

  async function handleDeleteReading(id) {
    setHistory(deleteReading(id));
    if (syncUserId) {
      try { await deleteCloudReading(id); } catch { /* local ya actualizado */ }
    }
  }

  const plan = planById.get(planId) ?? planById.get("gratuita");
  const tarotLimit = plan.tarot_daily_limit; // null = ilimitado (plan Pro)
  const atLimit = tarotLimit !== null && consultCount >= tarotLimit;

  const spread = SPREADS.find((s) => s.id === spreadId) ?? SPREADS[1];

  function doDraw() {
    if (tarotLimit !== null && consultCount >= tarotLimit) {
      setLimitHit(true);
      return;
    }
    setLimitHit(false);
    const cards = drawReading(spread);
    const entry = {
      id: uid(),
      date: new Date().toISOString(),
      spreadId: spread.id,
      spreadName: spread.name,
      question: question.trim().slice(0, 200),
      cards,
    };
    setReading(entry);
    setHistory(saveReading(entry));
    setConsultCount(recordConsultation());
    if (syncUserId) {
      insertCloudReading(syncUserId, entry)
        .then((cloudId) => {
          setHistory((h) => h.map((r) => (r.id === entry.id ? { ...r, id: cloudId } : r)));
        })
        .catch(() => { /* queda solo local */ });
    }
    setAiState({ status: "idle", text: "", error: "" });
  }

  async function askAi() {
    if (!reading) return;
    setAiState({ status: "loading", text: "", error: "" });
    try {
      const cards = reading.cards.map((c) => {
        const card = cardById.get(c.cardId);
        return {
          position: c.position,
          name: card.name,
          reversed: c.reversed,
          meaning: c.reversed ? card.reversed : card.upright,
        };
      });
      const text = await requestAiInterpretation({ question: reading.question, cards });
      setAiState({ status: "done", text, error: "" });
    } catch (err) {
      setAiState({
        status: "error",
        text: "",
        error: err instanceof Error ? err.message : "No se pudo obtener la interpretación con IA.",
      });
    }
  }

  function openCard(card, reversed = false) {
    setSelected(card);
    setSelectedReversed(reversed);
  }

  const catalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TAROT_DECK.filter((c) => {
      const suitOk =
        filter === "Todas" || (filter === "Mayor" ? c.arcana === "Mayor" : c.suit === filter);
      const qOk =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.includes(q));
      return suitOk && qOk;
    });
  }, [query, filter]);

  return (
    <section className="module-content">
      <ModuleHeader
        icon={Sparkles}
        eyebrow="TAROT · 78 CARTAS"
        title="Consultorio de Tarot"
        intro="Haz una pregunta, elige una tirada y recibe una interpretación simbólica para reflexionar. El tarot es una herramienta de autoconocimiento y entretenimiento, no una predicción científica."
      />

      <div className="tabs" role="tablist" aria-label="Vistas del tarot">
        {[
          ["consulta", "Consulta"],
          ["catalogo", `Catálogo (${TAROT_DECK.length})`],
          ["historial", `Mi historial (${history.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={view === id}
            className={`tab ${view === id ? "active" : ""}`}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {view === "consulta" && (
        <>
          <div className="panel">
            <label className="field" htmlFor="tarot-question">
              <span>Tu pregunta (opcional)</span>
              <input
                id="tarot-question"
                type="text"
                value={question}
                maxLength={200}
                placeholder="Ej.: ¿Qué necesito mirar en este nuevo comienzo?"
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>

            <div className="field">
              <span id="spread-label">Tipo de tirada</span>
              <div className="chip-row" role="group" aria-labelledby="spread-label">
                {SPREADS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`chip ${spreadId === s.id ? "active" : ""}`}
                    aria-pressed={spreadId === s.id}
                    onClick={() => setSpreadId(s.id)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
              <p className="field-hint">{spread.description} · {spread.count} carta{spread.count > 1 ? "s" : ""}</p>
            </div>

            <div className="action-row">
              <button type="button" className="primary-button" onClick={doDraw}>
                <Shuffle size={17} /> Barajar y revelar
              </button>
              {reading && (
                <button type="button" className="secondary-button" onClick={() => setReading(null)}>
                  <RotateCcw size={16} /> Nueva consulta
                </button>
              )}
            </div>
            <p className="usage-line">
              Consultas de hoy: <strong>{consultCount}{tarotLimit !== null ? ` / ${tarotLimit}` : ""}</strong>
              {" "}· Plan {plan.name}
              {tarotLimit === null ? " · Tarot ilimitado" : ` · ${formatLimit(plan.ai_daily_limit)} interpretaciones IA/día`}
            </p>
            {(limitHit || atLimit) && (
              <div className="limit-notice" role="alert">
                <p>
                  Alcanzaste tu límite diario de consultas del plan {plan.name} ({formatLimit(tarotLimit)}).
                  Mañana se renueva. Los planes Plus y Pro amplían tus cupos de tarot e IA.
                </p>
                {onGoCamino && (
                  <button type="button" className="link-button" onClick={onGoCamino}>
                    Ver membresías en Mi Camino
                  </button>
                )}
              </div>
            )}
            <p className="field-hint">
              La lectura se guarda en tu historial en este dispositivo. Con sesión iniciada y un plan con nube (Plus/Pro) también se sincroniza con tu cuenta.
            </p>
          </div>

          {reading && (
            <div className="panel">
              <p className="section-kicker">{reading.spreadName.toUpperCase()}</p>
              {reading.question ? <h2 className="reading-question">“{reading.question}”</h2> : null}
              <div className="drawn-grid">
                {reading.cards.map((c) => {
                  const card = cardById.get(c.cardId);
                  return (
                    <TarotCard
                      key={`${c.cardId}-${c.position}`}
                      card={card}
                      reversed={c.reversed}
                      position={c.position}
                      onOpen={() => openCard(card, c.reversed)}
                    />
                  );
                })}
              </div>
              <div className="reading-texts">
                {reading.cards.map((c) => {
                  const card = cardById.get(c.cardId);
                  return (
                    <article key={`txt-${c.cardId}`} className="reading-item">
                      <h3>
                        {c.position} — {card.name}
                        {c.reversed ? " (al revés)" : ""}
                      </h3>
                      <p>{c.reversed ? card.reversed : card.upright}</p>
                    </article>
                  );
                })}
              </div>
              <p className="disclaimer">
                Interpretación simbólica con fines de entretenimiento y reflexión. Las decisiones importantes
                conviene contrastarlas con información real y criterio propio.
              </p>
              <div className="ai-box">
                <h3><Sparkles size={17} /> Interpretación asistida por IA</h3>
                <p>
                  Una lectura redactada con IA sobre estas mismas cartas, generada en el servidor
                  con tu cuenta. Requiere sesión activa y consume tu cuota diaria del plan.
                </p>
                {aiState.status === "done" ? (
                  <article className="reading-item ai-result">
                    <h4>Interpretación con IA</h4>
                    <p>{aiState.text}</p>
                  </article>
                ) : (
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={askAi}
                    disabled={aiState.status === "loading"}
                    aria-busy={aiState.status === "loading"}
                  >
                    <Sparkles size={16} />
                    {aiState.status === "loading" ? "Generando interpretación…" : "Pedir interpretación con IA"}
                  </button>
                )}
                {aiState.status === "error" && (
                  <p className="ai-error" role="alert">{aiState.error}</p>
                )}
              </div>
              <div className="action-row">
                <button type="button" className="secondary-button" onClick={() => setView("historial")}>
                  Ver en mi historial
                </button>
              </div>
            </div>
          )}

          {!reading && (
            <div className="empty-state">
              <Sparkles size={26} />
              <h2>Tu tirada aparecerá aquí</h2>
              <p>Formula una pregunta si quieres, elige una tirada y pulsa «Barajar y revelar».</p>
            </div>
          )}
        </>
      )}

      {view === "catalogo" && (
        <>
          <div className="panel">
            <label className="field" htmlFor="tarot-search">
              <span>Buscar carta</span>
              <span className="search-wrap">
                <Search size={16} />
                <input
                  id="tarot-search"
                  type="search"
                  value={query}
                  placeholder="El Sol, copas, intuición…"
                  onChange={(e) => setQuery(e.target.value)}
                />
              </span>
            </label>
            <div className="chip-row" role="group" aria-label="Filtro por arcano o palo">
              {SUIT_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`chip ${filter === f ? "active" : ""}`}
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                >
                  {f === "Mayor" ? "Arcanos mayores" : f}
                </button>
              ))}
            </div>
            <p className="field-hint">{catalog.length} de {TAROT_DECK.length} cartas</p>
          </div>

          <div className="catalog-grid">
            {catalog.map((card) => (
              <TarotCard key={card.id} card={card} onOpen={() => openCard(card, false)} />
            ))}
          </div>
          {catalog.length === 0 && (
            <div className="empty-state">
              <Search size={24} />
              <h2>Sin resultados</h2>
              <p>Prueba con otro nombre, palo o palabra clave.</p>
            </div>
          )}
        </>
      )}

      {view === "historial" && (
        <div className="panel">
          {history.length === 0 ? (
            <div className="empty-state flat">
              <h2>Todavía no tienes lecturas</h2>
              <p>Haz tu primera consulta y aparecerá aquí para revisarla cuando quieras.</p>
              <button type="button" className="primary-button" onClick={() => setView("consulta")}>
                Ir a la consulta
              </button>
            </div>
          ) : (
            <>
              <div className="list-head">
                <h2>Tus lecturas guardadas</h2>
                <button
                  type="button"
                  className="secondary-button small"
                  onClick={handleClearHistory}
                >
                  <Trash size={15} /> Borrar todo
                </button>
              </div>
              <ul className="history-list">
                {history.map((r) => (
                  <li key={r.id} className="history-item">
                    <div className="history-main">
                      <strong>{r.spreadName}</strong>
                      <span>
                        {new Date(r.date).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}
                      </span>
                      {r.question ? <p>“{r.question}”</p> : null}
                      <span className="history-cards">
                        {r.cards.map((c) => `${c.position}: ${cardById.get(c.cardId)?.name ?? ""}${c.reversed ? " (↺)" : ""}`).join(" · ")}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Eliminar lectura"
                      onClick={() => handleDeleteReading(r.id)}
                    >
                      <Trash size={17} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="field-hint">
                Guardado en este dispositivo. Con sesión iniciada y un plan con nube (Plus/Pro), tu historial también se sincroniza con tu cuenta.
                {onGoCamino && (
                  <>
                    {" "}<button type="button" className="link-button" onClick={onGoCamino}>Ir a Mi Camino</button>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Interpretación de ${selected.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <p className="section-kicker">
              {selected.arcana === "Mayor" ? "ARCANO MAYOR" : `PALO DE ${selected.suit.toUpperCase()}`}
            </p>
            <h2>{selected.name}</h2>
            <p className="modal-desc">{selected.desc}</p>
            <div className="keyword-row">
              {selected.keywords.map((k) => (
                <span key={k} className="keyword">{k}</span>
              ))}
            </div>
            <h3>Al derecho</h3>
            <p>{selected.upright}</p>
            <h3>Al revés</h3>
            <p>{selected.reversed}</p>
            {selectedReversed && (
              <p className="field-hint">En tu tirada esta carta salió al revés: se aplica la segunda lectura.</p>
            )}
            <button type="button" className="primary-button" onClick={() => setSelected(null)}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
