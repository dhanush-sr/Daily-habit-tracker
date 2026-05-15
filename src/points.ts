/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { DailyLog, Activity, LeaderboardEntry } from './types';
import { loadLogs, loadActivities, loadUsers } from './storage';

const MAX_DAILY_POINTS = 300;

// --- Points for a single day ---
export function calculateDayPoints(log: DailyLog, activities: Activity[], allLogs: DailyLog[]): number {
  const active = activities.filter(a => a.active);
  const checkboxActs = active.filter(a => a.type === 'checkbox');
  const sliderActs = active.filter(a => a.type === 'slider');
  const validCompleted = log.completedActivities.filter(id => checkboxActs.some(a => a.id === id));
  let pts = 0;

  // Checkbox: +10 per completed
  pts += validCompleted.length * 10;

  // Slider: (value / max) * 20 per slider activity
  for (const sa of sliderActs) {
    const val = log.sliderValues?.[sa.id] ?? 0;
    const max = sa.sliderMax || 10;
    pts += Math.round((val / max) * 20);
  }

  // Completion bonus (checkboxes only)
  const rate = checkboxActs.length > 0 ? validCompleted.length / checkboxActs.length : 0;
  if (rate >= 1.0) pts += 75;
  else if (rate >= 0.75) pts += 40;
  else if (rate >= 0.5) pts += 20;

  // Productivity bonus
  if ((log.productivity ?? 0) >= 8) pts += 20;

  // Sleep consistency: wake/sleep within 1hr of 7-day average
  if (log.wakeTime && log.sleepTime) {
    const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
    const recent = allLogs.filter(l => l.wakeTime && l.sleepTime).slice(-7);
    if (recent.length >= 3) {
      const avgW = recent.reduce((s, l) => s + toMin(l.wakeTime!), 0) / recent.length;
      const avgS = recent.reduce((s, l) => s + toMin(l.sleepTime!), 0) / recent.length;
      if (Math.abs(toMin(log.wakeTime) - avgW) <= 60 && Math.abs(toMin(log.sleepTime) - avgS) <= 60) {
        pts += 25;
      }
    }
  }

  // Streak bonus
  const streak = calculateStreak(allLogs, activities);
  if (streak > 0 && (streak + 1) % 7 === 0) pts += 50;

  return Math.min(pts, MAX_DAILY_POINTS);
}

// --- Streak: consecutive days with at least one activity completed ---
export function calculateStreak(logs: DailyLog[], activities: Activity[]): number {
  if (logs.length === 0) return 0;
  const activeCheckboxIds = new Set(activities.filter(a => a.active && a.type === 'checkbox').map(a => a.id));
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);

  for (let i = 0; i < sorted.length; i++) {
    const logDate = new Date(sorted[i].date + 'T00:00:00');
    const expected = new Date(today); expected.setDate(expected.getDate() - i); expected.setHours(0, 0, 0, 0);
    if (logDate.getTime() !== expected.getTime()) break;
    const hasCheckbox = sorted[i].completedActivities.some(id => activeCheckboxIds.has(id));
    const hasSlider = Object.keys(sorted[i].sliderValues || {}).some(id => (sorted[i].sliderValues[id] || 0) > 0);
    if (hasCheckbox || hasSlider) streak++;
    else break;
  }
  return streak;
}

// --- Completion rate for a log ---
export function getCompletionRate(log: DailyLog, activities: Activity[]): number {
  const checkboxActs = activities.filter(a => a.active && a.type === 'checkbox');
  if (checkboxActs.length === 0) return 0;
  return log.completedActivities.filter(id => checkboxActs.some(a => a.id === id)).length / checkboxActs.length;
}

// --- Leaderboard from real data ---
export function buildLeaderboard(): LeaderboardEntry[] {
  const users = loadUsers();
  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
  const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 30);

  return users.map(user => {
    const logs = loadLogs(user.id);
    const activities = loadActivities(user.id);
    const active = activities.filter(a => a.active);
    const weeklyLogs = logs.filter(l => new Date(l.date) >= weekAgo);
    const monthlyLogs = logs.filter(l => new Date(l.date) >= monthAgo);

    return {
      userId: user.id,
      name: user.name,
      weeklyPoints: weeklyLogs.reduce((s, l) => s + l.pointsEarned, 0),
      monthlyPoints: monthlyLogs.reduce((s, l) => s + l.pointsEarned, 0),
      totalPoints: logs.reduce((s, l) => s + l.pointsEarned, 0),
      streak: calculateStreak(logs, activities),
      completionRate: weeklyLogs.length > 0 && active.length > 0
        ? Math.round(weeklyLogs.reduce((s, l) => s + getCompletionRate(l, activities), 0) / weeklyLogs.length * 100) : 0,
      avgProductivity: weeklyLogs.length > 0
        ? parseFloat((weeklyLogs.reduce((s, l) => s + (l.productivity ?? 0), 0) / weeklyLogs.length).toFixed(1)) : 0,
    };
  }).sort((a, b) => b.weeklyPoints - a.weeklyPoints || b.streak - a.streak || b.completionRate - a.completionRate);
}
