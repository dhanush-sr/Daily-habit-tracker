import React from 'react';
import { motion } from 'motion/react';
import { signInWithGoogle } from '../lib/database';

export default function AuthScreen() {
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleGoogle = async () => {
    setLoading(true);
    setError('');
    try { await signInWithGoogle(); }
    catch (e: any) { setError(e.message ?? 'Sign in failed'); setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm space-y-8 text-center">
        <div>
          <h1 className="text-4xl font-bold text-primary tracking-tight mb-2">Daily Activity Tracker</h1>
          <p className="text-sm text-on-surface-variant">Track habits. Build streaks. Stay consistent.</p>
        </div>

        <div className="bg-surface rounded-3xl p-8 border border-white/5 space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <span className="text-3xl">⚡</span>
          </div>
          <h2 className="text-xl font-semibold text-primary">Welcome</h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">Sign in to sync your progress across devices and compete on the leaderboard.</p>

          <button onClick={handleGoogle} disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white text-black py-4 rounded-2xl font-semibold text-base active:scale-[0.98] transition-all disabled:opacity-50">
            <svg width="20" height="20" viewBox="0 0 48 48"><path fill="#4285F4" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#34A853" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#EA4335" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
            {loading ? 'Signing in…' : 'Continue with Google'}
          </button>

          {error && <p className="text-red-400 text-sm">{error}</p>}
        </div>
      </motion.div>
    </div>
  );
}
