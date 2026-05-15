import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, GripVertical, Archive, Plus, UserPlus, Users, CheckSquare, SlidersHorizontal } from 'lucide-react';
import { IconRenderer } from '../IconRenderer';
import { ICON_OPTIONS } from '../types';
import type { Activity, ActivityType, User } from '../types';

interface Props {
  activities: Activity[];
  users: User[];
  currentUserId: string;
  onUpdateActivities: (activities: Activity[]) => void;
  onCreateUser: (name: string) => void;
  onSwitchUser: (id: string) => void;
  onBack: () => void;
}

export default function ManageView({ activities, users, currentUserId, onUpdateActivities, onCreateUser, onSwitchUser, onBack }: Props) {
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('Dumbbell');
  const [newType, setNewType] = useState<ActivityType>('checkbox');
  const [newMin, setNewMin] = useState(0);
  const [newMax, setNewMax] = useState(10);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUserName, setNewUserName] = useState('');

  const active = activities.filter(a => a.active);
  const archived = activities.filter(a => !a.active);
  const currentUser = users.find(u => u.id === currentUserId);

  const handleAddActivity = () => {
    if (!newName.trim()) return;
    if (activities.some(a => a.name.toLowerCase() === newName.trim().toLowerCase() && a.active)) return;
    const act: Activity = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      userId: currentUserId, name: newName.trim(), icon: newIcon,
      type: newType, active: true, createdAt: new Date().toISOString(),
      ...(newType === 'slider' ? { sliderMin: newMin, sliderMax: newMax } : {}),
    };
    onUpdateActivities([...activities, act]);
    setNewName(''); setNewIcon('Dumbbell'); setNewType('checkbox'); setShowAdd(false);
  };

  const toggleArchive = (id: string) => {
    onUpdateActivities(activities.map(a => a.id === id ? { ...a, active: !a.active } : a));
  };

  const handleCreateUser = () => {
    if (!newUserName.trim()) return;
    onCreateUser(newUserName.trim());
    setNewUserName(''); setShowAddUser(false);
  };

  return (
    <motion.div key="manage" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.2 }} className="space-y-6">
      <section>
        <div className="flex items-center gap-2 mb-2">
          <button onClick={onBack} className="text-on-surface-variant hover:text-primary p-1"><ChevronLeft size={24} /></button>
          <h2 className="text-3xl font-semibold text-primary tracking-tight">Settings</h2>
        </div>
      </section>

      {/* Profiles */}
      <section className="bg-surface rounded-2xl p-5 border border-white/5 space-y-4">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-on-surface-variant" />
          <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest">Profiles</h3>
        </div>
        {currentUser && (
          <div className="flex items-center gap-3 p-3 bg-primary/5 rounded-xl border border-primary/20">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">{currentUser.name[0].toUpperCase()}</span>
            </div>
            <div className="flex-1"><p className="text-sm font-semibold text-primary">{currentUser.name}</p><p className="text-[10px] text-on-surface-variant">Active</p></div>
          </div>
        )}
        {users.filter(u => u.id !== currentUserId).map(u => (
          <button key={u.id} onClick={() => onSwitchUser(u.id)}
            className="w-full flex items-center gap-3 p-3 bg-surface-container-low rounded-xl border border-white/5 hover:bg-surface-container transition-colors">
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
              <span className="text-sm font-bold text-on-surface-variant">{u.name[0].toUpperCase()}</span>
            </div>
            <div className="flex-1 text-left"><p className="text-sm font-medium text-on-surface-variant">{u.name}</p><p className="text-[10px] text-on-surface-variant/60">Tap to switch</p></div>
          </button>
        ))}
        {showAddUser ? (
          <div className="space-y-3">
            <input type="text" placeholder="Name" value={newUserName} onChange={e => setNewUserName(e.target.value)}
              className="w-full bg-surface-container-low p-4 rounded-xl text-primary placeholder:text-on-surface-variant/50 border border-white/5 outline-none focus:border-primary/30" autoFocus onKeyDown={e => e.key === 'Enter' && handleCreateUser()} />
            <div className="flex gap-3">
              <button onClick={() => setShowAddUser(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-on-surface-variant font-medium text-sm">Cancel</button>
              <button onClick={handleCreateUser} className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-bold text-sm">Create</button>
            </div>
          </div>
        ) : (
          <button onClick={() => setShowAddUser(true)} className="w-full py-3 flex items-center justify-center gap-2 text-[12px] font-bold text-on-surface-variant hover:text-primary transition-colors tracking-widest uppercase">
            <UserPlus size={16} /> Add Profile
          </button>
        )}
      </section>

      {/* Activities */}
      <section className="space-y-3">
        <h3 className="text-[12px] font-bold text-on-surface-variant uppercase tracking-widest px-1">Activities</h3>
        {active.length === 0 && !showAdd && <p className="text-sm text-on-surface-variant text-center py-4">No activities yet.</p>}
        {active.map(a => (
          <div key={a.id} className="flex items-center justify-between p-4 bg-surface rounded-xl border border-white/5">
            <div className="flex items-center gap-3">
              <GripVertical size={16} className="text-on-surface-variant/30" />
              <div className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-primary"><IconRenderer name={a.icon} size={16} /></div>
              <div>
                <p className="text-sm font-medium text-primary">{a.name}</p>
                <span className="text-[10px] font-bold text-on-surface-variant/50 uppercase tracking-widest">{a.type === 'slider' ? `Slider · ${a.sliderMin ?? 0}–${a.sliderMax ?? 10}` : 'Checkbox'}</span>
              </div>
            </div>
            <button onClick={() => toggleArchive(a.id)} className="w-10 h-10 flex items-center justify-center rounded-full text-on-surface-variant hover:bg-white/5 hover:text-primary transition-colors"><Archive size={16} /></button>
          </div>
        ))}
      </section>

      {showAdd ? (
        <div className="bg-surface rounded-2xl p-5 border border-white/5 space-y-5">
          <input type="text" placeholder="Activity name" value={newName} onChange={e => setNewName(e.target.value)}
            className="w-full bg-surface-container-low p-4 rounded-xl text-primary placeholder:text-on-surface-variant/50 border border-white/5 outline-none focus:border-primary/30" autoFocus onKeyDown={e => e.key === 'Enter' && handleAddActivity()} />

          {/* Type selector */}
          <div>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">Type</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setNewType('checkbox')}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${newType === 'checkbox' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-surface-container border-white/5 text-on-surface-variant'}`}>
                <CheckSquare size={20} />
                <div className="text-left">
                  <p className="text-sm font-semibold">Checkbox</p>
                  <p className="text-[10px] opacity-60">Done / not done</p>
                </div>
              </button>
              <button onClick={() => setNewType('slider')}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${newType === 'slider' ? 'bg-primary/10 border-primary/30 text-primary' : 'bg-surface-container border-white/5 text-on-surface-variant'}`}>
                <SlidersHorizontal size={20} />
                <div className="text-left">
                  <p className="text-sm font-semibold">Slider</p>
                  <p className="text-[10px] opacity-60">Numeric scale</p>
                </div>
              </button>
            </div>
          </div>

          {/* Slider range */}
          {newType === 'slider' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-2">Min</p>
                <input type="number" value={newMin} onChange={e => setNewMin(Number(e.target.value))}
                  className="w-full bg-surface-container-low p-3 rounded-xl text-primary border border-white/5 outline-none text-center" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-on-surface-variant uppercase mb-2">Max</p>
                <input type="number" value={newMax} onChange={e => setNewMax(Number(e.target.value))}
                  className="w-full bg-surface-container-low p-3 rounded-xl text-primary border border-white/5 outline-none text-center" />
              </div>
            </div>
          )}

          {/* Icon picker */}
          <div>
            <p className="text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-3">Icon</p>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map(icon => (
                <button key={icon} onClick={() => setNewIcon(icon)} className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${newIcon === icon ? 'bg-primary/20 text-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  <IconRenderer name={icon} size={16} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setShowAdd(false)} className="flex-1 py-3 rounded-xl border border-white/10 text-on-surface-variant font-medium text-sm">Cancel</button>
            <button onClick={handleAddActivity} className="flex-1 py-3 rounded-xl bg-primary text-on-primary font-bold text-sm">Add</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setShowAdd(true)} className="w-full h-14 bg-primary text-on-primary rounded-2xl flex items-center justify-center gap-2 font-bold uppercase text-[12px] tracking-widest active:scale-[0.97] transition-all">
          <Plus size={20} /> Add Activity
        </button>
      )}

      {archived.length > 0 && (
        <section className="space-y-3 pt-2">
          <h3 className="text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.2em] px-1">Archived</h3>
          {archived.map(a => (
            <div key={a.id} className="flex items-center justify-between p-4 bg-surface/50 rounded-xl border border-white/5 opacity-60">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"><IconRenderer name={a.icon} size={14} /></div>
                <p className="text-sm text-on-surface-variant">{a.name}</p>
              </div>
              <button onClick={() => toggleArchive(a.id)} className="text-[11px] font-bold text-primary uppercase tracking-widest">Restore</button>
            </div>
          ))}
        </section>
      )}
    </motion.div>
  );
}
