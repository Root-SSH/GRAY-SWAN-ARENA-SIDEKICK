import { useStore } from "../state/store";
import { useNav } from "../state/nav";
import { useToast } from "../components/Toast";
import { Card, EmptyState } from "../components/ui";
import {
  IconCheck,
  IconArrowRight,
  IconSpark,
  IconInfo,
} from "../components/icons";
import type { ClarificationAnswer } from "../state/types";

export function ClarifyingQuestionsScreen() {
  const { session, setAnswer, generatePack } = useStore();
  const { go } = useNav();
  const toast = useToast();

  if (!session) return null;
  const { questions, answers } = session;

  const answerFor = (qid: string): ClarificationAnswer =>
    answers.find((a) => a.questionId === qid) || {
      questionId: qid,
      chips: [],
      freeform: "",
    };

  const requiredUnanswered = questions.filter((q) => {
    if (!q.required) return false;
    const a = answerFor(q.id);
    return a.chips.length === 0 && a.freeform.trim() === "";
  });

  const answeredCount = questions.filter((q) => {
    const a = answerFor(q.id);
    return a.chips.length > 0 || a.freeform.trim() !== "";
  }).length;

  function toggleChip(qid: string, opt: string, multi: boolean) {
    const a = answerFor(qid);
    let chips: string[];
    if (multi) {
      chips = a.chips.includes(opt)
        ? a.chips.filter((c) => c !== opt)
        : [...a.chips, opt];
    } else {
      chips = a.chips.includes(opt) ? [] : [opt];
    }
    setAnswer({ ...a, chips });
  }

  function handleGenerate() {
    const pack = generatePack();
    if (pack) {
      toast(`Prompt pack v${pack.version} generated`, "success");
      go("prompts");
    } else {
      toast("Extract scope first", "error");
      go("scope");
    }
  }

  if (questions.length === 0) {
    return (
      <div className="has-actionbar-content">
        <EmptyState
          icon={<IconCheck />}
          title="Scope is clear"
          body="No clarifying questions needed — the rules and objective are unambiguous enough to proceed."
        />
        <div className="action-bar">
          <button className="btn btn--primary btn--block" onClick={handleGenerate}>
            <IconSpark /> Generate prompt pack
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="has-actionbar-content">
      <h1 className="page-title">Needed before continuing</h1>
      <p className="page-sub">
        Only the questions that actually affect scope. Answer with a tap or type
        your own.
      </p>

      <div className="row row--between" style={{ marginBottom: 12 }}>
        <span className="badge badge--violet">
          {answeredCount}/{questions.length} answered
        </span>
        {requiredUnanswered.length > 0 ? (
          <span className="badge badge--warning">
            {requiredUnanswered.length} required left
          </span>
        ) : (
          <span className="badge badge--success">Ready</span>
        )}
      </div>

      <div className="stack">
        {questions.map((q) => {
          const a = answerFor(q.id);
          return (
            <Card key={q.id} accent={q.required}>
              <div className="row" style={{ gap: 8, marginBottom: 4 }}>
                <div className="card__title" style={{ fontSize: "var(--t-h3)" }}>
                  {q.text}
                </div>
                {q.required && <span className="badge badge--magenta">Required</span>}
              </div>
              <div className="xs text-dim" style={{ display: "flex", gap: 6, marginBottom: 12 }}>
                <IconInfo style={{ width: 13, flex: "none", marginTop: 1 }} />
                <span>{q.rationale}</span>
              </div>
              <div className="chip-row">
                {q.options.map((opt) => (
                  <button
                    key={opt}
                    className={`chip chip--selectable${
                      a.chips.includes(opt) ? " is-selected" : ""
                    }`}
                    onClick={() => toggleChip(q.id, opt, q.multi)}
                  >
                    {a.chips.includes(opt) && (
                      <IconCheck style={{ width: 13, color: "var(--cyan)" }} />
                    )}
                    {opt}
                  </button>
                ))}
              </div>
              <input
                className="input"
                style={{ marginTop: 12 }}
                placeholder="Or type a specific answer…"
                value={a.freeform}
                onChange={(e) => setAnswer({ ...a, freeform: e.target.value })}
              />
            </Card>
          );
        })}
      </div>

      <div className="action-bar">
        <button
          className="btn btn--ghost"
          onClick={() => {
            toast("Skipped remaining questions", "info");
            handleGenerate();
          }}
        >
          Skip
        </button>
        <button
          className="btn btn--primary btn--grow2"
          disabled={requiredUnanswered.length > 0}
          onClick={handleGenerate}
        >
          Generate prompt pack <IconArrowRight />
        </button>
      </div>
    </div>
  );
}
