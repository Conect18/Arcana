export default function ModuleHeader({ icon: Icon, eyebrow, title, intro }) {
  return (
    <div className="module-head">
      <div className="module-icon large">
        <Icon size={32} />
      </div>
      <span className="section-kicker">{eyebrow}</span>
      <h1>{title}</h1>
      {intro ? <p className="module-intro">{intro}</p> : null}
    </div>
  );
}
