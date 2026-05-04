# Task 3: Home Screen Upgrade — AI Daily Summary, Mood Tracker, Enhanced Suggestions, Habits & Goals

## Summary

Updated the Home Screen (`src/components/chatbot/home-screen.tsx`) with 5 new feature sections, plus added `getDailySummary` method to `use-ai.ts` hook.

## Changes Made

### 1. `src/hooks/use-ai.ts`
- Added `getDailySummary()` method that calls `/api/ai/daily-summary` with context and customEndpoint/modelName passthrough
- Added to return object

### 2. `src/components/chatbot/home-screen.tsx`
- **AI Daily Summary Card**: Fetches personalized daily summary from API, shows greeting, overview, highlights, wellness tip, tomorrow preview; has loading skeleton and refresh button
- **Mood/Energy Tracker Widget**: 5 mood emoji options, 5 energy dots, saves via `useOfflineMoods`, shows "already checked in" state
- **Enhanced AI Suggestions**: Time-aware wellness (Hydrate, Stretch, Break, Wind Down), social (Check In, Call a Friend), and weekly (Plan Your Week) nudges interspersed with AI suggestions
- **Habits Quick View**: Horizontal scrollable compact cards with streak (Flame icon) and check/uncheck toggle via `useOfflineHabits`
- **Active Goals Summary**: Vertical list with Target icon, progress percentage, and thin progress bar (green at 80%+) via `useOfflineGoals`

### 3. New section order
Greeting → Search → Progress Card → AI Daily Summary → Mood Check-In → Habits → Goals → Tasks → Suggestions → Recent Chats

## Design Consistency
- All new sections use Nothing Design System CSS variables (`var(--nd-*)`)
- Space Mono uppercase labels (`font-mono`, `text-[10px]`, `uppercase`, `tracking-[0.08em]`)
- 1px solid borders with `border-radius: 10px` or `12px`
- Consistent hover states and transitions

## Lint
- Passes clean with 0 errors, 0 warnings
