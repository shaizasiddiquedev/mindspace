import { useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  BookOpen,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Plus,
  SmilePlus,
  Sparkles,
  Timer,
  Users,
  X,
} from "lucide-react";
import { ErrorBoundary, ToastProvider } from "./components/AppFeedback";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import MoodPage from "./pages/MoodPage";
import JournalPage from "./pages/JournalPage";
import FocusTimer from "./components/FocusTimer";
import CommunityWall from "./components/CommunityWall";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, title: "Overview" },
  { to: "/mood", label: "Mood", icon: SmilePlus, title: "Mood Check-In" },
  { to: "/journal", label: "Journal", icon: BookOpen, title: "Private Journal" },
  { to: "/focus", label: "Focus", icon: Timer, title: "Focus Studio" },
  { to: "/community", label: "Community", icon: Users, title: "Community Wall" },
];

const DAILY_TIPS = [
  "Short breaks every 25 minutes keep recall sharper than marathon cramming.",
  "Naming what feels heavy lowers mental noise before deep study begins.",
  "Progress counts even when a session feels imperfect. Show up gently.",
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "MS";
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("mindspace_token");
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function AppShell({ user, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const currentNav =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const tipIndex = new Date().getDate() % DAILY_TIPS.length;

  function handleSignOut() {
    onLogout();
    navigate("/login");
  }

  return (
    <div className="ms-app-shell">
      <div
        className={`ms-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`ms-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="d-flex align-items-start justify-content-between">
          <Link className="ms-brand" to="/dashboard" onClick={() => setSidebarOpen(false)}>
            <span className="ms-brand-mark">
              <Leaf size={19} strokeWidth={2.2} />
            </span>
            <span>
              <div className="ms-brand-title">Mind Space</div>
              <div className="ms-brand-sub">Wellbeing &amp; Focus</div>
            </span>
          </Link>
          <button
            type="button"
            className="ms-icon-btn d-lg-none mt-1"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <div className="ms-nav-section-label">Workspace</div>
        <nav className="ms-sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `ms-sidebar-link ${isActive ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ms-sidebar-tip">
          <div className="ms-sidebar-tip-label">
            <Sparkles size={12} />
            Daily Note
          </div>
          <p>{DAILY_TIPS[tipIndex]}</p>
        </div>

        <div className="ms-sidebar-user">
          <div className="ms-avatar">{getInitials(user?.name || "Student")}</div>
          <div className="ms-user-meta">
            <div className="ms-user-name">{user?.name || "Student"}</div>
            <div className="ms-user-email">{user?.email || "Active session"}</div>
          </div>
          <button
            type="button"
            className="ms-icon-btn danger"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="ms-main-wrap">
        <header className="ms-topbar">
          <div className="ms-topbar-left">
            <button
              type="button"
              className="ms-menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>
            <div>
              <div className="ms-topbar-title">{currentNav.title}</div>
              <div className="ms-topbar-date">{todayLabel}</div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            {location.pathname !== "/mood" && (
              <Link className="ms-btn ms-btn-sm ms-btn-pill" to="/mood">
                <Plus size={15} />
                <span>Check-in</span>
              </Link>
            )}
            {location.pathname === "/mood" && (
              <Link className="ms-btn-secondary ms-btn-sm ms-btn-pill" to="/focus">
                <Timer size={15} />
                <span>Focus Timer</span>
              </Link>
            )}
          </div>
        </header>

        <main className="flex-grow-1 ms-fade-in" key={location.pathname}>
          {children}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("mindspace_user") || "null");
    } catch {
      return null;
    }
  });

  function handleLogout() {
    localStorage.removeItem("mindspace_token");
    localStorage.removeItem("mindspace_user");
    setUser(null);
  }

  const withShell = (node) => (
    <ProtectedRoute>
      <AppShell user={user} onLogout={handleLogout}>
        {node}
      </AppShell>
    </ProtectedRoute>
  );

  return (
    <ErrorBoundary>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage onAuthSuccess={setUser} />} />
            <Route path="/dashboard" element={withShell(<DashboardPage user={user} />)} />
            <Route path="/mood" element={withShell(<MoodPage />)} />
            <Route path="/journal" element={withShell(<JournalPage />)} />
            <Route
              path="/focus"
              element={withShell(
                <div className="ms-page ms-page-narrow">
                  <FocusTimer />
                </div>
              )}
            />
            <Route
              path="/community"
              element={withShell(
                <div className="ms-page ms-page-narrow">
                  <CommunityWall user={user} />
                </div>
              )}
            />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
