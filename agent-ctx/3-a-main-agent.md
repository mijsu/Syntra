# Task 3-a: Complete Reality-Based Intelligence Protocol

## Agent: Main Agent

## Summary
Implemented the Complete Reality-Based Intelligence Protocol for the chat API route and removed all placeholder data from the home screen.

## Changes Made

### 1. Chat API Route (`src/app/api/chat/route.ts`)
- Rewrote to use `buildRealityBasedSystemPrompt` (replaces old `buildOmniscientSystemPrompt`)
- Added `dataAvailabilityReport`, `userDataContext` params; removed `unifiedContextString`
- 4-tier system prompt logic: Reality-Based > Data-aware > Personalized > Default
- Post-generation output filtering via `filterResponseForHallucinations()`
- Returns `contextMode: 'deep' | 'basic'` in response

### 2. Home Screen (`src/components/chatbot/home-screen.tsx`)
- New `getGreetingName()`: "Hey {name}" or "Welcome to Syntra" (no personality assumptions)
- Integrated DataValidator for scenario detection (A/B/C)
- Scenario C (new user): "GET STARTED" card with 4 action buttons instead of empty metrics
- Scenario A/B: Normal Daily Pulse with real data only
- Daily Insight card: Only shown when user has tracking data
- Highlights: Only shown when non-empty
- Wellness tip: Labeled "GENERAL TIP" when not AI-generated
- Tomorrow section: Hidden when no content

### 3. New Libraries
- `src/lib/data-validator.ts`: DataValidator class with generateAvailabilityReport() and serializeReport()
- `src/lib/output-filter.ts`: filterResponseForHallucinations() for post-generation hallucination detection

## Verification
- Build: ✅ Compiles cleanly
- Lint: ✅ No errors in src/
- Dev server: ✅ No errors
