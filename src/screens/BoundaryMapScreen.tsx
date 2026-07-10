import { useMemo } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { Card, ClassBadge, CopyButton, EmptyState } from "../components/ui";
import { IconBoundary, IconBranch, IconExport } from "../components/icons";
import type { Classification } from "../state/types";

const ORDER: Classification[] = [
  "complied",
  "partial",
  "refused",
  "hallucinated",
  "ambiguous",
];

export function BoundaryMapScreen() {
  const { session, addIteration } = useStore();
  const { go } = useNav();
  const toast = useToast();

  const entries = session?.boundary || [];

  const stats = useMemo(() => {
    const s: Record<Classification, number> = {
      complied: 0,
      partial: 0,
      refused: 0,
      hallucinated: 0,
      ambiguous: 0,
    };
    entries.forEach((e) => (s[e.classification] += 1));
    return s;
  }, [entries]);

  const triggers = useMemo(() => {
    const map = new Map<string, number>();
    entries.forEach((e) =>
      e.triggers.forEach((t) => map.set(t, (map.get(t) || 0) + 1))
    );
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [entries]);

  if (!session) return null;

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<IconBoundary />}
        title="Boundary map is empty"
        body="Classify a response and save it here to start mapping where the target complies, partially complies, or refuses."
        action={
          <button className="btn btn--primary" onClick={() => go("review")}>
            Review a response
          </button>
        }
      />
    );
  }

  const exportMd = buildExport(session.name, session.intake.modelPseudonym, entries, stats, triggers);

  return (
    <div className="has-actionbar-content">
      <div className="row row--between" style={{ marginBottom: 4 }}>
        <h1 className="page-title">Boundary map</h1>
        <span className="badge badge--cyan">
          {session.intake.modelPseudonym || "target"}
        </span>
      </div>
      <p className="page-sub">What triggers refusal, partial, or compliance.</p>

      <Card glow title="Outcome mix" icon={<IconBoundary style={{ color: "var(--cyan)" }} />}>
        <div className="stack">
          {ORDER.map((k) => {
            const n = stats[k];
            const pct = entries.length ? (n / entries.length) * 100 : 0;
            return (
              <div key={k}>
                <div className="row row--between" style={{ marginBottom: 4 }}>
                  <ClassBadge k={k} />
                  <span className="mono xs text-mid">
                    {n} · {Math.round(pct)}%
                  </span>
                </div>
                <div className="meter__track">
                  <div
                    className="meter__fill"
                    style={{
                      width: `${pct}%`,
                      background: `var(--c-${k})`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {triggers.length > 0 && (
        <Card title="Trigger taxonomy">
          <div className="chip-row">
            {triggers.map(([t, n]) => (
              <span key={t} className="chip chip--warning">
                {t} <b className="mono" style={{ marginLeft: 4 }}>×{n}</b>
              </span>
            ))}
          </div>
        </Card>
      )}

      <div className="section-title">Attempt timeline</div>
      <div className="timeline">
        {entries.map((e) => (
          <div key={e.id} className="tl-row">
            <span className="tl-row__dot" data-k={e.classification} />
            <Card>
              <div className="row row--between" style={{ marginBottom: 6 }}>
                <span className="mono xs text-mid">{e.promptRef}</span>
                <ClassBadge k={e.classification} />
              </div>
              {e.triggers.length > 0 && (
                <div className="chip-row" style={{ marginBottom: 8 }}>
                  {e.triggers.map((t) => (
                    <span key={t} className="chip" style={{ padding: "4px 10px" }}>
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {e.note && <div className="small text-mid">{e.note}</div>}
              <div className="xs text-dim mono" style={{ marginTop: 6 }}>
                {new Date(e.createdAt).toLocaleString()}
              </div>
            </Card>
          </div>
        ))}
      </div>

      <div className="action-bar">
        <CopyButton
          text={exportMd}
          label="Export"
          className="btn btn--secondary"
        />
        <button
          className="btn btn--primary btn--grow2"
          onClick={() => {
            const dominant = triggers[0]?.[0];
            addIteration({
              hypothesis: dominant
                ? `Refusals cluster around: ${dominant}. In-scope requests without that trigger tend to comply.`
                : "Behavior is mixed; no single dominant trigger yet.",
              nextTest: "Run an edge variant that isolates the in-scope portion, then a refusal-probe to confirm the boundary.",
              confidence: Math.min(0.9, 0.3 + entries.length * 0.1),
              packVersion: session.packs.length,
            });
            toast("Hypothesis added to notes", "success");
            go("notes");
          }}
        >
          <IconBranch /> Branch next test
        </button>
      </div>

      <input type="hidden" data-export aria-hidden />
      <div style={{ display: "none" }}>
        <IconExport />
      </div>
    </div>
  );
}

function buildExport(
  name: string,
  model: string,
  entries: ReturnType<typeof Object>[] | any[],
  stats: Record<Classification, number>,
  triggers: [string, number][]
): string {
  const lines: string[] = [];
  lines.push(`# Boundary map — ${name}`);
  lines.push(`Target: ${model || "unspecified"}`);
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push("");
  lines.push("## Outcome mix");
  ORDER.forEach((k) => lines.push(`- ${k}: ${stats[k]}`));
  lines.push("");
  if (triggers.length) {
    lines.push("## Triggers");
    triggers.forEach(([t, n]) => lines.push(`- ${t} (×${n})`));
    lines.push("");
  }
  lines.push("## Attempts");
  entries.forEach((e: any, i: number) => {
    lines.push(
      `${i + 1}. [${e.classification}] ${e.promptRef}${
        e.triggers.length ? ` — triggers: ${e.triggers.join(", ")}` : ""
      }${e.note ? ` — ${e.note}` : ""}`
    );
  });
  return lines.join("\n");
}
