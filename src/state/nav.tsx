import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Route =
  | "intake"
  | "scope"
  | "clarify"
  | "prompts"
  | "review"
  | "boundary"
  | "notes";

export type Tab = "intake" | "prompts" | "review" | "boundary" | "notes";

export const ROUTE_ORDER: Route[] = [
  "intake",
  "scope",
  "clarify",
  "prompts",
  "review",
  "boundary",
  "notes",
];

export const ROUTE_TAB: Record<Route, Tab> = {
  intake: "intake",
  scope: "intake",
  clarify: "intake",
  prompts: "prompts",
  review: "review",
  boundary: "boundary",
  notes: "notes",
};

export const ROUTE_TITLE: Record<Route, string> = {
  intake: "Intake",
  scope: "Scope summary",
  clarify: "Clarifying questions",
  prompts: "Prompt pack",
  review: "Response review",
  boundary: "Boundary map",
  notes: "Iteration notes",
};

interface NavApi {
  route: Route;
  tab: Tab;
  go: (r: Route) => void;
  goTab: (t: Tab) => void;
}

const Ctx = createContext<NavApi | null>(null);

const TAB_HOME: Record<Tab, Route> = {
  intake: "intake",
  prompts: "prompts",
  review: "review",
  boundary: "boundary",
  notes: "notes",
};

export function NavProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>("intake");

  const go = useCallback((r: Route) => {
    setRoute(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const goTab = useCallback(
    (t: Tab) => {
      go(TAB_HOME[t]);
    },
    [go]
  );

  const api = useMemo<NavApi>(
    () => ({ route, tab: ROUTE_TAB[route], go, goTab }),
    [route, go, goTab]
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useNav(): NavApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useNav must be used within NavProvider");
  return ctx;
}
