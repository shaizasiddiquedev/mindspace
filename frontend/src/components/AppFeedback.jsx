import { Component, createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from "lucide-react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, variant = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="ms-toast-stack" aria-live="polite">
        {toasts.map((t) => {
          const Icon =
            t.variant === "error"
              ? AlertCircle
              : t.variant === "info"
                ? Info
                : CheckCircle2;
          const iconColor =
            t.variant === "error"
              ? "#fca5a5"
              : t.variant === "info"
                ? "#93c5fd"
                : "#6ee7b7";
          return (
            <div key={t.id} className={`ms-toast ${t.variant}`}>
              <Icon size={17} style={{ color: iconColor, flexShrink: 0 }} />
              <span className="flex-grow-1">{t.message}</span>
              <button
                type="button"
                className="btn btn-sm p-0 text-white opacity-75 border-0 bg-transparent d-grid place-items-center"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext) || (() => {});
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Unexpected rendering error" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="ms-auth-shell">
          <div className="ms-card p-4 p-md-5 text-center" style={{ maxWidth: 460 }}>
            <div
              className="ms-empty-icon mb-3"
              style={{ background: "#fef3f2", color: "#b42318", borderColor: "rgba(180,35,24,0.16)" }}
            >
              <AlertCircle size={22} />
            </div>
            <span className="ms-pill mb-2">Recovery Mode</span>
            <h3 className="font-editorial mt-2 mb-2">Something interrupted this view</h3>
            <p className="text-muted small mb-4">{this.state.message}</p>
            <button
              type="button"
              className="ms-btn"
              onClick={() => window.location.assign("/dashboard")}
            >
              <RotateCcw size={16} />
              Reload Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
