import React from 'react';

export default function Settings({ darkMode, setDarkMode }) {
  // Shared color palette from Analytics/Users
  const colors = {
    pageBg: darkMode ? '#0f172a' : '#f8fafc',
    cardBg: darkMode ? '#1e293b' : '#ffffff',
    text: darkMode ? '#f8fafc' : '#1e293b',
    subText: darkMode ? '#94a3b8' : '#64748b',
    grid: darkMode ? '#334155' : '#e2e8f0',
    accent: '#6366f1',
  };

  return (
    <div className="page" style={{ 
      padding: "20px", 
      minHeight: "100vh", 
      backgroundColor: colors.pageBg,
      transition: "background-color 0.3s ease",
      boxSizing: 'border-box'
    }}>
      <style>{`
        .settings-card {
          background-color: ${colors.cardBg};
          border: 1px solid ${colors.grid};
          border-radius: 24px;
          padding: 30px;
          max-width: 600px;
          box-shadow: 0 10px 15px -3px rgba(0,0,0,0.05);
        }

        .settings-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .settings-row__label {
          display: block;
          color: ${colors.text};
          font-weight: 700;
          font-size: 1.1rem;
          margin-bottom: 4px;
        }

        .settings-row__desc {
          color: ${colors.subText};
          font-size: 0.9rem;
        }

        /* Toggle Switch Styling */
        .toggle {
          width: 50px;
          height: 26px;
          background-color: ${darkMode ? colors.grid : '#cbd5e1'};
          border-radius: 50px;
          border: none;
          position: relative;
          cursor: pointer;
          transition: background-color 0.3s;
          padding: 0;
        }

        .toggle--on {
          background-color: ${colors.accent};
        }

        .toggle__knob {
          position: absolute;
          top: 3px;
          left: 3px;
          width: 20px;
          height: 20px;
          background-color: white;
          border-radius: 50%;
          transition: transform 0.3s ease;
          transform: translateX(${darkMode ? '24px' : '0px'});
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }

        .page__title {
          color: ${colors.text};
          margin-bottom: 5px;
          font-size: 2rem;
          font-weight: 700;
        }

        .page__subtitle {
          color: ${colors.subText};
          margin-bottom: 30px;
          font-size: 0.9rem;
        }
      `}</style>

      <h1 className="page__title">Settings</h1>
      <p className="page__subtitle">Configure your workspace preferences</p>
      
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