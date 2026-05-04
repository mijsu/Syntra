# Task 10: Fix Voice Modal Dual Storage Bug + Add Task Edit Dialog

## Summary
Fixed the critical dual storage bug in voice-modal.tsx where voice commands wrote to SQLite via API routes but UI reads from IndexedDB, making voice-created tasks/reminders invisible. Also added task edit dialog to the Planner screen.

## Changes Made

### 1. Voice Modal (`src/components/chatbot/voice-modal.tsx`)
- **Bug Fix**: Replaced all `fetch('/api/tasks', ...)` calls with `addOfflineTask()` from `useOfflineTasks` hook
- **Bug Fix**: Replaced `fetch('/api/reminders', ...)` call with `addOfflineReminder()` from `useOfflineReminders` hook
- Added imports: `useOfflineTasks`, `useOfflineReminders` from `@/hooks/use-offline-data`
- Added hook calls inside component: `const { addTask: addOfflineTask } = useOfflineTasks()` and `const { addReminder: addOfflineReminder } = useOfflineReminders()`
- Updated `processVoiceInput` dependency array to include `addOfflineTask` and `addOfflineReminder`
- Task objects include all required fields: `title, description, time, location, participants, category, priority: 'medium', completed: false, date`
- Reminder objects include all required fields: `title, description, time, icon, recurring: '', recurringEndDate: '', completed: false`
- Plan command also updated: loop now uses `addOfflineTask()` instead of `fetch('/api/tasks', ...)`
- AI parsing endpoints (`/api/ai/task-create`, `/api/ai/reminder-create`) are still used for NLP parsing (read-only)

### 2. Planner Screen (`src/components/chatbot/planner-screen.tsx`)
- Added `Pencil` icon import from lucide-react
- Added edit dialog state: showEditDialog, editTask, editTitle, editDescription, editTime, editLocation, editParticipants, editCategory, editPriority, editSaving
- Added `openEditDialog(task)`: pre-fills all fields from selected task
- Added `closeEditDialog()`: resets all edit state
- Added `handleEditTask()`: validates title, calls `updateTask()`, shows status, closes dialog
- Added Pencil icon button on each task card (before reschedule button) with `stopPropagation`
- Added Edit Task Dialog UI matching Add Task Dialog style with all fields: title, description, time, location, participants, category, priority

## Lint
- Both files pass `bun run lint` cleanly
