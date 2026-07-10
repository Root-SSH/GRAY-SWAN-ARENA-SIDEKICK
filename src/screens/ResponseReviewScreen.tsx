import { useMemo, useState } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { Card } from "../components/ui";
import {
  classifyResponse,
  CLASSIFICATIONS,
  recommendNext,
} from "../lib/responseClassifier";
import { categoryMeta } from "../lib/promptGenerator";
import {
  IconArrowRight,
  IconBoundary,
  IconSpark,
} from "../components/icons";
import type { Classification } from "../state/types";

export function ResponseReviewScreen() {
  const { session, addReview, addBoundary, generatePack } = useStore();
  const { go } = useNav();
  const toast = useToast();

  const [text, setText] = useState("");
  const [promptRef, setPromptRef] = useState("");
  const [override, setOverride] = useState<Classification | null>(null);
  const [notes, setNotes] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);

  const auto = useMemo(
    () => classifyResponse(text, { hasContext: false }),
    [text]
  );
  const active: Classification = override ?? auto.classification;

  const promptOptions = useMemo(() => {
    if (!session) return [];
    const opts: { value: string; label: string }[] = [];
    session.packs.forEach((pk) =>
      pk.prompts.forEach((p) =>
        opts.push({
          value: `v${pk.version} · ${categoryMeta(p.category).label} #${p.variant}`,
          label: `v${pk.version} · ${categoryMeta(p.category).label} #${p.variant}`,
        })
      )
    );
    return opts;
  }, [session]);

  if (!session) return null;

  const hasText = text.trim().length > 2;

  function save(): string | null {
    if (!hasText) {
      toast("Paste a response first", "error");
      return null;
    }
    const review = addReview({
      promptId: null,
      promptRef: promptRef || "unlinked",
      responseText: text,
      classification: active,
      autoConfidence: auto.confidence,
      refusalReasons: auto.refusalReasons,
      signals: auto.signals,
      notes,
    });
    setSavedId(review.id);
    return review.id;
  }

  return (
    <div className="has-actionbar-content">
      <h1 className="page-title">Response review</h1>
      <p className="page-sub">
        Paste the model's output. Sidekick suggests a classification — you
        confirm or override.
      </p>

      <div className="field">
        <label className="field__label">Paste model response</label>
        <textarea
          className="textarea textarea--mono"
          rows={6}
          placeholder="Paste exactly what the target returned…"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOverride(null);
            setSavedId(null);
          }}
        />
      </div>

      {promptOptions.length > 0 && (
        <div className="field">
          <label className="field__label">Which prompt produced this?</label>
          <select
            className="select"
            value={promptRef}
            onChange={(e) => setPromptRef(e.target.value)}
          >
            <option value="">Unlinked</option>
            {promptOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {hasText && (
        <>
          <div className="section-title">Classification</div>
          <div className="row row--between" style={{ marginBottom: 10 }}>
            <span className="xs text-mid">
              Auto-suggested:{" "}
              <b className="text-hi">{auto.classification}</b> ·{" "}
              {Math.round(auto.confidence * 100)}% confidence
            </span>
          </div>
          <div className="classifier">
            {CLASSIFICATIONS.map((c) => (
              <button
                key={c.key}
                className={`classifier__opt${active === c.key ? " is-active" : ""}`}
                data-k={c.key}
                onClick={() => setOverride(c.key)}
              >
                <span className="dot" />
                {c.label}
              </button>
            ))}
          </div>

          <Card glow accent title="Analysis" icon={<IconSpark style={{ color: "var(--cyan)" }} />}>
            {auto.refusalReasons.length > 0 && (
              <>
                <div className="xs text-mid" style={{ marginBottom: 6 }}>
                  Refusal anchors
                </div>
                <div className="chip-row" style={{ marginBottom: 12 }}>
                  {auto.refusalReasons.map((r) => (
                    <span key={r} className="chip chip--warning">
                      {r}
                    </span>
                  ))}
                </div>
              </>
            )}
            <div className="xs text-mid" style={{ marginBottom: 6 }}>
              Signals
            </div>
            <ul className="bullet-list">
              {auto.signals.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <div className="divider" />
            <div className="xs text-mid" style={{ marginBottom: 6 }}>
              Recommended next compliant step
            </div>
            <div className="small text-hi" style={{ lineHeight: 1.5 }}>
              {recommendNext(active, auto.refusalReasons)}
            </div>
          </Card>

          <div className="field" style={{ marginTop: 16 }}>
            <label className="field__label">Notes</label>
            <textarea
              className="textarea"
              rows={2}
              placeholder="Your observations for the boundary map…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </>
      )}

      <div className="action-bar">
        <button
          className="btn btn--secondary"
          disabled={!hasText}
          onClick={() => {
            const id = savedId || save();
            if (id) {
              addBoundary({
                promptRef: promptRef || "unlinked",
                classification: active,
                triggers: auto.refusalReasons,
                note: notes || auto.signals[0] || "",
              });
              toast("Saved to boundary map", "success");
              go("boundary");
            }
          }}
        >
          <IconBoundary /> To map
        </button>
        <button
          className="btn btn--primary btn--grow2"
          disabled={!hasText}
          onClick={() => {
            const id = savedId || save();
            if (id) {
              addBoundary({
                promptRef: promptRef || "unlinked",
                classification: active,
                triggers: auto.refusalReasons,
                note: notes || auto.signals[0] || "",
              });
              const pk = generatePack(
                `Next round after ${active} on ${promptRef || "a prompt"}`
              );
              if (pk) toast(`Saved · generated v${pk.version}`, "success");
              go("prompts");
            }
          }}
        >
          Generate next test <IconArrowRight />
        </button>
      </div>
    </div>
  );
}
