import type { DailyLog, Activity, UserProfile, LeaderboardEntry } from './types';

const MAX_DAILY_POINTS = 300;

export function calculateDayPoints(log: DailyLog, activities: Activity[], allLogs: DailyLog[]): number {
  const active = activities.filter(a => a.active);
  const checkboxActs = active.filter(a => a.type === 'checkbox');
  const sliderActs = active.filter(a => a.type === 'slider');
  const validCompleted = log.completedActivities.filter(id => checkboxActs.some(a => a.id === id));
  let pts = 0;

  pts += validCompleted.length * 10;

  for (const sa of sliderActs) {
    const val = log.sliderValues?.[sa.id] ?? 0;
    pts += Math.round((val / (sa.sliderMax || 10)) * 20);
  }

  const rate = checkboxActs.length > 0 ? validCompleted.length / checkboxActs.length : 0;
  if (rate >= 1.0) pts += 75;
  else if (rate >= 0.75) pts += 40;
  else if (rate >= 0.5) pts += 20;

  if ((log.productivity ?? 0) >= 8) pts += 20;

  if (log.wakeTime && log.sleepTime) {
    const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h || 0) * 60 + (m || 0); };
    const recent = allLogs.filter(l => l.wakeTime && l.sleepTime).slice(-7);
    if (recent.length >= 3) {
      const avgW = recent.reduce((s, l) => s + toMin(l.wakeTime!), 0) / recent.length;
      const avgS = recent.reduce((s, l) => s + toMin(l.sleepTime!), 0) / recent.length;
      if (Math.abs(toMin(log.wakeTime) - avgW) <= 60 && Math.abs(toMin(log.sleepTime) - avgS) <= 60) pts += 25;
    }
  }

  const streak = calculateStreak(allLogs);
  if (streak > 0 && (streak + 1) % 7 === 0) pts += 50;

  return Math.min(pts, MAX_DAILY_POINTS);
}

export function calculateStreak(logs: DailyLog[]): number {
  if (!logs.length) return 0;
  const sorted = [...logs].sort((a, b) => b.date.localeCompare(a.date));
  let streak = 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  for (let i = 0; i < sorted.length; i++) {
    const ld = new Date(sorted[i].date + 'T00:00:00');
    const exp = new Date(today); exp.setDate(exp.getDate() - i); exp.setHours(0, 0, 0, 0);
    if (ld.getTime() !== exp.getTime()) break;
    const hasAny = sorted[i].completedActivities.length > 0 || Object.values(sorted[i].sliderValues || {}).some(v => v > 0);
    if (hasAny) streak++; else break;
  }
  return streak;
}

export function getCompletionRate(log: DailyLog, activities: Activity[]): number {
  const cb = activities.filter(a => a.active && a.type === 'checkbox');
  if (!cb.length) return 0;
  return log.completedActivities.filter(id => cb.some(a => a.id === id)).length / cb.length;
}

/** Build leaderboard from cloud data — all profiles + all logs */
export function buildCloudLeaderboard(profiles: UserProfile[], allLogs: DailyLog[]): LeaderboardEntry[] {
  const now = new Date();
  const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
  const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 30);

  return profiles.map(user => {
    const logs = allLogs.filter(l => l.userId === user.id);
    const weekly = logs.filter(l => new Date(l.date) >= weekAgo);
    const monthly = logs.filter(l => new Date(l.date) >= monthAgo);

    const weeklyCompletion = weekly.length > 0
      ? Math.round(weekly.reduce((s, l) => {
          const total = l.totalActivities || 1;
          return s + ((l.completedCount ?? 0) / total);
        }, 0) / weekly.length * 100) : 0;

    return {
      userId: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      weeklyPoints: weekly.reduce((s, l) => s + l.pointsEarned, 0),
      monthlyPoints: monthly.reduce((s, l) => s + l.pointsEarned, 0),
      totalPoints: logs.reduce((s, l) => s + l.pointsEarned, 0),
      streak: calculateStreak(logs),
      completionRate: weeklyCompletion,
      avgProductivity: weekly.length > 0
        ? parseFloat((weekly.reduce((s, l) => s + (l.productivity ?? 0), 0) / weekly.length).toFixed(1)) : 0,
    };
  }).sort((a, b) => b.weeklyPoints - a.weeklyPoints || b.streak - a.streak || b.completionRate - a.completionRate);
}
