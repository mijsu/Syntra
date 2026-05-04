# Task 6-a: Update ALL AI API routes with anti-hallucination directives

## Agent: Anti-Hallucination Route Updater

## Summary
Added the anti-hallucination directive to ALL system prompts across all 8 AI API routes. Also fixed a "friendly AI assistant" reference to "friendly assistant" in daily-summary/route.ts.

## Anti-Hallucination Directive Added
```
ANTI-HALLUCINATION RULE: Only reference information that exists in the data provided. Do not invent, assume, or hallucinate any details. If data is missing, acknowledge it rather than making assumptions.
```

## Files Modified

| # | File | Prompts Updated | "Syntra AI" Fixes |
|---|------|-----------------|-------------------|
| 1 | `src/app/api/ai/task-create/route.ts` | 1 (BASE_SYSTEM_PROMPT) | None needed (already "Syntra") |
| 2 | `src/app/api/ai/reminder-create/route.ts` | 1 (BASE_SYSTEM_PROMPT) | None needed (already "Syntra") |
| 3 | `src/app/api/ai/plan/route.ts` | 1 (BASE_SYSTEM_PROMPT) | None needed (already "Syntra") |
| 4 | `src/app/api/ai/suggest/route.ts` | 2 (SYSTEM_PROMPT + plain text fallback) | None needed (already "Syntra") |
| 5 | `src/app/api/ai/daily-summary/route.ts` | 3 (SYSTEM_PROMPT + plainTextPrompt + simplePrompt) | Fixed "friendly AI assistant" → "friendly assistant" in simplePrompt |
| 6 | `src/app/api/ai/generate-content/route.ts` | 2 (SYSTEM_PROMPT + simplePrompt fallback) | None needed (already "Syntra") |
| 7 | `src/app/api/ai/analyze-image/route.ts` | 2 (custom endpoint system prompt + ZAI fallback prompt) | None needed (already "Syntra" or generic) |
| 8 | `src/app/api/ai/generate-image/route.ts` | 1 (system prompt for callAI) | None needed (already "Syntra") |

**Total prompts updated: 13** across 8 route files

## syntra-context-engine.ts Check
- File still exists at `src/lib/syntra-context-engine.ts`
- Still imported by:
  1. `src/app/api/context/aggregate/route.ts`
  2. `src/components/chatbot/chat-screen.tsx`
- **Conclusion: Do NOT delete** — still actively used

## Lint Result
- `bun run lint` passes cleanly with zero errors
