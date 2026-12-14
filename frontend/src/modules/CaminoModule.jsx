import { useMemo, useState } from "react";
import { BookOpen, UserRound, NotebookPen, Trash, Sparkles, Calendar } from "lucide-react";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { SIGNS, signById, signFromDate } from "../data/signs.js";
import { cardById } from "../data/tarot.js";
import {
  getProfile, saveProfile, getJournal, saveJournal,
  getReadings, uid,
} from "../lib/store.js";

export default function CaminoModule({ onGo }) {
  const [profile, setProfile] = useState(() => getProfile());
  const [profileSaved, setProfileSaved] = useState(false);
  const [entries, setEntries] = useState(() => getJournal());
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [readings] = useState(() => getReadings());

  const sign = profile.signId ? signById.get(profile.signId) : null;
  const suggestedFromBirth = useMemo(
    () => (profile.birthdate ? signFromDate(profile.birthdate) : null),
    [profile.birthdate],
  );

  function submitProfile(e) {
    e.preventDefault();
    const clean = saveProfile({
      name: profile.name,
      signId: profile.signId || suggestedFromBirth?.id || "",
      birthdate: profile.birthdate,
    });
    setProfile(clean);
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2000);
  }

  function addEntry(e) {
    e.preventDefault();
    const title = draftTitle.trim();
    const body = draftBody.trim();
    if (!title && !body) return;
    const next = [
      { id: uid(), date: new Date().toISOString(), title: title.slice(0, 80), body: body.slice(0, 1000) },
      ...entries,
    ];
    setEntries(saveJournal(next));
    setDraftTitle("");
    setDraftBody("");
  }

  function removeEntry(id) {
    setEntries(saveJournal(entries.filter((en) => en.id !== id)));
  }

  return (
    <section className="module-content">
      <ModuleHeader
        icon={BookOpen}
        eyebrow="MI CAMINO · ESPACIO PERSONAL"
        title="Mi Camino"
        intro="Tu perfil, tu diario y tu actividad en ARCANA en un solo lugar. Por ahora todo se guarda únicamente en este dispositivo: las cuentas con Supabase llegarán en la fase de autenticación."
      />

      <div className="panel">
        <h2 className="panel-title"><UserRound size={18} /> Tu perfil local</h2>
        <form onSubmit={submitProfile} className="form-grid">
          <label className="field" htmlFor="camino-name">
            <span>Nombre</span>
            <input
              id="camino-name"
              type="text"
              maxLength={60}
              value={profile.name}
              placeholder="¿Cómo te gusta que te llamen?"
              autoComplete="name"
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </label>
          <label className="field" htmlFor="camino-birth">
            <span>Fecha de nacimiento</span>
            <input
              id="camino-birth"
              type="date"
              value={profile.birthdate}
              onChange={(e) => setProfile({ ...profile, birthdate: e.target.value })}
            />
          </label>
          <label className="field" htmlFor="camino-sign">
            <span>Signo solar</span>
            <select
              id="camino-sign"
              value={profile.signId}
              onChange={(e) => setProfile({ ...profile, signId: e.target.value })}
            >
              <option value="">Sin definir</option>
              {SIGNS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.glyph} {s.name}
                </option>
              ))}
            </select>
          </label>
          {suggestedFromBirth && (
            <p className="field-hint">
              Según tu fecha, tu signo solar sería {suggestedFromBirth.glyph} {suggestedFromBirth.name}.
              {profile.signId !== suggestedFromBirth.id && (
                <>
                  {" "}<button
                    type="button"
                    className="link-button"
                    onClick={() => setProfile({ ...profile, signId: suggestedFromBirth.id })}
                  >
                    Usar {suggestedFromBirth.name}
                  </button>
                </>
              )}
            </p>
          )}
          <div className="action-row">
            <button type="submit" className="primary-button">Guardar perfil</button>
            <span className="saved-note" aria-live="polite">
              {profileSaved ? "Perfil guardado en este dispositivo." : ""}
            </span>
          </div>
        </form>
        <p className="field-hint">
          {sign
            ? `Tu signo actual: ${sign.glyph} ${sign.name}. Personaliza tu horóscopo diario desde el módulo Horóscopo.`
            : "Elige tu signo para personalizar el horóscopo y tus lecturas."}
        </p>
      </div>

      <div className="stat-grid">
        <div className="stat-cell">
          <Sparkles size={20} />
          <strong>{readings.length}</strong>
          <span>Lecturas de tarot</span>
          <button type="button" className="link-button" onClick={() => onGo?.("tarot")}>
            Hacer una consulta
          </button>
        </div>
        <div className="stat-cell">
          <NotebookPen size={20} />
          <strong>{entries.length}</strong>
          <span>Entradas del diario</span>
          <span className="field-hint">Escribe la primera aquí abajo</span>
        </div>
        <div className="stat-cell">
          <Calendar size={20} />
          <strong>{readings[0] ? new Date(readings[0].date).toLocaleDateString("es") : "—"}</strong>
          <span>Última actividad</span>
          <span className="field-hint">{readings[0] ? "Lectura más reciente" : "Sin actividad todavía"}</span>
        </div>
      </div>

      {readings.length > 0 && (
        <div className="panel">
          <div className="list-head">
            <h2 className="panel-title">Tu actividad reciente</h2>
            <button type="button" className="link-button" onClick={() => onGo?.("tarot")}>
              Ver historial completo
            </button>
          </div>
          <ul className="history-list">
            {readings.slice(0, 3).map((r) => (
              <li key={r.id} className="history-item">
                <div className="history-main">
                  <strong>{r.spreadName}</strong>
                  <span>{new Date(r.date).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}</span>
                  <span className="history-cards">
                    {r.cards.map((c) => cardById.get(c.cardId)?.name ?? "").join(" · ")}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="panel">
        <h2 className="panel-title"><NotebookPen size={18} /> Diario personal</h2>
        <form onSubmit={addEntry} className="form-grid">
          <label className="field" htmlFor="diario-title">
            <span>Título</span>
            <input
              id="diario-title"
              type="text"
              maxLength={80}
              value={draftTitle}
              placeholder="Ej.: Lo que me dejó la lectura de hoy"
              onChange={(e) => setDraftTitle(e.target.value)}
            />
          </label>
          <label className="field" htmlFor="diario-body">
            <span>Reflexión</span>
            <textarea
              id="diario-body"
              rows={4}
              maxLength={1000}
              value={draftBody}
              placeholder="Escribe sin prisa. Esto queda solo en tu dispositivo."
              onChange={(e) => setDraftBody(e.target.value)}
            />
          </label>
          <div className="action-row">
            <button type="submit" className="primary-button">Guardar entrada</button>
          </div>
        </form>

        {entries.length === 0 ? (
          <p className="field-hint journal-empty">Tu diario está vacío. La primera entrada siempre es la más corta: una frase alcanza.</p>
        ) : (
          <ul className="journal-list">
            {entries.map((en) => (
              <li key={en.id} className="journal-item">
                <div className="history-main">
                  <strong>{en.title || "Sin título"}</strong>
                  <span>{new Date(en.date).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}</span>
                  {en.body ? <p>{en.body}</p> : null}
                </div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Eliminar entrada"
                  onClick={() => removeEntry(en.id)}
                >
                  <Trash size={17} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="disclaimer">
          Privacidad: hoy tu diario vive solo en este navegador. Nunca se sube a ningún servidor.
          Cuando exista cuenta, tú decides qué se sincroniza.
        </p>
      </div>
    </section>
  );
}
