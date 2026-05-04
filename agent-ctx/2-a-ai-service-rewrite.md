# Task 2-a: Rewrite AI system prompt in ai-service.ts

## Agent: AI Service Rewrite Agent

## Work Completed

### Changes to `/home/z/my-project/src/lib/ai-service.ts`

1. **Replaced `OMNISCIENT_PROTOCOL` constant** (was lines 93-154) with `REALITY_BASED_PROTOCOL`:
   - Core philosophy: "THE AI ONLY KNOWS WHAT THE USER HAS TOLD IT"
   - 10 rules covering: Data Origin Protocol, Data Traceability, Scenario-Based Responses, Forbidden Patterns, Pattern Claim Thresholds, Empty Data = Honest Acknowledgment, Calculation Integrity, Memory Verification, Temporal Accuracy, Ultimate Safeguard

2. **Replaced `buildOmniscientSystemPrompt` function** with `buildRealityBasedSystemPrompt`:
   - New signature: `(voiceTone: string, dataAvailabilityReport: string, userDataContext: string) => string`
   - Includes DATA AVAILABILITY REPORT section, YOUR USER'S ACTUAL DATA section, and CRITICAL REMINDER footer
   - Removed old function that just took `(voiceTone, unifiedContextString)`

3. **Added anti-hallucination guardrails to `buildPersonalizedSystemPrompt`**:
   - Added: "IMPORTANT: Only reference information explicitly provided in the user context above. Do not assume or invent details about the user that aren't stated."

4. **Updated `DEFAULT_SYSTEM_PROMPT`** with basic anti-hallucination:
   - Added: "Only make claims you can support with data. If you don't know something, say so honestly rather than guessing."

5. **All other functions unchanged**: callAI, callBuiltInAI, callCustomEndpoint, callAIForJSON, generateImage, analyzeImage, etc.

### Changes to `/home/z/my-project/src/app/api/chat/route.ts`

- Updated import: `buildOmniscientSystemPrompt` → `buildRealityBasedSystemPrompt`
- Updated deep context mode branch to use new function signature with `dataAvailabilityReport` and `userDataContext` parameters

### Changes to `/home/z/my-project/src/components/chatbot/chat-screen.tsx`

- Updated comment referencing `buildOmniscientSystemPrompt` → `buildRealityBasedSystemPrompt`

## Verification

- ESLint passes with no errors in src/ directory
- No remaining references to `buildOmniscientSystemPrompt` or `OMNISCIENT_PROTOCOL` in src/
- Dev server compiles cleanly
