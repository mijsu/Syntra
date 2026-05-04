# Task 4 — Chat Screen Update: Quick Reply, Smart Actions, Auto-Task, Markdown

## Summary
Updated `src/components/chatbot/chat-screen.tsx` with 4 major features while preserving all existing functionality.

## Changes Made

### 1. Markdown-like Formatting (FormattedContent)
- Replaced simple `MessageContent` with `FormattedContent` component
- Parses **bold** → `<strong className="font-semibold">`
- Parses bullet lists (`- `, `• `, `* `) → `<ul>` with disc style
- Parses numbered lists (`1. `, `1) `) → `<ol>` with decimal style
- Processes line-by-line with proper list flushing

### 2. Quick Reply Chips
- `generateQuickReplies(text)`: keyword analysis returning 3 suggestions
- 10 keyword categories with tailored suggestions
- `QuickReplyChips` component: pill buttons below AI bubbles
- Nothing Design System styling (1px border, rounded-full, Space Mono)
- Tap sends chip text as user message

### 3. Smart Action Buttons
- `detectActionableContent(text)`: regex-based detection of action phrases
- `hasTaskablePhrases(text)`: lightweight keyword check
- `SmartActionButtons` component: "Create Task" + "Set Reminder" pills
- Accent-colored (blue for task, gold for reminder)
- Quick-add via IndexedDB hooks (no API call)

### 4. Auto-Task Detection Banner
- `AutoTaskBanner` component: subtle banner with Sparkles icon
- "Add" button creates task directly, "Dismiss" (X) hides per-message
- `dismissedBanners` state tracks dismissed banners
- ToastNotification shows "[CREATED]" for 2 seconds

### State Additions
- `dismissedBanners: Set<string>` — tracks dismissed auto-task banners
- `toastMessage: string` — current toast text
- `toastVisible: boolean` — toast visibility

### Callback Additions
- `showToast(msg)` — displays toast for 2 seconds
- `handleQuickAddTask(text)` — creates task via `addOfflineTask`
- `handleQuickAddReminder(text)` — creates reminder via `addOfflineReminder`
- `handleChipTap(chipText)` — sends chip text as message
- `handleDismissBanner(messageId)` — marks banner as dismissed

### Modified
- `handleSend` now accepts optional `overrideText` parameter for chip taps
- Message rendering loop computes per-message: quickReplies, hasActionable, actionItem, showAutoBanner
- All new features only appear on AI text messages (not images)

## Lint
- Passes clean (0 errors, 0 warnings)
