import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/Login.css";
import AuthLayout from "../layouts/AuthLayout";
import logo from "../assets/USCS_Logo_Large.png";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const usernameRef = useRef(null);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // ✅ INPUT VALIDATION (MUST BE FIRST THING)
    if (!username || !password) {
      setError("Please enter both username and password");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess("Login successful!");

        setTimeout(() => {
          onLogin(data.user);
          navigate("/damage-monitor");
        }, 500);
      } else {
        setError(data.message || "Login failed");
      }
    } catch (err) {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = () => {
    onLogin({
      username: "Guest",
      isGuest: true,
    });

    navigate("/live-footage");
  };

  return (
    <AuthLayout>
      <div className="login-card">
        <img
          src={logo}
          alt="USCS Logo"
          className="login-card__logo"
        />

        <h1 className="login-card__title">User Login</h1>

        <div className="form-message-slot">
          <p
            className={`form-message ${error ? "error" : success ? "success" : ""}`}
          >
            {error || success || " "}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <input
            ref={usernameRef}
            className="login-card__input"
            type="text"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              setError("");
              setSuccess("");
            }}
            placeholder="Username"
          />

          <input
            className="login-card__input"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
              setSuccess("");
            }}
            placeholder="Password"
          />

          <button
            className="login-card__btn-login"
            type="submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <button className="login-page__guest-btn" onClick={handleGuest}>
          Continue Without Account →
        </button>

        <a
          className="login-card__create-link"
          onClick={() => navigate("/register")}
        >
          Create New Account
        </a>
      </div>
    </AuthLayout>
  );
}
