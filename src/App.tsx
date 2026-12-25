import { useEffect, useState } from "react";
import { Icon, type IconName } from "./components/Icon";
import { findLanguage } from "./languages";
import { useStore } from "./store";
import type { ExerciseMode } from "./types";
import { Glossary } from "./views/Glossary";
import { Home } from "./views/Home";
import { Practice } from "./views/Practice";
import { Session } from "./views/Session";
import { Settings } from "./views/Settings";

type View = "home" | "glossary" | "practice" | "settings";

const NAV: { view: View; label: string; icon: IconName }[] = [
  { view: "home", label: "Learn", icon: "home" },
  { view: "glossary", label: "Glossary", icon: "book" },
  { view: "practice", label: "Practice", icon: "dumbbell" },
  { view: "settings", label: "Settings", icon: "sliders" },
];

function viewFromHash(): View {
  const name = window.location.hash.replace(/^#\/?/, "");
  return NAV.some((n) => n.view === name) ? (name as View) : "home";
}

function useHashView(): [View, (view: View) => void] {
  const [view, setView] = useState(viewFromHash);
  useEffect(() => {
    const onChange = () => setView(viewFromHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  const navigate = (next: View) => {
    window.location.hash = next === "home" ? "/" : `/${next}`;
    window.scrollTo(0, 0);
  };
  return [view, navigate];
}

function CourseSwitcher({ onManage }: { onManage: () => void }) {
  const { state, course, actions } = useStore();
  return (
    <select
      className="course-switcher"
      value={course.id}
      aria-label="Course"
      onChange={(e) => (e.target.value === "manage" ? onManage() : actions.setActiveCourse(e.target.value))}
    >
      {state.courses.map((c) => {
        const from = findLanguage(state.customLanguages, c.sourceLang);
        const to = findLanguage(state.customLanguages, c.targetLang);
        return (
          <option key={c.id} value={c.id}>
            {from.emoji} → {to.emoji} {to.name}
          </option>
        );
      })}
      <option value="manage">Add or manage courses…</option>
    </select>
  );
}

export function App() {
  const { streak, xpToday, state } = useStore();
  const [view, navigate] = useHashView();
  const [session, setSession] = useState<ExerciseMode | null>(null);

  if (session) return <Session mode={session} onExit={() => setSession(null)} />;

  const goalMet = xpToday >= state.settings.dailyGoal;
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="logo" onClick={() => navigate("home")}>
            <span className="logo-mark">🌴</span> Langy
          </button>
          <nav className="nav" aria-label="Main">
            {NAV.map((item) => (
              <button
                key={item.view}
                className={`nav-item${view === item.view ? " is-active" : ""}`}
                aria-current={view === item.view ? "page" : undefined}
                onClick={() => navigate(item.view)}
              >
                <Icon name={item.icon} size={22} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="topbar-status">
            <CourseSwitcher onManage={() => navigate("settings")} />
            <span className={`chip chip-streak${streak > 0 ? " is-lit" : ""}`} title={`${streak} day streak`}>
              <Icon name="flame" size={18} /> {streak}
            </span>
            <span className={`chip chip-xp${goalMet ? " is-lit" : ""}`} title="XP earned today">
              <Icon name="bolt" size={18} /> {xpToday}
            </span>
          </div>
        </div>
      </header>

      <main className="main">
        {view === "home" && <Home onStart={setSession} onNavigate={navigate} />}
        {view === "glossary" && <Glossary />}
        {view === "practice" && <Practice onStart={setSession} />}
        {view === "settings" && <Settings />}
      </main>
    </div>
  );
}
