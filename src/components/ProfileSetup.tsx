import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';

interface Props {
  onCreateUser: (name: string) => void;
}

export default function ProfileSetup({ onCreateUser }: Props) {
  const [name, setName] = useState('');

  const handleSubmit = () => {
    if (name.trim()) onCreateUser(name.trim());
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div>
          <h1 className="text-4xl font-bold text-primary tracking-tight mb-2">Daily Activity Tracker</h1>
          <p className="text-sm text-on-surface-variant">Premium productivity tracking</p>
        </div>

        <div className="bg-surface rounded-3xl p-8 border border-white/5 space-y-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <UserPlus size={28} className="text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-primary mb-1">Create your profile</h2>
            <p className="text-sm text-on-surface-variant">Enter your name to get started</p>
          </div>
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            className="w-full bg-surface-container-low p-4 rounded-xl text-primary text-center text-lg placeholder:text-on-surface-variant/40 border border-white/5 outline-none focus:border-primary/30"
            autoFocus
          />
          <button
            onClick={handleSubmit}
            disabled={!name.trim()}
            className="w-full py-4 bg-primary text-on-primary rounded-2xl font-semibold text-base disabled:opacity-30 active:scale-[0.98] transition-all"
          >
            Get Started
          </button>
        </div>
      </div>
    </div>
  );
}
