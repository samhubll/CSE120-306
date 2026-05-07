import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/Login.css";
import AuthLayout from "../layouts/AuthLayout";

export default function Register() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirm) {
      setError("Passwords do not match");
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
        setTimeout(() => navigate("/login"), 2000);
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
          src="/src/assets/USCS_Logo_Large.png"
          alt="USCS Logo"
          className="login-card__logo"
        />

        <h1 className="login-card__title">Create Account</h1>

        <form onSubmit={handleSubmit}>
          <div className="form-messages">
            {error && <p className="error-text">{error}</p>}
            {success && <p className="success-text">{success}</p>}
          </div>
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
            type="submit"
            disabled={loading || !username || !password || !confirm}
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
