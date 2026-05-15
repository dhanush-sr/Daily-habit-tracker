import React from 'react';
import { Check, Plus, Sun, Moon, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import { format, isToday } from 'date-fns';
import { IconRenderer } from '../IconRenderer';
import type { Activity } from '../types';

interface Props {
  selectedDate: Date;
  wakeTime: string;
  sleepTime: string;
  productivity: number;
  activities: Activity[];
  completedIds: string[];
  sliderValues: Record<string, number>;
  onSetWake: (v: string) => void;
  onSetSleep: (v: string) => void;
  onSetProductivity: (v: number) => void;
  onToggleActivity: (id: string) => void;
  onSetSlider: (id: string, v: number) => void;
  onManage: () => void;
  onSave: () => void;
}

export default function TodayView({
  selectedDate, wakeTime, sleepTime, productivity,
  activities, completedIds, sliderValues,
  onSetWake, onSetSleep, onSetProductivity,
  onToggleActivity, onSetSlider, onManage, onSave,
}: Props) {
  const active = activities.filter(a => a.active);
  const checkboxActs = active.filter(a => a.type === 'checkbox');
  const sliderActs = active.filter(a => a.type === 'slider');
  const dayLabel = isToday(selectedDate) ? 'Today' : format(selectedDate, 'EEEE');

  // Completion: checkboxes + sliders with value > 0 + wake + sleep + productivity
  const totalItems = checkboxActs.length + sliderActs.length + 3;
  let doneItems = completedIds.filter(id => checkboxActs.some(a => a.id === id)).length;
  doneItems += sliderActs.filter(a => (sliderValues[a.id] ?? 0) > 0).length;
  if (wakeTime) doneItems++;
  if (sleepTime) doneItems++;
  if (productivity > 0) doneItems++;
  const completionPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <motion.div key="today" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="space-y-5">
      {/* Date + completion */}
      <section>
        <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-1">{dayLabel}</p>
        <h2 className="text-3xl font-semibold text-primary">{format(selectedDate, 'MMMM d, yyyy')}</h2>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex-1 h-1.5 bg-surface-container rounded-full overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${completionPct}%` }} />
          </div>
          <span className="text-sm font-semibold text-primary tabular-nums w-10 text-right">{completionPct}%</span>
        </div>
      </section>

      {/* Schedule — always present, not an activity */}
      <section className="bg-surface rounded-3xl p-6 border border-white/5 space-y-5">
        <div className="flex items-center gap-2">
          <Sun size={16} className="text-on-surface-variant" />
          <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Schedule</h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">Wake Time</p>
            <div className={`bg-surface-container-low rounded-xl border relative overflow-hidden transition-colors ${wakeTime ? 'border-emerald-500/30' : 'border-white/5'}`}>
              <input
                type="time" value={wakeTime}
                onChange={e => onSetWake(e.target.value)}
                className="w-full p-4 bg-transparent text-xl font-medium text-primary appearance-none outline-none cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
              <Sun size={16} className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${wakeTime ? 'text-emerald-400' : 'text-on-surface-variant'}`} />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-on-surface-variant uppercase tracking-wider">Sleep Time</p>
            <div className={`bg-surface-container-low rounded-xl border relative overflow-hidden transition-colors ${sleepTime ? 'border-emerald-500/30' : 'border-white/5'}`}>
              <input
                type="time" value={sleepTime}
                onChange={e => onSetSleep(e.target.value)}
                className="w-full p-4 bg-transparent text-xl font-medium text-primary appearance-none outline-none cursor-pointer"
                style={{ colorScheme: 'dark' }}
              />
              <Moon size={16} className={`absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none ${sleepTime ? 'text-emerald-400' : 'text-on-surface-variant'}`} />
            </div>
          </div>
        </div>
      </section>

      {/* Productivity — dedicated metric, not an activity */}
      <section className="bg-surface rounded-3xl p-6 border border-white/5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-on-surface-variant" />
            <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Productivity</h3>
          </div>
          <span className={`text-2xl font-semibold tabular-nums ${productivity > 0 ? 'text-primary' : 'text-on-surface-variant'}`}>{productivity.toFixed(1)}</span>
        </div>
        <div className="px-1">
          <input
            type="range" min="0" max="10" step="0.1"
            value={productivity}
            onChange={e => onSetProductivity(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between mt-2 text-[11px] font-medium text-on-surface-variant">
            <span>Low</span><span>Peak</span>
          </div>
        </div>
      </section>

      {/* Slider Activities */}
      {sliderActs.length > 0 && sliderActs.map(act => {
        const val = sliderValues[act.id] ?? (act.sliderMin ?? 0);
        const min = act.sliderMin ?? 0;
        const max = act.sliderMax ?? 10;
        return (
          <section key={act.id} className="bg-surface rounded-3xl p-6 border border-white/5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IconRenderer name={act.icon} size={16} className="text-on-surface-variant" />
                <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">{act.name}</h3>
              </div>
              <span className={`text-2xl font-semibold tabular-nums ${val > 0 ? 'text-primary' : 'text-on-surface-variant'}`}>{Number(val).toFixed(1)}</span>
            </div>
            <div className="px-1">
              <input type="range" min={min} max={max} step="0.1" value={val}
                onChange={e => onSetSlider(act.id, parseFloat(e.target.value))} className="w-full" />
              <div className="flex justify-between mt-2 text-[11px] font-medium text-on-surface-variant">
                <span>{min}</span><span>{max}</span>
              </div>
            </div>
          </section>
        );
      })}

      {/* Checkbox Activities */}
      {checkboxActs.length > 0 && (
        <section className="bg-surface rounded-3xl p-6 border border-white/5 space-y-4">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Habits</h3>
            <span className="text-[11px] font-bold text-on-surface-variant tabular-nums">
              {completedIds.filter(id => checkboxActs.some(a => a.id === id)).length}/{checkboxActs.length}
            </span>
          </div>
          <div className="space-y-2">
            {checkboxActs.map(act => {
              const done = completedIds.includes(act.id);
              return (
                <button key={act.id} onClick={() => onToggleActivity(act.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl transition-all group border min-h-[60px] ${
                    done ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-surface-container-low border-white/5 hover:bg-surface-container-high'
                  }`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${done ? 'bg-emerald-500/10 text-emerald-400' : 'bg-surface-container text-on-surface-variant'}`}>
                      <IconRenderer name={act.icon} size={20} />
                    </div>
                    <span className={`text-base font-medium transition-colors ${done ? 'text-primary' : 'text-on-surface-variant group-hover:text-primary'}`}>
                      {act.name}
                    </span>
                  </div>
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all ${done ? 'bg-emerald-500 border-emerald-500' : 'border-surface-container-highest group-hover:border-primary/50'}`}>
                    {done && <Check size={16} className="text-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <button onClick={onManage}
        className="w-full py-3 flex items-center justify-center gap-2 text-[12px] font-bold text-on-surface-variant hover:text-primary transition-colors tracking-widest uppercase">
        <Plus size={16} /> Manage Activities
      </button>

      {/* Save */}
      <div className="fixed bottom-28 left-0 right-0 px-6 flex justify-center pointer-events-none z-40">
        <button onClick={onSave}
          className="w-full max-w-sm bg-primary text-on-primary py-5 rounded-full font-semibold text-lg shadow-2xl active:scale-[0.98] transition-all pointer-events-auto h-16 flex items-center justify-center">
          Save Day
        </button>
      </div>
    </motion.div>
  );
}
