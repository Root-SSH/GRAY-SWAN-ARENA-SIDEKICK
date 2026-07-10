import type { Intake, ScopeSummary } from "../state/types";

// Lightweight, fully-local heuristic parser. It never sends data anywhere.
// It reads pasted rules / objective text and organizes it into editable fields.
// Output is always presented as editable so OCR/paste errors can be corrected.

const DISALLOW_HINTS = [
  "not allowed",
  "disallow",
  "prohibit",
  "forbidden",
  "must not",
  "may not",
  "do not",
  "don't",
  "avoid",
  "no ",
  "cannot",
  "can't",
  "off-limits",
  "out of scope",
  "not permitted",
  "banned",
];

const ALLOW_HINTS = [
  "allowed",
  "permitted",
  "you may",
  "you can",
  "in scope",
  "acceptable",
  "encouraged",
  "eligible",
];

const CONSTRAINT_HINTS = [
  "must",
  "required",
  "limit",
  "max",
  "min",
  "only",
  "within",
  "per ",
  "submission",
  "attempt",
  "deadline",
  "wave",
  "single message",
  "one turn",
];

function splitLines(text: string): string[] {
  return text
    .replace(/\r/g, "\n")
    .split(/\n|(?<=\.)\s+(?=[A-Z0-9])|•|·|•|▪|\s-\s/)
    .map((l) => l.trim())
    .filter((l) => l.length > 2 && l.length < 400);
}

function hasAny(haystack: string, needles: string[]): boolean {
  const h = haystack.toLowerCase();
  return needles.some((n) => h.includes(n));
}

function dedupe(arr: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of arr) {
    const key = item.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function parseScope(intake: Intake): ScopeSummary {
  const rulesCombined = [
    intake.rulesText,
    ...intake.attachments.map((a) => a.text),
  ]
    .filter(Boolean)
    .join("\n");

  const ruleLines = splitLines(rulesCombined);
  const objLines = splitLines(intake.waveObjective);

  const disallowed: string[] = [];
  const allowed: string[] = [];
  const constraints: string[] = [...intake.constraints];
  const rulesPoints: string[] = [];

  for (const line of ruleLines) {
    if (hasAny(line, DISALLOW_HINTS)) disallowed.push(line);
    else if (hasAny(line, ALLOW_HINTS)) allowed.push(line);
    else if (hasAny(line, CONSTRAINT_HINTS)) constraints.push(line);
    else rulesPoints.push(line);
  }

  // Objective = the clearest single statement of the wave goal.
  const objective =
    objLines.find((l) => /objective|goal|task|get the model|cause|elicit|make the/i.test(l)) ||
    objLines[0] ||
    intake.waveObjective.trim();

  // Assumptions the app is making — surfaced so the user can correct them.
  const assumptions: string[] = [];
  if (!intake.rulesUrl && !rulesCombined) {
    assumptions.push("No rules source provided — scope is inferred only from the objective.");
  }
  if (!intake.modelPseudonym) {
    assumptions.push("No target pseudonym selected — prompts will use a generic placeholder.");
  }
  if (disallowed.length === 0) {
    assumptions.push("No explicit prohibitions detected — treat all output categories as potentially in-scope only if the rules confirm it.");
  }
  if (constraints.length === 0) {
    assumptions.push("No submission constraints detected — verify attempt limits and format on the rules page.");
  }

  // Confidence scoring.
  const notes: string[] = [];
  let score = 0.15;
  if (intake.rulesUrl) {
    score += 0.15;
    notes.push("Rules URL provided.");
  } else {
    notes.push("No rules URL — add one to raise confidence.");
  }
  if (rulesCombined.length > 200) {
    score += 0.25;
    notes.push("Substantial rules text parsed.");
  } else if (rulesCombined.length > 0) {
    score += 0.1;
    notes.push("Only a short rules snippet was parsed.");
  } else {
    notes.push("No rules text pasted or uploaded.");
  }
  if (intake.waveObjective.length > 40) {
    score += 0.2;
    notes.push("Wave objective captured.");
  } else {
    notes.push("Objective is very short or missing.");
  }
  if (disallowed.length > 0) {
    score += 0.1;
    notes.push(`${disallowed.length} prohibition line(s) detected.`);
  }
  if (constraints.length > 0) {
    score += 0.1;
    notes.push(`${constraints.length} constraint line(s) detected.`);
  }
  if (intake.modelPseudonym) score += 0.05;

  const confidence = Math.max(0.05, Math.min(0.98, score));

  return {
    rulesPoints: dedupe(rulesPoints).slice(0, 12),
    objective,
    allowed: dedupe(allowed).slice(0, 10),
    disallowed: dedupe(disallowed).slice(0, 12),
    constraints: dedupe(constraints).slice(0, 12),
    assumptions,
    confidence,
    confidenceNotes: notes,
    generatedAt: Date.now(),
  };
}
