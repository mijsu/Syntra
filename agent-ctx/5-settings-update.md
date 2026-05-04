# Task 5 — Settings Screen Update (Voice Tone, Goals, Habits)

## Summary
Updated `src/components/chatbot/settings-screen.tsx` with three new features:

### 1. Voice Tone Options
- Added under **Preferences** section as a new SettingItem with `MessageSquare` icon
- Label: "AI Voice Tone" with description showing current selection (Friendly/Professional/Fun)
- Dialog similar to Language dialog with 3 selectable cards
- Saves to `settings.voiceTone` via `updateSettings`
- Constant `VOICE_TONES` defines 3 options with descriptions

### 2. Personal Goals Management
- New section header "Goals" between Preferences and Habits
- Lists goals with: Target icon (colored by category), title, category badge, progress bar (0-100%)
- Category colors: health=green, career=amber, personal=purple, social=blue, learning=cyan
- "Add Goal" button (dashed border) opens dialog with Title, Description, Category dropdown, Progress stepper
- Tap goal to edit progress/title/category or delete
- Delete uses ConfirmDialog with danger variant
- Completed goals show strikethrough + green progress bar
- Uses `useOfflineGoals` hook and `OfflineGoal` type

### 3. Daily Habits Management
- New section header "Habits" between Goals and Privacy & Security
- Lists habits with: Flame icon, title, frequency badge (daily/weekly), streak count
- "Add Habit" button opens dialog with Title, Description, Frequency dropdown
- Inline delete button per habit with ConfirmDialog
- Uses `useOfflineHabits` hook and `OfflineHabit` type

### Technical Details
- New imports: MessageSquare, Target, Flame, Plus, X, Minus from lucide-react
- New hook imports: useOfflineGoals, useOfflineHabits
- New type imports: OfflineGoal, OfflineHabit from @/lib/offline-db
- All styling uses Nothing Design System (var(--nd-*))
- Space Mono labels with uppercase tracking
- All existing settings preserved
- Lint passes clean

### Files Modified
- `src/components/chatbot/settings-screen.tsx` — Major update with all 3 features
- `worklog.md` — Added Task 5 work record
