import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Login from "./pages/Login";
import DamageMonitor from "./pages/DamageMonitor";
import DamageLogs from "./pages/DamageLogs";
import Analytics from "./pages/Analytics";
import LiveFootage from "./pages/LiveFootage";
import Settings from "./pages/Settings";
import Users from "./pages/Users";
import "./App.css";
import Register from "./pages/Register";  

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = () => setIsLoggedIn(true);
  const handleLogout = () => setIsLoggedIn(false);

  const protect = (element) =>
    isLoggedIn ? element : <Navigate to="/login" replace />;

  return (
    <BrowserRouter>
      <div className="app-shell">

        {isLoggedIn && <Sidebar onLogout={handleLogout} />}

        <div className="page-content">
          <Routes>
            <Route
              path="/login"
              element={isLoggedIn ? <Navigate to="/damage-monitor" replace /> : <Login onLogin={handleLogin} />}
            />
            <Route path="/damage-monitor" element={protect(<DamageMonitor />)} />
            <Route path="/damage-logs"    element={protect(<DamageLogs />)} />
            <Route path="/analytics"      element={protect(<Analytics />)} />
            <Route path="/live-footage"   element={protect(<LiveFootage />)} />
            <Route path="/settings"       element={protect(<Settings />)} />
            <Route path="/users"          element={protect(<Users />)} />
            <Route path="/register" element={<Register />} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to={isLoggedIn ? "/damage-monitor" : "/login"} replace />} />
          </Routes>
        </div>

      </div>
    </BrowserRouter>
  );
}