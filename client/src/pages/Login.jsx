import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

const Login = () => {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Skip the login page.
  if (user)
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />
    );

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password");
      return;
    }

    setSubmitting(true);

    try {
      const loggedIn = await login(form.email, form.password);
      navigate(loggedIn.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      {/* Left branding panel */}
      <section className="login-showcase">
        <div className="login-showcase-content">
          <div className="brand login-showcase-brand">
            <img
              src="/globalrise-logo.png"
              alt="GLOBALRISE HRM Logo"
              className="brand-logo"
            />
            <div>
              <strong>GLOBALRISE</strong>
              <small>HRM</small>
            </div>
          </div>

          <div className="login-showcase-message">
            <span className="showcase-label">
              PEOPLE. PERFORMANCE. PROGRESS.
            </span>

            <h1>
              Simplify your
              <br />
              workforce
              <br />
              <span>management.</span>
            </h1>

            <p>
              A smarter way to manage employee attendance, track workdays, and
              keep your team connected.
            </p>
          </div>

          {/* Decorative attendance illustration */}
          <div className="showcase-visual" aria-hidden="true">
            <div className="visual-top">
              <div>
                <span className="visual-caption">WORKSPACE OVERVIEW</span>
                <strong>Attendance at a glance</strong>
              </div>
              <span className="visual-dots">•••</span>
            </div>

            <div className="visual-calendar">
              <div className="calendar-heading">
                <span>MON</span>
                <span>TUE</span>
                <span>WED</span>
                <span>THU</span>
                <span>FRI</span>
              </div>

              <div className="calendar-days">
                <span>01</span>
                <span>02</span>
                <span className="day-active">03</span>
                <span>04</span>
                <span>05</span>
              </div>
            </div>

            <div className="visual-bottom">
              <div className="visual-icon">✓</div>
              <div>
                <strong>Stay on track</strong>
                <span>Every workday, in one place.</span>
              </div>
              <div className="visual-accent" />
            </div>
          </div>
        </div>

        <div className="showcase-footer">
          <span>SMARTER WORKFORCE MANAGEMENT</span>
          <span>GLOBALRISE HRM</span>
        </div>
      </section>

      {/* Right login panel */}
      <section className="login-form-section">
        <div className="login-card">
          <div className="login-mobile-brand">
            <img
              src="/globalrise-logo.png"
              alt="GLOBALRISE HRM Logo"
              className="brand-logo"
            />
            <div>
              <strong>GLOBALRISE</strong>
              <small>HRM</small>
            </div>
          </div>

          <div className="login-heading">
            <span className="login-eyebrow">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your details to access your workspace.</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit} noValidate>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@company.com"
                autoComplete="username"
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
            </label>

            <button
              type="submit"
              className="btn btn-primary btn-block login-submit"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign In"}
              {!submitting && <span className="login-button-arrow">→</span>}
            </button>
          </form>

          <div className="login-card-footer">
            <span className="footer-dot" />
            Secure access to your workspace
          </div>
        </div>

        <p className="login-copyright">
          © {new Date().getFullYear()} GLOBALRISE HRM. All rights reserved.
        </p>
      </section>
    </div>
  );
};

export default Login;
