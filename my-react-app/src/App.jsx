import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import DamageMonitor from "./pages/DamageMonitor";
import DamageLogs from "./pages/DamageLogs";
import ReportsPage from "./pages/ReportsPage";
import Analytics from "./pages/Analytics";
import LiveFootage from "./pages/LiveFootage";
import Settings from "./pages/Settings";
import Users from "./pages/Users";
import Register from "./pages/Register";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  // --- PERSISTENT STATE FOR DAMAGE MONITOR ---
  const [monitorImageFile, setMonitorImageFile] = useState(null);
  const [monitorVideoFile, setMonitorVideoFile] = useState(null);
  const [monitorImageResult, setMonitorImageResult] = useState(null);
  const [monitorVideoResult, setMonitorVideoResult] = useState(null);
  const [monitorMode, setMonitorMode] = useState("image");

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("darkMode") === "true";
  });

  useEffect(() => {
    fetch("/api/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.user) {
          setUser(d.user);
        }
      })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    localStorage.setItem("darkMode", darkMode);
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const handleLogin = (userData) => setUser(userData);
  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    // Clear persistent monitor state on logout for security/privacy
    setMonitorImageFile(null);
    setMonitorVideoFile(null);
    setMonitorImageResult(null);
    setMonitorVideoResult(null);
    setUser(null);
};

  const isLoggedIn = user !== null;

  const protect = (element) =>
    isLoggedIn ? element : <Navigate to="/login" replace />;

  if (checking) return null;

  const protectAdmin = (element) => {
    if (!isLoggedIn) return <Navigate to="/login" replace />;
    if (!user?.is_admin) return <Navigate to="/damage-monitor" replace />;
    return element;
};

  return (
    <BrowserRouter>
      <div className={`app-shell${darkMode ? " dark" : ""}`}>
        {isLoggedIn && (
          <Sidebar
            onLogout={handleLogout}
            darkMode={darkMode}
            username={user?.username}
            user={user}
          />
        )}

        <div className="page-content">
          <Routes>
            <Route
              path="/login"
              element={
                isLoggedIn ? (
                  <Navigate to={user?.isGuest ? "/live-footage" : "/damage-monitor"} replace />
                ) : (
                  <Login onLogin={handleLogin} />
                )
              }
            />

            {/* Injected Persistent State Props into DamageMonitor */}
            <Route
              path="/damage-monitor"
              element={protect(
                <DamageMonitor
                  darkMode={darkMode}
                  imageFile={monitorImageFile}
                  setImageFile={setMonitorImageFile}
                  videoFile={monitorVideoFile}
                  setVideoFile={setMonitorVideoFile}
                  imageResult={monitorImageResult}
                  setImageResult={setMonitorImageResult}
                  videoResult={monitorVideoResult}
                  setVideoResult={setMonitorVideoResult}
                  mode={monitorMode}
                  setMode={setMonitorMode}
                />
              )}
            />

            <Route
              path="/damage-logs"
              element={protect(<DamageLogs user={user} darkMode={darkMode} />)}
            />
            <Route
              path="/reports-page"
              element={protect(<ReportsPage darkMode={darkMode} />)}
            />
            <Route
              path="/analytics"
              element={protect(<Analytics user={user} darkMode={darkMode} />)}
            />
            <Route
              path="/live-footage"
              element={protect(<LiveFootage darkMode={darkMode} />)}
            />
            <Route
              path="/settings"
              element={protect(
                <Settings
                  darkMode={darkMode}
                  setDarkMode={setDarkMode}
                  user={user}
                />
              )}
            />
            <Route
              path="/users"
            element={protectAdmin(<Users user={user} darkMode={darkMode} />)}
            />
            <Route path="/register" element={<Register />} />

            <Route
              path="*"
              element={
                <Navigate
                  to={isLoggedIn ? (user?.isGuest ? "/live-footage" : "/damage-monitor") : "/login"}
                  replace
                />
              }
            />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}
