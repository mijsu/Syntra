# Task 9-10: Rewrite friends-screen.tsx and settings-screen.tsx

## Agent: Subagent (Friends & Settings Screen Rewrite - Syntra AI Behance Exact Design)

## Work Summary

Rewrote both `friends-screen.tsx` and `settings-screen.tsx` to EXACTLY match the Syntra AI Behance design specifications with updated color system.

## Key Changes

### friends-screen.tsx
- Background: `#0D0D12`
- Header: `bg-[#8A57FA]` add friend button with `glow-primary` class, `UserPlus w-5 h-5`
- Search: `bg-[#1A1A22]` with `text-[#B0B0B0]` placeholder/icon, `focus:border-[#8A57FA]`
- FriendItem: `bg-[#1A1A22]` card, `bg-gradient-to-br from-[#8A57FA] to-[#6D28D9]` online avatars with `ring-2 ring-[#8A57FA]/60`, status dots with `border-[#1A1A22]`
- Send button online: `bg-gradient-to-r from-[#8A57FA] to-[#B388FF] shadow-lg shadow-[#8A57FA]/30`
- Send button offline: `bg-[#3a3a4a] hover:bg-[#454555]` with `text-[#B0B0B0]`
- Context menu: `bg-[#1A1A22]` with `text-[#B388FF]` MessageCircle icon, `hover:bg-[#8A57FA]/10`
- Empty state: `text-[#55555E]` Users icon, `text-[#B0B0B0]` text

### settings-screen.tsx
- Background: `#0D0D12`
- Header: `border-b border-[rgba(255,255,255,0.08)]`
- Profile card: `bg-[#1A1A22] rounded-2xl p-5`, avatar with `bg-gradient-to-br from-[#8A57FA] to-[#B388FF]` outer ring and `bg-[#1A1A22]` inner, `text-[#B388FF]` User/Pencil icons
- Setting items: `bg-[#1A1A22] rounded-xl p-4`, icon containers `bg-[#8A57FA]/15 w-10 h-10 rounded-lg` with `text-[#B388FF]` icons
- ToggleSwitch: `bg-[#8A57FA]` when on with `boxShadow: '0 0 12px rgba(138, 87, 250, 0.3)'`, `bg-[#3a3a4a]` when off, uses `div` with `role="switch"` (NOT button)
- Logout: `bg-red-500/10 border border-red-500/20`, `bg-red-500/15` icon container, `text-red-400`
- All old colors replaced: `#7C5CFC` → `#8A57FA`, `#A78BFA` → `#B388FF`, `#8E8E93` → `#B0B0B0`

## Verification
- ESLint: zero errors
- Dev server: compiles successfully
- All props interfaces preserved exactly
- mockFriends data preserved
- ApiConnectionSettings component kept as-is
- BottomNav usage preserved with correct active props
