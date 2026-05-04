# Task 4: Mood History & Insights + Habit Completion Calendar

## Agent: Mood & Habit History Agent

## Summary
Added Mood History & Insights section and Habit Completion Calendar to the Settings screen, plus database schema updates to support habit completion history tracking.

## Files Modified
- `src/lib/offline-db.ts` — Added `completionHistory` field to `OfflineHabit`, added Dexie version 4
- `src/hooks/use-offline-data.ts` — Updated `toggleHabitToday` to manage `completionHistory`, updated `addHabit` to include `completionHistory`
- `src/components/chatbot/settings-screen.tsx` — Added Mood History section, Habit Completion Calendar, new imports and helpers

## Key Implementation Details
- Mood History shows last 7 days with emoji + energy dots, only visible when mood entries exist
- Habit Calendar expands inline per habit showing current month grid
- `completionHistory` is a comma-separated string of ISO dates stored per habit
- Dexie version 4 migration adds the new field without data loss
