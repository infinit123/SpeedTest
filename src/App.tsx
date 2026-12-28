import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { ErgonomicsView } from './components/ErgonomicsView';
import { ProgressView } from './components/ProgressView';
import { TypingArea } from './components/TypingArea';
import type { KeyStatsMap, TestResult, UserSettings, ViewId } from './types';
import {
  clearAllStorage,
  computeTodayCount,
  loadHistory,
  loadKeyStats,
  loadSettings,
  mergeKeyStats,
  saveHistory,
  saveKeyStats,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: { id: ViewId; label: string }[] = [
  { id: 'antrenament', label: 'Antrenament' },
  { id: 'progres', label: 'Progres' },
  { id: 'ergonomie', label: 'Ergonomie' },
];

function viewFromHash(): ViewId {
  const hash = window.location.hash.replace('#', '').toLowerCase();
  if (hash === 'progres') return 'progres';
  if (hash === 'ergonomie') return 'ergonomie';
  return 'antrenament';
}

export default function App() {
  const [view, setView] = useState<ViewId>(() => viewFromHash());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [history, setHistory] = useState<TestResult[]>(() => loadHistory());
  const [keyStats, setKeyStats] = useState<KeyStatsMap>(() => loadKeyStats());
  const [externalWeakKeys, setExternalWeakKeys] = useState<string[] | null>(null);

  // Sincronizează clasa .dark pe elementul <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Navigare prin hash pentru compatibilitate curată pe GitHub Pages
  useEffect(() => {
    const onHashChange = () => setView(viewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: ViewId) => {
    setView(next);
    if (window.location.hash !== `#${next}`) {
      window.location.hash = next;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleCompleteTest = useCallback((result: TestResult) => {
    setHistory((prev) => {
      const next = [result, ...prev];
      saveHistory(next);
      return next;
    });
    setKeyStats((prev) => {
      const next = mergeKeyStats(prev, result.keyHits, result.keyErrors);
      saveKeyStats(next);
      return next;
    });
  }, []);

  const handleDeleteResult = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    setKeyStats({});
    clearAllStorage();
  }, []);

  const handlePracticeWeakKeys = useCallback(
    (keys: string[]) => {
      setExternalWeakKeys(keys);
      setSettings((prev) => ({ ...prev, weakKeysMode: true }));
      navigate('antrenament');
    },
    [navigate],
  );

  const todayCount = useMemo(() => computeTodayCount(history), [history]);
  const bestCpm = useMemo(
    () => (history.length > 0 ? Math.max(...history.map((r) => r.cpm)) : 0),
    [history],
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {/* Bară superioară curată — 3 zone */}
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
          {/* Zona 1: Brand */}
          <button
            type="button"
            onClick={() => navigate('antrenament')}
            className="focus-ring shrink-0 cursor-pointer whitespace-nowrap rounded-md text-lg font-semibold tracking-tight text-ink"
          >
            TastaRapida
          </button>

          {/* Zona 2: Navigare */}
          <nav
            className="flex items-center gap-4 text-sm sm:gap-7"
            aria-label="Navigare principală"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`focus-ring relative shrink-0 cursor-pointer whitespace-nowrap py-1.5 font-medium transition-colors ${
                    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute right-0 -bottom-[17px] left-0 h-[2px] rounded-full bg-accent"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zona 3: Acțiune temă */}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={
              settings.theme === 'dark'
                ? 'Comută la modul luminos'
                : 'Comută la modul întunecat'
            }
            title={
              settings.theme === 'dark'
                ? 'Comută la modul luminos'
                : 'Comută la modul întunecat'
            }
            className="focus-ring inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface text-ink-muted transition-colors hover:bg-surface-elevated hover:text-ink"
          >
            {settings.theme === 'dark' ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Conținut principal */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
        {view === 'antrenament' && (
          <TypingArea
            settings={settings}
            keyStats={keyStats}
            todayCount={todayCount}
            bestCpm={bestCpm}
            onUpdateSettings={handleUpdateSettings}
            onCompleteTest={handleCompleteTest}
            onGoProgress={() => navigate('progres')}
            externalWeakKeys={externalWeakKeys}
            onClearExternalWeakKeys={() => setExternalWeakKeys(null)}
          />
        )}

        {view === 'progres' && (
          <div className="w-full self-start">
            <ProgressView
              history={history}
              keyStats={keyStats}
              dailyGoal={settings.dailyGoal}
              onChangeDailyGoal={(dailyGoal) => handleUpdateSettings({ dailyGoal })}
              onDeleteResult={handleDeleteResult}
              onClearHistory={handleClearHistory}
              onPracticeWeakKeys={handlePracticeWeakKeys}
              onStartTraining={() => navigate('antrenament')}
            />
          </div>
        )}

        {view === 'ergonomie' && (
          <div className="w-full self-start">
            <ErgonomicsView />
          </div>
        )}
      </main>

      {/* Subsol minimalist */}
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-ink-subtle sm:px-6">
          <span>TastaRapida · Antrenament de viteză în limba română</span>
          <span>Scorurile sunt salvate local în browser</span>
        </div>
      </footer>
    </div>
  );
}
