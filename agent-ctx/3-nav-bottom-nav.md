# Task 3-nav: Bottom Nav Rewrite v2

## Summary
Rewrote `/home/z/my-project/src/components/chatbot/bottom-nav.tsx` to EXACTLY match the Syntra AI bottom navigation design.

## Key Changes
- **Background**: `#292A2E` (was `#1e1e1e`)
- **Height**: `80px` (explicit)
- **Top border**: `border-t border-[#3a3a4a]` (was `borderTop: 1px solid #333333`)
- **Nav items updated**: Home, Calendar (was Chats), Voice (center), Clock (was Friends), Profile (was Settings)
- **Icons updated**: Home, Calendar, Mic, Clock, User (was Home, MessageCircle, Mic, Users, Settings)
- **Inactive color**: `#B0B0B0` (was `#8e8e93`)
- **Label size**: `text-xs` (was `text-[10px]`)
- **Center Voice button**:
  - `-mt-8` (was `-mt-7`)
  - `w-14 h-14` only (removed sm: responsive sizing)
  - Gradient: `from-[#8A57FA] to-[#B388FF]` (was `#7c3aed` to `#a78bfa`)
  - Shadow: `shadow-[0_0_20px_rgba(138,87,250,0.4)]` (was multi-layer inline box-shadow)
  - Mic icon: `w-6 h-6` only (removed sm: sizing)
  - Removed `voice-pulse` animation class
  - Voice label: `text-xs text-[#B0B0B0]` (was `text-[10px] text-[#8e8e93]`)

## Props Interface Preserved
```typescript
type NavScreen = 'home' | 'chats' | 'friends' | 'settings';
interface BottomNavProps {
  active: NavScreen;
  onNavigate: (page: string) => void;
  onNewChat: () => void;
}
```

## Verification
- ESLint: ✅ zero errors
- Dev server: ✅ compiles successfully
