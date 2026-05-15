# Daily Activity Tracker

A premium, dark-themed daily productivity tracker built as a mobile-first PWA. Designed for personal use and small friend groups — no backend, no accounts, no cloud. Everything runs locally in your browser.

## Features

### Daily Logging
- **Schedule Tracking** — Log your wake time and sleep time each day with native time pickers
- **Productivity Slider** — Rate your daily productivity on a 0–10 scale
- **Habit Checkboxes** — Track daily habits like Gym, Reading, Walk
- **Custom Slider Activities** — Add numeric-scale activities (e.g. Hydration 0–8, Focus 0–10)
- **Save Day** — One tap to persist everything

### Calendar & History
- **Heatmap Calendar** — GitHub-style completion heatmap across months
- **Day Selection** — Tap any past day to view or edit its log (missed-day recovery)
- **Streak Tracking** — Consecutive days with at least one activity completed

### Analytics & Insights
- **Wake-up Trends** — 14-day area chart of wake times
- **Productivity Trends** — Line chart tracking productivity over time
- **Computed Insights** — Auto-generated observations like "Productivity 25% higher on >75% completion days" or "Wake schedule is irregular (±45 min variance)"
- **Weekly Averages** — Average wake time, sleep time, productivity, and consistency %

### Leaderboard
- **Multi-profile Support** — Create local profiles for friends
- **Real Rankings** — Weekly/monthly/total points, streak, completion rate, avg productivity
- **All from real data** — No mocks, no fakes, no random values

### Points System
| Action | Points |
|--------|--------|
| Checkbox completed | +10 |
| Slider activity | (value/max) × 20 |
| 100% checkbox completion | +75 bonus |
| 75%+ completion | +40 bonus |
| 50%+ completion | +20 bonus |
| Productivity ≥ 8 | +20 |
| Sleep consistency (within 1hr of 7-day avg) | +25 |
| 7-day streak milestone | +50 |

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** — Fast dev server and build
- **Tailwind CSS** — Utility-first styling with custom dark theme
- **Framer Motion** — Smooth page transitions
- **Recharts** — Data visualization (area/line charts)
- **date-fns** — Date utilities
- **Lucide React** — Icon set
- **localStorage** — All data persisted locally, zero backend

## Architecture

```
src/
├── App.tsx              # Root: state management, routing, day loading/saving
├── types.ts             # User, Activity, DailyLog, LeaderboardEntry
├── storage.ts           # localStorage CRUD (users, activities, logs)
├── points.ts            # Scoring engine, streaks, completion rates, leaderboard
├── IconRenderer.tsx     # Dynamic icon component
├── index.css            # Tailwind + custom design tokens
└── components/
    ├── TodayView.tsx    # Daily logging: schedule, productivity, habits, sliders
    ├── HistoryView.tsx  # Calendar heatmap with day selection
    ├── InsightsView.tsx # Analytics charts + computed insights
    ├── LeaderboardView.tsx # Ranked user comparison
    ├── ManageView.tsx   # Settings: profiles + activity CRUD (checkbox/slider)
    └── ProfileSetup.tsx # First-time profile creation
```

### Data Model

```typescript
// Daily metrics are top-level fields, not activities
type DailyLog = {
  id: string
  userId: string
  date: string           // YYYY-MM-DD
  wakeTime?: string      // HH:mm
  sleepTime?: string     // HH:mm
  productivity?: number  // 0-10
  completedActivities: string[]          // checkbox activity IDs
  sliderValues: Record<string, number>   // slider activity ID → value
  pointsEarned: number
}

// Activities are user-created trackables
type Activity = {
  id: string
  userId: string
  name: string
  icon: string
  type: 'checkbox' | 'slider'
  active: boolean
  sliderMin?: number
  sliderMax?: number
}
```

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

The app runs at `http://localhost:3000` by default.

## Design

- **Mobile-first** — Optimized for iPhone PWA (viewport-fit=cover, safe areas)
- **Dark premium aesthetic** — Custom color tokens, subtle borders, glassmorphic nav
- **Touch-optimized** — 60px minimum touch targets, large time inputs, smooth sliders
- **Minimal animations** — Fast page transitions via Framer Motion, no unnecessary motion

## License

MIT
