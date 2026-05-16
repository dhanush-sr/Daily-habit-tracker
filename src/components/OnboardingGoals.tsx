import React, { useState } from 'react';
import { motion } from 'motion/react';
import { GOAL_OPTIONS } from '../types';

interface Props {
  userName: string;
  avatarUrl?: string;
  onComplete: (name: string, goals: string[]) => void;
}

export default function OnboardingGoals({ userName, avatarUrl, onComplete }: Props) {
  const [name, setName] = useState(userName);
  const [selected, setSelected] = useState<string[]>([]);
  const [step, setStep] = useState<'goals' | 'name'>('goals');

  const toggle = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  if (step === 'goals') {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center px-6 pt-[max(60px,env(safe-area-inset-top))]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm space-y-6">
          <div className="text-center">
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-2">Step 1 of 2</p>
            <h1 className="text-3xl font-bold text-primary tracking-tight">What are your goals?</h1>
            <p className="text-sm text-on-surface-variant mt-2">Select what you want to improve. We'll tailor your insights.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {GOAL_OPTIONS.map(goal => {
              const active = selected.includes(goal.id);
              return (
                <button key={goal.id} onClick={() => toggle(goal.id)}
                  className={`flex items-center gap-3 p-4 rounded-2xl border transition-all active:scale-[0.97] ${
                    active ? 'bg-primary/10 border-primary/30' : 'bg-surface border-white/5 hover:border-white/10'
                  }`}>
                  <span className="text-xl">{goal.icon}</span>
                  <span className={`text-sm font-medium ${active ? 'text-primary' : 'text-on-surface-variant'}`}>{goal.label}</span>
                </button>
              );
            })}
          </div>

          <button onClick={() => setStep('name')} disabled={selected.length === 0}
            className="w-full bg-primary text-on-primary py-5 rounded-2xl font-semibold text-lg active:scale-[0.98] transition-all disabled:opacity-30 disabled:cursor-not-allowed">
            Continue
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm space-y-8 text-center">
        <div>
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-2">Step 2 of 2</p>
          <h1 className="text-3xl font-bold text-primary tracking-tight">Your profile</h1>
        </div>

        {avatarUrl && (
          <img src={avatarUrl} alt="" className="w-20 h-20 rounded-full mx-auto border-2 border-white/10" />
        )}

        <div className="bg-surface rounded-3xl p-6 border border-white/5 space-y-5">
          <div>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-2">Display Name</p>
            <input type="text" value={name} onChange={e => setName(e.target.value)}
              className="w-full bg-surface-container-low p-4 rounded-xl text-primary placeholder:text-on-surface-variant/50 border border-white/5 outline-none focus:border-primary/30 text-center text-lg"
              placeholder="Your name" autoFocus />
          </div>

          <div>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">Selected Goals</p>
            <div className="flex flex-wrap gap-2 justify-center">
              {selected.map(id => {
                const g = GOAL_OPTIONS.find(o => o.id === id);
                return g ? (
                  <span key={id} className="px-3 py-1.5 bg-primary/10 text-primary rounded-full text-xs font-semibold">{g.icon} {g.label}</span>
                ) : null;
              })}
            </div>
          </div>
        </div>

        <button onClick={() => { if (name.trim()) onComplete(name.trim(), selected); }} disabled={!name.trim()}
          className="w-full bg-primary text-on-primary py-5 rounded-2xl font-semibold text-lg active:scale-[0.98] transition-all disabled:opacity-30">
          Get Started
        </button>
      </motion.div>
    </div>
  );
}
