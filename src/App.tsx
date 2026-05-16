import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Settings, Calendar as CalendarIcon, History as HistoryIcon, BarChart3, Trophy } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { supabase } from './lib/supabase';
import {
  getProfile, createProfile, seedDefaultActivities,
  fetchActivities, insertActivity, updateActivityCloud,
  fetchLogs, upsertLog, fetchAllProfiles, fetchAllLogs, signOut,
  updateTargets,
} from './lib/database';
import { calculateDayPoints, buildCloudLeaderboard } from './points';
import type { View, UserProfile, UserTargets, Activity, DailyLog, LeaderboardEntry } from './types';

import AuthScreen from './components/AuthScreen';
import OnboardingGoals from './components/OnboardingGoals';
import TodayView from './components/TodayView';
import HistoryView from './components/HistoryView';
import InsightsView from './components/InsightsView';
import LeaderboardView from './components/LeaderboardView';
import ManageView from './components/ManageView';

type AuthState = 'loading' | 'unauthenticated' | 'onboarding' | 'ready';

export default function App() {
  // Auth
  const [authState, setAuthState] = useState<AuthState>('loading');
  const [authId, setAuthId] = useState<string | null>(null);
  const [authMeta, setAuthMeta] = useState<{ name: string; avatar?: string }>({ name: '' });
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // App state
  const [activeView, setActiveView] = useState<View>('today');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [wakeTime, setWakeTime] = useState('');
  const [sleepTime, setSleepTime] = useState('');
  const [productivity, setProductivity] = useState(0);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [saveToast, setSaveToast] = useState(false);

  // ── Auth listener ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setAuthId(session.user.id);
        setAuthMeta({
          name: session.user.user_metadata?.full_name ?? session.user.email?.split('@')[0] ?? '',
          avatar: session.user.user_metadata?.avatar_url,
        });
      } else {
        setAuthState('unauthenticated');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setAuthId(session.user.id);
        setAuthMeta({
          name: session.user.user_metadata?.full_name ?? '',
          avatar: session.user.user_metadata?.avatar_url,
        });
      } else {
        setAuthId(null);
        setProfile(null);
        setAuthState('unauthenticated');
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // ── Load profile when authId changes ──
  useEffect(() => {
    if (!authId) return;
    (async () => {
      const p = await getProfile(authId);
      if (p) { setProfile(p); setAuthState('ready'); }
      else setAuthState('onboarding');
    })();
  }, [authId]);

  // ── Load user data when profile is ready ──
  useEffect(() => {
    if (authState !== 'ready' || !profile) return;
    (async () => {
      const [acts, userLogs] = await Promise.all([fetchActivities(profile.id), fetchLogs(profile.id)]);
      setActivities(acts);
      setLogs(userLogs);
      refreshLeaderboard();
    })();
  }, [authState, profile?.id]);

  // ── Load selected day ──
  useEffect(() => {
    if (!profile) return;
    const ds = format(selectedDate, 'yyyy-MM-dd');
    const existing = logs.find(l => l.date === ds);
    if (existing) {
      setWakeTime(existing.wakeTime ?? '');
      setSleepTime(existing.sleepTime ?? '');
      setProductivity(existing.productivity ?? 0);
      setCompletedIds(existing.completedActivities);
      setSliderValues(existing.sliderValues ?? {});
    } else {
      const last = [...logs].sort((a, b) => b.date.localeCompare(a.date))[0];
      setWakeTime(last?.wakeTime ?? '');
      setSleepTime(last?.sleepTime ?? '');
      setProductivity(0);
      setCompletedIds([]);
      setSliderValues({});
    }
  }, [selectedDate, profile?.id, logs.length]);

  const refreshLeaderboard = useCallback(async () => {
    const [profiles, allLogs] = await Promise.all([fetchAllProfiles(), fetchAllLogs()]);
    setLeaderboard(buildCloudLeaderboard(profiles, allLogs));
  }, []);

  // ── Handlers ──
  const handleOnboardingComplete = useCallback(async (name: string, goals: string[]) => {
    if (!authId) return;
    await createProfile({ id: authId, name, avatarUrl: authMeta.avatar, goals });
    await seedDefaultActivities(authId);
    const p = await getProfile(authId);
    if (p) { setProfile(p); setAuthState('ready'); }
  }, [authId, authMeta.avatar]);

  const toggleActivity = useCallback((id: string) => {
    setCompletedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const handleSetSlider = useCallback((id: string, value: number) => {
    setSliderValues(prev => ({ ...prev, [id]: value }));
  }, []);

  const handleUpdateActivities = useCallback(async (updated: Activity[]) => {
    if (!profile) return;
    setActivities(updated);
    // Find new or toggled activities and sync
    for (const a of updated) {
      const existing = activities.find(e => e.id === a.id);
      if (!existing) await insertActivity(a).catch(() => {});
      else if (existing.active !== a.active) await updateActivityCloud(a.id, { active: a.active }).catch(() => {});
    }
  }, [profile, activities]);

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
    setActiveView('today');
  }, []);

  const handleSaveDay = useCallback(async () => {
    if (!profile) return;
    const ds = format(selectedDate, 'yyyy-MM-dd');
    const active = activities.filter(a => a.active);
    const checkboxActs = active.filter(a => a.type === 'checkbox');
    const sliderActs = active.filter(a => a.type === 'slider');
    const validCompleted = (Array.from(new Set(completedIds)) as string[]).filter(id => checkboxActs.some(a => a.id === id));
    const validSliders: Record<string, number> = {};
    for (const sa of sliderActs) validSliders[sa.id] = sliderValues[sa.id] ?? 0;

    const completedCount = validCompleted.length + sliderActs.filter(a => (validSliders[a.id] ?? 0) > 0).length;

    const log: DailyLog = {
      id: crypto.randomUUID?.() ?? `${Date.now()}`,
      userId: profile.id, date: ds,
      wakeTime: wakeTime || undefined, sleepTime: sleepTime || undefined,
      productivity,
      completedActivities: validCompleted,
      sliderValues: validSliders,
      pointsEarned: 0,
      completedCount,
      totalActivities: active.length,
    };
    log.pointsEarned = calculateDayPoints(log, activities, logs);

    // Optimistic update
    const updated = [...logs.filter(l => l.date !== ds), log];
    setLogs(updated);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);

    // Cloud write
    await upsertLog(log).catch(() => {});
    refreshLeaderboard();
  }, [profile, selectedDate, activities, completedIds, sliderValues, wakeTime, sleepTime, productivity, logs, refreshLeaderboard]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    setProfile(null);
    setAuthState('unauthenticated');
  }, []);

  // Debounced target save
  const targetTimer = useRef<ReturnType<typeof setTimeout>>();
  const handleUpdateTargets = useCallback((t: UserTargets) => {
    if (!profile) return;
    setProfile({ ...profile, targets: t });
    clearTimeout(targetTimer.current);
    targetTimer.current = setTimeout(() => {
      updateTargets(profile.id, t).catch(() => {});
    }, 800);
  }, [profile]);

  // ── Render ──
  if (authState === 'loading') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (authState === 'unauthenticated') return <AuthScreen />;

  if (authState === 'onboarding') {
    return <OnboardingGoals userName={authMeta.name} avatarUrl={authMeta.avatar} onComplete={handleOnboardingComplete} />;
  }

  const viewTitle = activeView === 'today' ? 'Tracker' : activeView === 'history' ? 'History' : activeView === 'insights' ? 'Insights' : activeView === 'leaderboard' ? 'Leaderboard' : activeView === 'manage' ? 'Settings' : 'Tracker';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center">
      <header className="w-full max-w-lg sticky top-0 z-50 bg-background/80 backdrop-blur-xl px-6 pt-[max(16px,env(safe-area-inset-top))] pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {profile?.avatarUrl ? (
            <img src={profile.avatarUrl} alt="" className="w-10 h-10 rounded-full border border-white/10" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-primary/10 border border-white/5 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">{profile?.name?.[0]?.toUpperCase() ?? 'D'}</span>
            </div>
          )}
          <h1 className="text-xl font-semibold tracking-tight text-primary">{viewTitle}</h1>
        </div>
      </header>

      <main className="w-full max-w-lg px-6 pt-2 pb-[calc(100px+env(safe-area-inset-bottom,0px))] overflow-x-hidden">
        <AnimatePresence mode="wait">
          {activeView === 'today' && (
            <TodayView
              selectedDate={selectedDate}
              wakeTime={wakeTime} sleepTime={sleepTime} productivity={productivity}
              activities={activities} completedIds={completedIds} sliderValues={sliderValues}
              onSetWake={setWakeTime} onSetSleep={setSleepTime}
              onSetProductivity={setProductivity} onToggleActivity={toggleActivity}
              onSetSlider={handleSetSlider} onSave={handleSaveDay}
            />
          )}
          {activeView === 'history' && (
            <HistoryView logs={logs} activities={activities} selectedDate={selectedDate} onSelectDate={handleSelectDate} />
          )}
          {activeView === 'insights' && (
            <InsightsView logs={logs} activities={activities} goals={profile?.goals ?? []} targets={profile?.targets ?? {}} />
          )}
          {activeView === 'leaderboard' && (
            <LeaderboardView entries={leaderboard} currentUserId={profile?.id ?? ''} />
          )}
          {activeView === 'manage' && (
            <ManageView activities={activities} currentUserId={profile?.id ?? ''}
              targets={profile?.targets ?? {}}
              onUpdateActivities={handleUpdateActivities}
              onUpdateTargets={handleUpdateTargets}
              onSignOut={handleSignOut} />
          )}
        </AnimatePresence>
      </main>

      {saveToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-emerald-500/90 text-white px-6 py-3 rounded-full text-sm font-semibold shadow-2xl backdrop-blur-md">✓ Day saved & synced</div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-center" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
        <div className="w-[calc(100%-48px)] max-w-sm flex justify-around items-center py-2 px-4 mb-2 bg-surface/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
          {([
            { view: 'today' as View, Icon: CalendarIcon },
            { view: 'history' as View, Icon: HistoryIcon },
            { view: 'insights' as View, Icon: BarChart3 },
            { view: 'leaderboard' as View, Icon: Trophy },
            { view: 'manage' as View, Icon: Settings },
          ]).map(({ view, Icon }) => (
            <button key={view} onClick={() => { setActiveView(view); if (view === 'today') setSelectedDate(new Date()); }}
              className={`p-3 rounded-full transition-all duration-300 active:scale-90 ${activeView === view ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'}`}>
              <Icon size={20} />
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
