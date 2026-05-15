import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, subMonths, addMonths, isSameDay, isAfter } from 'date-fns';
import { getCompletionRate, calculateStreak } from '../points';
import type { DailyLog, Activity } from '../types';

interface Props {
  logs: DailyLog[];
  activities: Activity[];
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}

function getColor(rate: number): string {
  if (rate <= 0) return 'bg-white/[0.03]';
  if (rate <= 0.25) return 'bg-emerald-950/80';
  if (rate <= 0.50) return 'bg-emerald-800/70';
  if (rate <= 0.75) return 'bg-emerald-600/80';
  return 'bg-emerald-400';
}

export default function HistoryView({ logs, activities, selectedDate, onSelectDate }: Props) {
  const [viewMonth, setViewMonth] = useState(new Date());
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDow = (getDay(monthStart) + 6) % 7;
  const today = new Date();

  const streak = calculateStreak(logs, activities);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyLogs = logs.filter(l => new Date(l.date) >= weekAgo);
  const active = activities.filter(a => a.active);
  const weeklyCompletion = weeklyLogs.length > 0 && active.length > 0
    ? Math.round(weeklyLogs.reduce((s, l) => s + getCompletionRate(l, activities) * 100, 0) / weeklyLogs.length) : 0;

  const handleDayClick = (day: Date) => {
    if (isAfter(day, today)) return; // can't log future
    onSelectDate(day);
  };

  return (
    <motion.div key="history" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="space-y-6">
      <section className="grid grid-cols-2 gap-4">
        <div className="bg-surface-container p-4 rounded-xl space-y-1 border border-white/5">
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Current Streak</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-semibold text-primary">{streak}</span>
            <span className="text-sm text-on-surface-variant">Days</span>
          </div>
        </div>
        <div className="bg-surface-container p-4 rounded-xl space-y-1 border border-white/5">
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Weekly Completion</p>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-semibold text-primary">{weeklyCompletion}</span>
            <span className="text-sm text-on-surface-variant">%</span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-primary">{format(viewMonth, 'MMMM yyyy')}</h3>
          <div className="flex gap-4">
            <button onClick={() => setViewMonth(subMonths(viewMonth, 1))} className="text-on-surface-variant hover:text-primary transition-colors p-1"><ChevronLeft size={20} /></button>
            <button onClick={() => setViewMonth(addMonths(viewMonth, 1))} className="text-on-surface-variant hover:text-primary transition-colors p-1"><ChevronRight size={20} /></button>
          </div>
        </div>

        <div className="bg-surface-container p-5 rounded-[24px] border border-white/5">
          <div className="grid grid-cols-7 mb-4">
            {['M','T','W','T','F','S','S'].map((d, i) => (
              <div key={i} className="text-center text-[11px] font-bold text-on-surface-variant">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-[6px]">
            {Array.from({ length: startDow }).map((_, i) => <div key={`e-${i}`} className="aspect-square" />)}
            {days.map(day => {
              const ds = format(day, 'yyyy-MM-dd');
              const log = logs.find(l => l.date === ds);
              const rate = log ? getCompletionRate(log, activities) : 0;
              const isTdy = isSameDay(day, today);
              const isSelected = isSameDay(day, selectedDate);
              const isFuture = isAfter(day, today);

              return (
                <button
                  key={ds}
                  onClick={() => handleDayClick(day)}
                  disabled={isFuture}
                  className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
                    log ? getColor(rate) : 'bg-white/[0.03]'
                  } ${isSelected ? 'ring-2 ring-primary' : isTdy ? 'ring-1 ring-primary/40' : ''} ${
                    isFuture ? 'opacity-30 cursor-default' : 'cursor-pointer active:scale-90'
                  }`}
                >
                  <span className={`text-[11px] font-semibold ${isSelected ? 'text-primary' : isTdy ? 'text-primary' : rate > 0.5 ? 'text-white' : 'text-on-surface-variant/70'}`}>
                    {format(day, 'd')}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between mt-4">
            <p className="text-[10px] text-on-surface-variant">Tap a day to edit its log</p>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-on-surface-variant">Less</span>
              {['bg-white/[0.03]','bg-emerald-950/80','bg-emerald-800/70','bg-emerald-600/80','bg-emerald-400'].map((c,i) => (
                <div key={i} className={`w-3 h-3 rounded-sm ${c}`} />
              ))}
              <span className="text-[10px] text-on-surface-variant">More</span>
            </div>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
