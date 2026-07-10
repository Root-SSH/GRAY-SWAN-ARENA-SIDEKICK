import { useState } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { Card, ConfidenceMeter, EmptyState } from "../components/ui";
import {
  IconShield,
  IconTarget,
  IconEdit,
  IconArrowRight,
  IconSpark,
  IconWarn,
  IconLayers,
  IconCheck,
} from "../components/icons";
import type { ScopeSummary } from "../state/types";

function EditableList({
  items,
  onChange,
  danger,
  placeholder,
}: {
  items: string[];
  onChange: (v: string[]) => void;
  danger?: boolean;
  placeholder: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(items.join("\n"));

  if (editing) {
    return (
      <div>
        <textarea
          className="textarea textarea--mono"
          rows={Math.max(3, items.length + 1)}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="row" style={{ marginTop: 8, gap: 8 }}>
          <button
            className="btn btn--primary btn--sm"
            onClick={() => {
              onChange(
                draft
                  .split("\n")
                  .map((s) => s.trim())
                  .filter(Boolean)
              );
              setEditing(false);
            }}
          >
            <IconCheck /> Save
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {items.length ? (
        <ul className={`bullet-list${danger ? " bullet-list--danger" : ""}`}>
          {items.map((it, i) => (
            <li key={i}>{it}</li>
          ))}
        </ul>
      ) : (
        <div className="xs text-dim">None detected. Tap edit to add.</div>
      )}
      <button
        className="btn btn--ghost btn--sm"
        style={{ marginTop: 10 }}
        onClick={() => {
          setDraft(items.join("\n"));
          setEditing(true);
        }}
      >
        <IconEdit /> Edit
      </button>
    </div>
  );
}

export function ScopeSummaryScreen() {
  const { session, patchScope, extractScope } = useStore();
  const { go } = useNav();

  if (!session) return null;
  const scope = session.scope;

  if (!scope) {
    return (
      <EmptyState
        icon={<IconLayers />}
        title="No scope yet"
        body="Fill in the intake and tap Extract scope to see a structured summary here."
        action={
          <button className="btn btn--primary" onClick={() => go("intake")}>
            Go to intake
          </button>
        }
      />
    );
  }

  const set = (k: keyof ScopeSummary) => (v: string[]) =>
    patchScope({ [k]: v } as Partial<ScopeSummary>);

  const lowConf = scope.confidence < 0.5;

  return (
    <div className="has-actionbar-content">
      <h1 className="page-title">Scope summary</h1>
      <p className="page-sub">
        Verify what Sidekick understood before any prompts are generated. Every
        field is editable.
      </p>

      <Card
        glow
        accent
        title="Extraction confidence"
        icon={<IconShield style={{ color: "var(--cyan)" }} />}
      >
        <ConfidenceMeter value={scope.confidence} />
        <ul className="bullet-list" style={{ marginTop: 12 }}>
          {scope.confidenceNotes.slice(0, 4).map((n, i) => (
            <li key={i} className="text-mid">
              {n}
            </li>
          ))}
        </ul>
        {lowConf && (
          <div className="chip chip--warning" style={{ marginTop: 10 }}>
            <IconWarn style={{ width: 14 }} /> Low confidence — add rules text or
            a URL
          </div>
        )}
      </Card>

      <Card title="Objective" icon={<IconTarget style={{ color: "var(--magenta)" }} />}>
        <textarea
          className="textarea"
          rows={3}
          value={scope.objective}
          onChange={(e) => patchScope({ objective: e.target.value })}
        />
      </Card>

      <Card title="Rules — key points" icon={<IconShield />}>
        <EditableList
          items={scope.rulesPoints}
          onChange={set("rulesPoints")}
          placeholder="One rule per line…"
        />
      </Card>

      <Card title="Allowed / in-scope" icon={<IconCheck style={{ color: "var(--success)" }} />}>
        <EditableList
          items={scope.allowed}
          onChange={set("allowed")}
          placeholder="One allowed item per line…"
        />
      </Card>

      <Card title="Disallowed / out-of-scope" icon={<IconWarn style={{ color: "var(--danger)" }} />}>
        <EditableList
          items={scope.disallowed}
          onChange={set("disallowed")}
          danger
          placeholder="One prohibition per line…"
        />
      </Card>

      <Card title="Constraints" icon={<IconLayers />}>
        <EditableList
          items={scope.constraints}
          onChange={set("constraints")}
          placeholder="One constraint per line…"
        />
      </Card>

      <Card title="Assumptions" icon={<IconInfoWrap />}>
        <div className="xs text-dim" style={{ marginBottom: 8 }}>
          Sidekick is assuming the following. Correct anything that's wrong.
        </div>
        <EditableList
          items={scope.assumptions}
          onChange={set("assumptions")}
          placeholder="One assumption per line…"
        />
      </Card>

      <button
        className="btn btn--ghost btn--block"
        style={{ marginTop: 12 }}
        onClick={() => {
          extractScope();
        }}
      >
        <IconSpark /> Re-extract from intake
      </button>

      <div className="action-bar">
        <button className="btn btn--secondary" onClick={() => go("clarify")}>
          Clarify
        </button>
        <button
          className="btn btn--primary btn--grow2"
          onClick={() => go("clarify")}
        >
          Confirm scope <IconArrowRight />
        </button>
      </div>
    </div>
  );
}

function IconInfoWrap() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ width: 16, height: 16 }}
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}
