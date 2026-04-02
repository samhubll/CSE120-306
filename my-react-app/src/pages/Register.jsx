import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/Login.css";

export default function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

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
        setTimeout(() => navigate("/login"), 2000);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (err) {
      setError("Could not connect to server");
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <img
          src="/src/assets/USCS_Logo_Large.png"
          alt="USCS Logo"
          className="login-card__logo"
        />

        <h1 className="login-card__title">Create Account</h1>

        <input
          className="login-card__input"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Username"
        />

        <input
          className="login-card__input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
        />

        <input
          className="login-card__input"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm Password"
        />

        <button
          className="login-card__btn-login"
          type="button"
          onClick={handleSubmit}
        >
          Create Account
        </button>

        {error && <p style={{ color: "red", fontSize: "14px" }}>{error}</p>}
        {success && <p style={{ color: "green", fontSize: "14px" }}>{success}</p>}

        <a
          className="login-card__create-link"
          onClick={() => navigate("/login")}
          style={{ cursor: "pointer" }}
        >
          Already have an account? Login
        </a>
      </div>
    </div>
  );
}