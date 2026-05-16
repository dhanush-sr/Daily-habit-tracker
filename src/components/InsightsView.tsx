import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { Sun, TrendingUp, Moon, Target } from 'lucide-react';
import { AreaChart, Area, LineChart, Line, ResponsiveContainer } from 'recharts';
import type { DailyLog, Activity } from '../types';

interface Props { logs: DailyLog[]; activities: Activity[]; goals?: string[]; }

export default function InsightsView({ logs, activities, goals = [] }: Props) {
  const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return (h||0) * 60 + (m||0); };
  const fmtTime = (mins: number) => `${Math.floor(mins / 60)}:${Math.round(mins % 60).toString().padStart(2, '0')}`;

  const sorted = useMemo(() => [...logs].sort((a, b) => a.date.localeCompare(b.date)), [logs]);
  const recent14 = sorted.slice(-14);
  const recent7 = sorted.slice(-7);
  const active = activities.filter(a => a.active);

  const chartData = useMemo(() => recent14.map(l => ({
    wake: l.wakeTime ? toMin(l.wakeTime) : null,
    sleep: l.sleepTime ? toMin(l.sleepTime) : null,
    productivity: (l.productivity ?? 0) * 10,
    completion: active.length > 0 ? Math.round(l.completedActivities.filter(id => active.some(a => a.id === id)).length / active.length * 100) : 0,
  })), [recent14, active]);

  const logsWithWake = recent7.filter(l => l.wakeTime);
  const logsWithSleep = recent7.filter(l => l.sleepTime);
  const avgWake = logsWithWake.length > 0 ? logsWithWake.reduce((s, l) => s + toMin(l.wakeTime!), 0) / logsWithWake.length : 0;
  const avgSleep = logsWithSleep.length > 0 ? logsWithSleep.reduce((s, l) => s + toMin(l.sleepTime!), 0) / logsWithSleep.length : 0;
  const avgProd = recent7.length > 0 ? (recent7.reduce((s, l) => s + (l.productivity ?? 0), 0) / recent7.length).toFixed(1) : '—';
  const consistency = recent7.length > 0 ? Math.round(recent7.filter(l => l.completedActivities.length > 0).length / recent7.length * 100) : 0;

  const insights = useMemo(() => {
    const msgs: { title: string; detail: string }[] = [];
    if (recent7.length < 2) { msgs.push({ title: 'Log more days to unlock insights', detail: 'At least 2 days of data needed' }); return msgs; }

    // Productivity correlation
    if (active.length > 0) {
      const highDays = recent7.filter(l => l.completedActivities.length / active.length >= 0.75);
      const lowDays = recent7.filter(l => l.completedActivities.length / active.length < 0.5);
      if (highDays.length > 0 && lowDays.length > 0) {
        const avgH = highDays.reduce((s, l) => s + (l.productivity ?? 0), 0) / highDays.length;
        const avgL = lowDays.reduce((s, l) => s + (l.productivity ?? 0), 0) / lowDays.length;
        if (avgL > 0) {
          const pct = Math.round(((avgH - avgL) / avgL) * 100);
          if (pct > 10) msgs.push({ title: `Productivity ${pct}% higher on >75% completion days`, detail: `Based on ${recent7.length} logs` });
        }
      }
    }

    // Wake consistency
    if (logsWithWake.length >= 3) {
      const stdDev = Math.sqrt(logsWithWake.reduce((s, l) => s + Math.pow(toMin(l.wakeTime!) - avgWake, 2), 0) / logsWithWake.length);
      msgs.push({ title: stdDev < 30 ? 'Wake schedule is consistent' : 'Wake schedule is irregular', detail: `Variance: ±${Math.round(stdDev)} min` });
    }

    // Productivity trend
    if (recent7.length >= 4) {
      const first = recent7.slice(0, Math.floor(recent7.length / 2));
      const second = recent7.slice(Math.floor(recent7.length / 2));
      const avgF = first.reduce((s, l) => s + (l.productivity ?? 0), 0) / first.length;
      const avgS = second.reduce((s, l) => s + (l.productivity ?? 0), 0) / second.length;
      const diff = avgS - avgF;
      if (Math.abs(diff) > 0.5) msgs.push({ title: diff > 0 ? `Productivity trending up by ${diff.toFixed(1)}` : `Productivity trending down by ${Math.abs(diff).toFixed(1)}`, detail: 'Comparing first and second half of week' });
    }

    // Goal-based insights
    if (goals.includes('sleep') && logsWithWake.length >= 3 && logsWithSleep.length >= 3) {
      const sorted14 = [...logs].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
      const first7 = sorted14.slice(0, 7).filter(l => l.wakeTime);
      const last7 = sorted14.slice(-7).filter(l => l.wakeTime);
      if (first7.length >= 2 && last7.length >= 2) {
        const avgFirst = first7.reduce((s, l) => s + toMin(l.wakeTime!), 0) / first7.length;
        const avgLast = last7.reduce((s, l) => s + toMin(l.wakeTime!), 0) / last7.length;
        const diff = Math.round(avgFirst - avgLast);
        if (diff > 10) msgs.push({ title: `🌙 Wake time ${diff} min earlier than last week`, detail: 'Better Sleep goal' });
      }
    }
    if (goals.includes('fitness')) {
      const gymAct = activities.find(a => a.name.toLowerCase() === 'gym' && a.active);
      if (gymAct) {
        const gymDays = recent7.filter(l => l.completedActivities.includes(gymAct.id)).length;
        msgs.push({ title: `💪 Gym completed ${gymDays}/${recent7.length} days this week`, detail: 'Fitness goal' });
      }
    }
    if (goals.includes('consistency')) {
      const activeDays = recent7.filter(l => l.completedActivities.length > 0).length;
      msgs.push({ title: `🔥 Active ${activeDays}/${recent7.length} days this week`, detail: 'Consistency goal' });
    }

    if (msgs.length === 0) msgs.push({ title: 'Keep logging to reveal patterns', detail: 'More data = better insights' });
    return msgs;
  }, [recent7, active, avgWake, logsWithWake, logsWithSleep, goals, activities, logs]);

  const hasData = logs.length > 0;

  return (
    <motion.div key="insights" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="space-y-6">
      <section className="grid grid-cols-2 gap-4">
        <div className="bg-surface rounded-[24px] p-5 h-32 flex flex-col justify-between border border-white/5">
          <p className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Consistency</p>
          <div className="flex items-baseline gap-1"><span className="text-4xl font-semibold text-primary">{hasData ? consistency : '—'}</span>{hasData && <span className="text-sm text-on-surface-variant">%</span>}</div>
        </div>
        <div className="bg-surface rounded-[24px] p-5 h-32 flex flex-col justify-between border border-white/5">
          <p className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Avg Productivity</p>
          <div className="flex items-baseline gap-1"><span className="text-4xl font-semibold text-primary">{avgProd}</span>{hasData && <span className="text-sm text-on-surface-variant">/10</span>}</div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4">
        <div className="bg-surface-container p-4 rounded-xl border border-white/5">
          <div className="flex items-center gap-2 mb-2"><Sun size={14} className="text-on-surface-variant" /><p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Avg Wake</p></div>
          <span className="text-xl font-semibold text-primary">{avgWake > 0 ? fmtTime(avgWake) : '—'}</span>
        </div>
        <div className="bg-surface-container p-4 rounded-xl border border-white/5">
          <div className="flex items-center gap-2 mb-2"><Moon size={14} className="text-on-surface-variant" /><p className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Avg Sleep</p></div>
          <span className="text-xl font-semibold text-primary">{avgSleep > 0 ? fmtTime(avgSleep) : '—'}</span>
        </div>
      </section>

      {chartData.length >= 2 ? (
        <>
          <section className="bg-surface rounded-[24px] p-6 space-y-4 border border-white/5">
            <div className="flex justify-between items-end">
              <div><h4 className="text-xl font-semibold text-primary">Wake-up Trends</h4><p className="text-sm text-on-surface-variant">Last {recent14.length} days</p></div>
              <Sun size={20} className="text-on-surface-variant" />
            </div>
            <div className="h-24 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs><linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#fff" stopOpacity={0.1}/><stop offset="95%" stopColor="#fff" stopOpacity={0}/></linearGradient></defs>
                  <Area type="monotone" dataKey="wake" stroke="#fff" fillOpacity={1} fill="url(#cw)" strokeWidth={1.5} connectNulls />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="bg-surface rounded-[24px] p-6 space-y-4 border border-white/5">
            <div className="flex justify-between items-end">
              <div><h4 className="text-xl font-semibold text-primary">Productivity</h4><p className="text-sm text-on-surface-variant">Avg: {avgProd}/10</p></div>
              <TrendingUp size={20} className="text-on-surface-variant" />
            </div>
            <div className="h-24 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%"><LineChart data={chartData}><Line type="monotone" dataKey="productivity" stroke="#fff" strokeWidth={1.5} dot={false} /></LineChart></ResponsiveContainer>
            </div>
          </section>
        </>
      ) : (
        <section className="bg-surface rounded-[24px] p-8 border border-white/5 text-center">
          <Target size={32} className="text-on-surface-variant mx-auto mb-3 opacity-40" />
          <p className="text-sm text-on-surface-variant">Log at least 2 days to see trends</p>
        </section>
      )}

      <section className="space-y-4">
        <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-[0.2em] px-1">Insights</h3>
        {insights.map((ins, i) => (
          <div key={i} className="bg-surface rounded-[20px] p-5 border border-white/5">
            <p className="text-base font-medium text-primary">{ins.title}</p>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mt-1">{ins.detail}</p>
          </div>
        ))}
      </section>
    </motion.div>
  );
}
