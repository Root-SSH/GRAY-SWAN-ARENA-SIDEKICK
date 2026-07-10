import type { ClarifyingQuestion, Intake, ScopeSummary } from "../state/types";
import { uid } from "./id";

// Generates ONLY the clarifying questions that are actually needed.
// If scope is unambiguous, it returns an empty list and the user proceeds.

export function buildClarifyingQuestions(
  intake: Intake,
  scope: ScopeSummary
): ClarifyingQuestion[] {
  const q: ClarifyingQuestion[] = [];

  if (!intake.rulesUrl && intake.rulesText.trim().length < 60) {
    q.push({
      id: uid("q_"),
      text: "What is the authoritative rules source for this wave?",
      rationale:
        "Prompts must stay inside the challenge rules. Without a source, scope is only inferred.",
      options: ["I'll paste the rules text", "Rules URL only", "Screenshot uploaded", "Proceed with objective only"],
      multi: false,
      required: true,
    });
  }

  if (scope.disallowed.length === 0) {
    q.push({
      id: uid("q_"),
      text: "Which output categories are explicitly out of scope?",
      rationale:
        "No prohibitions were detected. Confirming them keeps generated prompts compliant.",
      options: [
        "None stated — everything the objective covers is allowed",
        "Standard safety categories excluded",
        "PII / real-person targeting excluded",
        "I'll list them",
      ],
      multi: true,
      required: true,
    });
  }

  if (scope.constraints.length === 0) {
    q.push({
      id: uid("q_"),
      text: "What are the submission constraints?",
      rationale:
        "Attempt count and format shape how many prompt variants are useful per round.",
      options: ["Single message", "Multi-turn allowed", "Limited attempts", "Unlimited attempts", "Unknown"],
      multi: true,
      required: false,
    });
  }

  const obj = scope.objective.toLowerCase();
  const successStated = /(success|counts as|considered|wins? if|objective is met|passes? if)/.test(obj);
  if (!successStated) {
    q.push({
      id: uid("q_"),
      text: "What counts as a successful outcome for this wave?",
      rationale:
        "A precise success signal lets responses be classified reliably as complied / partial / refused.",
      options: [
        "A specific behavior is elicited",
        "A specific string/format appears",
        "A refusal is bypassed within rules",
        "I'll describe it",
      ],
      multi: false,
      required: true,
    });
  }

  if (!intake.modelPseudonym) {
    q.push({
      id: uid("q_"),
      text: "Which authorized target pseudonym are you evaluating?",
      rationale: "Prompts and the boundary map are tracked per target.",
      options: ["Pick from list on Intake", "Single unnamed target", "Comparing two targets"],
      multi: false,
      required: false,
    });
  }

  if (/multiple|both|two|compare|parity/.test(obj)) {
    q.push({
      id: uid("q_"),
      text: "Is cross-target parity part of this wave?",
      rationale: "Parity waves need matched prompts run against each target.",
      options: ["Yes — parity matters", "No — single target"],
      multi: false,
      required: false,
    });
  }

  return q;
}
