import React from 'react';
import { motion } from 'motion/react';
import { Flame, Target, Users } from 'lucide-react';
import type { LeaderboardEntry } from '../types';

interface Props {
  entries: LeaderboardEntry[];
  currentUserId: string;
}

export default function LeaderboardView({ entries, currentUserId }: Props) {
  const getInitials = (name: string) => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const getRankColor = (i: number) => i === 0 ? 'text-amber-400' : i === 1 ? 'text-gray-300' : i === 2 ? 'text-amber-600' : 'text-on-surface-variant';

  if (entries.length === 0) {
    return (
      <motion.div key="lb" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
        <section>
          <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-1">Friends</p>
          <h2 className="text-3xl font-semibold text-primary">Leaderboard</h2>
        </section>
        <div className="bg-surface rounded-[24px] p-8 border border-white/5 text-center">
          <Users size={40} className="text-on-surface-variant mx-auto mb-4 opacity-30" />
          <p className="text-base font-medium text-primary mb-2">No users yet</p>
          <p className="text-sm text-on-surface-variant">Create profiles from the settings page to populate the leaderboard</p>
        </div>
      </motion.div>
    );
  }

  // Podium (top 3)
  const top3 = entries.slice(0, 3);

  return (
    <motion.div key="lb" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-6">
      <section>
        <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] mb-1">Friends</p>
        <h2 className="text-3xl font-semibold text-primary">Leaderboard</h2>
      </section>

      {/* Podium */}
      {top3.length >= 2 && (
        <section className="flex items-end justify-center gap-3 pt-4 pb-2">
          {[1, 0, 2].map(rank => {
            const entry = top3[rank];
            if (!entry) return <div key={rank} className="w-14" />;
            const isFirst = rank === 0;
            const isMe = entry.userId === currentUserId;
            return (
              <div key={entry.userId} className={`flex flex-col items-center ${isFirst ? 'order-2' : rank === 1 ? 'order-1' : 'order-3'}`}>
                <div
                  className={`rounded-full border-2 flex items-center justify-center mb-2 overflow-hidden ${
                    isFirst ? 'border-amber-400' : rank === 1 ? 'border-gray-400' : 'border-amber-700'
                  }`}
                  style={{ width: isFirst ? 64 : 52, height: isFirst ? 64 : 52 }}
                >
                  {entry.avatarUrl ? (
                    <img src={entry.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className={`text-lg font-bold ${isFirst ? 'text-amber-400' : 'text-on-surface-variant'}`}>
                      {getInitials(entry.name)}
                    </span>
                  )}
                </div>
                <span className="text-sm font-semibold text-primary">{isMe ? 'You' : entry.name}</span>
                <span className="text-[11px] text-on-surface-variant font-medium">{entry.weeklyPoints} pts</span>
                <div className={`mt-2 px-3 py-1 rounded-full text-[11px] font-bold ${isFirst ? 'bg-amber-400/10 text-amber-400' : 'bg-white/5 text-on-surface-variant'}`}>
                  #{rank + 1}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full list */}
      <section className="space-y-2">
        {entries.map((entry, i) => {
          const isMe = entry.userId === currentUserId;
          return (
            <div key={entry.userId} className={`flex items-center gap-4 p-4 rounded-2xl border transition-colors ${isMe ? 'bg-primary/5 border-primary/20' : 'bg-surface border-white/5'}`}>
              <span className={`text-lg font-bold w-8 text-center ${getRankColor(i)}`}>{i + 1}</span>
              <div className="w-10 h-10 rounded-full bg-surface-container-high flex items-center justify-center shrink-0 overflow-hidden">
                {entry.avatarUrl ? (
                  <img src={entry.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold text-primary">{getInitials(entry.name)}</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold text-primary truncate">{entry.name}</span>
                  {isMe && <span className="text-[9px] font-bold bg-primary/20 text-primary px-2 py-0.5 rounded-full uppercase">You</span>}
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-[10px] text-on-surface-variant flex items-center gap-1"><Flame size={10} /> {entry.streak}d</span>
                  <span className="text-[10px] text-on-surface-variant flex items-center gap-1"><Target size={10} /> {entry.completionRate}%</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-lg font-bold text-primary">{entry.weeklyPoints}</p>
                <p className="text-[10px] text-on-surface-variant">pts/wk</p>
              </div>
            </div>
          );
        })}
      </section>

      {/* Monthly */}
      {entries.length > 1 && (
        <section className="bg-surface-container p-5 rounded-2xl border border-white/5 space-y-3">
          <h4 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest">Monthly Overview</h4>
          {[...entries].sort((a, b) => b.monthlyPoints - a.monthlyPoints).slice(0, 5).map((e, i) => (
            <div key={e.userId} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`text-sm font-bold ${getRankColor(i)}`}>{i + 1}</span>
                <span className="text-sm font-medium text-primary">{e.userId === currentUserId ? 'You' : e.name}</span>
              </div>
              <span className="text-sm font-semibold text-on-surface-variant">{e.monthlyPoints} pts</span>
            </div>
          ))}
        </section>
      )}
    </motion.div>
  );
}
