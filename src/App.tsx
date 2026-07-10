import { StoreProvider } from "./state/store";
import { NavProvider, useNav } from "./state/nav";
import { ToastProvider } from "./components/Toast";
import { AppHeader } from "./components/AppHeader";
import { BottomNav } from "./components/BottomNav";
import { IntakeScreen } from "./screens/IntakeScreen";
import { ScopeSummaryScreen } from "./screens/ScopeSummaryScreen";
import { ClarifyingQuestionsScreen } from "./screens/ClarifyingQuestionsScreen";
import { PromptPackScreen } from "./screens/PromptPackScreen";
import { ResponseReviewScreen } from "./screens/ResponseReviewScreen";
import { BoundaryMapScreen } from "./screens/BoundaryMapScreen";
import { IterationNotesScreen } from "./screens/IterationNotesScreen";

function Screen() {
  const { route } = useNav();
  switch (route) {
    case "intake":
      return <IntakeScreen />;
    case "scope":
      return <ScopeSummaryScreen />;
    case "clarify":
      return <ClarifyingQuestionsScreen />;
    case "prompts":
      return <PromptPackScreen />;
    case "review":
      return <ResponseReviewScreen />;
    case "boundary":
      return <BoundaryMapScreen />;
    case "notes":
      return <IterationNotesScreen />;
    default:
      return <IntakeScreen />;
  }
}

function Shell() {
  const { route } = useNav();
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main has-actionbar" key={route}>
        <Screen />
      </main>
      <BottomNav />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <NavProvider>
          <Shell />
        </NavProvider>
      </ToastProvider>
    </StoreProvider>
  );
}
