import React, { useState } from 'react';

export default function Settings({ darkMode, setDarkMode, user }) {
  const [username, setUsername] = useState(user?.username || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const isGuest = user?.isGuest === true;

  

  const handleUpdate = async () => {
    setMessage("");

    if (newPassword && newPassword !== confirm) {
      setMessage("Passwords do not match");
      return;
    }

    try {
      const response = await fetch("/api/user/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username,
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      const data = await response.json();

      if (data.success) {
        setMessage("Updated successfully");
      } else {
        setMessage(data.message || "Update failed");
      }
    } catch {
      setMessage("Could not connect to server");
    }
  };

  // Shared colors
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
      padding: "0px 40px", 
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
          margin-bottom: 20px;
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

        .settings-input {
          width: 100%;
          padding: 15px;
          margin-top: 10px;
          border-radius: 10px;
          border: 1px solid ${colors.grid};
          background: ${colors.cardBg};
          color: ${colors.text};
        }

        .settings-btn {
          margin-top: 15px;
          padding: 10px 16px;
          border-radius: 10px;
          border: none;
          background: ${colors.accent};
          color: white;
          cursor: pointer;
          font-weight: 600;
        }

        .settings-message {
          margin-top: 10px;
          color: ${colors.subText};
        }

        /* Toggle */
        .toggle {
          width: 50px;
          height: 26px;
          background-color: ${darkMode ? colors.grid : '#cbd5e1'};
          border-radius: 50px;
          border: none;
          position: relative;
          cursor: pointer;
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
          transform: translateX(${darkMode ? '24px' : '0px'});
        }

        .page__title {
  color: ${colors.text};
  font-size: 2rem;
  font-weight: 700;
  margin: 20px 0 0 0;
}

.page__subtitle {
  color: ${colors.subText};
  margin: 5px 0 30px 0;
}
      `}</style>

      <h1 className="page__title">Settings</h1>
      <p className="page__subtitle">Configure your workspace preferences</p>

      {/* 🌙 Dark Mode */}
      <div className="settings-card">
        <div className="settings-row">
          <div>
            <span className="settings-row__label">Dark Mode</span>
            <span className="settings-row__desc">Toggle dark or light theme</span>
          </div>

          <button
            className={`toggle${darkMode ? " toggle--on" : ""}`}
            onClick={() => setDarkMode(!darkMode)}
          >
            <span className="toggle__knob" />
          </button>
        </div>
      </div>

      {/* 👤 Profile Settings */}
      {!isGuest && (
        <div className="settings-card">
        <span className="settings-row__label">Profile Settings</span>

        <input
          className="settings-input"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
        />

        <input
          className="settings-input"
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Current Password"
        />

        <input
          className="settings-input"
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="New Password"
        />

        <input
          className="settings-input"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm Password"
        />

        <button className="settings-btn" onClick={handleUpdate}>
          Save Changes
        </button>

                {message && <p className="settings-message">{message}</p>}
        </div>
      )}

    </div>
  );
}