# Task 3-a: Rewrite bottom-nav.tsx to Nothing Design System

## Agent: Subagent A

## Summary
Rewrote `/home/z/my-project/src/components/chatbot/bottom-nav.tsx` from the purple Syntra AI theme to the monochrome Nothing Design System.

## Changes Made

### Visual Overhaul
| Property | Before (Syntra Purple) | After (Nothing Design) |
|---|---|---|
| Background | `#1A0F2E` (dark purple) | `var(--nd-surface)` (#111111) |
| Border top | `rgba(139, 92, 246, 0.12)` | `1px solid var(--nd-border)` (#222222) |
| Height | 76px | 64px |
| Inactive color | `#8B8BA7` | `var(--nd-text-disabled)` (#666666) |
| Active color | `#FFFFFF` | `var(--nd-text-display)` (#FFFFFF) |
| Active indicator | Color only | Color + 4px dot below icon |
| Labels | `text-[10px] font-medium` | `font-mono uppercase, 10px, letter-spacing 0.08em` |
| Icons | Default strokeWidth (2) | `strokeWidth={1.5}` (monoline thin) |

### Center Mic Button
| Property | Before | After |
|---|---|---|
| Elevation | `-mt-9` (floated above bar) | Flush with nav (no elevation) |
| Background | `linear-gradient(135deg, #7C3AED, #8B5CF6, #A78BFA)` | `transparent` |
| Shadow | `0 0 24px rgba(139,92,246,0.45), 0 4px 16px rgba(0,0,0,0.3)` | None |
| Border | None | `1px solid var(--nd-border-visible)` (#333333) |
| Hover | `scale-105` | Border goes to `var(--nd-text-secondary)` (#999999) |
| Size | 56px | 40px |
| Icon color | `text-white` | `var(--nd-text-primary)` (#E8E8E8) |

### Accessibility Improvements
- Wrapped in semantic `<nav>` element with `role="navigation"` and `aria-label="Main navigation"`
- Added `aria-label` to each button
- Added `aria-current="page"` on active items

### Removed
- All gradient backgrounds
- All box-shadows / glow effects
- `rounded-xl` on nav items
- `hover:scale-105 active:scale-95` transforms on mic button
- All purple color values

## Verification
- ESLint: passes with zero errors
- Dev server: compiles successfully
- Interface preserved: same `NavScreen` type and `BottomNavProps` interface
