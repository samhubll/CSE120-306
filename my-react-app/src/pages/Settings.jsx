import "./styles/Settings.css";

export default function Settings({ darkMode, setDarkMode }) {
  return (
    <div className="page">
      <h1 className="page__title">Settings</h1>
      <div className="settings-card">
        <div className="settings-row">
          <div className="settings-row__info">
            <span className="settings-row__label">Dark Mode</span>
            <span className="settings-row__desc">Toggle dark or light theme across the app</span>
          </div>
          <button
            className={`toggle${darkMode ? " toggle--on" : ""}`}
            onClick={() => setDarkMode(!darkMode)}
            aria-label="Toggle dark mode"
          >
            <span className="toggle__knob" />
          </button>
        </div>
      </div>
    </div>
  );
}