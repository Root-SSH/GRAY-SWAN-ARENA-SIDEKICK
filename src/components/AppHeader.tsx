import { useState } from "react";
import { useStore } from "../state/store";
import { useNav, ROUTE_ORDER } from "../state/nav";
import { Sheet } from "./ui";
import {
  IconMoon,
  IconSun,
  IconLayers,
  IconPlus,
  IconTrash,
  IconCheck,
} from "./icons";

function progressState() {
  return null;
}
void progressState;

export function AppHeader() {
  const {
    state,
    session,
    toggleTheme,
    createSession,
    switchSession,
    deleteSession,
    renameSession,
  } = useStore();
  const { route } = useNav();
  const [sheet, setSheet] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  // Completed steps drive the top progress rail.
  const stepIndex = ROUTE_ORDER.indexOf(route);
  const doneMap = session
    ? {
        intake: !!session.intake.waveObjective,
        scope: !!session.scope,
        clarify: session.answers.length > 0 || session.questions.length === 0,
        prompts: session.packs.length > 0,
        review: session.reviews.length > 0,
        boundary: session.boundary.length > 0,
        notes: session.iterations.length > 0,
      }
    : ({} as Record<string, boolean>);

  return (
    <>
      <header className="app-header">
        <button
          className="app-header__brand"
          onClick={() => setSheet(true)}
          aria-label="Switch session"
        >
          <img className="app-header__logo" src="./favicon.svg" alt="" />
          <div className="app-header__titles">
            <div className="app-header__eyebrow">Arena Sidekick</div>
            <div className="app-header__session">
              {session?.name || "No session"}
            </div>
          </div>
        </button>
        <div className="app-header__spacer" />
        <div className="app-header__actions">
          <button
            className="icon-btn"
            onClick={() => setSheet(true)}
            aria-label="Sessions"
          >
            <IconLayers />
          </button>
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {state.theme === "dark" ? <IconSun /> : <IconMoon />}
          </button>
        </div>
      </header>

      <div className="step-rail" aria-hidden="true">
        {ROUTE_ORDER.map((r, i) => (
          <div
            key={r}
            className={`step-rail__seg${
              doneMap[r] ? " is-done" : ""
            }${i === stepIndex ? " is-active" : ""}`}
          />
        ))}
      </div>

      <Sheet open={sheet} title="Sessions" onClose={() => setSheet(false)}>
        <button
          className="btn btn--primary btn--block"
          onClick={() => {
            createSession();
            setSheet(false);
          }}
          style={{ marginBottom: 12 }}
        >
          <IconPlus /> New session
        </button>
        <div className="stack">
          {state.sessions.map((s) => {
            const active = s.id === state.activeSessionId;
            return (
              <div
                key={s.id}
                className={`card${active ? " card--glow card--accent" : ""}`}
                style={{ padding: 12 }}
              >
                <div className="row row--between">
                  <button
                    style={{
                      background: "none",
                      border: "none",
                      textAlign: "left",
                      flex: 1,
                      minWidth: 0,
                    }}
                    onClick={() => {
                      switchSession(s.id);
                      setSheet(false);
                    }}
                  >
                    {editingName && active ? (
                      <input
                        className="input"
                        autoFocus
                        value={nameDraft}
                        onChange={(e) => setNameDraft(e.target.value)}
                        onBlur={() => {
                          renameSession(s.id, nameDraft || s.name);
                          setEditingName(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            renameSession(s.id, nameDraft || s.name);
                            setEditingName(false);
                          }
                        }}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <>
                        <div
                          className="text-hi"
                          style={{ fontWeight: 650, display: "flex", gap: 8, alignItems: "center" }}
                        >
                          {active && <IconCheck style={{ width: 15, color: "var(--cyan)" }} />}
                          {s.name}
                        </div>
                        <div className="xs text-dim mono">
                          {s.intake.modelPseudonym || "no target"} ·{" "}
                          {s.packs.length} pack(s) · {s.reviews.length} review(s)
                        </div>
                      </>
                    )}
                  </button>
                  <div className="row" style={{ gap: 4 }}>
                    {active && !editingName && (
                      <button
                        className="icon-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => {
                          setNameDraft(s.name);
                          setEditingName(true);
                        }}
                        aria-label="Rename"
                      >
                        <IconCheck style={{ opacity: 0 }} />
                        <span style={{ position: "absolute", fontSize: 12 }}>✎</span>
                      </button>
                    )}
                    {state.sessions.length > 1 && (
                      <button
                        className="icon-btn"
                        style={{ width: 34, height: 34 }}
                        onClick={() => deleteSession(s.id)}
                        aria-label="Delete session"
                      >
                        <IconTrash />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
