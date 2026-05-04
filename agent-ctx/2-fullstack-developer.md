# Task ID: 2 - Add customEndpoint parameter to AI API routes

## Agent: Full-stack Developer

## Summary
Updated 4 existing API routes and created 1 new route to accept and forward the `customEndpoint` parameter, enabling all AI-powered features to route through the user's connected Gemma model when a custom endpoint is provided.

## Changes Made

### 1. `src/app/api/ai/suggest/route.ts`
- Changed body destructuring from `body.context` to `{ context: rawContext, customEndpoint }` pattern
- Passed `customEndpoint` as 4th argument to `callAIForJSON()`

### 2. `src/app/api/ai/task-create/route.ts`
- Added `customEndpoint` to body destructuring: `{ description, date, customEndpoint }`
- Passed `customEndpoint` as 4th argument to `callAIForJSON()`

### 3. `src/app/api/ai/reminder-create/route.ts`
- Added `customEndpoint` to body destructuring: `{ description, customEndpoint }`
- Passed `customEndpoint` as 4th argument to `callAIForJSON()`

### 4. `src/app/api/ai/plan/route.ts`
- Added `customEndpoint` to body destructuring: `{ request: planRequest, date, customEndpoint }`
- Passed `customEndpoint` as 4th argument to `callAIForJSON()`

### 5. `src/app/api/ai/analyze-image/route.ts` (NEW)
- Created new endpoint for image analysis
- Accepts `imageBase64`, `question`, and `customEndpoint` in request body
- If `customEndpoint` is provided, tries vision request via `callAI()` with structured content (text + image_url)
- Falls back to ZAI SDK `createVision()` for default engine
- Returns `{ success: true, response: string }` on success

## Validation
- Lint passes clean (`bun run lint` — no errors)
- Dev server running without errors
- Worklog updated at `/home/z/my-project/worklog.md`
