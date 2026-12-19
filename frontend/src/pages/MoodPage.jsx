import { useEffect, useState } from "react";
import { Check, Clock, History, Loader2, SmilePlus, Sparkles } from "lucide-react";
import api from "../services/api";
import { useToast } from "../components/AppFeedback";

const MOODS = [
  { score: 1, emoji: "😔", label: "Very Low", color: "#b42318", soft: "#fef3f2", glow: "rgba(180,35,24,0.22)" },
  { score: 2, emoji: "😕", label: "Low", color: "#b54708", soft: "#fffaeb", glow: "rgba(181,71,8,0.22)" },
  { score: 3, emoji: "😐", label: "Okay", color: "#475467", soft: "#f2f4f7", glow: "rgba(71,84,103,0.18)" },
  { score: 4, emoji: "🙂", label: "Good", color: "#1f5f4e", soft: "#e6f0ec", glow: "rgba(31,95,78,0.24)" },
  { score: 5, emoji: "😊", label: "Great", color: "#027a48", soft: "#ecfdf3", glow: "rgba(2,122,72,0.24)" },
];

const QUICK_TAGS = ["Focused", "Calm", "Grateful", "Tired", "Stressed", "Energized"];

export default function MoodPage() {
  const notify = useToast();
  const [moodScore, setMoodScore] = useState(4);
  const [note, setNote] = useState("");
  const [logs, setLogs] = useState([]);
  const [averageMood, setAverageMood] = useState(null);
  const [saving, setSaving] = useState(false);

  async function loadMoods() {
    const data = await api.get("/moods").catch(() => ({ averageMood: null, logs: [] }));
    setLogs(Array.isArray(data.logs) ? data.logs : []);
    setAverageMood(data.averageMood ?? null);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      const data = await api.get("/moods").catch(() => ({ averageMood: null, logs: [] }));
      if (!active) return;
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setAverageMood(data.averageMood ?? null);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  function appendTag(tag) {
    setNote((prev) => {
      if (prev.toLowerCase().includes(tag.toLowerCase())) return prev;
      return prev.trim() ? `${prev.trim()} • ${tag}` : tag;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/moods", { moodScore: Number(moodScore), note: note.trim() });
      setNote("");
      notify("Mood check-in saved.", "success");
      await loadMoods();
    } catch (err) {
      notify(err.message || "Could not save mood check-in.", "error");
    } finally {
      setSaving(false);
    }
  }

  const selectedMood = MOODS.find((m) => m.score === Number(moodScore)) || MOODS[3];

  return (
    <div className="ms-page ms-page-narrow">
      <div className="ms-page-header">
        <div>
          <span className="ms-pill">
            <SmilePlus size={12} />
            Emotional Check-In
          </span>
          <h1 className="ms-page-heading">How are you feeling right now?</h1>
          <p className="ms-page-sub">
            Notice your state without judgment — small check-ins build emotional clarity over time.
          </p>
        </div>

        <div className="d-flex gap-2">
          <div className="ms-card px-3 py-2 text-center">
            <div className="text-muted" style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
              Average
            </div>
            <div className="fw-bold tabular-nums" style={{ fontSize: "1.15rem", color: "var(--ms-primary)" }}>
              {averageMood ? `${averageMood}/5` : "—"}
            </div>
          </div>
          <div className="ms-card px-3 py-2 text-center">
            <div className="text-muted" style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}>
              Total Logs
            </div>
            <div className="fw-bold tabular-nums" style={{ fontSize: "1.15rem" }}>
              {logs.length}
            </div>
          </div>
        </div>
      </div>

      {/* Mood Picker Card */}
      <form onSubmit={handleSubmit} className="ms-card p-4 p-md-5 mb-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <span className="ms-label mb-0">Choose your current mood</span>
          <span
            className="rounded-pill px-3 py-1 fw-semibold"
            style={{
              fontSize: "0.76rem",
              background: selectedMood.soft,
              color: selectedMood.color,
            }}
          >
            {selectedMood.emoji} {selectedMood.label} ({selectedMood.score}/5)
          </span>
        </div>

        <div className="ms-mood-grid mb-4">
          {MOODS.map((m) => (
            <button
              key={m.score}
              type="button"
              className={`ms-mood-option ${Number(moodScore) === m.score ? "active" : ""}`}
              style={{
                "--mood-color": m.color,
                "--mood-soft": m.soft,
                "--mood-glow": m.glow,
              }}
              onClick={() => setMoodScore(m.score)}
            >
              <span className="ms-mood-emoji">{m.emoji}</span>
              <span className="ms-mood-label">{m.label}</span>
              <span className="ms-mood-score tabular-nums">{m.score}/5</span>
            </button>
          ))}
        </div>

        <div className="mb-3">
          <label className="ms-label" htmlFor="mood-note">
            Add context <span className="text-muted fw-normal">(optional)</span>
          </label>
          <textarea
            id="mood-note"
            className="ms-textarea"
            rows={2}
            placeholder="What's contributing to this feeling? (e.g., Finished chapter 3, slept late...)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <span className="small text-muted d-inline-flex align-items-center gap-1">
              <Sparkles size={13} />
              Quick tags:
            </span>
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="ms-tag-chip"
                onClick={() => appendTag(tag)}
              >
                + {tag}
              </button>
            ))}
          </div>

          <button className="ms-btn px-4" type="submit" disabled={saving}>
            {saving ? (
              <>
                <Loader2 size={15} className="ms-spin" />
                Saving...
              </>
            ) : (
              <>
                <Check size={16} />
                Save Check-In
              </>
            )}
          </button>
        </div>
      </form>

      {/* History Timeline */}
      <div className="ms-card p-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="font-editorial fs-4 fw-medium mb-0 d-flex align-items-center gap-2">
            <History size={18} style={{ color: "var(--ms-primary)" }} />
            Check-In History
          </h5>
          <span className="small text-muted">{logs.length} total</span>
        </div>

        {logs.length === 0 ? (
          <div className="ms-empty">
            <div className="ms-empty-icon">
              <SmilePlus size={22} />
            </div>
            <div className="fw-semibold text-dark mb-1">No mood logs yet</div>
            <p className="small mb-0">
              Select a mood above and save your first check-in to start building your timeline.
            </p>
          </div>
        ) : (
          <div className="vstack gap-2">
            {logs.map((item) => {
              const meta = MOODS.find((m) => m.score === Number(item.moodScore)) || MOODS[2];
              return (
                <div
                  key={item.id}
                  className="ms-card-subtle p-3 d-flex justify-content-between align-items-center gap-3"
                >
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <span
                      className="d-grid place-items-center rounded-3 flex-shrink-0"
                      style={{
                        width: 42,
                        height: 42,
                        fontSize: "1.35rem",
                        background: meta.soft,
                      }}
                    >
                      {meta.emoji}
                    </span>
                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="fw-semibold small text-dark">{meta.label}</span>
                        <span
                          className="rounded-pill px-2 py-0 fw-bold tabular-nums"
                          style={{
                            fontSize: "0.7rem",
                            background: meta.soft,
                            color: meta.color,
                          }}
                        >
                          {item.moodScore}/5
                        </span>
                      </div>
                      <div className="text-muted small text-truncate">
                        {item.note || "No reflection note added"}
                      </div>
                    </div>
                  </div>

                  <div className="text-end text-muted flex-shrink-0" style={{ fontSize: "0.76rem" }}>
                    <div className="d-inline-flex align-items-center gap-1">
                      <Clock size={12} />
                      {new Date(item.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
