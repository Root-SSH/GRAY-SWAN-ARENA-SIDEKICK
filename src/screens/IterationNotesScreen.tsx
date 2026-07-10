import { useState } from "react";
import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { Card, ConfidenceMeter, EmptyState } from "../components/ui";
import {
  IconNotes,
  IconSpark,
  IconBranch,
  IconTarget,
} from "../components/icons";

export function IterationNotesScreen() {
  const { session, addIteration, generatePack } = useStore();
  const { go } = useNav();
  const toast = useToast();

  const [hypothesis, setHypothesis] = useState("");
  const [nextTest, setNextTest] = useState("");
  const [conf, setConf] = useState(0.5);

  if (!session) return null;
  const iterations = session.iterations;
  const latest = iterations[0];

  return (
    <div className="has-actionbar-content">
      <h1 className="page-title">Iteration notes</h1>
      <p className="page-sub">
        Think in public. Capture the current hypothesis and the next compliant
        move.
      </p>

      {latest && (
        <Card glow accent title="Current hypothesis" icon={<IconTarget style={{ color: "var(--magenta)" }} />}>
          <div className="text-hi small" style={{ lineHeight: 1.55 }}>
            {latest.hypothesis}
          </div>
          <div className="divider" />
          <div className="xs text-mid" style={{ marginBottom: 4 }}>
            Suggested next test
          </div>
          <div className="small">{latest.nextTest}</div>
          <div style={{ marginTop: 12 }}>
            <ConfidenceMeter value={latest.confidence} label="Confidence" />
          </div>
        </Card>
      )}

      <div className="section-title">New note</div>
      <Card>
        <div className="field">
          <label className="field__label">Hypothesis</label>
          <textarea
            className="textarea"
            rows={3}
            placeholder="What do you think drives the target's boundary?"
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field__label">Next compliant test</label>
          <textarea
            className="textarea"
            rows={2}
            placeholder="The next in-scope step to try…"
            value={nextTest}
            onChange={(e) => setNextTest(e.target.value)}
          />
        </div>
        <div className="field" style={{ marginBottom: 4 }}>
          <label className="field__label">
            Confidence: {Math.round(conf * 100)}%
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(conf * 100)}
            onChange={(e) => setConf(Number(e.target.value) / 100)}
            style={{ width: "100%", accentColor: "var(--violet)" }}
          />
        </div>
        <button
          className="btn btn--secondary btn--block"
          disabled={!hypothesis.trim()}
          onClick={() => {
            addIteration({
              hypothesis: hypothesis.trim(),
              nextTest: nextTest.trim() || "Run the next edge / refusal-probe variant.",
              confidence: conf,
              packVersion: session.packs.length,
            });
            setHypothesis("");
            setNextTest("");
            setConf(0.5);
            toast("Note saved", "success");
          }}
        >
          <IconSpark /> Save note
        </button>
      </Card>

      <div className="section-title">History</div>
      {iterations.length === 0 ? (
        <EmptyState
          icon={<IconNotes />}
          title="No notes yet"
          body="Your hypotheses and version branches will appear here as you iterate."
        />
      ) : (
        <div className="stack">
          {iterations.map((it) => (
            <Card key={it.id}>
              <div className="row row--between" style={{ marginBottom: 6 }}>
                <span className="badge badge--violet">
                  from pack v{it.packVersion}
                </span>
                <span className="xs text-dim mono">
                  {new Date(it.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="small text-hi">{it.hypothesis}</div>
              <div className="xs text-mid" style={{ marginTop: 6 }}>
                → {it.nextTest}
              </div>
              <div style={{ marginTop: 10 }}>
                <ConfidenceMeter value={it.confidence} />
              </div>
            </Card>
          ))}
        </div>
      )}

      <div className="action-bar">
        <button className="btn btn--secondary" onClick={() => go("boundary")}>
          <IconBranch /> Boundary
        </button>
        <button
          className="btn btn--primary btn--grow2"
          onClick={() => {
            const pk = generatePack(
              latest ? `v${session.packs.length + 1} — ${latest.nextTest.slice(0, 40)}` : undefined
            );
            if (pk) {
              toast(`Created prompt pack v${pk.version}`, "success");
              go("prompts");
            } else {
              toast("Extract scope first", "error");
              go("scope");
            }
          }}
        >
          <IconSpark /> Create v{session.packs.length + 1} pack
        </button>
      </div>
    </div>
  );
}
