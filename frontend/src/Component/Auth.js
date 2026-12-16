import React, { useEffect, useState } from "react";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaTimes,
} from "react-icons/fa";
import "../styles/Auth.css";

const API_URL = process.env.REACT_APP_API_URL;
const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;

// small helper: POST json and throw a readable error
async function post(path, body) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong");
  return data;
}

function Auth({ onClose, onSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // close with Escape + stop the page behind from scrolling
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const switchMode = (login) => {
    setIsLogin(login);
    setError("");
  };

  // save the session (used by both normal and Google login)
  const finishLogin = (data) => {
    localStorage.setItem("user", JSON.stringify(data.user));
    localStorage.setItem("token", data.token);
    onSuccess && onSuccess(data.user);
  };

  const showError = (err) => {
    setError(
      err.message === "Failed to fetch"
        ? "Can't reach the server. Please try again."
        : err.message
    );
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // new account: register first, then log in automatically
      if (!isLogin) await post("/register", { name, email, password });

      finishLogin(await post("/login", { email, password }));
    } catch (err) {
      showError(err);
    }
  };

  const handleGoogle = async ({ credential }) => {
    setError("");
    setLoading(true);

    try {
      finishLogin(await post("/google", { credential }));
    } catch (err) {
      showError(err);
    }
  };

  return (
    <div className="au-overlay" onClick={onClose}>
      <div
        className="au-modal"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="au-close" onClick={onClose} aria-label="Close">
          <FaTimes />
        </button>

        <div className="au-logo">
          Tasty<span>Bite</span>
        </div>

        {/* Login / Register tabs */}
        <div className={`au-tabs ${isLogin ? "" : "register"}`}>
          <span className="au-pill" />
          <button
            type="button"
            className={isLogin ? "active" : ""}
            onClick={() => switchMode(true)}
          >
            Login
          </button>
          <button
            type="button"
            className={!isLogin ? "active" : ""}
            onClick={() => switchMode(false)}
          >
            Register
          </button>
        </div>

        <h2>{isLogin ? "Welcome back 👋" : "Create your account"}</h2>
        <p className="au-sub">
          {isLogin
            ? "Login to leave reviews and manage your account."
            : "It only takes a few seconds."}
        </p>

        <form className="au-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <label className="au-field">
              <FaUser className="au-ico" />
              <input
                type="text"
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                required
                autoFocus
              />
            </label>
          )}

          <label className="au-field">
            <FaEnvelope className="au-ico" />
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
              autoFocus={isLogin}
            />
          </label>

          <label className="au-field">
            <FaLock className="au-ico" />
            <input
              type={showPass ? "text" : "password"}
              placeholder={isLogin ? "Password" : "Password (min 6 characters)"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isLogin ? "current-password" : "new-password"}
              minLength={isLogin ? undefined : 6}
              required
            />
            <button
              type="button"
              className="au-eye"
              onClick={() => setShowPass(!showPass)}
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              {showPass ? <FaEyeSlash /> : <FaEye />}
            </button>
          </label>

          {error && <div className="au-error">{error}</div>}

          <button type="submit" className="au-submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : isLogin
              ? "Login"
              : "Create account"}
          </button>
        </form>

        {/* Continue with Google */}
<div className="au-divider">or</div>
<div className="au-google">
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <GoogleLogin
      text="continue_with"
      shape="pill"
      size="large"
      width="300"
      logo_alignment="center"
      locale="en"
      onSuccess={handleGoogle}
      onError={() => setError("Google sign-in failed")}
    />
  </GoogleOAuthProvider>
</div>

        <p className="au-switch">
          {isLogin ? "New here?" : "Already have an account?"}{" "}
          <button type="button" onClick={() => switchMode(!isLogin)}>
            {isLogin ? "Create an account" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
}

export default Auth;