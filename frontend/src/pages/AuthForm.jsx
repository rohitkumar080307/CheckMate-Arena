import { useState } from "react";
import { loginUser, registerUser } from "../services/authService";
import "./AuthForm.css";

function AuthForm({ mode, onAuthenticated, onSwitch }) {
  const isRegister = mode === "register";
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitForm = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const credentials = Object.fromEntries(formData.entries());

    try {
      const data = isRegister
        ? await registerUser(credentials)
        : await loginUser(credentials);

      localStorage.setItem("token", data.token);
      onAuthenticated();
    } catch (requestError) {
      setError(requestError.message || "Unable to authenticate.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="auth-eyebrow">CHECKMATE ARENA</p>
        <h1 id="auth-title">{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-description">
          {isRegister
            ? "Join the arena and start playing online."
            : "Sign in to play online and view your player stats."}
        </p>

        <form className="auth-form" onSubmit={submitForm}>
          {isRegister && (
            <label>
              Username
              <input
                name="username"
                type="text"
                autoComplete="username"
                minLength={3}
                maxLength={20}
                required
              />
            </label>
          )}

          <label>
            Email
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 8 : undefined}
              required
            />
          </label>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting}>
            {submitting
              ? "Please wait..."
              : isRegister
                ? "Create account"
                : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? "Already have an account?" : "New to the arena?"}{" "}
          <button type="button" onClick={onSwitch}>
            {isRegister ? "Sign in" : "Create account"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default AuthForm;
