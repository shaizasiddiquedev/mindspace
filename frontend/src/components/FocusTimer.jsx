import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from "lucide-react";
import api from "../services/api";
import { useToast } from "./AppFeedback";

const MODES = [
  { id: "focus", label: "Focus", minutes: 25, color: "#1f5f4e" },
  { id: "deep", label: "Deep Work", minutes: 50, color: "#12382e" },
  { id: "break", label: "Short Break", minutes: 5, color: "#9c6d1f" },
];

export default function FocusTimer() {
  const notify = useToast();
  const [modeId, setModeId] = useState("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState("Study Session");
  const [sessions, setSessions] = useState([]);

  const activeMode = MODES.find((m) => m.id === modeId) || MODES[0];
  const totalSeconds = activeMode.minutes * 60;

  async function loadSessions() {
    const data = await api.get("/focus").catch(() => []);
    setSessions(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      const data = await api.get("/focus").catch(() => []);
      if (active) setSessions(Array.isArray(data) ? data : []);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          notify(`${activeMode.label} timer finished! Log your session.`, "success");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, activeMode.label, notify]);

  function selectMode(mode) {
    setModeId(mode.id);
    setRunning(false);
    setSecondsLeft(mode.minutes * 60);
    if (mode.id === "break") setLabel("Short Break");
    else if (label === "Short Break") setLabel("Study Session");
  }

  async function logSession(minutes = activeMode.minutes) {
    try {
      await api.post("/focus", {
        minutes,
        label: label.trim() || `${activeMode.label} Session`,
      });
      notify(`Logged ${minutes}m session.`, "success");
      await loadSessions();
    } catch (err) {
      notify(err.message || "Could not log session.", "error");
    }
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;

  const radius = 108;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const totalMinutesLogged = sessions.reduce((s, x) => s + Number(x.minutes || 0), 0);

  return (
    <div>
      <div className="ms-page-header">
        <div>
          <span className="ms-pill">
            <Timer size={12} />
            Focus Studio
          </span>
          <h1 className="ms-page-heading">Protect your deep work</h1>
          <p className="ms-page-sub">
            Choose a calm interval, stay with one task, and log your completed minutes.
          </p>
        </div>

        <div className="ms-card px-3 py-2 text-center">
          <div className="text-muted" style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
            Logged Total
          </div>
          <div className="fw-bold tabular-nums" style={{ fontSize: "1.15rem", color: "var(--ms-primary)" }}>
            {totalMinutesLogged} min
          </div>
        </div>
      </div>

      {/* Main Timer Studio Card */}
      <div className="ms-card p-4 p-md-5 text-center mb-4">
        <div className="ms-timer-mode-bar mb-3">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`ms-timer-mode-btn ${modeId === m.id ? "active" : ""}`}
              onClick={() => selectMode(m)}
            >
              {m.id === "break" ? (
                <span className="d-inline-flex align-items-center gap-1">
                  <Coffee size={13} />
                  {m.label} ({m.minutes}m)
                </span>
              ) : (
                `${m.label} (${m.minutes}m)`
              )}
            </button>
          ))}
        </div>

        {/* Circular Progress Ring */}
        <div className="ms-timer-ring-wrap">
          <svg className="ms-timer-ring-svg" viewBox="0 0 248 248">
            <circle
              cx="124"
              cy="124"
              r={radius}
              fill="none"
              stroke="rgba(22,32,28,0.08)"
              strokeWidth="12"
            />
            <circle
              cx="124"
              cy="124"
              r={radius}
              fill="none"
              stroke={activeMode.color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: "stroke-dashoffset 0.55s ease, stroke 0.25s ease" }}
            />
          </svg>

          <div className="ms-timer-ring-center">
            <div className="ms-timer-digits">
              {mins}:{secs}
            </div>
            <div className="ms-timer-status">
              {running ? (
                <>
                  <span className="ms-pulse-dot" style={{ background: activeMode.color }} />
                  In session
                </>
              ) : secondsLeft === 0 ? (
                "Complete"
              ) : (
                "Ready"
              )}
            </div>
          </div>
        </div>

        {/* Session Label */}
        <div className="mx-auto mb-4" style={{ maxWidth: 320 }}>
          <input
            className="ms-input text-center"
            placeholder="What are you focusing on?"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>

        {/* Controls */}
        <div className="d-flex flex-wrap justify-content-center align-items-center gap-2">
          <button
            type="button"
            className="ms-btn px-4 py-2"
            style={{ background: activeMode.color, borderColor: activeMode.color }}
            onClick={() => setRunning((r) => !r)}
          >
            {running ? <Pause size={17} /> : <Play size={17} />}
            <span>{running ? "Pause" : secondsLeft === 0 ? "Start Again" : "Start Timer"}</span>
          </button>

          <button
            type="button"
            className="ms-btn-secondary py-2"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(totalSeconds);
            }}
          >
            <RotateCcw size={16} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            className="ms-btn-secondary py-2"
            onClick={() => logSession(activeMode.minutes)}
          >
            <CheckCircle2 size={16} style={{ color: "var(--ms-primary)" }} />
            <span>Log {activeMode.minutes}m</span>
          </button>
        </div>
      </div>

      {/* Recent Sessions */}
      <div className="ms-card p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="font-editorial fs-4 fw-medium mb-0 d-flex align-items-center gap-2">
            <Clock size={18} style={{ color: "var(--ms-primary)" }} />
            Recent Sessions
          </h5>
          <span className="ms-pill">{sessions.length} logged</span>
        </div>

        {sessions.length === 0 ? (
          <div className="ms-empty py-4">
            <div className="ms-empty-icon">
              <Timer size={22} />
            </div>
            <div className="fw-semibold text-dark mb-1">No sessions logged yet</div>
            <p className="small mb-0">
              Complete an interval or click &ldquo;Log {activeMode.minutes}m&rdquo; to track your study streaks.
            </p>
          </div>
        ) : (
          <div className="vstack gap-2">
            {sessions.slice(0, 6).map((s) => (
              <div
                key={s.id}
                className="ms-card-subtle p-3 d-flex justify-content-between align-items-center gap-3"
              >
                <div className="d-flex align-items-center gap-3">
                  <span
                    className="ms-stat-icon"
                    style={{ background: "var(--ms-primary-soft)", color: "var(--ms-primary)", width: 36, height: 36 }}
                  >
                    <CheckCircle2 size={16} />
                  </span>
                  <div>
                    <div className="fw-semibold small text-dark">{s.label}</div>
                    <div className="text-muted" style={{ fontSize: "0.76rem" }}>
                      {new Date(s.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
                <span className="ms-pill tabular-nums">{s.minutes} min</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
