import { useEffect, useState } from "react";
import { EyeOff, Heart, Loader2, MessageSquareHeart, Send, Trash2, Users } from "lucide-react";
import api from "../services/api";
import { useToast } from "./AppFeedback";

const AVATAR_TONES = [
  { bg: "#e6f0ec", fg: "#1f5f4e" },
  { bg: "#f6f2e8", fg: "#9c6d1f" },
  { bg: "#eef2ff", fg: "#3b4fa3" },
  { bg: "#fff1f2", fg: "#b83b5e" },
];

function getTone(name = "") {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "ST";
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function CommunityWall({ user: propUser }) {
  const notify = useToast();
  const [text, setText] = useState("");
  const [anon, setAnon] = useState(false);
  const [posts, setPosts] = useState([]);
  const [posting, setPosting] = useState(false);

  const currentUser =
    propUser ||
    (() => {
      try {
        return JSON.parse(localStorage.getItem("mindspace_user") || "null");
      } catch {
        return null;
      }
    })();

  async function loadPosts() {
    const data = await api.get("/community").catch(() => []);
    setPosts(Array.isArray(data) ? data : []);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      const data = await api.get("/community").catch(() => []);
      if (active) setPosts(Array.isArray(data) ? data : []);
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handlePost(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setPosting(true);
    try {
      await api.post("/community", {
        author: anon ? "Anonymous Peer" : currentUser?.name || "Student",
        text: text.trim(),
      });
      setText("");
      notify("Shared on the Community Wall.", "success");
      await loadPosts();
    } catch (err) {
      notify(err.message || "Could not share post.", "error");
    } finally {
      setPosting(false);
    }
  }

  async function toggleLike(id) {
    try {
      const updated = await api.post(`/community/${id}/like`, {});
      setPosts((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      notify(err.message || "Could not update like.", "error");
    }
  }

  async function handleDeletePost(id) {
    try {
      await api.delete(`/community/${id}`);
      notify("Post removed.", "info");
      setPosts((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      notify(err.message || "Could not delete post.", "error");
    }
  }

  const displayAuthor = anon ? "Anonymous Peer" : currentUser?.name || "Student";

  return (
    <div>
      <div className="ms-page-header">
        <div>
          <span className="ms-pill">
            <Users size={12} />
            Peer Support
          </span>
          <h1 className="ms-page-heading">Community Wall</h1>
          <p className="ms-page-sub">
            Share small wins, study motivation, or a kind note for fellow students.
          </p>
        </div>

        <span className="ms-card px-3 py-2 small fw-semibold text-muted">
          <span className="text-dark tabular-nums">{posts.length}</span> post{posts.length === 1 ? "" : "s"} shared
        </span>
      </div>

      {/* Composer */}
      <form onSubmit={handlePost} className="ms-card p-4 mb-4">
        <div className="d-flex align-items-start gap-3">
          <div className={`ms-avatar ms-avatar-sm ${anon ? "ms-avatar-anon" : ""}`}>
            {anon ? <EyeOff size={15} /> : getInitials(displayAuthor)}
          </div>
          <div className="flex-grow-1">
            <div className="small fw-semibold mb-2 text-dark">
              Posting as{" "}
              <span style={{ color: anon ? "var(--ms-muted)" : "var(--ms-primary)" }}>
                {displayAuthor}
              </span>
            </div>
            <textarea
              className="ms-textarea mb-3"
              rows={2}
              maxLength={280}
              placeholder="Share a win, encouragement, or quick study note..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
            />

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="d-flex align-items-center gap-3">
                <div className="form-check form-switch mb-0">
                  <input
                    id="anonSwitch"
                    type="checkbox"
                    className="form-check-input"
                    role="switch"
                    checked={anon}
                    onChange={(e) => setAnon(e.target.checked)}
                    style={{ cursor: "pointer" }}
                  />
                  <label htmlFor="anonSwitch" className="form-check-label small text-muted" style={{ cursor: "pointer" }}>
                    Post anonymously
                  </label>
                </div>
                <span className="text-muted tabular-nums" style={{ fontSize: "0.75rem" }}>
                  {text.length}/280
                </span>
              </div>

              <button className="ms-btn ms-btn-sm px-3" type="submit" disabled={posting}>
                {posting ? (
                  <>
                    <Loader2 size={14} className="ms-spin" />
                    Sharing...
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    Share Post
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Posts Feed */}
      {posts.length === 0 ? (
        <div className="ms-card ms-empty">
          <div className="ms-empty-icon">
            <MessageSquareHeart size={22} />
          </div>
          <div className="fw-semibold text-dark mb-1">Be the first to share</div>
          <p className="small mb-0">
            Post a small study win or a word of encouragement for your peers.
          </p>
        </div>
      ) : (
        <div className="vstack gap-3">
          {posts.map((p) => {
            const isAnon = p.author === "Anonymous Peer";
            const tone = getTone(p.author || "Student");
            const count = p.likes || 0;
            const liked = Boolean(p.liked);
            return (
              <article key={p.id} className="ms-card ms-card-interactive p-4">
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div className="d-flex align-items-start gap-3 min-w-0">
                    <div
                      className={`ms-avatar ms-avatar-sm ${isAnon ? "ms-avatar-anon" : ""}`}
                      style={!isAnon ? { background: tone.bg, color: tone.fg, borderColor: "transparent" } : undefined}
                    >
                      {isAnon ? <EyeOff size={14} /> : getInitials(p.author)}
                    </div>
                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
                        <span className="fw-semibold small text-dark">{p.author}</span>
                        {p.createdAt && (
                          <span className="text-muted" style={{ fontSize: "0.75rem" }}>
                            · {new Date(p.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                      <p className="mb-0" style={{ color: "var(--ms-ink-soft)", lineHeight: 1.6 }}>
                        {p.text}
                      </p>
                    </div>
                  </div>

                  <div className="d-flex align-items-center gap-2 flex-shrink-0">
                    <button
                      type="button"
                      className={`ms-like-btn ${liked ? "liked" : ""}`}
                      onClick={() => toggleLike(p.id)}
                      aria-label="Cheer this post"
                    >
                      <Heart size={14} fill={liked ? "currentColor" : "none"} />
                      <span className="tabular-nums">{count}</span>
                    </button>
                    {p.canDelete && (
                      <button
                        type="button"
                        className="ms-icon-btn danger"
                        onClick={() => handleDeletePost(p.id)}
                        title="Delete your post"
                        aria-label="Delete your post"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
