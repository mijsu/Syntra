# Task ID: 10 — Centralized User Context System for AI Features

## Summary
Created a centralized "user context" system that enriches ALL AI features with personal awareness about the user (name, aboutMe, role, interests, activeGoals, habits, mood, energy).

## Files Modified
1. **src/lib/ai-service.ts** — Added `UserContext` interface, `buildUserContextBlock()`, and `buildPersonalizedSystemPrompt()`
2. **src/hooks/use-ai.ts** — Updated `chat()`, `getSuggestions()`, `getDailySummary()` to pass user context
3. **src/app/api/chat/route.ts** — Accepts `userContext` and `voiceTone`, uses `buildPersonalizedSystemPrompt()`
4. **src/app/api/ai/daily-summary/route.ts** — Accepts `aboutMe`, `role`, `interests`; uses `buildUserContextBlock()`
5. **src/app/api/ai/suggest/route.ts** — Accepts `aboutMe`, `role`, `interests`, etc.; uses `buildUserContextBlock()`
6. **src/components/chatbot/home-screen.tsx** — Passes user context in `getDailySummary()` and `getSuggestions()` calls
7. **src/components/chatbot/chat-screen.tsx** — Passes `userContext` and `voiceTone` in chat API call

## Key Design Decisions
- `buildUserContextBlock()` produces a plain-text block of user facts (reusable across API routes)
- `buildPersonalizedSystemPrompt()` wraps the voice-tone prompt + adds an "IMPORTANT" instruction block
- Chat route allows both `userContext` (for personalized system prompt) AND `systemPrompt` (for supplementary situational context like tasks/reminders) — they're merged
- All changes are backward compatible — if no userContext is provided, routes fall back to previous behavior
