import { supabase } from './supabase';
import type { UserProfile, UserTargets, Activity, DailyLog } from '../types';

// ── Auth ──────────────────────────────────────────────
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  });
  if (error) throw error;
}

export async function signOut() {
  await supabase.auth.signOut();
}

// ── Profiles ──────────────────────────────────────────
export async function getProfile(userId: string): Promise<UserProfile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', userId).single();
  return data ? mapProfile(data) : null;
}

export async function createProfile(p: { id: string; name: string; avatarUrl?: string; goals: string[] }) {
  const { error } = await supabase.from('profiles').insert({
    id: p.id, name: p.name, avatar_url: p.avatarUrl ?? null, goals: p.goals,
  });
  if (error) throw error;
}

export async function fetchAllProfiles(): Promise<UserProfile[]> {
  const { data } = await supabase.from('profiles').select('*');
  return (data ?? []).map(mapProfile);
}

export async function updateTargets(userId: string, targets: UserTargets) {
  const { error } = await supabase.from('profiles').update({ targets }).eq('id', userId);
  if (error) throw error;
}

function mapProfile(r: any): UserProfile {
  return { id: r.id, name: r.name, avatarUrl: r.avatar_url, goals: r.goals ?? [], targets: r.targets ?? {}, createdAt: r.created_at };
}

// ── Activities ────────────────────────────────────────
export async function fetchActivities(userId: string): Promise<Activity[]> {
  const { data } = await supabase.from('activities').select('*').eq('user_id', userId).order('created_at');
  return (data ?? []).map(mapActivity);
}

export async function insertActivity(a: Activity) {
  const { error } = await supabase.from('activities').insert({
    id: a.id, user_id: a.userId, name: a.name, icon: a.icon,
    type: a.type, active: a.active, slider_min: a.sliderMin ?? 0, slider_max: a.sliderMax ?? 10,
  });
  if (error) throw error;
}

export async function updateActivityCloud(id: string, updates: Partial<{ active: boolean }>) {
  const { error } = await supabase.from('activities').update(updates).eq('id', id);
  if (error) throw error;
}

export async function seedDefaultActivities(userId: string) {
  const defaults = [
    { user_id: userId, name: 'Gym', icon: 'Dumbbell', type: 'checkbox', active: true },
    { user_id: userId, name: 'Reading', icon: 'BookOpen', type: 'checkbox', active: true },
    { user_id: userId, name: 'Walk', icon: 'Footprints', type: 'checkbox', active: true },
  ];
  const { error } = await supabase.from('activities').insert(defaults);
  if (error) throw error;
}

function mapActivity(r: any): Activity {
  return {
    id: r.id, userId: r.user_id, name: r.name, icon: r.icon,
    type: r.type, active: r.active, createdAt: r.created_at,
    sliderMin: r.slider_min, sliderMax: r.slider_max,
  };
}

// ── Daily Logs ────────────────────────────────────────
export async function fetchLogs(userId: string): Promise<DailyLog[]> {
  const { data } = await supabase.from('daily_logs').select('*').eq('user_id', userId).order('date', { ascending: false });
  return (data ?? []).map(mapLog);
}

export async function fetchAllLogs(): Promise<DailyLog[]> {
  const { data } = await supabase.from('daily_logs').select('*').order('date', { ascending: false });
  return (data ?? []).map(mapLog);
}

export async function upsertLog(log: DailyLog) {
  const { error } = await supabase.from('daily_logs').upsert({
    user_id: log.userId, date: log.date,
    wake_time: log.wakeTime ?? null, sleep_time: log.sleepTime ?? null,
    productivity: log.productivity ?? 0,
    completed_activities: log.completedActivities,
    slider_values: log.sliderValues,
    points_earned: log.pointsEarned,
    completed_count: log.completedCount ?? 0,
    total_activities: log.totalActivities ?? 0,
  }, { onConflict: 'user_id,date' });
  if (error) throw error;
}

function mapLog(r: any): DailyLog {
  return {
    id: r.id, userId: r.user_id, date: r.date,
    wakeTime: r.wake_time, sleepTime: r.sleep_time,
    productivity: r.productivity ?? 0,
    completedActivities: r.completed_activities ?? [],
    sliderValues: r.slider_values ?? {},
    pointsEarned: r.points_earned ?? 0,
    completedCount: r.completed_count ?? 0,
    totalActivities: r.total_activities ?? 0,
  };
}
