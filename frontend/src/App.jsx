import { useCallback, useEffect, useState } from "react";
import {
  Sparkles,
  Telescope,
  Sun,
  BookOpen,
  Stars,
  Menu,
  UserRound,
  ArrowRight,
  ArrowLeft,
  X,
} from "lucide-react";
import "./App.css";
import TarotModule from "./modules/TarotModule.jsx";
import AstrologiaModule from "./modules/AstrologiaModule.jsx";
import UniversoModule from "./modules/UniversoModule.jsx";
import HoroscopoModule from "./modules/HoroscopoModule.jsx";
import CaminoModule from "./modules/CaminoModule.jsx";

const modules = [
  {
    id: "tarot",
    icon: Sparkles,
    title: "Consultorio de Tarot",
    description: "78 cartas, tiradas personalizadas e historial de tus consultas.",
    label: "78 cartas · Tiradas interactivas",
  },
  {
    id: "universo",
    icon: Telescope,
    title: "Universo",
    description: "Explora la Luna, los planetas y los misterios del cielo.",
    label: "Astronomía · Sistema Solar",
  },
  {
    id: "astrologia",
    icon: Stars,
    title: "Astrología",
    description: "Conoce los 12 signos y guarda el tuyo en tu perfil.",
    label: "12 signos · Perfil astrológico",
  },
  {
    id: "horoscopo",
    icon: Sun,
    title: "Horóscopo diario",
    description: "La energía simbólica del día para tu signo zodiacal.",
    label: "Amor · Trabajo · Bienestar",
  },
  {
    id: "camino",
    icon: BookOpen,
    title: "Mi Camino",
    description: "Tu perfil, tu diario y el historial de tu experiencia.",
    label: "Perfil · Diario · Actividad",
  },
];

const MODULE_COMPONENTS = {
  tarot: TarotModule,
  astrologia: AstrologiaModule,
  universo: UniversoModule,
  horoscopo: HoroscopoModule,
  camino: CaminoModule,
};

function moduleFromHash() {
  const id = window.location.hash.replace(/^#\/?/, "").split("?")[0];
  return modules.some((m) => m.id === id) ? id : null;
}

function App() {
  const [activeModule, setActiveModule] = useState(() => moduleFromHash());
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = useCallback((id) => {
    setMenuOpen(false);
    setActiveModule(id);
    window.location.hash = id ? `/${id}` : "/";
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const onHash = () => setActiveModule(moduleFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const selectedModule = modules.find((m) => m.id === activeModule);
  const ActiveComponent = selectedModule ? MODULE_COMPONENTS[selectedModule.id] : null;

  const navbar = (
    <header className="navbar">
      <button
        type="button"
        className="brand brand-button"
        onClick={() => navigate(null)}
        aria-label="ARCANA AI — Ir al inicio"
      >
        <Stars size={25} />
        <span>
          ARCANA <b>AI</b>
        </span>
      </button>

      <nav className="nav-actions" aria-label="Navegación principal">
        <div className="nav-links-desktop">
          {modules.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`nav-link ${activeModule === m.id ? "active" : ""}`}
              aria-current={activeModule === m.id ? "page" : undefined}
              onClick={() => navigate(m.id)}
            >
              {m.title.replace("Consultorio de ", "").replace(" diario", "")}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="account-button"
          onClick={() => navigate("camino")}
          aria-label="Mi cuenta: registrarse o iniciar sesión"
        >
          <UserRound size={17} />
          <span className="account-button-label">Mi cuenta</span>
        </button>
        <button
          type="button"
          className="menu-button"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X size={23} /> : <Menu size={23} />}
        </button>
      </nav>

      {menuOpen && (
        <nav className="menu-dropdown" aria-label="Menú de secciones">
          <button type="button" className="menu-item" onClick={() => navigate(null)}>
            <Stars size={18} /> Inicio
          </button>
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <button key={m.id} type="button" className="menu-item" onClick={() => navigate(m.id)}>
                <Icon size={18} /> {m.title}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );

  if (selectedModule && ActiveComponent) {
    return (
      <main className="app">
        {navbar}
        <button
          type="button"
          className="back-button"
          onClick={() => navigate(null)}
        >
          <ArrowLeft size={17} /> Volver al inicio
        </button>
        <ActiveComponent
          onGo={navigate}
          onGoCamino={() => navigate("camino")}
        />
        <footer>
          <span>ARCANA AI</span>
          <span>Explora · Comprende · Descubre</span>
        </footer>
      </main>
    );
  }

  return (
    <main className="app">
      {navbar}

      <section className="hero">
        <div className="eyebrow">
          <Sparkles size={14} />
          UN UNIVERSO POR DESCUBRIR
        </div>

        <h1>
          Tu universo interior,
          <span> conectado con el cosmos.</span>
        </h1>

        <p>
          Tarot, astrología y astronomía en una experiencia
          inteligente diseñada para explorar, comprender y reflexionar.
        </p>

        <div className="hero-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => navigate("tarot")}
          >
            Comenzar experiencia <ArrowRight size={17} />
          </button>

          <button
            type="button"
            className="private-label interactive"
            onClick={() => navigate("camino")}
          >
            <UserRound size={15} /> Tu espacio personal
          </button>

          <button
            type="button"
            className="secondary-button"
            onClick={() => navigate("camino")}
          >
            Crear cuenta gratis
          </button>
        </div>
      </section>

      <section className="modules-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">EXPLORA ARCANA</span>
            <h2>Tu espacio de exploración</h2>
          </div>
          <span className="module-count">
            {String(modules.length).padStart(2, "0")} EXPERIENCIAS
          </span>
        </div>

        <div className="module-grid">
          {modules.map((module, index) => {
            const Icon = module.icon;

            return (
              <button
                type="button"
                className="module-card"
                key={module.id}
                onClick={() => navigate(module.id)}
              >
                <div className="card-top">
                  <div className="module-icon">
                    <Icon size={25} />
                  </div>
                  <span className="card-number">0{index + 1}</span>
                </div>

                <span className="card-title">{module.title}</span>
                <p>{module.description}</p>

                <div className="card-footer">
                  <span>{module.label}</span>
                  <ArrowRight size={17} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <footer>
        <span>ARCANA AI</span>
        <span>Explora · Comprende · Descubre</span>
      </footer>
    </main>
  );
}

export default App;
