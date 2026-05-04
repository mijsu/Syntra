# Task 8: Add Onboarding Personalization Setup + Task Priority Field

## Work Summary

### Feature A: Onboarding Personalization Setup
- Added `role` and `interests` fields to `OfflineUserSettings` in offline-db.ts
- Added `priority` field to `OfflineTask` in offline-db.ts
- Added Dexie version 5 with `priority` index on tasks store
- Updated `initializeDefaults()` and `defaultSettings` with `role: ''` and `interests: ''`
- Created `/home/z/my-project/src/components/chatbot/setup-screen.tsx`:
  - "SET UP YOUR SYNTRA" header (Space Mono uppercase)
  - AiOrb (size "md") at top
  - Name input (pre-filled from profile)
  - Role selector (4 buttons: Student, Young Professional, Freelancer, Entrepreneur)
  - Interest chips (5 multi-select: Task Management, Scheduling, Reminders, Notes, Research)
  - FINISH SETUP button + Skip link
  - Progress indicators (second square active)
- Updated welcome-screen.tsx: added `onGoToSetup` prop, GET STARTED routes to setup
- Updated page.tsx: added 'setup' screen state, first-time user detection (checks role in settings), handlers for setup finish/skip

### Feature B: Task Priority Field
- Added `priority` field to `OfflineTask` interface ('low'|'medium'|'high', default: 'medium')
- Added Dexie version 5 with `priority` index on tasks store
- Updated planner-screen.tsx:
  - `PRIORITIES` constant, `getPriorityColor()`, `getPriorityBorder()` helpers
  - `formPriority` and `aiPriority` state variables
  - Priority selector (3 chip buttons: 🔴 High, 🟡 Medium, 🟢 Low) in Add Task and AI Task dialogs
  - Task cards show 3px left border colored by priority (red/amber/green)
- Updated home-screen.tsx:
  - `getHomePriorityColor()` helper
  - Task cards show 3px priority-colored left border
- Updated chat-screen.tsx: all `addOfflineTask()` calls include `priority: 'medium'`
- Lint passes clean

## Files Modified
- `/home/z/my-project/src/lib/offline-db.ts` — Added role, interests to settings; priority to tasks; Dexie version 5
- `/home/z/my-project/src/hooks/use-offline-data.ts` — Updated default settings
- `/home/z/my-project/src/components/chatbot/setup-screen.tsx` — NEW FILE: Personalization setup
- `/home/z/my-project/src/components/chatbot/welcome-screen.tsx` — Added onGoToSetup prop
- `/home/z/my-project/src/app/page.tsx` — Added setup screen state and routing
- `/home/z/my-project/src/components/chatbot/planner-screen.tsx` — Priority selector + colored borders
- `/home/z/my-project/src/components/chatbot/home-screen.tsx` — Priority-colored borders on tasks
- `/home/z/my-project/src/components/chatbot/chat-screen.tsx` — Default priority on task creation
