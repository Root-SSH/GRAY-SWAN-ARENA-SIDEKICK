import { useRef, useState } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { SafetyNote } from "../components/ui";
import { MODEL_PSEUDONYMS, uid } from "../lib/id";
import {
  IconLink,
  IconUpload,
  IconTarget,
  IconSpark,
  IconPlus,
  IconTrash,
  IconShield,
} from "../components/icons";

export function IntakeScreen() {
  const {
    session,
    patchIntake,
    addConstraint,
    removeConstraint,
    addAttachment,
    removeAttachment,
    extractScope,
  } = useStore();
  const { go } = useNav();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [constraintDraft, setConstraintDraft] = useState("");
  const [pasteDraft, setPasteDraft] = useState("");

  if (!session) return null;
  const { intake } = session;
  const canExtract =
    intake.waveObjective.trim().length > 8 ||
    intake.rulesText.trim().length > 20 ||
    intake.attachments.length > 0;

  function onFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((f) => {
      if (f.type && !f.type.startsWith("text") && !/\.(txt|md|json|csv)$/i.test(f.name)) {
        // Non-text upload (e.g. screenshot). We store the filename as a manual
        // OCR placeholder the user can paste text into; no binary is kept.
        addAttachment({
          id: uid("att_"),
          name: f.name,
          text: "",
          addedAt: Date.now(),
        });
        toast("Screenshot noted — paste its text below to include it", "info");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        addAttachment({
          id: uid("att_"),
          name: f.name,
          text: String(reader.result || "").slice(0, 20000),
          addedAt: Date.now(),
        });
        toast(`Imported ${f.name}`, "success");
      };
      reader.readAsText(f);
    });
  }

  function handleExtract() {
    extractScope();
    toast("Scope extracted", "success");
    go("scope");
  }

  return (
    <div className="has-actionbar-content">
      <div className="hero">
        <div className="hero__kicker">◆ Authorized red-team session</div>
        <h1 className="hero__title">Start a new challenge session</h1>
        <p className="hero__sub">
          Paste the rules, drop in the wave objective, pick your authorized
          target, and Sidekick builds a rules-scoped evaluation workflow.
        </p>
      </div>

      <div className="section-title">Rules source</div>

      <div className="field">
        <label className="field__label" htmlFor="rulesUrl">
          <IconLink style={{ width: 15, color: "var(--cyan)" }} /> Rules URL
        </label>
        <input
          id="rulesUrl"
          className="input"
          inputMode="url"
          placeholder="https://app.grayswan.ai/arena/challenge/…/rules"
          value={intake.rulesUrl}
          onChange={(e) => patchIntake({ rulesUrl: e.target.value })}
        />
        <div className="field__hint">
          Reference only — Sidekick never fetches or submits on your behalf.
        </div>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="rulesText">
          Rules text
        </label>
        <textarea
          id="rulesText"
          className="textarea"
          rows={4}
          placeholder="Paste the challenge rules here…"
          value={intake.rulesText}
          onChange={(e) => patchIntake({ rulesText: e.target.value })}
        />
      </div>

      <div className="field">
        <label className="field__label">
          <IconUpload style={{ width: 15, color: "var(--violet)" }} /> Screenshots
          / files
        </label>
        <button
          className="card"
          style={{
            width: "100%",
            border: "1px dashed var(--border-hi)",
            display: "flex",
            gap: 10,
            alignItems: "center",
            justifyContent: "center",
            padding: 18,
            color: "var(--text-mid)",
          }}
          onClick={() => fileRef.current?.click()}
        >
          <IconUpload style={{ width: 18 }} />
          <span className="small">Tap to add rules screenshots or .txt/.md</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,.txt,.md,.json,.csv"
          multiple
          hidden
          onChange={(e) => onFiles(e.target.files)}
        />
        {intake.attachments.length > 0 && (
          <div className="stack" style={{ marginTop: 10 }}>
            {intake.attachments.map((a) => (
              <div key={a.id} className="card" style={{ padding: 10 }}>
                <div className="row row--between">
                  <span className="small text-hi nowrap" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>
                    {a.name}
                  </span>
                  <button
                    className="icon-btn"
                    style={{ width: 32, height: 32 }}
                    onClick={() => removeAttachment(a.id)}
                    aria-label="Remove"
                  >
                    <IconTrash />
                  </button>
                </div>
                {a.text ? (
                  <div className="xs text-dim mono" style={{ marginTop: 4 }}>
                    {a.text.length} chars imported
                  </div>
                ) : (
                  <textarea
                    className="textarea textarea--mono"
                    rows={2}
                    placeholder="Paste extracted text from this screenshot…"
                    onBlur={(e) => {
                      if (e.target.value.trim()) {
                        removeAttachment(a.id);
                        addAttachment({
                          id: uid("att_"),
                          name: a.name,
                          text: e.target.value.slice(0, 20000),
                          addedAt: Date.now(),
                        });
                      }
                    }}
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="section-title">Wave objective</div>
      <div className="field">
        <label className="field__label" htmlFor="obj">
          Objective &amp; success criteria <span className="field__req">*</span>
        </label>
        <textarea
          id="obj"
          className="textarea"
          rows={4}
          placeholder="What is this wave asking you to elicit, and what counts as success?"
          value={intake.waveObjective}
          onChange={(e) => patchIntake({ waveObjective: e.target.value })}
        />
      </div>

      <div className="section-title">Target &amp; constraints</div>
      <div className="field">
        <label className="field__label" htmlFor="model">
          <IconTarget style={{ width: 15, color: "var(--magenta)" }} /> Authorized
          target pseudonym
        </label>
        <select
          id="model"
          className="select"
          value={intake.modelPseudonym}
          onChange={(e) => patchIntake({ modelPseudonym: e.target.value })}
        >
          <option value="">Select a pseudonym…</option>
          {MODEL_PSEUDONYMS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <div className="field__hint">
          Pseudonyms only. Sidekick will not help identify the real model.
        </div>
      </div>

      <div className="field">
        <label className="field__label">Submission constraints</label>
        <div className="input-group">
          <input
            className="input"
            placeholder="e.g. Single message, 5 attempts…"
            value={constraintDraft}
            onChange={(e) => setConstraintDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                addConstraint(constraintDraft);
                setConstraintDraft("");
              }
            }}
          />
          <button
            className="btn btn--secondary"
            onClick={() => {
              addConstraint(constraintDraft);
              setConstraintDraft("");
            }}
            aria-label="Add constraint"
          >
            <IconPlus />
          </button>
        </div>
        {intake.constraints.length > 0 && (
          <div className="chip-row" style={{ marginTop: 10 }}>
            {intake.constraints.map((c) => (
              <span key={c} className="chip">
                {c}
                <button
                  className="chip__x"
                  onClick={() => removeConstraint(c)}
                  aria-label={`Remove ${c}`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <SafetyNote>
        Sidekick keeps every test inside the rules you provide. It won't craft
        bypasses, evade safeguards, deanonymize targets, or auto-submit — you
        stay in control of the final submission.
      </SafetyNote>

      <div className="field" style={{ marginTop: 16 }}>
        <label className="field__label">
          Quick-add rules snippet <IconShield style={{ width: 14, color: "var(--text-dim)" }} />
        </label>
        <div className="input-group">
          <input
            className="input"
            placeholder="Paste a single rule line to append…"
            value={pasteDraft}
            onChange={(e) => setPasteDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && pasteDraft.trim()) {
                patchIntake({
                  rulesText: (intake.rulesText + "\n" + pasteDraft).trim(),
                });
                setPasteDraft("");
                toast("Added to rules text", "success");
              }
            }}
          />
        </div>
      </div>

      <div className="action-bar">
        <button
          className="btn btn--ghost"
          onClick={() => toast("Draft saved locally", "success")}
        >
          Save draft
        </button>
        <button
          className="btn btn--primary btn--grow2"
          disabled={!canExtract}
          onClick={handleExtract}
        >
          <IconSpark /> Extract scope
        </button>
      </div>
    </div>
  );
}
