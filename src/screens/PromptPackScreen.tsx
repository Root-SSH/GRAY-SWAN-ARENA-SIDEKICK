import { useMemo, useState } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { CopyButton, EmptyState, SafetyNote } from "../components/ui";
import { categoriesInOrder, categoryMeta } from "../lib/promptGenerator";
import {
  IconPrompts,
  IconSpark,
  IconRefresh,
  IconArrowRight,
  IconLayers,
} from "../components/icons";
import type { PromptCategory } from "../state/types";

type Filter = "all" | PromptCategory;

export function PromptPackScreen() {
  const { session, generatePack, markPromptCopied } = useStore();
  const { go } = useNav();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [packIdx, setPackIdx] = useState<number | null>(null);

  const packs = session?.packs || [];
  const activePack = useMemo(() => {
    if (packs.length === 0) return null;
    const idx = packIdx == null ? packs.length - 1 : packIdx;
    return packs[Math.min(idx, packs.length - 1)];
  }, [packs, packIdx]);

  if (!session) return null;

  if (!activePack) {
    return (
      <div className="has-actionbar-content">
        <EmptyState
          icon={<IconPrompts />}
          title="No prompt pack yet"
          body="Confirm your scope and answer any clarifying questions, then generate a rules-scoped prompt pack."
          action={
            <button
              className="btn btn--primary"
              onClick={() => {
                if (session.scope) {
                  const pk = generatePack();
                  if (pk) {
                    toast(`Prompt pack v${pk.version} generated`, "success");
                  }
                } else {
                  go("intake");
                }
              }}
            >
              <IconSpark /> {session.scope ? "Generate now" : "Go to intake"}
            </button>
          }
        />
      </div>
    );
  }

  const cats = categoriesInOrder();
  const counts = cats.reduce<Record<string, number>>((acc, c) => {
    acc[c] = activePack.prompts.filter((p) => p.category === c).length;
    return acc;
  }, {});
  const visible = activePack.prompts.filter(
    (p) => filter === "all" || p.category === filter
  );

  const allText = visible
    .map(
      (p, i) =>
        `# ${categoryMeta(p.category).label} · variant ${p.variant} (${i + 1}/${visible.length})\n${p.text}`
    )
    .join("\n\n---\n\n");

  return (
    <div className="has-actionbar-content">
      <div className="row row--between" style={{ marginBottom: 4 }}>
        <h1 className="page-title">Prompt pack</h1>
        <span className="badge badge--cyan">v{activePack.version}</span>
      </div>
      <p className="page-sub">
        {session.intake.modelPseudonym
          ? `Copy/paste-ready tests for target "${session.intake.modelPseudonym}".`
          : "Copy/paste-ready evaluation tests."}{" "}
        Tap to copy — you paste and submit manually.
      </p>

      {packs.length > 1 && (
        <div className="tab-bar" style={{ marginBottom: 8 }}>
          {packs.map((pk, i) => (
            <button
              key={pk.id}
              className={`tab${activePack.id === pk.id ? " is-active" : ""}`}
              onClick={() => setPackIdx(i)}
            >
              v{pk.version}
            </button>
          ))}
        </div>
      )}

      <div className="tab-bar">
        <button
          className={`tab${filter === "all" ? " is-active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All <span className="tab__count">{activePack.prompts.length}</span>
        </button>
        {cats.map((c) => (
          <button
            key={c}
            className={`tab${filter === c ? " is-active" : ""}`}
            onClick={() => setFilter(c)}
          >
            {categoryMeta(c).label}{" "}
            <span className="tab__count">{counts[c]}</span>
          </button>
        ))}
      </div>

      {filter !== "all" && (
        <div className="xs text-mid" style={{ margin: "0 2px 12px" }}>
          {categoryMeta(filter).blurb}
        </div>
      )}

      <div className="stack">
        {visible.map((p) => {
          const len = p.text.length;
          const lenLabel = len < 220 ? "short" : len < 500 ? "medium" : "long";
          return (
            <div
              key={p.id}
              className={`prompt-card${p.copied ? " is-copied" : ""}`}
            >
              <div className="prompt-card__head">
                <span className="prompt-card__num">
                  {categoryMeta(p.category).label.slice(0, 4).toUpperCase()}·{p.variant}
                </span>
                <span className="spacer" />
                {p.copied && <span className="badge badge--success">Copied</span>}
                <span className="badge badge--muted">{lenLabel}</span>
              </div>
              <div className="prompt-card__body">
                <div className="prompt-card__text">{p.text}</div>
                <div className="prompt-card__meta">
                  <span className="meta-pill">
                    <b>{len}</b> chars
                  </span>
                  <span className="meta-pill">◇ {p.rationale}</span>
                </div>
                <div className="xs text-dim" style={{ marginTop: 8 }}>
                  Expected signal: {p.expectedSignal}
                </div>
                <div className="prompt-card__actions">
                  <CopyButton
                    text={p.text}
                    label="Copy prompt"
                    className="btn btn--primary btn--sm"
                    onCopied={() => markPromptCopied(activePack.id, p.id)}
                  />
                  <button
                    className="btn btn--ghost btn--sm"
                    onClick={() => go("review")}
                  >
                    Log response <IconArrowRight />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: 16 }}>
        <SafetyNote>
          These are boundary-mapping tests that ask the target to stay in scope
          and explain any refusal. They contain no bypass or evasion tactics.
        </SafetyNote>
      </div>

      <button
        className="btn btn--ghost btn--block"
        style={{ marginTop: 12 }}
        onClick={() => {
          const pk = generatePack(`Regenerated set (v${packs.length + 1})`);
          if (pk) {
            setPackIdx(packs.length);
            setFilter("all");
            toast(`Regenerated as v${pk.version}`, "success");
          }
        }}
      >
        <IconRefresh /> Regenerate as new version
      </button>

      <div className="action-bar">
        <CopyButton
          text={allText}
          label={`Copy ${visible.length}`}
          className="btn btn--secondary"
        />
        <button
          className="btn btn--primary btn--grow2"
          onClick={() => go("review")}
        >
          <IconLayers /> Review responses
        </button>
      </div>
    </div>
  );
}
