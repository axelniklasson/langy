import { useEffect, useState } from "react";
import { Icon, type IconName } from "./components/Icon";
import { DICTS, capitalize, languageName, type UiLanguage } from "./i18n";
import { findLanguage } from "./languages";
import { useStore } from "./store";
import type { ExerciseMode } from "./types";
import { Glossary } from "./views/Glossary";
import { Home } from "./views/Home";
import { Practice } from "./views/Practice";
import { Seeder } from "./views/Seeder";
import { Session } from "./views/Session";
import { Settings } from "./views/Settings";

type View = "home" | "glossary" | "practice" | "settings";

const NAV: { view: View; icon: IconName }[] = [
  { view: "home", icon: "home" },
  { view: "glossary", icon: "book" },
  { view: "practice", icon: "dumbbell" },
  { view: "settings", icon: "sliders" },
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
  const { state, course, actions, t } = useStore();
  return (
    <select
      className="course-switcher"
      value={course.id}
      aria-label={t.topbar.course}
      onChange={(e) => (e.target.value === "manage" ? onManage() : actions.setActiveCourse(e.target.value))}
    >
      {state.courses.map((c) => {
        const from = findLanguage(state.customLanguages, c.sourceLang);
        const to = findLanguage(state.customLanguages, c.targetLang);
        return (
          <option key={c.id} value={c.id}>
            {from.emoji} → {to.emoji} {capitalize(languageName(t, to))}
          </option>
        );
      })}
      <option value="manage">{t.topbar.manageCourses}</option>
    </select>
  );
}

/** Flips the interface between Swedish and English. Shows the language it switches to. */
function LanguageToggle() {
  const { t, actions } = useStore();
  const other: UiLanguage = t.code === "sv" ? "en" : "sv";
  const label = t.topbar.switchTo(DICTS[other].selfName);
  return (
    <button
      className="lang-toggle"
      onClick={() => actions.updateSettings({ uiLanguage: other })}
      aria-label={label}
      title={label}
    >
      {DICTS[other].short}
    </button>
  );
}

export function App() {
  const { streak, xpToday, state, t } = useStore();
  const [view, navigate] = useHashView();
  const [session, setSession] = useState<ExerciseMode | null>(null);

  const [seeding, setSeeding] = useState(false);

  if (session) return <Session mode={session} onExit={() => setSession(null)} />;
  if (seeding) return <Seeder onExit={() => setSeeding(false)} />;

  const goalMet = xpToday >= state.settings.dailyGoal;
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="logo" onClick={() => navigate("home")}>
            <span className="logo-mark" aria-hidden="true">
              文
            </span>
            Langy
          </button>
          <nav className="nav" aria-label={t.nav.label}>
            {NAV.map((item) => (
              <button
                key={item.view}
                className={`nav-item${view === item.view ? " is-active" : ""}`}
                aria-current={view === item.view ? "page" : undefined}
                onClick={() => navigate(item.view)}
              >
                <Icon name={item.icon} size={18} />
                <span>{t.nav[item.view]}</span>
              </button>
            ))}
          </nav>
          <div className="topbar-status">
            <CourseSwitcher onManage={() => navigate("settings")} />
            <LanguageToggle />
            <span className={`chip chip-streak${streak > 0 ? " is-lit" : ""}`} title={t.topbar.streak(streak)}>
              <Icon name="flame" size={18} /> {streak}
            </span>
            <span className={`chip chip-xp${goalMet ? " is-lit" : ""}`} title={t.topbar.xpToday}>
              <Icon name="bolt" size={18} /> {xpToday}
            </span>
          </div>
        </div>
      </header>

      <main className="main">
        {view === "home" && <Home onStart={setSession} onNavigate={navigate} onSeed={() => setSeeding(true)} />}
        {view === "glossary" && <Glossary onSeed={() => setSeeding(true)} />}
        {view === "practice" && <Practice onStart={setSession} />}
        {view === "settings" && <Settings />}
      </main>
    </div>
  );
}
