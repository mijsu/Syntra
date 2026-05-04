# Task 3-b: Settings Screen Rewrite

## Agent: Subagent (Settings Screen Rewrite)

## Task
Rewrite Settings screen at `/home/z/my-project/src/components/chatbot/settings-screen.tsx` to match Syntra AI design system.

## Work Completed

### File Modified
- `src/components/chatbot/settings-screen.tsx` — Complete rewrite

### Design Changes Applied
1. **Dark background (#121212)** on root container via inline style
2. **Header**: "Settings" title in white (text-2xl font-semibold tracking-tight)
3. **Profile section**: 
   - Dark card (#1e1e1e) with purple gradient overlay (linear-gradient 135deg #7c3aed → #4c1d95 at 20% opacity)
   - Avatar with purple gradient ring and glow shadow
   - User icon in #a78bfa inside avatar
   - "User" name in white, "Edit Profile" with Pencil icon in #a78bfa
   - ChevronRight in #8e8e93
4. **API Connection section**: Kept existing `ApiConnectionSettings` component as-is
5. **Setting items**: Dark card bg (#1e1e1e), rounded-xl, purple icon container (rgba(124,58,237,0.15) bg with #a78bfa icon), white label, gray (#8e8e93) description
6. **ToggleSwitch**: Purple (#7c3aed) when active with glow shadow, gray (#4a4a4a) when off, smooth transition
7. **Logout button**: Red accent on dark card, red border, red icon container, LogOut icon in red-400
8. **Section headers**: #8e8e93 uppercase small text

### Technical Details
- Props interface preserved: `{ onNavigate: (page: string) => void; onLogout?: () => void; onNewChat?: () => void }`
- ToggleSwitch uses `div` with `role="switch"` (NOT button to avoid nesting issues)
- SettingItem uses `div` for toggle items, `button` for clickable items
- All lucide-react icons: Bell, Moon, Lock, HelpCircle, LogOut, ChevronRight, MapPin, User, Shield, Info, Pencil
- 'use client' directive, default export
- BottomNav imported with active="settings", onNavigate, onNewChat

### Verification
- ESLint: passes with zero errors
- Dev server: compiles successfully
