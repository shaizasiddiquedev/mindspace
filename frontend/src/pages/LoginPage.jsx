import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Leaf,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  SmilePlus,
  Sparkles,
  Timer,
  User,
} from "lucide-react";
import api from "../services/api";
import { useToast } from "../components/AppFeedback";

export default function LoginPage({ onAuthSuccess }) {
  const navigate = useNavigate();
  const notify = useToast();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? { name, email, password } : { email, password };
      const data = await api.post(endpoint, payload);
      localStorage.setItem("mindspace_token", data.token);
      localStorage.setItem("mindspace_user", JSON.stringify(data.user));
      onAuthSuccess?.(data.user);
      notify(
        isRegister ? "Welcome to Mind Space!" : `Welcome back, ${data.user?.name || "Student"}.`,
        "success"
      );
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Authentication failed. Please check your details.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoMode() {
    setError("");
    setLoading(true);
    try {
      const data = await api.post("/auth/demo", {});
      localStorage.setItem("mindspace_token", data.token);
      localStorage.setItem("mindspace_user", JSON.stringify(data.user));
      onAuthSuccess?.(data.user);
      notify("Entered Instant Demo workspace.", "info");
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Could not start demo session.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ms-auth-shell">
      <div className="ms-auth-card row g-0 ms-fade-in">
        {/* Left editorial showcase */}
        <div className="col-lg-5 ms-auth-aside">
          <div className="position-relative" style={{ zIndex: 1 }}>
            <div className="d-flex align-items-center gap-2 mb-4 pb-1">
              <span
                className="d-grid place-items-center rounded-3"
                style={{
                  width: 38,
                  height: 38,
                  background: "rgba(255,255,255,0.16)",
                  border: "1px solid rgba(255,255,255,0.2)",
                }}
              >
                <Leaf size={19} />
              </span>
              <span className="font-editorial fs-4 fw-semibold">Mind Space</span>
            </div>

            <span
              className="d-inline-flex align-items-center gap-1 rounded-pill px-3 py-1 mb-3"
              style={{
                background: "rgba(255,255,255,0.14)",
                border: "1px solid rgba(255,255,255,0.18)",
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              <Sparkles size={12} />
              Student Sanctuary
            </span>

            <h1 className="font-editorial display-6 fw-medium mb-3" style={{ lineHeight: 1.12 }}>
              A calmer rhythm for study days.
            </h1>
            <p className="small mb-4" style={{ color: "rgba(255,255,255,0.78)", lineHeight: 1.65 }}>
              Designed for students balancing classes, exams, and personal wellbeing — all in one quiet space.
            </p>

            <div className="mt-2">
              <div className="ms-auth-feature">
                <span className="ms-auth-feature-icon">
                  <SmilePlus size={16} />
                </span>
                <span>Visual daily mood tracking &amp; trend insights</span>
              </div>
              <div className="ms-auth-feature">
                <span className="ms-auth-feature-icon">
                  <BookOpen size={16} />
                </span>
                <span>Distraction-free private reflection journal</span>
              </div>
              <div className="ms-auth-feature">
                <span className="ms-auth-feature-icon">
                  <Timer size={16} />
                </span>
                <span>Pomodoro deep-work timer &amp; session logs</span>
              </div>
            </div>
          </div>

          <div
            className="position-relative pt-4 mt-4 d-flex align-items-center gap-2 small"
            style={{
              zIndex: 1,
              borderTop: "1px solid rgba(255,255,255,0.14)",
              color: "rgba(255,255,255,0.72)",
            }}
          >
            <ShieldCheck size={15} />
            <span>Your reflections stay private to your workspace</span>
          </div>
        </div>

        {/* Right form panel */}
        <div className="col-lg-7 p-4 p-sm-5 d-flex flex-column justify-content-center">
          <div className="mx-auto w-100" style={{ maxWidth: 390 }}>
            <div className="ms-segmented mb-4">
              <button
                type="button"
                className={!isRegister ? "active" : ""}
                onClick={() => {
                  setIsRegister(false);
                  setError("");
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={isRegister ? "active" : ""}
                onClick={() => {
                  setIsRegister(true);
                  setError("");
                }}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-editorial fs-2 fw-medium mb-1">
              {isRegister ? "Start your sanctuary" : "Welcome back"}
            </h2>
            <p className="text-muted small mb-4">
              {isRegister
                ? "Create your account to begin tracking moods and focus sessions."
                : "Sign in to continue your check-in streak and study sessions."}
            </p>

            {error && (
              <div
                className="d-flex align-items-center gap-2 rounded-3 p-3 mb-3 small"
                style={{
                  background: "#fef3f2",
                  color: "#b42318",
                  border: "1px solid rgba(180,35,24,0.18)",
                }}
              >
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="vstack gap-3">
              {isRegister && (
                <div>
                  <label className="ms-label" htmlFor="auth-name">Full name</label>
                  <div className="ms-input-wrap">
                    <span className="ms-input-icon"><User size={16} /></span>
                    <input
                      id="auth-name"
                      className="ms-input has-left-icon"
                      placeholder="e.g. Ayesha Khan"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="ms-label" htmlFor="auth-email">Email address</label>
                <div className="ms-input-wrap">
                  <span className="ms-input-icon"><Mail size={16} /></span>
                  <input
                    id="auth-email"
                    type="email"
                    className="ms-input has-left-icon"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="ms-label" htmlFor="auth-password">Password</label>
                <div className="ms-input-wrap">
                  <span className="ms-input-icon"><Lock size={16} /></span>
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    className="ms-input has-left-icon has-right-action"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="ms-input-action"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button className="ms-btn w-100 mt-1 py-2" type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 size={16} className="ms-spin" />
                    <span>Please wait...</span>
                  </>
                ) : (
                  <>
                    <span>{isRegister ? "Create Account" : "Sign In"}</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            <div className="d-flex align-items-center gap-3 my-4">
              <div className="flex-grow-1 ms-divider" />
              <span className="text-muted" style={{ fontSize: "0.75rem", fontWeight: 600 }}>
                OR
              </span>
              <div className="flex-grow-1 ms-divider" />
            </div>

            <button
              type="button"
              className="ms-btn-secondary w-100"
              onClick={handleDemoMode}
            >
              <Sparkles size={15} style={{ color: "var(--ms-primary)" }} />
              <span>Try Instant Demo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
