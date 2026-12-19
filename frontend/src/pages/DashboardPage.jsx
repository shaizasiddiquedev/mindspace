import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Heart,
  PenLine,
  Plus,
  SmilePlus,
  Sparkles,
  Timer,
  TrendingUp,
  Users,
} from "lucide-react";
import api from "../services/api";

const MOOD_EMOJI = { 1: "😔", 2: "😕", 3: "😐", 4: "🙂", 5: "😊" };
const MOOD_LABEL = { 1: "Very Low", 2: "Low", 3: "Okay", 4: "Good", 5: "Great" };

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function MoodTrendChart({ logs }) {
  const ordered = logs.slice(0, 7).reverse();
  if (!ordered.length) {
    return (
      <div className="ms-empty py-5">
        <div className="ms-empty-icon">
          <TrendingUp size={22} />
        </div>
        <div className="fw-semibold text-dark mb-1">No mood trend yet</div>
        <p className="small mb-3">
          Log your first check-in to unlock your personal wellbeing curve.
        </p>
        <Link to="/mood" className="ms-btn ms-btn-sm">
          <Plus size={14} />
          Log Mood
        </Link>
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padLeft = 36;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const points = ordered.map((item, idx) => {
    const score = Math.min(5, Math.max(1, Number(item.moodScore || 3)));
    const x = ordered.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (ordered.length - 1)) * plotW;
    const y = padTop + plotH - ((score - 1) / 4) * plotH;
    const timeLabel = item.createdAt
      ? new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : `#${idx + 1}`;
    return { x, y, score, note: item.note, timeLabel };
  });

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + plotH} L ${points[0].x} ${padTop + plotH} Z`
      : "";

  return (
    <div className="w-100">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-100" style={{ display: "block" }}>
        <defs>
          <linearGradient id="msMoodArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f5f4e" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1f5f4e" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y labels */}
        {[1, 2, 3, 4, 5].map((tick) => {
          const y = padTop + plotH - ((tick - 1) / 4) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="rgba(22,32,28,0.08)"
                strokeDasharray={tick === 1 ? "" : "4 4"}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#8b9791"
                fontWeight="600"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill="url(#msMoodArea)" />}

        {/* Smooth connecting line */}
        {points.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#1f5f4e"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Data points & X labels */}
        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="9" fill="#1f5f4e" fillOpacity="0.12" />
            <circle
              cx={p.x}
              cy={p.y}
              r="5"
              fill="#1f5f4e"
              stroke="#fff"
              strokeWidth="2.5"
            >
              <title>{`${MOOD_LABEL[p.score]} (${p.score}/5)${p.note ? ` — ${p.note}` : ""}`}</title>
            </circle>
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10.5"
              fill="#8b9791"
              fontWeight="500"
            >
              {p.timeLabel}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function DashboardPage({ user }) {
  const [moodData, setMoodData] = useState({ averageMood: null, count: 0, logs: [] });
  const [journals, setJournals] = useState([]);
  const [focusSessions, setFocusSessions] = useState([]);
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    async function load() {
      const [moods, jList, fList, pList] = await Promise.all([
        api.get("/moods").catch(() => ({ averageMood: null, count: 0, logs: [] })),
        api.get("/journals").catch(() => []),
        api.get("/focus").catch(() => []),
        api.get("/community").catch(() => []),
      ]);
      setMoodData({
        averageMood: moods.averageMood,
        count: moods.count || 0,
        logs: Array.isArray(moods.logs) ? moods.logs : [],
      });
      setJournals(Array.isArray(jList) ? jList : []);
      setFocusSessions(Array.isArray(fList) ? fList : []);
      setPosts(Array.isArray(pList) ? pList : []);
    }
    load();
  }, []);

  const firstName = (user?.name || "Student").split(/\s+/)[0];
  const focusMinutes = focusSessions.reduce((s, f) => s + Number(f.minutes || 0), 0);
  const latestMood = moodData.logs[0];
  const latestJournal = journals[0];
  const latestFocus = focusSessions[0];
  const latestPost = posts[0];

  const stats = [
    {
      label: "Average Mood",
      value: moodData.averageMood ? `${moodData.averageMood}/5` : "—",
      sub: `${moodData.count} check-in${moodData.count === 1 ? "" : "s"} logged`,
      to: "/mood",
      linkText: "Check in",
      icon: SmilePlus,
      iconBg: "#e6f0ec",
      iconColor: "#1f5f4e",
    },
    {
      label: "Focus Time",
      value: `${focusMinutes}m`,
      sub: `${focusSessions.length} deep session${focusSessions.length === 1 ? "" : "s"}`,
      to: "/focus",
      linkText: "Open timer",
      icon: Timer,
      iconBg: "#f6f2e8",
      iconColor: "#9c6d1f",
    },
    {
      label: "Journal Notes",
      value: journals.length,
      sub: "Private reflections",
      to: "/journal",
      linkText: "Write note",
      icon: BookOpen,
      iconBg: "#eef2ff",
      iconColor: "#3b4fa3",
    },
    {
      label: "Community",
      value: posts.length,
      sub: "Shared peer wins",
      to: "/community",
      linkText: "View wall",
      icon: Users,
      iconBg: "#fff1f2",
      iconColor: "#b83b5e",
    },
  ];

  return (
    <div className="ms-page">
      {/* Hero greeting banner */}
      <section className="ms-hero-banner mb-4">
        <div
          className="position-relative d-flex flex-wrap justify-content-between align-items-center gap-3"
          style={{ zIndex: 1 }}
        >
          <div>
            <div
              className="d-inline-flex align-items-center gap-1 rounded-pill px-3 py-1 mb-2"
              style={{
                background: "rgba(255,255,255,0.14)",
                fontSize: "0.72rem",
                fontWeight: 600,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
              }}
            >
              <Sparkles size={12} />
              {latestMood
                ? `Latest mood: ${MOOD_EMOJI[latestMood.moodScore] || "🙂"} ${MOOD_LABEL[latestMood.moodScore] || "Okay"}`
                : "Your Daily Sanctuary"}
            </div>
            <h1 className="font-editorial fw-medium mb-1" style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
              {getGreeting()}, {firstName}.
            </h1>
            <p className="mb-0 small" style={{ color: "rgba(255,255,255,0.8)", maxWidth: 500 }}>
              Take a quiet pause to check in with yourself, protect your focus window, and celebrate small wins.
            </p>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <Link
              to="/mood"
              className="btn rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2"
              style={{ background: "#fff", color: "#17493c", fontSize: "0.86rem", border: "none" }}
            >
              <Plus size={15} />
              Mood Check-in
            </Link>
            <Link
              to="/focus"
              className="btn rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2"
              style={{
                background: "rgba(255,255,255,0.14)",
                color: "#fff",
                fontSize: "0.86rem",
                border: "1px solid rgba(255,255,255,0.26)",
              }}
            >
              <Timer size={15} />
              Start Focus
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        {stats.map(({ label, value, sub, to, linkText, icon: Icon, iconBg, iconColor }) => (
          <div className="col-6 col-xl-3" key={label}>
            <div className="ms-card ms-card-interactive p-3 p-md-4 h-100 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                <span className="small fw-semibold text-muted">{label}</span>
                <span className="ms-stat-icon" style={{ background: iconBg, color: iconColor }}>
                  <Icon size={18} />
                </span>
              </div>
              <div>
                <div className="ms-stat-value mb-1">{value}</div>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-1">
                  <span className="small text-muted">{sub}</span>
                  <Link className="ms-stat-link" to={to}>
                    {linkText}
                    <ArrowUpRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="ms-card p-4 h-100">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <div>
                <h5 className="font-editorial fs-4 fw-medium mb-0">Recent Mood Trend</h5>
                <div className="small text-muted">Last 7 emotional check-ins on a 1–5 scale</div>
              </div>
              <span className="ms-pill">
                <TrendingUp size={12} />
                Live Curve
              </span>
            </div>
            <MoodTrendChart logs={moodData.logs} />
          </div>
        </div>

        <div className="col-lg-4">
          <div className="ms-card p-4 h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="font-editorial fs-4 fw-medium mb-0">Recent Activity</h5>
            </div>

            <div className="vstack gap-2 flex-grow-1">
              <Link
                to="/journal"
                className="ms-card-subtle p-3 text-decoration-none d-flex align-items-start gap-3"
              >
                <span className="ms-stat-icon" style={{ background: "#eef2ff", color: "#3b4fa3", width: 36, height: 36 }}>
                  <PenLine size={16} />
                </span>
                <div className="min-w-0">
                  <div className="small fw-semibold text-dark text-truncate">
                    {latestJournal ? latestJournal.title : "Write your first journal note"}
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                    {latestJournal
                      ? latestJournal.body.slice(0, 56) + (latestJournal.body.length > 56 ? "…" : "")
                      : "Capture thoughts & study reflections"}
                  </div>
                </div>
              </Link>

              <Link
                to="/focus"
                className="ms-card-subtle p-3 text-decoration-none d-flex align-items-start gap-3"
              >
                <span className="ms-stat-icon" style={{ background: "#f6f2e8", color: "#9c6d1f", width: 36, height: 36 }}>
                  <Clock size={16} />
                </span>
                <div className="min-w-0">
                  <div className="small fw-semibold text-dark">
                    {latestFocus ? `${latestFocus.minutes} min · ${latestFocus.label}` : "No focus session logged yet"}
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                    {latestFocus
                      ? new Date(latestFocus.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                      : "Start a 25-minute Pomodoro timer"}
                  </div>
                </div>
              </Link>

              <Link
                to="/community"
                className="ms-card-subtle p-3 text-decoration-none d-flex align-items-start gap-3"
              >
                <span className="ms-stat-icon" style={{ background: "#fff1f2", color: "#b83b5e", width: 36, height: 36 }}>
                  <Heart size={16} />
                </span>
                <div className="min-w-0">
                  <div className="small fw-semibold text-dark text-truncate">
                    {latestPost ? `${latestPost.author}` : "Community Wall"}
                  </div>
                  <div className="text-muted" style={{ fontSize: "0.78rem" }}>
                    {latestPost
                      ? latestPost.text.slice(0, 56) + (latestPost.text.length > 56 ? "…" : "")
                      : "Share a small win with peers"}
                  </div>
                </div>
              </Link>
            </div>

            <div className="ms-divider mt-3 pt-3 d-flex justify-content-between align-items-center">
              <span className="small text-muted">Need a quick reset?</span>
              <Link to="/focus" className="ms-stat-link">
                Begin 25m sprint
                <ArrowUpRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
