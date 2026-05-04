# Task 3-c: Confirm Dialog — Nothing Design System Rewrite

**Agent**: 3-c Subagent
**File**: `/home/z/my-project/src/components/chatbot/confirm-dialog.tsx`

## Summary

Rewrote `confirm-dialog.tsx` from the purple-gradient Syntra theme to the Nothing Design System (monochrome, industrial, typographic).

## Changes Made

### Backdrop / Overlay
- **Before**: `rgba(0,0,0,0.6)` with `backdropFilter: blur(4px)`
- **After**: `rgba(0,0,0,0.8)` with `backdropFilter: none` — No blur, no glow

### Dialog Surface
- **Before**: `#1A0F2E` bg, purple glow shadow `0 0 40px rgba(139,92,246,0.15)`, purple border
- **After**: `var(--nd-surface)` (#111111), `1px solid var(--nd-border-visible)` (#333333), `border-radius: 16px`, `max-width: 480px`, no shadow

### Close Button
- **Added**: `[ X ]` ghost button top-right — transparent bg, no border, `var(--nd-text-secondary)` color

### Icon Area
- **Before**: Filled circle with colored background (red/amber tint)
- **After**: Circle with `1px solid` border only (red for danger, amber for warning), transparent background, monoline icons (`strokeWidth={1.5}`), no fill

### Title
- **Before**: Generic `text-lg font-semibold`, white
- **After**: Space Grotesk, 18px, `var(--nd-text-display)`

### Description
- **Before**: `text-sm`, `#8B8BA7`
- **After**: Space Grotesk, 14px, `var(--nd-text-secondary)` (#999999)

### Cancel Button
- **Before**: Dark purple bg `#261B3D`, lavender text `#C4B5FD`
- **After**: `nd-btn-secondary` — transparent bg, `1px solid var(--nd-border-visible)`, `var(--nd-text-primary)`, pill (999px), Space Mono 13px ALL CAPS

### Confirm Button (Danger)
- **Before**: Solid red `#ef4444` bg, white text, red glow shadow
- **After**: `nd-btn-destructive` — transparent bg, `1px solid var(--nd-accent)`, `var(--nd-accent)` red text, pill, no shadow

### Confirm Button (Warning / Default)
- **Before**: Solid amber `#f59e0b` bg, white text, amber glow shadow
- **After**: `nd-btn-primary` — white `var(--nd-text-display)` bg, `var(--nd-black)` text, pill, no shadow

### Props Interface
- Kept identical: `ConfirmDialogProps` with `open`, `onOpenChange`, `title`, `description`, `confirmLabel`, `cancelLabel`, `variant`, `icon`, `onConfirm`

## Validation
- `bun run lint` — zero errors
- Dev server compiles cleanly (no errors in dev.log)
