
import { useState } from "react";
import {
  Sparkles,
  Moon,
  Sun,
  Telescope,
  BookOpen,
  Stars,
  Menu,
  UserRound,
  ArrowRight,
  ArrowLeft
} from "lucide-react";
import "./App.css";

const modules = [
  {
    id: "tarot",
    icon: Sparkles,
    title: "Consultorio de Tarot",
    description: "Descubre el mensaje de tus cartas y explora nuevas perspectivas.",
    label: "78 cartas · Tiradas personalizadas"
  },
  {
    id: "universo",
    icon: Moon,
    title: "Universo",
    description: "Explora la Luna, los planetas y los misterios del cielo.",
    label: "Astronomía · Cielo en tiempo real"
  },
  {
    id: "astrologia",
    icon: Stars,
    title: "Astrología",
    description: "Conoce tu carta natal y descubre los ciclos astrológicos.",
    label: "Carta natal · Tránsitos"
  }, 
  {
    id: "horoscopo",
    icon: Sun,
    title: "Horóscopo diario",
    description: "Descubre la energía simbólica del día para tu signo zodiacal.",
    label: "12 signos · Amor · Trabajo · Bienestar"
  },
  {
    id: "camino",
    icon: BookOpen,
    title: "Mi Camino",
    description: "Un espacio privado para registrar tus experiencias y reflexiones.",
    label: "Diario · Historial personal"
  }
];

function App() {
  const [activeModule, setActiveModule] = useState(null);

  const selectedModule = modules.find(
    (module) => module.id === activeModule
  );

  if (selectedModule) {
    const Icon = selectedModule.icon;

    return (
      <main className="app">
        <header className="navbar">
          <div className="brand">
            <Stars size={25} />
            <span>ARCANA <b>AI</b></span>
          </div>
          <button
            className="menu-button"
            onClick={() => setActiveModule(null)}
            aria-label="Volver al inicio"
          >
            <ArrowLeft size={23} />
          </button>
        </header>

        <section className="module-screen">
          <div className="module-icon large">
            <Icon size={34} />
          </div>

          <span className="section-kicker">
            EXPLORA ARCANA AI
          </span>

          <h1>{selectedModule.title}</h1>

          <p>{selectedModule.description}</p>

          <div className="coming-soon">
            <Sparkles size={20} />
            <h2>Tu experiencia comienza aquí</h2>
            <p>
              Estamos preparando este espacio para ofrecerte
              una experiencia completa y personalizada.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={() => setActiveModule(null)}
          >
            Volver al inicio <ArrowLeft size={17} />
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app">
      <header className="navbar">
        <div className="brand">
          <Stars size={25} />
          <span>ARCANA <b>AI</b></span>
        </div>

        <button className="menu-button" aria-label="Menú">
          <Menu size={23} />
        </button>
      </header>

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
            className="primary-button"
            onClick={() => setActiveModule("tarot")}
          >
            Comenzar experiencia <ArrowRight size={17} />
          </button>

          <div className="private-label">
            <UserRound size={15} /> Tu espacio personal
          </div>
        </div>
      </section>

      <section className="modules-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">EXPLORA ARCANA</span>
            <h2>Tu espacio de exploración</h2>
          </div>
          <span className="module-count">04 EXPERIENCIAS</span>
        </div>

        <div className="module-grid">
          {modules.map((module, index) => {
            const Icon = module.icon;

            return (
              <button
                className="module-card"
                key={module.id}
                onClick={() => setActiveModule(module.id)}
              >
                <div className="card-top">
                  <div className="module-icon">
                    <Icon size={25} />
                  </div>
                  <span className="card-number">
                    0{index + 1}
                  </span>
                </div>

                <h3>{module.title}</h3>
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
