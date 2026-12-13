import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon.jsx";
import { apiFetch } from "../services/apiService.js";

function AuthPage({ mode, onAuthenticated }) {
  // Props are inputs from App: mode chooses login or registration, and the callback sends the returned token back to App.
  const isLogin = mode === "login";
  const [username, setUsername] = useState(isLogin ? "demo" : "");
  const [password, setPassword] = useState(isLogin ? "secret123" : "");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    // A form submit changes state, sends credentials to the API, and then hands the token to App.
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const response = await apiFetch(
        isLogin ? "/auth/login" : "/auth/register",
        "",
        {
          method: "POST",
          body: JSON.stringify({ username: username.trim(), password }),
        },
      );
      localStorage.setItem("financeToken", response.token);
      onAuthenticated(response.token);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Unable to authenticate. Check the server and try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-story">
        <Link
          className="brand brand-light"
          to="/login"
          aria-label="Ledgerly home"
        >
          <span className="brand-symbol">
            <Icon name="wallet" size={21} />
          </span>
          <span className="brand-name">
            ledgerly<span>.</span>
          </span>
        </Link>
        <div className="auth-story-content">
          <span className="eyebrow eyebrow-light">
            PERSONAL FINANCE, MADE CLEAR
          </span>
          <h1>
            Make every
            <br />
            dollar <em>work harder.</em>
          </h1>
          <p>
            Know what’s coming in, what’s going out, and how your spending adds
            up — all in one clear view.
          </p>
          <div className="auth-proof-row">
            <span className="proof-icon">
              <Icon name="shield" size={18} />
            </span>
            <span>
              <strong>Your numbers, organized.</strong>
              <small>A more confident way to manage your money.</small>
            </span>
          </div>
        </div>
        <div className="auth-story-foot">
          <span>YOUR MONEY, IN FOCUS</span>
          <span>© {new Date().getFullYear()} Ledgerly</span>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-topline">
          <span>{isLogin ? "Welcome back" : "Get started"}</span>
          <span className="secure-label">
            <Icon name="shield" size={14} /> Secure workspace
          </span>
        </div>
        <section className="auth-card">
          <span className="eyebrow">
            {isLogin ? "YOUR WORKSPACE AWAITS" : "SET UP YOUR WORKSPACE"}
          </span>
          <h2>{isLogin ? "Sign in to Ledgerly" : "Create your account"}</h2>
          <p className="auth-subtitle">
            {isLogin
              ? "Pick up where you left off with your personal finances."
              : "Start bringing your finances into focus."}
          </p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              Username
              <input
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Choose a username"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={isLogin ? undefined : 8}
                placeholder="Enter your password"
                required
              />
            </label>
            {error && (
              <div className="inline-alert" role="alert">
                {error}
              </div>
            )}
            <button
              className="button button-primary auth-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Please wait…"
                : isLogin
                  ? "Sign in"
                  : "Create account"}
              <Icon name="arrowRight" size={17} />
            </button>
          </form>
          {isLogin && (
            <div className="demo-hint">
              <strong>Demo access</strong>
              <span>
                demo <i>·</i> secret123
              </span>
              <small>
                Demo access requires the local database to be seeded.
              </small>
            </div>
          )}
          <p className="auth-switch">
            {isLogin ? "New to Ledgerly?" : "Already have an account?"}{" "}
            <Link to={isLogin ? "/register" : "/login"}>
              {isLogin ? "Create an account" : "Sign in instead"}
            </Link>
          </p>
        </section>
        <div className="auth-bottom-note">
          By continuing, you agree to use this workspace responsibly and keep
          your account credentials private.
        </div>
      </main>
    </div>
  );
}

export default AuthPage;
