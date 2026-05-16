# Daily Activity Tracker

A premium, dark-themed daily productivity tracker built as a mobile-first PWA with real cloud sync. Designed for personal use and small friend groups.

## Features

### ☁️ Cloud Sync (Supabase)
- **Google Sign In** — persistent accounts across devices
- **Real-time sync** — activities, logs, and leaderboard stored in PostgreSQL
- **Offline-first** — optimistic local updates, background cloud writes
- **Row Level Security** — users can only modify their own data

### 🎯 Goal-Based Onboarding
- Select personal goals on first sign-in (Fitness, Sleep, Productivity, Focus, etc.)
- Goals tailor the insights engine to show relevant analytics
- Beautiful multi-step onboarding flow

### 📋 Daily Logging
- **Schedule Tracking** — log wake time and sleep time daily
- **Productivity Slider** — rate daily productivity 0–10
- **Checkbox Habits** — binary habits (Gym, Reading, Walk)
- **Slider Activities** — numeric-scale activities with custom min/max
- **Save Day** — one tap to persist locally + sync to cloud

### 📊 Analytics & Insights
- **Wake-up Trends** — 14-day area chart
- **Productivity Trends** — line chart tracking over time
- **Goal-aware Insights** — insights tailored to selected goals
- **Weekly Averages** — wake time, sleep time, productivity, consistency

### 🏆 Real Leaderboard
- **Cloud-synced rankings** — all users compete on real data
- **Weekly/monthly/total points** — sortable rankings
- **Google profile avatars** — show real profile pictures
- **Streak & completion %** — visible in rankings

### 📅 Calendar Heatmap
- GitHub-style completion heatmap
- Tap any past day to view or edit its log
- Streak tracking with visual feedback

## Points System

| Action | Points |
|--------|--------|
| Checkbox completed | +10 |
| Slider activity | (value/max) × 20 |
| 100% completion | +75 bonus |
| 75%+ completion | +40 bonus |
| 50%+ completion | +20 bonus |
| Productivity ≥ 8 | +20 |
| Sleep consistency | +25 |
| 7-day streak | +50 |
| **Daily cap** | **300** |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript |
| Bundler | Vite |
| Styling | Tailwind CSS 4 |
| Animations | Framer Motion |
| Charts | Recharts |
| Backend | Supabase (Auth + PostgreSQL + RLS) |
| Auth | Google OAuth via Supabase |
| Storage | Supabase PostgreSQL (cloud) |
| Icons | Lucide React |
| Dates | date-fns |

## Architecture

```
src/
├── App.tsx                  # Auth flow + state management + routing
├── types.ts                 # UserProfile, Activity, DailyLog, goals
├── points.ts                # Scoring engine + cloud leaderboard builder
├── IconRenderer.tsx          # Dynamic icon component
├── index.css                # Tailwind + dark design tokens
├── vite-env.d.ts            # Vite env types
├── lib/
│   ├── supabase.ts          # Supabase client singleton
│   └── database.ts          # Cloud CRUD (auth, profiles, activities, logs)
└── components/
    ├── AuthScreen.tsx        # Google Sign In
    ├── OnboardingGoals.tsx   # Goal selection + profile creation
    ├── TodayView.tsx         # Daily tracking (schedule, habits, sliders)
    ├── HistoryView.tsx       # Calendar heatmap
    ├── InsightsView.tsx      # Goal-aware analytics + charts
    ├── LeaderboardView.tsx   # Cloud leaderboard with avatars
    └── ManageView.tsx        # Activity CRUD + sign out
```

## Setup

### 1. Supabase Project

Create a project at [supabase.com](https://supabase.com), then run the schema:

```sql
-- Copy contents of supabase/schema.sql into SQL Editor
```

### 2. Enable Google Auth

In Supabase Dashboard → Authentication → Providers → Google:
- Add your Google OAuth Client ID and Secret
- Set redirect URL to your app domain

### 3. Environment Variables

```bash
cp .env.example .env
# Fill in your Supabase URL and anon key
```

### 4. Run

```bash
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

## Database Schema

```
profiles (id, name, avatar_url, goals[], created_at)
activities (id, user_id, name, icon, type, active, slider_min, slider_max, created_at)
daily_logs (id, user_id, date, wake_time, sleep_time, productivity, completed_activities[], slider_values, points_earned, completed_count, total_activities, created_at)
```

All tables use Row Level Security — users can only write their own data, leaderboard reads are public.

## Design

- **Mobile-first PWA** — optimized for iPhone standalone mode
- **Dark premium aesthetic** — custom color tokens, glassmorphic nav
- **Touch-optimized** — 60px touch targets, native time pickers
- **5-tab navigation** — Today, History, Insights, Leaderboard, Settings

## License

MIT
