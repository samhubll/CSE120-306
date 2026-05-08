import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/Login.css";
import AuthLayout from "../layouts/AuthLayout";
import logo from "../assets/USCS_Logo_Large.png";

export default function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const usernameRef = useRef(null);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  // ✅ PUT IT RIGHT HERE (BEFORE handleSubmit or return)
  const isFormValid =
    username.trim().length > 0 &&
    password.length >= 6 &&
    confirm.length > 0 &&
    password === confirm;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // ✅ PUT THIS BLOCK RIGHT HERE
    if (!username.trim() || !password || !confirm) {
      setError("All fields are required");
      return;
    }

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSuccess("Account created! Redirecting to login...");

        setTimeout(() => {
          setSuccess("");
          navigate("/login");
        }, 2000);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (err) {
      setError("Could not connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="login-card">
        <img
          src={logo}
          alt="USCS Logo"
          className="login-card__logo"
        />

        <h1 className="login-card__title">Create Account</h1>

        <form onSubmit={handleSubmit}>
          <div className="form-message-slot">
            <p
              className={`form-message ${error ? "error" : success ? "success" : ""}`}
            >
              {error || success || " "}
            </p>
          </div>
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

          <input
            className="login-card__input"
            type="password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              setError("");
              setSuccess("");
            }}
            placeholder="Confirm Password"
          />

          <button
            className="login-card__btn-login"
            type="submit"
            disabled={loading}
            aria-label="Create account"
          >
            {loading ? "Creating..." : "Create Account"}
          </button>
        </form>

        <button
          type="button"
          className="login-card__create-link"
          onClick={() => navigate("/login")}
        >
          Already have an account? Login
        </button>
      </div>
    </AuthLayout>
  );
}
