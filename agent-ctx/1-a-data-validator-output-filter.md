---
Task ID: 1-a
Agent: Data Validator & Output Filter Agent
Task: Create data-validator.ts and output-filter.ts for Complete Reality-Based Intelligence Protocol

Work Log:
- Read offline-db.ts to understand Dexie DB schema (13 tables: tasks, reminders, conversations, messages, profile, settings, goals, habits, moods, conversationMemories, globalMemories, insightLog, contextCache)
- Read ai-context-engine.ts and syntra-context-engine.ts to understand existing context building patterns
- Read worklog.md to understand previous work (Task 2-a already added REALITY_BASED_PROTOCOL to ai-service.ts)

File 1: /home/z/my-project/src/lib/data-validator.ts (350+ lines)
  - DataAvailabilityReport interface: profile (exists, name, aboutMe, completeness 0-100), tasks (count, hasOverdue, hasToday, hasUpcoming, categories), reminders (activeCount, hasRecurring, upcoming24h), planner (hasEventsToday, hasEventsThisWeek, eventCountToday), goals (count, activeGoals, anyNearCompletion), habits (count, activeStreaks, completedToday), moods (hasTodayEntry, historyLength, canCalculateTrend), conversations (totalCount, recentMessageCount, hasHistory)
  - EmptyStateProtocol interface with EmptyStateCategory and EmptyStateAction types
  - emptyStateProtocols array: 8 entries (profile, tasks, reminders, planner, goals, habits, moods, conversations) each with strategy, fallbackMessage, forbiddenClaims, suggestedPrompt
  - PATTERN_THRESHOLDS constants: taskCompletionTime (15/14d), preferredTaskCategory (20/30d), streakConsistency (7/21d), moodCorrelation (14/14d), energyFluctuation (14/14d), habitSuccessRate (21/21d)
  - PatternDetectionResult interface: canDetect, confidenceLevel (none/low/moderate/high), dataPoints
  - ScenarioType: 'A' | 'B' | 'C' | 'D' | 'E' with descriptive mapping
  - DataValidator class with 7 static methods:
    - generateAvailabilityReport(): builds DataAvailabilityReport from raw IndexedDB data
    - determineScenario(): maps report to A-E scenario based on data coverage
    - getEmptyStateStrategy(): returns protocol for empty categories
    - buildContextForAI(): generates concise context string with data availability + actual data sections
    - assessPatternDetectionCapability(): checks PATTERN_THRESHOLDS against data volume
    - getScenarioDescription(): human-readable scenario descriptions
    - buildAntiHallucinationContext(): full anti-hallucination protocol block for system prompts

File 2: /home/z/my-project/src/lib/output-filter.ts (370+ lines)
  - FilteredResponse interface: filtered, issuesFound, correctionsApplied, safeToSend
  - FilterIssue interface: type (unverified_claim/assumption/invented_pattern/vague_claim), text, severity (low/medium/high/critical), suggestion, correction
  - FORBIDDEN_PHRASE_RULES: 15 regex rules from Section 3.2 with context-aware checks (e.g., "Don't forget to" only forbidden when reminders category is empty)
  - VAGUE_ASSUMPTION_PATTERNS: 12 regex patterns for vague phrases (probably, typically, I assumed, most people, chances are, etc.)
  - PATTERN_CLAIM_PATTERNS: 5 regex patterns for pattern claims requiring data thresholds
  - detectVagueAssumptions(): regex-based detector returning FilterIssue[]
  - autoCorrect(): applies corrections by type+severity:
    - assumption → prepend "I don't have data to confirm this, but..."
    - invented_pattern → add "I'm starting to notice..." instead of definitive claim
    - vague_claim → soften with "It's possible that..."
    - critical severity → remove the claim entirely
  - filterResponseForHallucinations(): main entry point with 5-step pipeline:
    1. Check forbidden phrases with context-aware validation
    2. Detect vague assumptions
    3. Check pattern claims against data thresholds
    4. Apply auto-corrections
    5. Determine safeToSend status

Both files: clean TypeScript, proper exports, no imports from non-existent files, only import from existing offline-db.ts and data-validator.ts respectively.

Stage Summary:
- Two core files of the Reality-Based Intelligence Protocol implemented
- data-validator.ts: pre-generation data awareness layer (sits between IndexedDB and AI context injection)
- output-filter.ts: post-generation hallucination detection and correction
- Lint passes cleanly, dev server compiles without errors
- Full anti-hallucination coverage: pre-generation (context scoping) + post-generation (output filtering)
