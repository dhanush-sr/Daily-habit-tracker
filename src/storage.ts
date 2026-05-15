/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User, Activity, DailyLog } from './types';

const KEYS = {
  USERS: 'zenith-users',
  ACTIVITIES: 'zenith-activities',
  DAILY_LOGS: 'zenith-daily-logs',
  CURRENT_USER: 'zenith-current-user',
} as const;

function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch { return fallback; }
}

function setJSON<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// --- Users ---
export function loadUsers(): User[] { return getJSON(KEYS.USERS, []); }
export function saveUsers(users: User[]): void { setJSON(KEYS.USERS, users); }

export function createUser(name: string): User {
  const user: User = { id: generateId(), name, createdAt: new Date().toISOString() };
  const users = loadUsers();
  users.push(user);
  saveUsers(users);
  setCurrentUserId(user.id);

  // Seed default activities
  const defaults: Activity[] = [
    { id: generateId(), userId: user.id, name: 'Gym', icon: 'Dumbbell', type: 'checkbox', active: true, createdAt: user.createdAt },
    { id: generateId(), userId: user.id, name: 'Reading', icon: 'BookOpen', type: 'checkbox', active: true, createdAt: user.createdAt },
    { id: generateId(), userId: user.id, name: 'Walk', icon: 'Footprints', type: 'checkbox', active: true, createdAt: user.createdAt },
  ];
  const all = loadAllActivities();
  saveAllActivities([...all, ...defaults]);

  return user;
}

export function getCurrentUserId(): string | null { return localStorage.getItem(KEYS.CURRENT_USER); }
export function setCurrentUserId(id: string): void { localStorage.setItem(KEYS.CURRENT_USER, id); }

// --- Activities ---
export function loadAllActivities(): Activity[] { return getJSON(KEYS.ACTIVITIES, []); }
export function loadActivities(userId: string): Activity[] { return loadAllActivities().filter(a => a.userId === userId); }
export function saveAllActivities(activities: Activity[]): void { setJSON(KEYS.ACTIVITIES, activities); }

export function saveActivitiesForUser(userId: string, userActivities: Activity[]): void {
  const all = loadAllActivities().filter(a => a.userId !== userId);
  saveAllActivities([...all, ...userActivities]);
}

// --- Daily Logs ---
export function loadAllLogs(): DailyLog[] { return getJSON(KEYS.DAILY_LOGS, []); }
export function loadLogs(userId: string): DailyLog[] { return loadAllLogs().filter(l => l.userId === userId); }

export function getLog(userId: string, date: string): DailyLog | undefined {
  return loadAllLogs().find(l => l.userId === userId && l.date === date);
}

export function saveLog(log: DailyLog): void {
  const all = loadAllLogs();
  const idx = all.findIndex(l => l.userId === log.userId && l.date === log.date);
  if (idx >= 0) all[idx] = log; else all.push(log);
  setJSON(KEYS.DAILY_LOGS, all);
}

export { generateId };
