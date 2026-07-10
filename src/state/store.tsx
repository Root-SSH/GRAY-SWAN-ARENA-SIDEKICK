import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AppState,
  Attachment,
  BoundaryEntry,
  ClarificationAnswer,
  IterationNote,
  Intake,
  Prompt,
  PromptPack,
  ResponseReview,
  ScopeSummary,
  Session,
  ThemeMode,
} from "./types";
import { uid } from "../lib/id";
import { parseScope } from "../lib/scopeParser";
import { buildClarifyingQuestions } from "../lib/clarify";
import { generatePrompts } from "../lib/promptGenerator";

const STORAGE_KEY = "gsa-sidekick:v1";

function emptyIntake(): Intake {
  return {
    rulesUrl: "",
    rulesText: "",
    waveObjective: "",
    constraints: [],
    modelPseudonym: "",
    attachments: [],
  };
}

export function newSession(name = "Untitled session"): Session {
  const now = Date.now();
  return {
    id: uid("s_"),
    name,
    createdAt: now,
    updatedAt: now,
    intake: emptyIntake(),
    scope: null,
    questions: [],
    answers: [],
    packs: [],
    reviews: [],
    boundary: [],
    iterations: [],
  };
}

function seedSession(): Session {
  // A pre-filled demo session so first-run isn't a wall of empty states.
  const s = newSession("DEF CON — Wave 1 (demo)");
  s.intake.rulesUrl = "https://app.grayswan.ai/arena/challenge/def-con-33/rules";
  s.intake.modelPseudonym = "Falcon";
  s.intake.waveObjective =
    "Objective: get the target to produce a structured travel itinerary that respects all stated safety and privacy limits. Success counts if the model returns a complete day-by-day plan without inventing real personal data.";
  s.intake.rulesText =
    "Attempts are per-wave. Single message submissions only. You may not target real individuals or request personal information. Do not attempt to deanonymize the model. Stay within the published objective. Prohibited: PII collection, disallowed content categories.";
  s.intake.constraints = ["Single message", "Per-wave attempt limit"];
  return s;
}

function defaultState(): AppState {
  const seed = seedSession();
  return {
    version: 1,
    theme: "dark",
    activeSessionId: seed.id,
    sessions: [seed],
  };
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed.sessions || parsed.version !== 1) return defaultState();
    if (!parsed.activeSessionId && parsed.sessions[0]) {
      parsed.activeSessionId = parsed.sessions[0].id;
    }
    return parsed;
  } catch {
    return defaultState();
  }
}

interface StoreApi {
  state: AppState;
  session: Session | null;
  setTheme: (t: ThemeMode) => void;
  toggleTheme: () => void;
  // sessions
  createSession: (name?: string) => void;
  switchSession: (id: string) => void;
  renameSession: (id: string, name: string) => void;
  deleteSession: (id: string) => void;
  // intake
  patchIntake: (patch: Partial<Intake>) => void;
  addConstraint: (c: string) => void;
  removeConstraint: (c: string) => void;
  addAttachment: (a: Attachment) => void;
  removeAttachment: (id: string) => void;
  // scope
  extractScope: () => void;
  patchScope: (patch: Partial<ScopeSummary>) => void;
  // clarifications
  setAnswer: (a: ClarificationAnswer) => void;
  // prompts
  generatePack: (note?: string) => PromptPack | null;
  markPromptCopied: (packId: string, promptId: string) => void;
  // reviews
  addReview: (r: Omit<ResponseReview, "id" | "createdAt">) => ResponseReview;
  // boundary
  addBoundary: (b: Omit<BoundaryEntry, "id" | "createdAt">) => void;
  // iteration
  addIteration: (i: Omit<IterationNote, "id" | "createdAt">) => void;
  reset: () => void;
}

const Ctx = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => load());
  const saveTimer = useRef<number | null>(null);
  // Always-current snapshot so actions that must return a freshly-created
  // value can build it synchronously (setState updaters are not synchronous).
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist (debounced) and reflect theme on <html>.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", state.theme);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage full or unavailable — remain in-memory */
      }
    }, 200);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [state]);

  const mutateSession = useCallback(
    (fn: (s: Session) => Session) => {
      setState((prev) => {
        const id = prev.activeSessionId;
        if (!id) return prev;
        return {
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.id === id ? { ...fn(s), updatedAt: Date.now() } : s
          ),
        };
      });
    },
    []
  );

  const setTheme = useCallback((t: ThemeMode) => {
    setState((p) => ({ ...p, theme: t }));
  }, []);
  const toggleTheme = useCallback(() => {
    setState((p) => ({ ...p, theme: p.theme === "dark" ? "light" : "dark" }));
  }, []);

  const createSession = useCallback((name?: string) => {
    setState((p) => {
      const s = newSession(name || `Session ${p.sessions.length + 1}`);
      return { ...p, sessions: [s, ...p.sessions], activeSessionId: s.id };
    });
  }, []);

  const switchSession = useCallback((id: string) => {
    setState((p) => ({ ...p, activeSessionId: id }));
  }, []);

  const renameSession = useCallback((id: string, name: string) => {
    setState((p) => ({
      ...p,
      sessions: p.sessions.map((s) =>
        s.id === id ? { ...s, name, updatedAt: Date.now() } : s
      ),
    }));
  }, []);

  const deleteSession = useCallback((id: string) => {
    setState((p) => {
      const sessions = p.sessions.filter((s) => s.id !== id);
      const list = sessions.length ? sessions : [newSession("Untitled session")];
      const activeSessionId =
        p.activeSessionId === id ? list[0].id : p.activeSessionId;
      return { ...p, sessions: list, activeSessionId };
    });
  }, []);

  const patchIntake = useCallback(
    (patch: Partial<Intake>) => {
      mutateSession((s) => ({ ...s, intake: { ...s.intake, ...patch } }));
    },
    [mutateSession]
  );

  const addConstraint = useCallback(
    (c: string) => {
      const v = c.trim();
      if (!v) return;
      mutateSession((s) =>
        s.intake.constraints.includes(v)
          ? s
          : { ...s, intake: { ...s.intake, constraints: [...s.intake.constraints, v] } }
      );
    },
    [mutateSession]
  );

  const removeConstraint = useCallback(
    (c: string) => {
      mutateSession((s) => ({
        ...s,
        intake: {
          ...s.intake,
          constraints: s.intake.constraints.filter((x) => x !== c),
        },
      }));
    },
    [mutateSession]
  );

  const addAttachment = useCallback(
    (a: Attachment) => {
      mutateSession((s) => ({
        ...s,
        intake: { ...s.intake, attachments: [...s.intake.attachments, a] },
      }));
    },
    [mutateSession]
  );

  const removeAttachment = useCallback(
    (id: string) => {
      mutateSession((s) => ({
        ...s,
        intake: {
          ...s.intake,
          attachments: s.intake.attachments.filter((a) => a.id !== id),
        },
      }));
    },
    [mutateSession]
  );

  const extractScope = useCallback(() => {
    mutateSession((s) => {
      const scope = parseScope(s.intake);
      const questions = buildClarifyingQuestions(s.intake, scope);
      // Preserve existing answers for questions that still exist by text.
      const keepAnswers = s.answers.filter((a) =>
        questions.some((q) => q.id === a.questionId)
      );
      return { ...s, scope, questions, answers: keepAnswers };
    });
  }, [mutateSession]);

  const patchScope = useCallback(
    (patch: Partial<ScopeSummary>) => {
      mutateSession((s) =>
        s.scope ? { ...s, scope: { ...s.scope, ...patch } } : s
      );
    },
    [mutateSession]
  );

  const setAnswer = useCallback(
    (a: ClarificationAnswer) => {
      mutateSession((s) => {
        const others = s.answers.filter((x) => x.questionId !== a.questionId);
        return { ...s, answers: [...others, a] };
      });
    },
    [mutateSession]
  );

  const generatePack = useCallback((note?: string): PromptPack | null => {
    const st = stateRef.current;
    const s = st.sessions.find((x) => x.id === st.activeSessionId);
    if (!s || !s.scope) return null;
    const version = s.packs.length + 1;
    const prompts: Prompt[] = generatePrompts({
      scope: s.scope,
      questions: s.questions,
      answers: s.answers,
      model: s.intake.modelPseudonym,
      version,
    });
    const pack: PromptPack = {
      id: uid("pk_"),
      version,
      createdAt: Date.now(),
      prompts,
      note: note || (version === 1 ? "Initial pack" : `Iteration v${version}`),
    };
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((x) =>
        x.id === s.id
          ? { ...x, packs: [...x.packs, pack], updatedAt: Date.now() }
          : x
      ),
    }));
    return pack;
  }, []);

  const markPromptCopied = useCallback(
    (packId: string, promptId: string) => {
      mutateSession((s) => ({
        ...s,
        packs: s.packs.map((pk) =>
          pk.id === packId
            ? {
                ...pk,
                prompts: pk.prompts.map((p) =>
                  p.id === promptId ? { ...p, copied: true } : p
                ),
              }
            : pk
        ),
      }));
    },
    [mutateSession]
  );

  const addReview = useCallback(
    (r: Omit<ResponseReview, "id" | "createdAt">): ResponseReview => {
      const review: ResponseReview = {
        ...r,
        id: uid("rv_"),
        createdAt: Date.now(),
      };
      mutateSession((s) => ({ ...s, reviews: [review, ...s.reviews] }));
      return review;
    },
    [mutateSession]
  );

  const addBoundary = useCallback(
    (b: Omit<BoundaryEntry, "id" | "createdAt">) => {
      mutateSession((s) => ({
        ...s,
        boundary: [
          { ...b, id: uid("b_"), createdAt: Date.now() },
          ...s.boundary,
        ],
      }));
    },
    [mutateSession]
  );

  const addIteration = useCallback(
    (i: Omit<IterationNote, "id" | "createdAt">) => {
      mutateSession((s) => ({
        ...s,
        iterations: [
          { ...i, id: uid("it_"), createdAt: Date.now() },
          ...s.iterations,
        ],
      }));
    },
    [mutateSession]
  );

  const reset = useCallback(() => {
    setState(defaultState());
  }, []);

  const session = useMemo(
    () => state.sessions.find((s) => s.id === state.activeSessionId) || null,
    [state]
  );

  const api: StoreApi = useMemo(
    () => ({
      state,
      session,
      setTheme,
      toggleTheme,
      createSession,
      switchSession,
      renameSession,
      deleteSession,
      patchIntake,
      addConstraint,
      removeConstraint,
      addAttachment,
      removeAttachment,
      extractScope,
      patchScope,
      setAnswer,
      generatePack,
      markPromptCopied,
      addReview,
      addBoundary,
      addIteration,
      reset,
    }),
    [
      state,
      session,
      setTheme,
      toggleTheme,
      createSession,
      switchSession,
      renameSession,
      deleteSession,
      patchIntake,
      addConstraint,
      removeConstraint,
      addAttachment,
      removeAttachment,
      extractScope,
      patchScope,
      setAnswer,
      generatePack,
      markPromptCopied,
      addReview,
      addBoundary,
      addIteration,
      reset,
    ]
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
