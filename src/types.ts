export type UserTargets = {
  preferredWakeTime?: string;  // HH:mm
  preferredSleepTime?: string; // HH:mm
  targetProductivity?: number; // 0-10
  targetCompletionRate?: number; // 0-100
};

export type UserProfile = {
  id: string;
  name: string;
  avatarUrl?: string;
  goals: string[];
  targets: UserTargets;
  createdAt: string;
};

export type ActivityType = 'checkbox' | 'slider';

export type Activity = {
  id: string;
  userId: string;
  name: string;
  icon: string;
  type: ActivityType;
  active: boolean;
  createdAt: string;
  sliderMin?: number;
  sliderMax?: number;
};

export type DailyLog = {
  id: string;
  userId: string;
  date: string;
  wakeTime?: string;
  sleepTime?: string;
  productivity?: number;
  completedActivities: string[];
  sliderValues: Record<string, number>;
  pointsEarned: number;
  completedCount?: number;
  totalActivities?: number;
};

export type View = 'today' | 'history' | 'insights' | 'leaderboard' | 'manage';

export type LeaderboardEntry = {
  userId: string;
  name: string;
  avatarUrl?: string;
  weeklyPoints: number;
  monthlyPoints: number;
  totalPoints: number;
  streak: number;
  completionRate: number;
  avgProductivity: number;
};

export const GOAL_OPTIONS = [
  { id: 'sleep', label: 'Better Sleep', icon: '🌙' },
  { id: 'consistency', label: 'Consistency', icon: '🔥' },
  { id: 'fitness', label: 'Fitness', icon: '💪' },
  { id: 'productivity', label: 'Productivity', icon: '⚡' },
  { id: 'focus', label: 'Focus', icon: '🎯' },
  { id: 'clarity', label: 'Mental Clarity', icon: '🧠' },
  { id: 'reading', label: 'Reading More', icon: '📚' },
  { id: 'screentime', label: 'Less Screen Time', icon: '📵' },
  { id: 'discipline', label: 'Discipline', icon: '🏆' },
  { id: 'morning', label: 'Morning Routine', icon: '☀️' },
] as const;

export const ICON_OPTIONS = [
  'Dumbbell', 'BookOpen', 'Footprints', 'Code', 'Brain',
  'Flame', 'Heart', 'Music', 'Palette', 'Pencil',
  'GraduationCap', 'Bike', 'Coffee', 'Salad', 'Pill',
] as const;
