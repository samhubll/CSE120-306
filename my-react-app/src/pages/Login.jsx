import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./styles/Login.css";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    // Sam & Christian: replace with real auth logic
    onLogin();
    navigate("/damage-monitor");
  };

  const handleGuest = () => {
    onLogin();
    navigate("/damage-monitor");
  };

  return (
    <div className="login-page">

        <div className="login-card">
            <img
            src="/src/assets/USCS_Logo_Large.png"
            alt="USCS Logo"
            className="login-card__logo"
            />

            <h1 className="login-card__title">Login</h1>
            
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
            
            <button className="login-card__btn-login" onClick={handleSubmit}>Login</button>
            

            <a className="login-card__create-link" href="#">
            Create New Account
            </a>
        </div>

        <button className="login-page__guest-btn" onClick={handleGuest}>
        Continue Without Account →
      </button>

    </div>
  );
}