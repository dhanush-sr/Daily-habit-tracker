/**
 * Consistency Engine — Circular time math, deviation scoring, trend analysis
 * All calculations use real user data, no fake values.
 */
import type { DailyLog, UserTargets } from '../types';

// ── Time Utilities (midnight-safe) ─────────────────────

/** Convert HH:mm to minutes from midnight */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Convert minutes back to HH:mm */
export function minutesToTime(mins: number): string {
  const m = ((mins % 1440) + 1440) % 1440; // normalize
  return `${Math.floor(m / 60)}:${Math.round(m % 60).toString().padStart(2, '0')}`;
}

/**
 * Circular average for times that may cross midnight.
 * Uses angular mean: converts to radians on a 24h circle,
 * averages sin/cos components, then converts back.
 */
export function circularTimeAverage(times: string[]): number {
  if (!times.length) return 0;
  const mins = times.map(timeToMinutes);
  const TAU = 2 * Math.PI;
  let sinSum = 0, cosSum = 0;
  for (const m of mins) {
    const angle = (m / 1440) * TAU;
    sinSum += Math.sin(angle);
    cosSum += Math.cos(angle);
  }
  let avg = Math.atan2(sinSum / mins.length, cosSum / mins.length);
  if (avg < 0) avg += TAU;
  return Math.round((avg / TAU) * 1440);
}

/**
 * Circular distance between two times (handles midnight wrap).
 * Returns absolute minutes, always ≤ 720 (12 hours).
 */
export function circularTimeDiff(a: number, b: number): number {
  const diff = Math.abs(a - b);
  return Math.min(diff, 1440 - diff);
}

// ── Consistency Scoring ────────────────────────────────

/**
 * Score a single deviation from target (0-100).
 * ≤15 min = 100, ≤30 min = 85, ≤60 min = 60, ≤120 min = 30, >120 min = 0
 */
export function deviationToScore(deviationMinutes: number): number {
  if (deviationMinutes <= 15) return 100;
  if (deviationMinutes <= 30) return 85;
  if (deviationMinutes <= 45) return 70;
  if (deviationMinutes <= 60) return 55;
  if (deviationMinutes <= 90) return 35;
  if (deviationMinutes <= 120) return 15;
  return 0;
}

/** Label for a deviation score */
export function deviationLabel(score: number): string {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 55) return 'Moderate';
  if (score >= 35) return 'Fair';
  return 'Poor';
}

// ── Metric Calculations ────────────────────────────────

export interface ConsistencyMetrics {
  // Averages
  avgWake: number;        // minutes from midnight
  avgSleep: number;       // minutes from midnight
  avgProductivity: number;
  avgCompletion: number;  // 0-100

  // Consistency scores (0-100)
  wakeConsistency: number;
  sleepConsistency: number;
  productivityConsistency: number;
  completionConsistency: number;

  // Goal adherence (0-100, -1 if no target set)
  wakeAdherence: number;
  sleepAdherence: number;
  productivityAdherence: number;
  completionAdherence: number;

  // Deviation from target (minutes/value)
  avgWakeDeviation: number;
  avgSleepDeviation: number;

  // Trend (positive = improving, negative = worsening)
  wakeTrend: number;
  sleepTrend: number;
  productivityTrend: number;

  // Adherence day counts
  wakeDaysOnTarget: number;
  sleepDaysOnTarget: number;
  productivityDaysOnTarget: number;
  completionDaysOnTarget: number;
  totalDays: number;
}

/**
 * Calculate comprehensive consistency metrics from logs and targets.
 * Uses circular time math for wake/sleep.
 */
export function calculateConsistencyMetrics(
  logs: DailyLog[],
  targets: UserTargets,
  windowDays: number = 7,
): ConsistencyMetrics {
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const recent = sorted.slice(-windowDays);

  const defaults: ConsistencyMetrics = {
    avgWake: 0, avgSleep: 0, avgProductivity: 0, avgCompletion: 0,
    wakeConsistency: 0, sleepConsistency: 0, productivityConsistency: 0, completionConsistency: 0,
    wakeAdherence: -1, sleepAdherence: -1, productivityAdherence: -1, completionAdherence: -1,
    avgWakeDeviation: 0, avgSleepDeviation: 0,
    wakeTrend: 0, sleepTrend: 0, productivityTrend: 0,
    wakeDaysOnTarget: 0, sleepDaysOnTarget: 0, productivityDaysOnTarget: 0, completionDaysOnTarget: 0,
    totalDays: recent.length,
  };

  if (recent.length === 0) return defaults;

  // ── Wake/Sleep averages (circular) ──
  const wakeTimes = recent.filter(l => l.wakeTime).map(l => l.wakeTime!);
  const sleepTimes = recent.filter(l => l.sleepTime).map(l => l.sleepTime!);

  const avgWake = wakeTimes.length > 0 ? circularTimeAverage(wakeTimes) : 0;
  const avgSleep = sleepTimes.length > 0 ? circularTimeAverage(sleepTimes) : 0;

  // ── Productivity & completion averages ──
  const avgProductivity = recent.length > 0
    ? recent.reduce((s, l) => s + (l.productivity ?? 0), 0) / recent.length : 0;
  const avgCompletion = recent.length > 0
    ? recent.reduce((s, l) => {
        const total = l.totalActivities || 1;
        return s + ((l.completedCount ?? 0) / total) * 100;
      }, 0) / recent.length : 0;

  // ── Inter-day consistency (variance from own average) ──
  const wakeDeviations = wakeTimes.map(t => circularTimeDiff(timeToMinutes(t), avgWake));
  const sleepDeviations = sleepTimes.map(t => circularTimeDiff(timeToMinutes(t), avgSleep));
  const prodValues = recent.map(l => l.productivity ?? 0);
  const compValues = recent.map(l => {
    const total = l.totalActivities || 1;
    return ((l.completedCount ?? 0) / total) * 100;
  });

  const wakeConsistency = wakeDeviations.length > 0
    ? Math.round(wakeDeviations.reduce((s, d) => s + deviationToScore(d), 0) / wakeDeviations.length) : 0;
  const sleepConsistency = sleepDeviations.length > 0
    ? Math.round(sleepDeviations.reduce((s, d) => s + deviationToScore(d), 0) / sleepDeviations.length) : 0;

  const productivityConsistency = numericConsistency(prodValues, 10);
  const completionConsistency = numericConsistency(compValues, 100);

  // ── Target adherence ──
  let wakeAdherence = -1, sleepAdherence = -1, productivityAdherence = -1, completionAdherence = -1;
  let avgWakeDeviation = 0, avgSleepDeviation = 0;
  let wakeDaysOnTarget = 0, sleepDaysOnTarget = 0, productivityDaysOnTarget = 0, completionDaysOnTarget = 0;

  if (targets.preferredWakeTime && wakeTimes.length > 0) {
    const targetMin = timeToMinutes(targets.preferredWakeTime);
    const devs = wakeTimes.map(t => circularTimeDiff(timeToMinutes(t), targetMin));
    avgWakeDeviation = Math.round(devs.reduce((s, d) => s + d, 0) / devs.length);
    wakeAdherence = Math.round(devs.reduce((s, d) => s + deviationToScore(d), 0) / devs.length);
    wakeDaysOnTarget = devs.filter(d => d <= 30).length;
  }

  if (targets.preferredSleepTime && sleepTimes.length > 0) {
    const targetMin = timeToMinutes(targets.preferredSleepTime);
    const devs = sleepTimes.map(t => circularTimeDiff(timeToMinutes(t), targetMin));
    avgSleepDeviation = Math.round(devs.reduce((s, d) => s + d, 0) / devs.length);
    sleepAdherence = Math.round(devs.reduce((s, d) => s + deviationToScore(d), 0) / devs.length);
    sleepDaysOnTarget = devs.filter(d => d <= 30).length;
  }

  if (targets.targetProductivity != null && recent.length > 0) {
    const target = targets.targetProductivity;
    productivityDaysOnTarget = recent.filter(l => (l.productivity ?? 0) >= target).length;
    productivityAdherence = Math.round((productivityDaysOnTarget / recent.length) * 100);
  }

  if (targets.targetCompletionRate != null && recent.length > 0) {
    const target = targets.targetCompletionRate;
    completionDaysOnTarget = compValues.filter(v => v >= target).length;
    completionAdherence = Math.round((completionDaysOnTarget / recent.length) * 100);
  }

  // ── Trends (compare first half vs second half) ──
  const wakeTrend = calculateTimeTrend(wakeTimes);
  const sleepTrend = calculateTimeTrend(sleepTimes);
  const productivityTrend = calculateNumericTrend(prodValues);

  return {
    avgWake, avgSleep, avgProductivity: parseFloat(avgProductivity.toFixed(1)), avgCompletion: Math.round(avgCompletion),
    wakeConsistency, sleepConsistency, productivityConsistency, completionConsistency,
    wakeAdherence, sleepAdherence, productivityAdherence, completionAdherence,
    avgWakeDeviation, avgSleepDeviation,
    wakeTrend, sleepTrend, productivityTrend,
    wakeDaysOnTarget, sleepDaysOnTarget, productivityDaysOnTarget, completionDaysOnTarget,
    totalDays: recent.length,
  };
}

// ── Helpers ────────────────────────────────────────────

/** Numeric consistency: lower variance relative to scale = higher score */
function numericConsistency(values: number[], scale: number): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  // Normalize: stdDev of 0 = 100%, stdDev of half the scale = 0%
  const normalized = Math.max(0, 1 - (stdDev / (scale * 0.5)));
  return Math.round(normalized * 100);
}

/** Trend for time values (positive = getting earlier, negative = later) */
function calculateTimeTrend(times: string[]): number {
  if (times.length < 4) return 0;
  const half = Math.floor(times.length / 2);
  const first = times.slice(0, half);
  const second = times.slice(half);
  const avgFirst = circularTimeAverage(first);
  const avgSecond = circularTimeAverage(second);
  return circularTimeDiff(avgFirst, avgSecond) * (avgSecond < avgFirst ? 1 : -1);
}

/** Trend for numeric values (positive = increasing) */
function calculateNumericTrend(values: number[]): number {
  if (values.length < 4) return 0;
  const half = Math.floor(values.length / 2);
  const avgF = values.slice(0, half).reduce((s, v) => s + v, 0) / half;
  const avgS = values.slice(half).reduce((s, v) => s + v, 0) / (values.length - half);
  return parseFloat((avgS - avgF).toFixed(1));
}

// ── Insight Generation ─────────────────────────────────

export interface Insight {
  title: string;
  detail: string;
  type: 'positive' | 'neutral' | 'attention';
}

export function generateInsights(
  metrics: ConsistencyMetrics,
  targets: UserTargets,
  goals: string[],
): Insight[] {
  const ins: Insight[] = [];
  if (metrics.totalDays < 2) {
    ins.push({ title: 'Log more days to unlock insights', detail: 'At least 2 days of data needed', type: 'neutral' });
    return ins;
  }

  // Target adherence insights
  if (targets.preferredWakeTime && metrics.wakeAdherence >= 0) {
    if (metrics.avgWakeDeviation <= 15) {
      ins.push({ title: `Wake time within ${metrics.avgWakeDeviation} min of target`, detail: `${metrics.wakeDaysOnTarget}/${metrics.totalDays} days on target`, type: 'positive' });
    } else {
      ins.push({ title: `Averaging ${metrics.avgWakeDeviation} min from wake target`, detail: `${metrics.wakeDaysOnTarget}/${metrics.totalDays} days within 30 min`, type: metrics.avgWakeDeviation > 60 ? 'attention' : 'neutral' });
    }
  }

  if (targets.preferredSleepTime && metrics.sleepAdherence >= 0) {
    if (metrics.avgSleepDeviation <= 15) {
      ins.push({ title: `Sleep time within ${metrics.avgSleepDeviation} min of target`, detail: `${metrics.sleepDaysOnTarget}/${metrics.totalDays} days on target`, type: 'positive' });
    } else {
      ins.push({ title: `Averaging ${metrics.avgSleepDeviation} min from sleep target`, detail: `${metrics.sleepDaysOnTarget}/${metrics.totalDays} days within 30 min`, type: metrics.avgSleepDeviation > 60 ? 'attention' : 'neutral' });
    }
  }

  // Consistency insights
  if (metrics.wakeConsistency >= 85) ins.push({ title: 'Wake schedule is very consistent', detail: `${metrics.wakeConsistency}% consistency score`, type: 'positive' });
  else if (metrics.wakeConsistency > 0 && metrics.wakeConsistency < 55) ins.push({ title: 'Wake schedule is irregular', detail: `${metrics.wakeConsistency}% consistency — try a fixed alarm`, type: 'attention' });

  if (metrics.productivityConsistency >= 80) ins.push({ title: 'Productivity is stable and consistent', detail: `${metrics.productivityConsistency}% consistency`, type: 'positive' });
  else if (metrics.productivityConsistency > 0 && metrics.productivityConsistency < 50) ins.push({ title: 'Productivity varies a lot day-to-day', detail: `${metrics.productivityConsistency}% consistency — aim for steadiness`, type: 'attention' });

  // Trend insights
  if (Math.abs(metrics.wakeTrend) > 15) {
    ins.push({ title: metrics.wakeTrend > 0 ? `Waking ${Math.abs(metrics.wakeTrend)} min earlier recently` : `Waking ${Math.abs(metrics.wakeTrend)} min later recently`, detail: 'Comparing first and second half of period', type: metrics.wakeTrend > 0 ? 'positive' : 'attention' });
  }
  if (Math.abs(metrics.productivityTrend) > 0.5) {
    ins.push({ title: metrics.productivityTrend > 0 ? `Productivity trending up by ${metrics.productivityTrend}` : `Productivity trending down by ${Math.abs(metrics.productivityTrend)}`, detail: 'Recent trend direction', type: metrics.productivityTrend > 0 ? 'positive' : 'attention' });
  }

  // Goal adherence
  if (targets.targetProductivity && metrics.productivityAdherence >= 0) {
    ins.push({ title: `Met productivity target ${metrics.productivityAdherence}% of the time`, detail: `${metrics.productivityDaysOnTarget}/${metrics.totalDays} days at ≥${targets.targetProductivity}/10`, type: metrics.productivityAdherence >= 70 ? 'positive' : 'neutral' });
  }
  if (targets.targetCompletionRate && metrics.completionAdherence >= 0) {
    ins.push({ title: `Met completion target ${metrics.completionAdherence}% of the time`, detail: `${metrics.completionDaysOnTarget}/${metrics.totalDays} days at ≥${targets.targetCompletionRate}%`, type: metrics.completionAdherence >= 70 ? 'positive' : 'neutral' });
  }

  // Goal-specific
  if (goals.includes('fitness')) {
    ins.push({ title: `Completion rate: ${metrics.avgCompletion}% average`, detail: 'Track daily habits for fitness progress', type: metrics.avgCompletion >= 70 ? 'positive' : 'neutral' });
  }

  if (ins.length === 0) ins.push({ title: 'Keep logging to reveal patterns', detail: 'More data = better insights', type: 'neutral' });
  return ins;
}
