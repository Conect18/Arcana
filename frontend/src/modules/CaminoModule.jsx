import { useEffect, useMemo, useState } from "react";
import { BookOpen, UserRound, NotebookPen, Trash, Sparkles, Calendar, Crown, Gem } from "lucide-react";
import ModuleHeader from "../components/ModuleHeader.jsx";
import { SIGNS, signById, signFromDate } from "../data/signs.js";
import { cardById } from "../data/tarot.js";
import {
  getProfile, saveProfile, getJournal, saveJournal,
  getReadings, uid,
} from "../lib/store.js";
import { supabase, isSupabaseConfigured } from "../lib/supabaseClient.js";
import { fetchPlans, fetchMyPlanId, fetchTodayAiUsage, formatLimit, formatPrice } from "../lib/plans.js";
import { getSyncContext, fetchCloudJournal, insertCloudJournalEntry, deleteCloudJournalEntry } from "../lib/cloud.js";
import { createMpCheckout } from "../services/paymentsService.js";

// Panel de cuenta (Supabase Auth). Si el frontend aún no tiene las variables
// públicas configuradas, lo dice sin romper la experiencia local.
function AccountPanel() {
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showResend, setShowResend] = useState(false);
  const [mode, setMode] = useState("signup"); // 'signup' | 'signin' — el registro va primero
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured || !supabase) {
    return (
      <div className="panel">
        <h2 className="panel-title"><UserRound size={18} /> Tu cuenta</h2>
        <p>
          Las cuentas con Supabase están preparadas (ver <code>supabase/</code> en el repositorio),
          pero este sitio todavía no tiene las variables públicas cargadas
          (<code>VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code> en <code>frontend/.env</code>).
        </p>
        <p className="field-hint">
          Mientras tanto, tu perfil, diario e historial funcionan y se guardan solo en este dispositivo.
        </p>
      </div>
    );
  }

  async function handleAuth(mode) {
    setMessage("");
    setShowResend(false);
    if (!email.trim() || !password) {
      setMessage("Escribe tu correo electrónico y una contraseña.");
      return;
    }
    if (mode === "signup") {
      if (password.length < 6) {
        setMessage("La contraseña debe tener al menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setMessage("Las contraseñas no coinciden. Revísalas e intenta de nuevo.");
        return;
      }
    }
    setBusy(true);
    const { error } = mode === "signup"
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) {
      const msg = (error.message ?? "").toLowerCase();
      if (mode === "signup" && (msg.includes("already") || msg.includes("registered"))) {
        setShowResend(true);
        setMessage(
          "Esa dirección ya tiene una cuenta. Inicia sesión con tu contraseña. " +
          "Si nunca llegaste a confirmar el correo, reenvía la confirmación con el botón de abajo.",
        );
      } else if (mode === "signin" && msg.includes("email not confirmed")) {
        setShowResend(true);
        setMessage(
          "Tu correo todavía no está confirmado: por eso aún no puedes entrar. " +
          "Abre el enlace del correo de ARCANA AI (revisa también la carpeta de spam) o reenvía la confirmación:",
        );
      } else if (msg.includes("invalid login")) {
        setMessage("Correo o contraseña incorrectos. Revisa ambos datos e inténtalo de nuevo.");
      } else if (mode === "signup") {
        setMessage(`No se pudo crear la cuenta: ${error.message || "inténtalo de nuevo en unos minutos."}`);
      } else {
        setMessage(`No se pudo iniciar sesión: ${error.message || "inténtalo de nuevo en unos minutos."}`);
      }
    } else if (mode === "signup" && !user) {
      // Sin sesión inmediata = el proyecto exige confirmar el correo primero.
      setMode("signin");
      setShowResend(true);
      setPassword("");
      setConfirmPassword("");
      setMessage(
        "Cuenta creada. Te enviamos un correo de SUPABASE: ábrelo para confirmar " +
        "(debe traerte de vuelta a este sitio ya con la sesión iniciada). " +
        "Si no ves el enlace en tu bandeja, revisa spam o reenvía la confirmación:",
      );
    }
  }

  async function handleResend() {
    if (!email.trim()) {
      setMessage("Escribe primero tu correo en el campo de arriba.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setBusy(false);
    setMessage(
      error
        ? "No se pudo reenviar ahora. Espera unos minutos e inténtalo otra vez."
        : "Correo de confirmación reenviado. Ábrelo: debe traerte a este sitio ya con la sesión iniciada.",
    );
  }

  async function signOut() {
    await supabase.auth.signOut();
    setMessage("Sesión cerrada en este dispositivo.");
  }

  return (
    <div className="panel">
      <h2 className="panel-title"><UserRound size={18} /> Tu cuenta</h2>
      {user ? (
        <>
          <p>
            Sesión activa como <strong>{user.email}</strong>. Tu cuenta ya puede sincronizar historial,
            diario e interpretaciones con IA desde cualquier dispositivo.
          </p>
          <div className="action-row">
            <button type="button" className="secondary-button" onClick={signOut}>
              Cerrar sesión
            </button>
          </div>
          <p className="field-hint">
            Tu historial y tu diario se sincronizan con la nube si tu plan lo incluye (Plus/Pro);
            en el plan Gratuita permanecen solo en este dispositivo. Revisa tu consumo en Membresías, más abajo.
          </p>
        </>
      ) : (
        <form
          className="form-grid"
          onSubmit={(e) => {
            e.preventDefault();
            handleAuth(mode);
          }}
        >
          <p className="account-intro">
            {mode === "signup"
              ? "Crea tu cuenta gratis con correo y contraseña para guardar tu historial y usar la interpretación con IA según tu plan."
              : "Inicia sesión con tu cuenta de ARCANA AI para continuar tu camino."}
          </p>
          <div className="tabs" role="tablist" aria-label="Acceso a tu cuenta">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signup"}
              className={`tab ${mode === "signup" ? "active" : ""}`}
              onClick={() => { setMode("signup"); setMessage(""); }}
            >
              Registrarse
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "signin"}
              className={`tab ${mode === "signin" ? "active" : ""}`}
              onClick={() => { setMode("signin"); setMessage(""); }}
            >
              Iniciar sesión
            </button>
          </div>
          <label className="field" htmlFor="cuenta-email">
            <span>Correo electrónico</span>
            <input
              id="cuenta-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setShowResend(false); }}
              placeholder="tucorreo@ejemplo.com"
            />
          </label>
          <label className="field" htmlFor="cuenta-password">
            <span>Contraseña</span>
            <input
              id="cuenta-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tu contraseña"
            />
          </label>
          {mode === "signup" && (
            <label className="field" htmlFor="cuenta-confirm">
              <span>Confirma tu contraseña</span>
              <input
                id="cuenta-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repite la contraseña"
              />
            </label>
          )}
          <div className="action-row">
            <button type="submit" className="primary-button" disabled={busy}>
              {busy
                ? "Procesando…"
                : mode === "signup"
                  ? "Crear cuenta gratis"
                  : "Iniciar sesión"}
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={busy}
              onClick={() => {
                setMode(mode === "signup" ? "signin" : "signup");
                setMessage("");
              }}
            >
              {mode === "signup" ? "Ya tengo cuenta" : "Crear una cuenta"}
            </button>
          </div>
          {message ? <p className="field-hint" role="status">{message}</p> : null}
          {showResend && (
            <div className="action-row">
              <button
                type="button"
                className="secondary-button small"
                disabled={busy}
                onClick={handleResend}
              >
                Reenviar correo de confirmación
              </button>
            </div>
          )}
          <p className="field-hint">
            Al crear tu cuenta tu historial podrá acompañarte en cualquier dispositivo.
            Tus datos locales actuales no se borran.
          </p>
        </form>
      )}
    </div>
  );
}

const PLAN_TAGLINES = {
  gratuita: "Para explorar cada día",
  plus: "Para la consulta frecuente",
  pro: "Uso intensivo, tarot sin tope diario",
};

// Membresías: límites de tarot e IA por nivel y precio real leído de Supabase.
// El pago se procesa con Mercado Pago y el plan se activa solo vía webhook.
function PlansPanel() {
  const [plans, setPlans] = useState([]);
  const [myPlanId, setMyPlanId] = useState("gratuita");
  const [aiUsedToday, setAiUsedToday] = useState(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [subscribingId, setSubscribingId] = useState(null);
  const [payMessage, setPayMessage] = useState("");

  useEffect(() => {
    let alive = true;
    fetchPlans().then((p) => { if (alive) setPlans(p); });
    fetchMyPlanId().then((id) => { if (alive) setMyPlanId(id); });
    fetchTodayAiUsage().then((n) => { if (alive) setAiUsedToday(n); });
    if (supabase) {
      supabase.auth.getSession().then(({ data }) => {
        if (alive) setLoggedIn(Boolean(data?.session?.user));
      });
    }
    return () => { alive = false; };
  }, []);

  async function subscribe(planId) {
    setPayMessage("");
    setSubscribingId(planId);
    try {
      const url = await createMpCheckout(planId);
      window.location.href = url;
    } catch (err) {
      setSubscribingId(null);
      setPayMessage(err instanceof Error ? err.message : "No se pudo iniciar el pago.");
    }
  }

  return (
    <div className="panel">
      <h2 className="panel-title"><Crown size={18} /> Membresías y límites</h2>
      <p className="panel-intro">
        Tus consultas de tarot y tus interpretaciones con IA tienen un cupo diario según tu
        membresía. Sin iniciar sesión aplican los límites del plan Gratuita.
      </p>
      <div className="plans-grid">
        {plans.map((plan) => {
          const current = plan.id === myPlanId;
          return (
            <article key={plan.id} className={`plan-card ${current ? "current" : ""}`}>
              {current && <span className="plan-badge">Tu plan actual</span>}
              <Gem size={22} className="plan-gem" />
              <h3>{plan.name}</h3>
              <p className="plan-price">{formatPrice(plan)}</p>
              <p className="plan-tagline">{plan.tagline ?? PLAN_TAGLINES[plan.id] ?? ""}</p>
              <ul className="plain-list plan-limits">
                <li>Tarot: {formatLimit(plan.tarot_daily_limit)} por día</li>
                <li>Interpretación IA: {formatLimit(plan.ai_daily_limit)} por día</li>
                <li>Historial en la nube: {plan.cloud_sync ? "Incluido" : "Solo este dispositivo"}</li>
              </ul>
              {current && aiUsedToday !== null && (
                <p className="plan-usage">
                  IA usada hoy: {aiUsedToday} de {formatLimit(plan.ai_daily_limit)}
                </p>
              )}
              {plan.price_cents !== null && plan.price_cents !== undefined && !current && (
                loggedIn ? (
                  <button
                    type="button"
                    className="primary-button plan-cta"
                    disabled={subscribingId === plan.id}
                    onClick={() => subscribe(plan.id)}
                  >
                    {subscribingId === plan.id ? "Conectando con Mercado Pago…" : `Suscribirme a ${plan.name}`}
                  </button>
                ) : (
                  <p className="plan-usage">Inicia sesión para suscribirte</p>
                )
              )}
            </article>
          );
        })}
      </div>
      {payMessage ? <p className="ai-error" role="alert">{payMessage}</p> : null}
      <p className="disclaimer">
        El pago se procesa con Mercado Pago. El plan se activa únicamente cuando el servidor
        confirma la suscripción (webhook verificado); recargar la página no activa nada por sí solo.
      </p>
    </div>
  );
}

export default function CaminoModule({ onGo }) {
  const [profile, setProfile] = useState(() => getProfile());
  const [profileSaved, setProfileSaved] = useState(false);
  const [entries, setEntries] = useState(() => getJournal());
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [readings] = useState(() => getReadings());
  const [syncUserId, setSyncUserId] = useState(null);

  // Sincronización del diario con la cuenta (sesión + plan con nube).
  useEffect(() => {
    let alive = true;
    (async () => {
      const ctx = await getSyncContext();
      if (!alive || !ctx.enabled || !ctx.user) return;
      setSyncUserId(ctx.user.id);
      try {
        let cloud = await fetchCloudJournal(ctx.user.id);
        if (cloud.length === 0) {
          for (const e of getJournal()) {
            try { await insertCloudJournalEntry(ctx.user.id, e); } catch { /* fila individual */ }
          }
          cloud = await fetchCloudJournal(ctx.user.id);
        }
        if (alive && cloud.length > 0) setEntries(cloud);
      } catch {
        // Sin conexión o sin permisos: se sigue en modo local.
      }
    })();
    return () => { alive = false; };
  }, []);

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
    const entry = {
      id: uid(),
      date: new Date().toISOString(),
      title: title.slice(0, 80),
      body: body.slice(0, 1000),
    };
    const next = [entry, ...entries];
    setEntries(saveJournal(next));
    if (syncUserId) {
      insertCloudJournalEntry(syncUserId, entry)
        .then((cloudId) => {
          setEntries((current) => current.map((e) => (e.id === entry.id ? { ...e, id: cloudId } : e)));
        })
        .catch(() => { /* queda solo local */ });
    }
    setDraftTitle("");
    setDraftBody("");
  }

  async function removeEntry(id) {
    setEntries(saveJournal(entries.filter((en) => en.id !== id)));
    if (syncUserId) {
      try { await deleteCloudJournalEntry(id); } catch { /* local ya actualizado */ }
    }
  }

  return (
    <section className="module-content">
      <ModuleHeader
        icon={BookOpen}
        eyebrow="MI CAMINO · ESPACIO PERSONAL"
        title="Mi Camino"
        intro="Tu perfil, tu diario y tu actividad en ARCANA en un solo lugar. Tu cuenta ya está activa: el historial y el diario se sincronizan con la nube si tu plan lo incluye (Plus/Pro); en Gratuita permanecen en este dispositivo."
      />

      <AccountPanel />

      <PlansPanel />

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
          Privacidad: en el plan Gratuita tu diario vive solo en este navegador. Con un plan con
          nube (Plus/Pro) y sesión iniciada se sincroniza con tu cuenta — solo tú puedes leerlo (RLS).
        </p>
      </div>
    </section>
  );
}
