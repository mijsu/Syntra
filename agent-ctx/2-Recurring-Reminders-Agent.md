# Task 2: Recurring Reminders Agent

## Task
Add Recurring Reminders support (daily/weekly/monthly) to DB + UI

## Summary
Implemented recurring reminders feature across the full stack: database schema, UI dialogs, item display, and AI parsing.

## Files Modified
1. `src/lib/offline-db.ts` — Added `recurring` and `recurringEndDate` fields to `OfflineReminder`; added Dexie version 3
2. `prisma/schema.prisma` — Added `recurring` and `recurringEndDate` columns to `Reminder` model
3. `src/components/chatbot/friends-screen.tsx` — Recurring selector + end date in Add/Edit dialogs, recurring badge on items
4. `src/components/chatbot/planner-screen.tsx` — Recurring selector + end date in AI Reminder dialog, recurring badge on items
5. `src/components/chatbot/chat-screen.tsx` — Added recurring fields to addOfflineReminder calls
6. `src/app/api/ai/reminder-create/route.ts` — AI extracts recurring pattern from natural language
7. `src/app/api/reminders/route.ts` — API route handles recurring fields

## Key Design Decisions
- `recurring` field uses string values: '' (one-time), 'daily', 'weekly', 'monthly'
- `recurringEndDate` is ISO date string, empty = repeat forever
- End date input only appears when recurring pattern is selected
- Recurring badge shows Repeat icon + pattern name + optional end date
- AI parser updated to extract recurring info from natural language (e.g., "every day for 30 days")
- Dexie version 3 carries forward all stores from version 2

## Lint Status
Clean
