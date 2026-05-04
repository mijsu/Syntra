# Task 6 - Agent E: Rewrite planner-screen.tsx, friends-screen.tsx, settings-screen.tsx

## Summary
Rewrote three screen components from the purple Syntra theme to the Nothing Design System (monochrome, industrial, typographic).

## Files Modified
1. `/home/z/my-project/src/components/chatbot/planner-screen.tsx`
2. `/home/z/my-project/src/components/chatbot/friends-screen.tsx`
3. `/home/z/my-project/src/components/chatbot/settings-screen.tsx`

## Key Changes

### All Three Files
- Background: `var(--nd-black)` (#000000) replacing purple #0F0B1A
- Toast notifications → inline status text: `[SAVED]`, `[ERROR: ...]`, `[LOADING...]`
- Loader2 spinners → `[LOADING...]` bracket text
- All gradients, glow, shadows removed
- All purple accents (#8B5CF6, #A78BFA, #C4B5FD) replaced with monochrome tokens
- Icons: monoline Lucide (strokeWidth 1.5), no fill, var(--nd-text-secondary) color
- Dialogs: var(--nd-surface) bg, 1px solid var(--nd-border-visible), 16px radius, no shadow
- Inputs: var(--nd-black) bg, 1px solid var(--nd-border), 8px radius, Space Mono
- Buttons: nd-btn-primary (white bg + black text + pill) and nd-btn-secondary (transparent + border + pill)
- Props interfaces and data fetching logic preserved exactly

### Planner Screen Specifics
- Header: "PLANNER" in Space Mono ALL CAPS
- Month nav: `< MARCH 2025 >` with thin chevrons
- Segmented control toggle (1px solid #333, active inverted)
- Date strip: selected = inverted (#FFF bg + #000 text), today = 1px border
- Task items: left 2px border (#FFF=active, #333=completed)
- Category icons: no background container, just monoline icon
- FAB: white circle + black icon + border, no gradient

### Friends/Reminders Screen Specifics
- Header: "REMINDERS" in Space Mono ALL CAPS
- Search: underline style
- Icon containers: 1px border circle, no fill
- Add button: nd-btn-primary (white bg, black text, pill)
- Reminder items: border-bottom dividers with left 2px border

### Settings Screen Specifics
- Profile card: #111111 bg, 1px solid #333, 16px radius
- Avatar: circle with 1px border, no gradient ring
- Toggle: nd-toggle (#333/#666 off, #FFF/#000 on, 44px touch)
- Sign out: nd-btn-destructive (transparent + red border + red text + pill)
- About icon: simple circle with 1px border, no gradient
- Language items: #000 bg, selected = 2px solid #FFF border

## Verification
- Lint: passes with zero errors
- Dev server: compiles successfully
