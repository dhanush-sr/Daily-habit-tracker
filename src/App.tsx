/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Settings, Calendar as CalendarIcon, History as HistoryIcon, BarChart3, Trophy } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import type { View, Activity, DailyLog, User, LeaderboardEntry } from './types';
import {
  loadUsers, createUser, getCurrentUserId, setCurrentUserId,
  loadActivities, saveActivitiesForUser,
  loadLogs, saveLog, generateId,
} from './storage';
import { calculateDayPoints, buildLeaderboard } from './points';
import ProfileSetup from './components/ProfileSetup';
import TodayView from './components/TodayView';
import HistoryView from './components/HistoryView';
import InsightsView from './components/InsightsView';
import LeaderboardView from './components/LeaderboardView';
import ManageView from './components/ManageView';

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUserId, setCurrentUser] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('today');

  // Selected date — defaults to today, can be changed from calendar
  const [selectedDate, setSelectedDate] = useState(new Date());

  // Daily metrics (top-level, not activities)
  const [wakeTime, setWakeTime] = useState('');
  const [sleepTime, setSleepTime] = useState('');
  const [productivity, setProductivity] = useState(0);

  // Checkbox habits & slider values
  const [activities, setActivities] = useState<Activity[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});

  // Persistent data
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [saveToast, setSaveToast] = useState(false);

  // --- Init ---
  useEffect(() => {
    const allUsers = loadUsers();
    setUsers(allUsers);
    const uid = getCurrentUserId();
    if (uid && allUsers.some(u => u.id === uid)) setCurrentUser(uid);
  }, []);

  // --- Load user data ---
  useEffect(() => {
    if (!currentUserId) return;
    setActivities(loadActivities(currentUserId));
    const userLogs = loadLogs(currentUserId);
    setLogs(userLogs);
    setLeaderboard(buildLeaderboard());
  }, [currentUserId]);

  // --- Load selected day's log (or reset to defaults) ---
  useEffect(() => {
    if (!currentUserId) return;
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const existing = logs.find(l => l.date === dateStr);
    if (existing) {
      setWakeTime(existing.wakeTime ?? '');
      setSleepTime(existing.sleepTime ?? '');
      setProductivity(existing.productivity ?? 0);
      setCompletedIds(existing.completedActivities);
      setSliderValues(existing.sliderValues ?? {});
    } else {
      const lastLog = [...logs].sort((a, b) => b.date.localeCompare(a.date))[0];
      setWakeTime(lastLog?.wakeTime ?? '');
      setSleepTime(lastLog?.sleepTime ?? '');
      setProductivity(0);
      setCompletedIds([]);
      setSliderValues({});
    }
  }, [selectedDate, currentUserId, logs.length]);

  // --- Handlers ---
  const handleCreateUser = useCallback((name: string) => {
    const user = createUser(name);
    setUsers(loadUsers());
    setCurrentUser(user.id);
    setCurrentUserId(user.id);
  }, []);

  const handleSwitchUser = useCallback((id: string) => {
    setCurrentUserId(id);
    setCurrentUser(id);
    setSelectedDate(new Date());
  }, []);

  const toggleActivity = useCallback((id: string) => {
    setCompletedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const handleSetSlider = useCallback((id: string, value: number) => {
    setSliderValues(prev => ({ ...prev, [id]: value }));
  }, []);

  const handleUpdateActivities = useCallback((updated: Activity[]) => {
    if (!currentUserId) return;
    setActivities(updated);
    saveActivitiesForUser(currentUserId, updated);
  }, [currentUserId]);

  const handleSelectDate = useCallback((date: Date) => {
    setSelectedDate(date);
    setActiveView('today');
  }, []);

  const handleSaveDay = useCallback(() => {
    if (!currentUserId) return;
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    const active = activities.filter(a => a.active);
    const checkboxActs = active.filter(a => a.type === 'checkbox');
    const sliderActs = active.filter(a => a.type === 'slider');
    const validCompleted = [...new Set(completedIds)].filter(id => checkboxActs.some(a => a.id === id));
    const validSliders: Record<string, number> = {};
    for (const sa of sliderActs) { validSliders[sa.id] = sliderValues[sa.id] ?? 0; }

    const log: DailyLog = {
      id: generateId(),
      userId: currentUserId,
      date: dateStr,
      wakeTime: wakeTime || undefined,
      sleepTime: sleepTime || undefined,
      productivity,
      completedActivities: validCompleted,
      sliderValues: validSliders,
      pointsEarned: 0,
    };

    log.pointsEarned = calculateDayPoints(log, activities, logs);

    saveLog(log);
    const updatedLogs = [...logs.filter(l => l.date !== dateStr), log];
    setLogs(updatedLogs);
    setLeaderboard(buildLeaderboard());
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  }, [currentUserId, selectedDate, activities, completedIds, sliderValues, wakeTime, sleepTime, productivity, logs]);

  // --- No user yet ---
  if (!currentUserId) return <ProfileSetup onCreateUser={handleCreateUser} />;

  const viewTitle = activeView === 'today' ? 'Tracker' : activeView === 'history' ? 'History' : activeView === 'insights' ? 'Insights' : activeView === 'leaderboard' ? 'Leaderboard' : 'Tracker';

  return (
    <div className="min-h-screen bg-background flex flex-col items-center">
      <header className="w-full max-w-lg sticky top-0 z-50 bg-background/80 backdrop-blur-xl px-6 py-4 flex items-center justify-between safe-top">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-white/5 flex items-center justify-center">
            <span className="text-sm font-bold text-primary">{users.find(u => u.id === currentUserId)?.name[0]?.toUpperCase() || 'Z'}</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-primary">{viewTitle}</h1>
        </div>
        <button onClick={() => setActiveView('manage')} className="p-2 hover:bg-surface-container rounded-full transition-colors active:scale-95">
          <Settings size={20} className="text-on-surface-variant" />
        </button>
      </header>

      <main className="w-full max-w-lg px-6 pt-2 pb-32 overflow-x-hidden">
        <AnimatePresence mode="wait">
          {activeView === 'today' && (
            <TodayView
              selectedDate={selectedDate}
              wakeTime={wakeTime} sleepTime={sleepTime} productivity={productivity}
              activities={activities} completedIds={completedIds} sliderValues={sliderValues}
              onSetWake={setWakeTime} onSetSleep={setSleepTime}
              onSetProductivity={setProductivity} onToggleActivity={toggleActivity}
              onSetSlider={handleSetSlider}
              onManage={() => setActiveView('manage')} onSave={handleSaveDay}
            />
          )}
          {activeView === 'history' && (
            <HistoryView logs={logs} activities={activities} selectedDate={selectedDate} onSelectDate={handleSelectDate} />
          )}
          {activeView === 'insights' && (
            <InsightsView logs={logs} activities={activities} />
          )}
          {activeView === 'leaderboard' && (
            <LeaderboardView entries={leaderboard} currentUserId={currentUserId} />
          )}
          {activeView === 'manage' && (
            <ManageView activities={activities} users={users} currentUserId={currentUserId}
              onUpdateActivities={handleUpdateActivities} onCreateUser={handleCreateUser}
              onSwitchUser={handleSwitchUser} onBack={() => setActiveView('today')} />
          )}
        </AnimatePresence>
      </main>

      {saveToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] bg-emerald-500/90 text-white px-6 py-3 rounded-full text-sm font-semibold shadow-2xl backdrop-blur-md">✓ Day saved</div>
      )}

      <nav className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[calc(100%-48px)] max-w-sm z-50 flex justify-around items-center py-2 px-4 bg-surface/80 backdrop-blur-2xl border border-white/10 rounded-full shadow-[0_20px_50px_rgba(0,0,0,0.5)] safe-bottom">
        {([
          { view: 'today' as View, Icon: CalendarIcon },
          { view: 'history' as View, Icon: HistoryIcon },
          { view: 'insights' as View, Icon: BarChart3 },
          { view: 'leaderboard' as View, Icon: Trophy },
        ]).map(({ view, Icon }) => (
          <button key={view} onClick={() => { setActiveView(view); if (view === 'today') setSelectedDate(new Date()); }}
            className={`p-3 rounded-full transition-all duration-300 active:scale-90 ${activeView === view ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-primary'}`}>
            <Icon size={20} />
          </button>
        ))}
      </nav>
    </div>
  );
}
