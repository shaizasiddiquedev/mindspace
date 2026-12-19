import { useEffect, useState } from "react";
import {
  BookOpen,
  Calendar,
  Feather,
  Loader2,
  PenLine,
  Search,
  Trash2,
  X,
} from "lucide-react";
import api from "../services/api";
import { useToast } from "../components/AppFeedback";

export default function JournalPage() {
  const notify = useToast();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState([]);
  const [saving, setSaving] = useState(false);

  async function loadEntries() {
    const data = await api.get("/journals").catch(() => []);
    setEntries(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      const data = await api.get("/journals").catch(() => []);
      if (active) setEntries(Array.isArray(data) ? data : []);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await api.post("/journals", { title: title.trim(), body: body.trim() });
      setTitle("");
      setBody("");
      notify("Journal entry saved.", "success");
      await loadEntries();
    } catch (err) {
      notify(err.message || "Could not save entry.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    try {
      await api.delete(`/journals/${id}`);
      notify("Entry removed.", "info");
      await loadEntries();
    } catch (err) {
      notify(err.message || "Could not delete entry.", "error");
    }
  }

  const filtered = entries.filter(
    (e) =>
      e.title.toLowerCase().includes(query.toLowerCase()) ||
      e.body.toLowerCase().includes(query.toLowerCase())
  );

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  const readMins = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="ms-page ms-page-narrow">
      <div className="ms-page-header">
        <div>
          <span className="ms-pill ms-pill-sand">
            <BookOpen size={12} />
            Private Journal
          </span>
          <h1 className="ms-page-heading">Clear your mind on paper</h1>
          <p className="ms-page-sub">
            A calm space for reflections, exam prep notes, and everyday gratitude.
          </p>
        </div>

        <div className="ms-input-wrap" style={{ width: "100%", maxWidth: 270 }}>
          <span className="ms-input-icon">
            <Search size={15} />
          </span>
          <input
            className="ms-input has-left-icon has-right-action"
            style={{ borderRadius: 999, background: "#fff" }}
            placeholder="Search entries..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              type="button"
              className="ms-input-action"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Composer */}
      <form onSubmit={handleAdd} className="ms-card p-4 p-md-5 mb-4">
        <div className="d-flex align-items-center gap-2 mb-3 text-muted small fw-semibold">
          <Feather size={15} style={{ color: "var(--ms-primary)" }} />
          <span>New Entry</span>
        </div>

        <input
          className="w-100 border-0 bg-transparent font-editorial fs-3 fw-medium mb-2 p-0"
          style={{ outline: "none", color: "var(--ms-ink)" }}
          placeholder="Give this reflection a title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="ms-divider my-2" />

        <textarea
          className="w-100 border-0 bg-transparent p-0 pt-2"
          style={{
            outline: "none",
            resize: "vertical",
            lineHeight: 1.7,
            fontSize: "0.96rem",
            color: "var(--ms-ink-soft)",
          }}
          rows={5}
          placeholder="Write freely — what stood out today, what feels heavy, or what you're grateful for?"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />

        <div className="ms-divider mt-3 pt-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex align-items-center gap-3 small text-muted tabular-nums">
            <span>{words} word{words === 1 ? "" : "s"}</span>
            {words > 0 && <span>· ~{readMins} min read</span>}
          </div>

          <button className="ms-btn px-4" type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={15} className="ms-spin" />
                Saving...
              </>
            ) : (
              <>
                <PenLine size={15} />
                Save Entry
              </>
            )}
          </button>
        </div>
      </form>

      {/* Entries header */}
      <div className="d-flex justify-content-between align-items-center mb-3 px-1">
        <span className="small fw-semibold text-muted text-uppercase" style={{ letterSpacing: "0.06em" }}>
          Saved Entries
        </span>
        <span className="ms-pill">{filtered.length} shown</span>
      </div>

      {/* Entries List */}
      {filtered.length === 0 ? (
        <div className="ms-card ms-empty">
          <div className="ms-empty-icon">
            <BookOpen size={22} />
          </div>
          <div className="fw-semibold text-dark mb-1">
            {query ? "No matching entries found" : "Your journal is empty"}
          </div>
          <p className="small mb-0">
            {query
              ? "Try a different keyword or clear your search filter."
              : "Start writing above — your first saved reflection will appear here."}
          </p>
        </div>
      ) : (
        <div className="vstack gap-3">
          {filtered.map((entry) => {
            const entryWords = entry.body?.trim() ? entry.body.trim().split(/\s+/).length : 0;
            return (
              <article key={entry.id} className="ms-card ms-card-interactive p-4">
                <div className="d-flex justify-content-between align-items-start gap-3 mb-2">
                  <div>
                    <h4 className="font-editorial fs-4 fw-medium mb-1">{entry.title}</h4>
                    <div className="d-flex flex-wrap align-items-center gap-3 text-muted" style={{ fontSize: "0.78rem" }}>
                      {entry.createdAt && (
                        <span className="d-inline-flex align-items-center gap-1">
                          <Calendar size={12} />
                          {new Date(entry.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                          {" · "}
                          {new Date(entry.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      )}
                      <span>{entryWords} words</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ms-icon-btn danger"
                    onClick={() => handleDelete(entry.id)}
                    title="Delete entry"
                    aria-label={`Delete ${entry.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <p className="mb-0" style={{ color: "var(--ms-ink-soft)", lineHeight: 1.68, whiteSpace: "pre-line" }}>
                  {entry.body}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
