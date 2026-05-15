/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type User = {
  id: string;
  name: string;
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
  date: string; // YYYY-MM-DD
  wakeTime?: string; // HH:mm
  sleepTime?: string; // HH:mm
  productivity?: number; // 0-10
  completedActivities: string[]; // checkbox activity IDs
  sliderValues: Record<string, number>; // slider activityId → value
  pointsEarned: number;
};

export type View = 'today' | 'history' | 'insights' | 'leaderboard' | 'manage';

export type LeaderboardEntry = {
  userId: string;
  name: string;
  weeklyPoints: number;
  monthlyPoints: number;
  totalPoints: number;
  streak: number;
  completionRate: number;
  avgProductivity: number;
};

export const ICON_OPTIONS = [
  'Dumbbell', 'BookOpen', 'Footprints', 'Code', 'Brain',
  'Flame', 'Heart', 'Music', 'Palette', 'Pencil',
  'GraduationCap', 'Bike', 'Coffee', 'Salad', 'Pill',
] as const;
