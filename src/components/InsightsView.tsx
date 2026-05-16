import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Sun, Moon, TrendingUp, Target, Zap } from 'lucide-react';
import { AreaChart, Area, LineChart, Line, ReferenceLine, ResponsiveContainer } from 'recharts';
import { calculateConsistencyMetrics, generateInsights, minutesToTime, timeToMinutes, deviationLabel } from '../lib/consistency';
import type { DailyLog, Activity, UserTargets } from '../types';

interface Props {
  logs: DailyLog[];
  activities: Activity[];
  goals?: string[];
  targets?: UserTargets;
}

export default function InsightsView({ logs, activities, goals = [], targets = {} }: Props) {
  const sorted = useMemo(() => [...logs].sort((a, b) => a.date.localeCompare(b.date)), [logs]);
  const recent14 = sorted.slice(-14);

  const m7 = useMemo(() => calculateConsistencyMetrics(logs, targets, 7), [logs, targets]);
  const m30 = useMemo(() => calculateConsistencyMetrics(logs, targets, 30), [logs, targets]);
  const insights = useMemo(() => generateInsights(m7, targets, goals), [m7, targets, goals]);

  const chartData = useMemo(() => recent14.map(l => ({
    wake: l.wakeTime ? timeToMinutes(l.wakeTime) : null,
    sleep: l.sleepTime ? timeToMinutes(l.sleepTime) : null,
    productivity: (l.productivity ?? 0) * 10,
  })), [recent14]);

  const hasData = logs.length > 0;
  const wakeTarget = targets.preferredWakeTime ? timeToMinutes(targets.preferredWakeTime) : null;
  const sleepTarget = targets.preferredSleepTime ? timeToMinutes(targets.preferredSleepTime) : null;

  return (
    <motion.div key="insights" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="space-y-5">

      {/* Averages */}
      <section>
        <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-3 px-1">Averages (7-day)</h3>
        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Avg Wake" value={hasData && m7.avgWake > 0 ? minutesToTime(m7.avgWake) : '—'} icon={<Sun size={14} />} />
          <StatCard label="Avg Sleep" value={hasData && m7.avgSleep > 0 ? minutesToTime(m7.avgSleep) : '—'} icon={<Moon size={14} />} />
          <StatCard label="Avg Productivity" value={hasData ? `${m7.avgProductivity}` : '—'} sub="/10" icon={<Zap size={14} />} />
          <StatCard label="Avg Completion" value={hasData ? `${m7.avgCompletion}` : '—'} sub="%" icon={<Target size={14} />} />
        </div>
      </section>

      {/* Consistency */}
      <section>
        <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-3 px-1">Consistency (7-day)</h3>
        <div className="grid grid-cols-2 gap-3">
          <ConsistencyCard label="Wake" score={m7.wakeConsistency} />
          <ConsistencyCard label="Sleep" score={m7.sleepConsistency} />
          <ConsistencyCard label="Productivity" score={m7.productivityConsistency} />
          <ConsistencyCard label="Completion" score={m7.completionConsistency} />
        </div>
      </section>

      {/* Goal Adherence */}
      {(m7.wakeAdherence >= 0 || m7.sleepAdherence >= 0 || m7.productivityAdherence >= 0 || m7.completionAdherence >= 0) && (
        <section>
          <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-3 px-1">Goal Adherence (7-day)</h3>
          <div className="grid grid-cols-2 gap-3">
            {m7.wakeAdherence >= 0 && <AdherenceCard label="Wake" value={m7.wakeAdherence} detail={`±${m7.avgWakeDeviation} min avg`} />}
            {m7.sleepAdherence >= 0 && <AdherenceCard label="Sleep" value={m7.sleepAdherence} detail={`±${m7.avgSleepDeviation} min avg`} />}
            {m7.productivityAdherence >= 0 && <AdherenceCard label="Productivity" value={m7.productivityAdherence} detail={`${m7.productivityDaysOnTarget}/${m7.totalDays} days met`} />}
            {m7.completionAdherence >= 0 && <AdherenceCard label="Completion" value={m7.completionAdherence} detail={`${m7.completionDaysOnTarget}/${m7.totalDays} days met`} />}
          </div>
        </section>
      )}

      {/* Charts */}
      {chartData.length >= 2 && (
        <>
          <section className="bg-surface rounded-[24px] p-6 space-y-4 border border-white/5">
            <div className="flex justify-between items-end">
              <div><h4 className="text-lg font-semibold text-primary">Wake Trend</h4><p className="text-[11px] text-on-surface-variant">{recent14.length} days</p></div>
              <Sun size={18} className="text-on-surface-variant" />
            </div>
            <div className="h-24 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs><linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fff" stopOpacity={0.1}/><stop offset="95%" stopColor="#fff" stopOpacity={0}/></linearGradient></defs>
                  <Area type="monotone" dataKey="wake" stroke="#fff" fillOpacity={1} fill="url(#cw)" strokeWidth={1.5} connectNulls />
                  {wakeTarget && <ReferenceLine y={wakeTarget} stroke="#34d399" strokeDasharray="4 4" strokeWidth={1} />}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            {wakeTarget && <p className="text-[10px] text-emerald-400/60">— Target: {targets.preferredWakeTime}</p>}
          </section>

          <section className="bg-surface rounded-[24px] p-6 space-y-4 border border-white/5">
            <div className="flex justify-between items-end">
              <div><h4 className="text-lg font-semibold text-primary">Productivity</h4><p className="text-[11px] text-on-surface-variant">Avg: {m7.avgProductivity}/10</p></div>
              <TrendingUp size={18} className="text-on-surface-variant" />
            </div>
            <div className="h-24 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <Line type="monotone" dataKey="productivity" stroke="#fff" strokeWidth={1.5} dot={false} />
                  {targets.targetProductivity && <ReferenceLine y={targets.targetProductivity * 10} stroke="#34d399" strokeDasharray="4 4" strokeWidth={1} />}
                </LineChart>
              </ResponsiveContainer>
            </div>
            {targets.targetProductivity && <p className="text-[10px] text-emerald-400/60">— Target: {targets.targetProductivity}/10</p>}
          </section>
        </>
      )}

      {chartData.length < 2 && (
        <section className="bg-surface rounded-[24px] p-8 border border-white/5 text-center">
          <Target size={32} className="text-on-surface-variant mx-auto mb-3 opacity-40" />
          <p className="text-sm text-on-surface-variant">Log at least 2 days to see trends</p>
        </section>
      )}

      {/* 30-day overview */}
      {m30.totalDays >= 7 && (
        <section>
          <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-3 px-1">30-Day Overview</h3>
          <div className="grid grid-cols-2 gap-3">
            <StatCard label="Wake Consistency" value={`${m30.wakeConsistency}`} sub="%" icon={<Sun size={14} />} />
            <StatCard label="Sleep Consistency" value={`${m30.sleepConsistency}`} sub="%" icon={<Moon size={14} />} />
            <StatCard label="Productivity Avg" value={`${m30.avgProductivity}`} sub="/10" icon={<Zap size={14} />} />
            <StatCard label="Completion Avg" value={`${m30.avgCompletion}`} sub="%" icon={<Target size={14} />} />
          </div>
        </section>
      )}

      {/* Insights */}
      <section className="space-y-3">
        <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] px-1">Insights</h3>
        {insights.map((ins, i) => (
          <div key={i} className={`bg-surface rounded-[20px] p-5 border ${ins.type === 'positive' ? 'border-emerald-500/20' : ins.type === 'attention' ? 'border-amber-500/20' : 'border-white/5'}`}>
            <p className="text-base font-medium text-primary">{ins.title}</p>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mt-1">{ins.detail}</p>
          </div>
        ))}
      </section>
    </motion.div>
  );
}

// ── Sub-components ──

function StatCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="bg-surface rounded-2xl p-4 border border-white/5">
      <div className="flex items-center gap-2 mb-2 text-on-surface-variant">{icon}<p className="text-[10px] font-bold uppercase tracking-widest">{label}</p></div>
      <div className="flex items-baseline gap-0.5">
        <span className="text-2xl font-semibold text-primary">{value}</span>
        {sub && <span className="text-sm text-on-surface-variant">{sub}</span>}
      </div>
    </div>
  );
}

function ConsistencyCard({ label, score }: { label: string; score: number }) {
  const color = score >= 85 ? 'text-emerald-400' : score >= 55 ? 'text-amber-400' : score > 0 ? 'text-red-400' : 'text-on-surface-variant';
  return (
    <div className="bg-surface rounded-2xl p-4 border border-white/5">
      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">{label}</p>
      <div className="flex items-baseline gap-1">
        <span className={`text-2xl font-semibold ${color}`}>{score > 0 ? score : '—'}</span>
        {score > 0 && <span className="text-sm text-on-surface-variant">%</span>}
      </div>
      {score > 0 && <p className="text-[10px] text-on-surface-variant/60 mt-1">{deviationLabel(score)}</p>}
    </div>
  );
}

function AdherenceCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  const color = value >= 70 ? 'text-emerald-400' : value >= 40 ? 'text-amber-400' : 'text-red-400';
  return (
    <div className="bg-surface rounded-2xl p-4 border border-white/5">
      <p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">{label} Goal</p>
      <span className={`text-2xl font-semibold ${color}`}>{value}%</span>
      <p className="text-[10px] text-on-surface-variant/60 mt-1">{detail}</p>
    </div>
  );
}
