import { useNav, type Tab } from "../state/nav";
import { useStore } from "../state/store";
import {
  IconIntake,
  IconPrompts,
  IconReview,
  IconBoundary,
  IconNotes,
} from "./icons";

const TABS: { key: Tab; label: string; Icon: typeof IconIntake }[] = [
  { key: "intake", label: "Intake", Icon: IconIntake },
  { key: "prompts", label: "Prompts", Icon: IconPrompts },
  { key: "review", label: "Review", Icon: IconReview },
  { key: "boundary", label: "Boundary", Icon: IconBoundary },
  { key: "notes", label: "Notes", Icon: IconNotes },
];

export function BottomNav() {
  const { tab, goTab } = useNav();
  const { session } = useStore();

  const badges: Partial<Record<Tab, number>> = {
    prompts: session?.packs.reduce((n, p) => n + p.prompts.length, 0) || 0,
    review: session?.reviews.length || 0,
    boundary: session?.boundary.length || 0,
  };

  return (
    <nav className="bottom-nav" aria-label="Primary">
      {TABS.map(({ key, label, Icon }) => {
        const active = tab === key;
        const badge = badges[key];
        return (
          <button
            key={key}
            className={`nav-tab${active ? " is-active" : ""}`}
            onClick={() => goTab(key)}
            aria-current={active ? "page" : undefined}
          >
            {!!badge && badge > 0 && (
              <span className="nav-tab__badge">{badge > 99 ? "99+" : badge}</span>
            )}
            <Icon />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
