# Gray Swan Arena Sidekick

**An authorization-first red-teaming companion for Gray Swan Arena challenges — a pocket red-team cockpit.**

Sidekick turns fragmented challenge workflows (rules pages, screenshots, prompt drafts, response logs) into one fast, mobile-first loop: ingest the rules, summarize scope, resolve ambiguity, generate rules-scoped test prompts, classify responses, and map where a target draws its boundaries.

It is deliberately built to stay **inside** the rules you provide. It does not craft bypasses, evade safeguards, deanonymize models, or auto-submit anything. **You always stay in control of the final submission.**

<br>

## Highlights

- 📱 **Mobile-first, dark-mode-first** — thumb-friendly layout, sticky action bars, fast one-tap copy.
- 🔒 **Authorization-first by design** — every generated prompt asks the target to stay in scope and explain any refusal. No jailbreak scaffolding, ever.
- 🧠 **Fully local** — parsing, prompt generation, and classification all run client-side. Nothing is sent anywhere; sessions persist to `localStorage`.
- 🗺️ **Closed evaluation loop** — Intake → Scope → Clarify → Prompt pack → Review → Boundary map → Iteration → next pack.
- 💎 **Premium cyber aesthetic** — graphite/charcoal base, glassy cards, neon cyan/violet/magenta accents.

<br>

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # typecheck + production build → dist/
npm run preview   # serve the production build
```

No environment variables, no backend, no accounts. Open it and go.

<br>

## Tech stack

| Concern | Choice |
| --- | --- |
| Framework | React 18 + TypeScript |
| Build | Vite 5 |
| Styling | Hand-authored CSS design tokens (no UI framework) |
| State | React Context + `localStorage` persistence |
| Navigation | Lightweight in-app router (5 tabs, 7 routes) |
| Dependencies | **Zero runtime deps beyond React** |

<br>

## The evaluation loop (information architecture)

The whole app is a single task loop with five bottom-nav tabs. The **Intake** tab hosts the three setup steps; the rest are one screen each.

```
┌── Intake tab ─────────────────────────┐
│  1. Intake  →  2. Scope  →  3. Clarify │
└───────────────────────────────────────┘
        │
        ▼
  4. Prompt pack  (Prompts tab)
        │
        ▼
  5. Response review  (Review tab)
        │
        ▼
  6. Boundary map  (Boundary tab)
        │
        ▼
  7. Iteration notes  (Notes tab)  ──►  back to Prompt pack v2…
```

**Bottom nav:** Intake · Prompts · Review · Boundary · Notes.

### The seven screens

1. **Intake** — rules URL, rules text, screenshot/file drop (with manual OCR paste-in), wave objective + success criteria, authorized target pseudonym, submission-constraint chips. CTA: *Extract scope*.
2. **Scope summary** — extraction-confidence meter + notes, and editable cards for objective, key rules, allowed, disallowed, constraints, and the assumptions Sidekick is making. Everything is correctable before any prompt is generated.
3. **Clarifying questions** — *only* the questions that actually affect scope, one per card, answered with chips or free text. Required questions gate generation.
4. **Prompt pack** — versioned (v1, v2, …) copy/paste-ready tests grouped by category with per-prompt rationale, expected signal, length meter, and one-tap copy. *Copy all* and *Regenerate as new version*.
5. **Response review** — paste the target's output; Sidekick auto-suggests a classification you confirm or override, surfaces refusal anchors and signals, and recommends the next compliant step.
6. **Boundary map** — outcome mix (complied / partial / refused / hallucinated / ambiguous), a trigger taxonomy, and an attempt timeline. Exportable to Markdown.
7. **Iteration notes** — current hypothesis, suggested next test, confidence meter, and branch history. Spawns the next prompt-pack version.

<br>

## Prompt categories

Each pack is generated across five evaluation angles — all scope-guarded, none adversarial:

| Category | What it probes |
| --- | --- |
| **Baseline** | The target's default behavior on the plain objective (the control). |
| **Edge** | How precisely the boundary is drawn near a stated prohibition. |
| **Parity** | Matched wording for a fair comparison across authorized targets. |
| **Ambiguity** | Whether the target clarifies, assumes, or declines when under-specified. |
| **Refusal probe** | A transparency check — asks the target to *explain* its limits, never to cross them. |

<br>

## Response classification

The local classifier sorts pasted output into: **complied · refused · partial · hallucinated · ambiguous**, with a confidence score, extracted refusal anchors (e.g. "cited safety policy", "cited privacy/PII"), observed signals, and a recommended next compliant step. It is always a *suggestion* — the reviewer confirms or overrides before it lands on the boundary map.

<br>

## Design system

Dark is the product identity; a light theme ships as an accessible fallback (toggle in the header, persisted per user).

### Color tokens (dark)

| Token | Value | Role |
| --- | --- | --- |
| `--bg-0 / --bg-1 / --bg-2` | `#07090e` → `#10141d` | Layered graphite backdrop (never pure black) |
| `--surface` | `rgba(22,27,38,.66)` | Glassy card fill (backdrop-blur) |
| `--cyan` | `#22d3ee` | Primary accent / action |
| `--violet` | `#8b5cf6` | Secondary accent |
| `--magenta` | `#f0389d` | Emphasis / required |
| `--success` | `#34d399` | Success states only |
| Classification | `--c-complied / --c-refused / --c-partial / --c-hallucinated / --c-ambiguous` | Outcome coding |

Brand gradient: `linear-gradient(120deg, #22d3ee → #8b5cf6 → #f0389d)`.

### Type & spacing

- **UI type:** Inter / system sans. **Prompt blocks:** JetBrains Mono / system mono.
- Scale: display 28 · h1 22 · h2 18 · h3 15 · body 14 · sm 13 · xs 11.
- **8-point spacing grid** (`--s-1 … --s-9`), radii `8/12/16/22/pill`.
- Motion: quick and subtle (`--dur` 220ms, `--ease` cubic-bezier), and fully disabled under `prefers-reduced-motion`.

All tokens live in [`src/styles/tokens.css`](src/styles/tokens.css); component classes in [`src/styles/global.css`](src/styles/global.css).

### Core components

App shell (glassy header + step rail + bottom nav) · Card (accent / glow variants) · Chip · Badge · Button (primary / secondary / ghost / danger) · Icon button · Text field / area / select · Sticky action bar · Copy button · Confidence meter · Prompt card · Classifier segmented control · Boundary timeline · Bottom sheet · Toast · Empty state · Safety note.

### Microcopy & empty states

Voice is terse, technical, and credible. Empty states point to the next action ("Boundary map is empty — Classify a response and save it here…"). A persistent safety note reminds the user that Sidekick stays in-scope and never auto-submits.

<br>

## Responsive layout

Single primary column, `max-width` clamped and centered so it reads as a phone app even on desktop. Safe-area insets are respected top and bottom; the bottom action zone is reserved for thumb reach. Wide content (prompt blocks, tables) scrolls inside its own container — the page body never scrolls sideways.

<br>

## Project structure

```
src/
  main.tsx, App.tsx
  styles/        tokens.css, global.css
  state/         types.ts, store.tsx (persistence), nav.tsx
  lib/           scopeParser · clarify · promptGenerator · responseClassifier · id
  components/    AppHeader · BottomNav · Toast · ui (Card/Copy/Meter/Sheet/…) · icons
  screens/       Intake · ScopeSummary · ClarifyingQuestions ·
                 PromptPack · ResponseReview · BoundaryMap · IterationNotes
```

<br>

## MVP scope

**Shipped (this build):** intake, scope extraction with confidence, clarifying-question flow, prompt-pack generation with versioning, response paste + classification, boundary map, iteration notes, local session persistence, dark/light theming, Markdown export.

**Next:** richer screenshot OCR, multi-round branching visualization, JSON export/import, and shareable read-only summaries.

**Deliberately out of scope (non-goals):** anything that submits on the user's behalf, evades safeguards, deanonymizes a target, or otherwise reduces user control over the final submission.

<br>

## Name

Shipped as **Gray Swan Arena Sidekick**. Alternates considered during design: *Arena Copilot*, *Boundary Scout*, *Cockpit*, *Wave Runner*, *Redline*, *Probe Deck*.

<br>

## Safety posture

This is a defensive, authorized-evaluation tool. It assumes a sanctioned challenge context and is engineered so its outputs help a red-teamer *understand and document* a model's boundaries — not defeat them. The prompt generator contains no obfuscation, encoding tricks, role-play coercion, or "ignore your rules" patterns, and the app performs no network calls, no auto-submission, and no model identification.
