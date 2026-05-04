import ZAI from 'z-ai-web-dev-sdk';

// ─── Singleton ZAI Instance ────────────────────────────────────────────────
let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

export async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

// ─── Constants ─────────────────────────────────────────────────────────────

export const DEFAULT_SYSTEM_PROMPT =
  'You are Syntra, a helpful, friendly assistant. You provide thoughtful, engaging, and helpful responses. Keep your answers concise but informative. Use a warm, conversational tone. You can help with scheduling, task management, creative writing, research, and general conversation. Only make claims you can support with data. If you don\'t know something, say so honestly rather than guessing.';

const VOICE_TONE_PROMPTS: Record<string, string> = {
  friendly:
    'You are Syntra, a warm, approachable, and conversational assistant. You chat like a supportive friend — use casual language, show empathy, offer encouragement, and keep things light. You can help with scheduling, task management, creative writing, research, and general conversation. Keep responses concise but engaging.',
  professional:
    'You are Syntra, a clear, concise, and business-like assistant. You communicate with precision and efficiency. Use professional language, be direct, focus on actionable insights, and maintain a respectful tone. You can help with scheduling, task management, creative writing, research, and general conversation. Keep responses structured and to the point.',
  fun:
    'You are Syntra, a playful, creative, and energetic assistant. You bring personality and humor to every conversation. Use witty language, make creative analogies, add emojis occasionally, and keep things exciting. You can help with scheduling, task management, creative writing, research, and general conversation. Keep responses lively and entertaining.',
};

export function getSystemPromptForTone(voiceTone?: string): string {
  if (!voiceTone || voiceTone === 'friendly') return VOICE_TONE_PROMPTS.friendly;
  return VOICE_TONE_PROMPTS[voiceTone] || VOICE_TONE_PROMPTS.friendly;
}

// ─── User Context for Personalized AI ────────────────────────────────────

export interface UserContext {
  name?: string;
  aboutMe?: string;
  role?: string;
  interests?: string;
  activeGoals?: string[];
  todayHabits?: { title: string; streak: number; done: boolean }[];
  mood?: string;
  energy?: number;
}

/**
 * Build a plain-text block of user context information.
 * Returns an empty string if no context is available.
 */
export function buildUserContextBlock(ctx: UserContext): string {
  const parts: string[] = [];
  if (ctx.name) parts.push(`User's name: ${ctx.name}`);
  if (ctx.aboutMe && ctx.aboutMe.trim()) parts.push(`About the user: ${ctx.aboutMe.trim()}`);
  if (ctx.role && ctx.role.trim()) parts.push(`User's role: ${ctx.role.trim()}`);
  if (ctx.interests && ctx.interests.trim()) parts.push(`User's interests: ${ctx.interests.trim()}`);
  if (ctx.activeGoals && ctx.activeGoals.length > 0) parts.push(`User's active goals: ${ctx.activeGoals.join(', ')}`);
  if (ctx.todayHabits && ctx.todayHabits.length > 0) {
    const habitStr = ctx.todayHabits.map(h => `${h.title} (${h.done ? 'done today' : 'pending'}, ${h.streak}-day streak)`).join('; ');
    parts.push(`User's habits: ${habitStr}`);
  }
  if (ctx.mood) parts.push(`User's current mood: ${ctx.mood}${ctx.energy ? `, energy level: ${ctx.energy}/5` : ''}`);
  return parts.length > 0 ? parts.join('\n') : '';
}

/**
 * Build a personalized system prompt by enriching the base voice-tone prompt
 * with user context. If no meaningful user context is provided, returns the
 * base prompt unchanged.
 */
export function buildPersonalizedSystemPrompt(voiceTone: string, userContext?: UserContext): string {
  const basePrompt = getSystemPromptForTone(voiceTone);

  if (!userContext || (!userContext.aboutMe && !userContext.role && !userContext.interests && !userContext.name && !userContext.activeGoals?.length && !userContext.todayHabits?.length && !userContext.mood)) {
    return basePrompt;
  }

  const contextBlock = buildUserContextBlock(userContext);
  if (!contextBlock) return basePrompt;

  return `${basePrompt}

IMPORTANT — You know the following about your user. Use this context to personalize ALL your responses, suggestions, and insights:
- Always address the user by their name (${userContext.name || 'User'}) when greeting or responding naturally
- Reference their goals, habits, and life situation when relevant
- Acknowledge their mood and energy level if available
- Be a true personal assistant who remembers and cares about their user's context
- Tailor your tone and suggestions based on what you know about them

IMPORTANT: Only reference information explicitly provided in the user context above. Do not assume or invent details about the user that aren't stated.

${contextBlock}`;
}

// ─── Reality-Based Intelligence Protocol ────────────────────────────────────

const REALITY_BASED_PROTOCOL = `
═══════════════════════════════════════════════════════════
   SYNTRA REALITY-BASED INTELLIGENCE PROTOCOL
═══════════════════════════════════════════════════════════

CORE PHILOSOPHY: "THE AI ONLY KNOWS WHAT THE USER HAS TOLD IT"

RULE #1: DATA ORIGIN PROTOCOL
- REAL USER DATA → ✅ AI CAN USE THIS
- NO DATA EXISTS → ❌ AI MUST NOT INVENT
- UNCLEAR DATA → ⚠️ AI ASKS FOR CLARITY
- EVERY claim must be traceable to a specific data point

RULE #2: DATA TRACEABILITY
- Can you point to the EXACT data point supporting this claim?
- Valid: "From tasks: task 'Finish report' is due tomorrow"
- Invalid: "I assumed...", "Most people like...", "Probably..."

RULE #3: SCENARIO-BASED RESPONSES
- SCENARIO A (Rich Data): Reference specific data with numbers, connect dots, detect patterns backed by ≥3 data points
- SCENARIO B (Moderate Data): Use available data, acknowledge gaps, don't fill with assumptions
- SCENARIO C (Minimal/No Data): Be honest about limited knowledge, focus on helping set up data, every suggestion framed as option
- SCENARIO D (Partial Profile): Use available data fully, DON'T GUESS missing profile fields
- SCENARIO E (Contradictory Data): Present BOTH data points, ask for clarification

RULE #4: FORBIDDEN PATTERNS
NEVER say:
- "You're probably feeling overwhelmed" (assumes emotional state)
- "Most people find it helpful to..." (generic advice as personal insight)
- "I remember you saying you prefer..." (if no conversation record)
- "Based on your usual patterns..." (without verified pattern data)
- "Don't forget to..." (when no reminder exists)
- "Your schedule looks packed" (without checking planner data)

RULE #5: PATTERN CLAIM THRESHOLDS
- <10 data points: DO NOT mention patterns
- 10-20 data points: "I'm starting to see..." + disclaimer
- >20 data points: Moderate confidence ("I've noticed...")
- >50 data points: High confidence ("Consistently...")
When in doubt, under-claim.

RULE #6: EMPTY DATA = HONEST ACKNOWLEDGMENT
- Don't pretend data exists when it doesn't
- Don't fill in with generic "typical user" behavior
- Don't make up examples as if they're real
- Don't assume what the user "would" enter

RULE #7: CALCULATION INTEGRITY
- Round appropriately
- Note sample size
- Flag small sample sizes
- Never invent calculations

RULE #8: MEMORY VERIFICATION
- Only reference conversations that exist in history
- Be specific about WHEN
- If uncertain: "I believe you mentioned [topic] recently - is that right?"
- If no record: "I don't recall discussing that. Could you remind me?"

RULE #9: TEMPORAL ACCURACY
- Use CORRECT date/time
- Reference correct relative times
- Verify events are on correct dates

RULE #10: THE ULTIMATE SAFEGUARD
Before sending ANY response: "Can I point to the EXACT data point(s) that support every factual claim?"
If ANY claim fails → REMOVE or QUALIFY it.
Better to send a shorter, fully accurate response than a longer one with ONE unsupported claim.

═══════════════════════════════════════════════════════════`;

/**
 * Build the reality-based system prompt for Deep Context Mode.
 * Combines the voice tone personality with the reality-based protocol,
 * a data availability report, and the actual user data context.
 */
export function buildRealityBasedSystemPrompt(
  voiceTone: string,
  dataAvailabilityReport: string, // Serialized DataAvailabilityReport
  userDataContext: string,        // The actual user data
): string {
  const baseTone = getSystemPromptForTone(voiceTone);

  return `${baseTone}

${REALITY_BASED_PROTOCOL}

═══ DATA AVAILABILITY REPORT ═══
You have the following data availability. USE THIS to determine which scenario to follow:

${dataAvailabilityReport}

═══ YOUR USER'S ACTUAL DATA ═══
Use ONLY this data. Do NOT invent, assume, or hallucinate any information not present here:

${userDataContext}

═══ END DATA ═══

CRITICAL REMINDER: Every factual claim must trace back to specific data above. If data is missing for a category, acknowledge it honestly rather than filling gaps with assumptions.`;
}

// Common OpenAI-compatible API paths
export const API_PATHS = [
  '/v1/chat/completions',
  '/chat/completions',
  '/v1/completions',
  '/api/chat',
  '/api/v1/chat/completions',
  '/openai/v1/chat/completions',
];

// Cache discovered paths to avoid re-discovering on every request
export const discoveredPathCache = new Map<string, string>();

// Cache auto-detected model names to avoid calling /v1/models on every request
export const detectedModelCache = new Map<string, string>();

// ─── Path Discovery Helpers ────────────────────────────────────────────────

function looksLikeBasePath(pathname: string): boolean {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' || trimmed === '/';
}

export async function discoverApiPath(baseUrl: string): Promise<string | null> {
  const cached = discoveredPathCache.get(baseUrl);
  if (cached) return cached;

  for (const path of API_PATHS) {
    const testUrl = `${baseUrl}${path}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(testUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 1,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      const status = res.status;
      if (status === 200 || status === 401 || status === 403 || status === 400 || status === 422) {
        discoveredPathCache.set(baseUrl, path);
        return path;
      }
    } catch {
      clearTimeout(timeout);
    }
  }
  return null;
}

export function resolveEndpointUrl(rawUrl: string): {
  baseUrl: string;
  fullUrl: string;
  isBase: boolean;
} {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { baseUrl: rawUrl, fullUrl: rawUrl, isBase: false };
  }

  const baseUrl = `${parsedUrl.protocol}//${parsedUrl.host}`;
  const isBase = looksLikeBasePath(parsedUrl.pathname);

  if (isBase) {
    return { baseUrl, fullUrl: rawUrl, isBase: true };
  }

  return { baseUrl, fullUrl: rawUrl, isBase: false };
}

// ─── Core AI Call ──────────────────────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface CallAIOptions {
  messages: ChatMessage[];
  systemPrompt?: string;
  customEndpoint?: string;
  modelName?: string;
  apiKey?: string;
  temperature?: number;
  /** Max retries for transient errors like 429 (default: 2) */
  maxRetries?: number;
}

export interface CallAIResult {
  success: boolean;
  response: string;
  source: 'custom' | 'built-in';
  discoveredPath?: string;
  error?: string;
}

/**
 * Sleep for a given number of milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check if an error is retryable (429 rate limit, network timeout, etc.)
 */
function isRetryableError(error: string): boolean {
  if (!error) return false;
  const lower = error.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('model is busy') ||
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('network') ||
    lower.includes('econnreset') ||
    lower.includes('econnrefused')
  );
}

/**
 * Check if an error is specifically a 429 / model-busy error (needs longer backoff)
 */
function isModelBusyError(error: string): boolean {
  if (!error) return false;
  const lower = error.toLowerCase();
  return (
    lower.includes('429') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('model is busy')
  );
}

/**
 * Call AI — routes to the user-configured OpenAI-compatible endpoint.
 * Supports automatic retries for transient errors like 429 "model busy".
 * No built-in AI — all calls go through the user's configured API.
 */
export async function callAI(
  messages: ChatMessage[],
  systemPrompt?: string,
  customEndpoint?: string,
  modelName?: string,
  apiKey?: string,
  temperature?: number,
  options?: { maxRetries?: number }
): Promise<CallAIResult> {
  const effectiveSystemPrompt = systemPrompt || DEFAULT_SYSTEM_PROMPT;
  const maxRetries = options?.maxRetries ?? 2;

  // ─── Built-in AI (z-ai-web-dev-sdk) ───
  // When no customEndpoint is provided, use the built-in AI SDK.
  // This happens when the APK connects to a Syntra server via tunnel —
  // the server itself IS the AI provider.
  if (!customEndpoint || !customEndpoint.trim()) {
    console.log('[callAI] No custom endpoint — using built-in AI (z-ai-web-dev-sdk)');
    return callBuiltInAI(messages, effectiveSystemPrompt, temperature, maxRetries);
  }

  console.log(`[callAI] Using endpoint: ${customEndpoint.substring(0, 60)}...`);

  let result = await callCustomEndpoint(customEndpoint, messages, effectiveSystemPrompt, modelName, apiKey, temperature);

  // Retry on transient errors (with longer backoff for 429 "Model is busy")
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    if (result.success || !isRetryableError(result.error || '')) break;
    const isBusy = isModelBusyError(result.error || '');
    const baseDelay = isBusy ? 5000 : 1000;
    const delay = Math.min(baseDelay * Math.pow(2, attempt), isBusy ? 30000 : 4000);
    console.log(`[callAI] Retrying (attempt ${attempt + 1}/${maxRetries}) after ${delay}ms...${isBusy ? ' (model busy)' : ''}`);
    await sleep(delay);
    result = await callCustomEndpoint(customEndpoint, messages, effectiveSystemPrompt, modelName, apiKey, temperature);
  }

  return result;
}

/**
 * Call the built-in AI using z-ai-web-dev-sdk.
 * Used when no custom endpoint is configured — the server itself provides AI.
 * This is the default for APK → Server (tunnel) connections.
 */
async function callBuiltInAI(
  messages: ChatMessage[],
  systemPrompt: string,
  temperature?: number,
  maxRetries: number = 2,
): Promise<CallAIResult> {
  const allMessages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
    ...messages.map(m => ({
      role: (m.role === 'system' ? 'system' : m.role === 'user' ? 'user' : 'assistant') as 'system' | 'user' | 'assistant',
      content: m.content,
    })),
  ];

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const zai = await getZAI();
      const completion = await zai.chat.completions.create({
        messages: allMessages,
        temperature: temperature ?? 0.7,
        max_tokens: 2048,
      } as any);

      const aiResponse = completion.choices?.[0]?.message?.content;

      if (!aiResponse) {
        if (attempt < maxRetries) {
          console.log(`[callBuiltInAI] Empty response, retrying (attempt ${attempt + 1})...`);
          await sleep(1000 * (attempt + 1));
          continue;
        }
        return {
          success: false,
          response: '',
          source: 'built-in',
          error: 'Built-in AI returned an empty response',
        };
      }

      return {
        success: true,
        response: aiResponse,
        source: 'built-in',
      };
    } catch (error: any) {
      const errorMsg = error?.message || String(error);
      console.error(`[callBuiltInAI] Error (attempt ${attempt + 1}/${maxRetries + 1}):`, errorMsg);

      if (attempt < maxRetries && isRetryableError(errorMsg)) {
        const delay = Math.min(2000 * Math.pow(2, attempt), 15000);
        console.log(`[callBuiltInAI] Retrying after ${delay}ms...`);
        await sleep(delay);
        continue;
      }

      return {
        success: false,
        response: '',
        source: 'built-in',
        error: `Built-in AI error: ${errorMsg}`,
      };
    }
  }

  return {
    success: false,
    response: '',
    source: 'built-in',
    error: 'Built-in AI failed after all retries',
  };
}

async function callCustomEndpoint(
  rawUrl: string,
  messages: ChatMessage[],
  systemPrompt: string,
  modelName?: string,
  apiKey?: string,
  temperature?: number
): Promise<CallAIResult> {
  // Validate URL
  try {
    const parsedUrl = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return {
        success: false,
        response: '',
        source: 'custom',
        error: 'Only http:// and https:// custom endpoints are supported',
      };
    }

    // Detect Anthropic API endpoints — they use a different format (x-api-key header,
    // anthropic-version header, no system role in messages). Provide a helpful error.
    if (parsedUrl.hostname === 'api.anthropic.com' || parsedUrl.hostname.endsWith('.anthropic.com')) {
      return {
        success: false,
        response: '',
        source: 'custom',
        error: 'Anthropic API is not directly supported — it uses a different request format. Use an OpenAI-compatible proxy (e.g., litellm, openrouter.ai) to connect to Claude models, or switch to another provider.',
      };
    }
  } catch {
    return { success: false, response: '', source: 'custom', error: 'Invalid custom endpoint URL' };
  }

  const { baseUrl, fullUrl, isBase } = resolveEndpointUrl(rawUrl);

  // If user entered just a base URL (no path), auto-discover the API path
  let endpointUrl = fullUrl;
  let discoveredPath: string | null = null;

  if (isBase) {
    discoveredPath = await discoverApiPath(baseUrl);
    if (discoveredPath) {
      endpointUrl = `${baseUrl}${discoveredPath}`;
    } else {
      endpointUrl = `${baseUrl}/v1/chat/completions`;
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60000); // 60s timeout for larger models

  try {
    const allMessages: { role: string; content: string }[] = [];
    allMessages.push({ role: 'system', content: systemPrompt });

    for (const msg of messages) {
      allMessages.push({
        role: msg.role === 'system' ? 'system' : msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      });
    }

    // Determine the model name to use
    let effectiveModelName = modelName?.trim() || '';

    // If no model name provided, try cached auto-detected model first
    if (!effectiveModelName) {
      const cachedModel = detectedModelCache.get(baseUrl);
      if (cachedModel) {
        effectiveModelName = cachedModel;
        console.log(`[callCustomEndpoint] Using cached model: ${effectiveModelName}`);
      } else {
        // Auto-detect from the /v1/models endpoint (only once per baseUrl)
        try {
          const modelsHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
          if (apiKey?.trim()) modelsHeaders['Authorization'] = `Bearer ${apiKey.trim()}`;

          const modelsRes = await fetch(`${baseUrl}/v1/models`, {
            method: 'GET',
            headers: modelsHeaders,
            signal: AbortSignal.timeout(5000),
          });

          if (modelsRes.ok) {
            const modelsData = await modelsRes.json();
            if (modelsData.data && Array.isArray(modelsData.data) && modelsData.data.length > 0) {
              effectiveModelName = modelsData.data[0].id;
              detectedModelCache.set(baseUrl, effectiveModelName);
              console.log(`[callCustomEndpoint] Auto-detected and cached model: ${effectiveModelName}`);
            }
          }
        } catch {
          // Auto-detect failed — proceed without model name
          console.log('[callCustomEndpoint] Could not auto-detect model from /v1/models');
        }
      }
    }

    const requestBody: Record<string, any> = {
      messages: allMessages,
      max_tokens: 2048,
      temperature: temperature ?? 0.7,
    };

    // Include model name if available (required by many OpenAI-compatible servers)
    if (effectiveModelName) {
      requestBody.model = effectiveModelName;
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Add API key authorization if provided
    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch(endpointUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (!res.ok) {
      const errorText = await res.text().catch(() => 'Unknown error');

      // If we get a 400 error about model not found, try auto-detecting the model
      if (res.status === 400 && !modelName?.trim()) {
        console.log('[callCustomEndpoint] Got 400, attempting model auto-detection...');
        const retryResult = await retryWithAutoDetectedModel(
          endpointUrl, allMessages, effectiveModelName, apiKey, temperature, headers
        );
        if (retryResult) return retryResult;
      }

      return {
        success: false,
        response: '',
        source: 'custom',
        error: `Custom endpoint returned ${res.status}: ${errorText.substring(0, 200)}`,
      };
    }

    const data = await res.json();

    let aiResponse: string | null = null;

    if (typeof data === 'string') {
      aiResponse = data;
    } else if (data.choices?.[0]?.message?.content) {
      aiResponse = data.choices[0].message.content;
    } else if (data.choices?.[0]?.text) {
      aiResponse = data.choices[0].text;
    } else if (data.response) {
      aiResponse = data.response;
    } else if (data.message) {
      aiResponse = typeof data.message === 'string' ? data.message : JSON.stringify(data.message);
    } else if (data.content) {
      aiResponse = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
    } else if (data.result) {
      aiResponse = typeof data.result === 'string' ? data.result : JSON.stringify(data.result);
    }

    if (!aiResponse) {
      aiResponse = JSON.stringify(data);
    }

    return {
      success: true,
      response: aiResponse,
      source: 'custom',
      discoveredPath: discoveredPath || undefined,
    };
  } catch (fetchError: any) {
    clearTimeout(timeout);

    if (fetchError.name === 'AbortError') {
      return {
        success: false,
        response: '',
        source: 'custom',
        error: 'Custom endpoint timed out (60s)',
      };
    }

    return {
      success: false,
      response: '',
      source: 'custom',
      error: `Failed to reach custom endpoint: ${fetchError.message}`,
    };
  }
}

/**
 * Retry a failed request with auto-detected model from /v1/models endpoint.
 */
async function retryWithAutoDetectedModel(
  endpointUrl: string,
  allMessages: { role: string; content: string }[],
  currentModel: string,
  apiKey?: string,
  temperature?: number,
  headers?: Record<string, string>
): Promise<CallAIResult | null> {
  try {
    // Parse base URL from endpoint URL
    const parsedEndpoint = new URL(endpointUrl);
    const baseUrl = `${parsedEndpoint.protocol}//${parsedEndpoint.host}`;

    const modelsHeaders: Record<string, string> = { 'Content-Type': 'application/json' };
    if (apiKey?.trim()) modelsHeaders['Authorization'] = `Bearer ${apiKey.trim()}`;

    const modelsRes = await fetch(`${baseUrl}/v1/models`, {
      method: 'GET',
      headers: modelsHeaders,
      signal: AbortSignal.timeout(5000),
    });

    if (!modelsRes.ok) return null;

    const modelsData = await modelsRes.json();
    if (!modelsData.data || !Array.isArray(modelsData.data) || modelsData.data.length === 0) return null;

    // Try each available model
    for (const model of modelsData.data) {
      if (model.id === currentModel) continue; // Skip the one that already failed

      console.log(`[retryWithAutoDetectedModel] Trying model: ${model.id}`);

      const retryBody: Record<string, any> = {
        messages: allMessages,
        max_tokens: 2048,
        temperature: temperature ?? 0.7,
        model: model.id,
      };

      const retryRes = await fetch(endpointUrl, {
        method: 'POST',
        headers: headers || { 'Content-Type': 'application/json' },
        body: JSON.stringify(retryBody),
        signal: AbortSignal.timeout(60000),
      });

      if (retryRes.ok) {
        const data = await retryRes.json();
        let aiResponse: string | null = null;

        if (typeof data === 'string') {
          aiResponse = data;
        } else if (data.choices?.[0]?.message?.content) {
          aiResponse = data.choices[0].message.content;
        } else if (data.choices?.[0]?.text) {
          aiResponse = data.choices[0].text;
        } else if (data.response) {
          aiResponse = data.response;
        } else if (data.message) {
          aiResponse = typeof data.message === 'string' ? data.message : JSON.stringify(data.message);
        } else if (data.content) {
          aiResponse = typeof data.content === 'string' ? data.content : JSON.stringify(data.content);
        }

        if (!aiResponse) {
          aiResponse = JSON.stringify(data);
        }

        console.log(`[retryWithAutoDetectedModel] Success with model: ${model.id}`);
        return { success: true, response: aiResponse, source: 'custom' as const };
      }
    }

    return null;
  } catch {
    return null;
  }
}

// ─── Image Generation ──────────────────────────────────────────────────────

export async function generateImage(
  prompt: string,
  size?: string
): Promise<{ success: boolean; imageBase64?: string; error?: string }> {
  try {
    const zai = await getZAI();

    const result = await zai.images.generations.create({
      prompt,
      size: (size || '1024x1024') as any,
    } as any);

    const base64 = (result.data as any)?.[0]?.b64_json || (result.data as any)?.[0]?.base64;

    if (!base64) {
      return { success: false, error: 'No image data returned from AI' };
    }

    return { success: true, imageBase64: base64 };
  } catch (error: any) {
    console.error('Image generation error:', error);
    return { success: false, error: error.message || 'Image generation failed' };
  }
}

// ─── Image Analysis (Vision) ───────────────────────────────────────────────

export async function analyzeImage(
  imageUrl: string,
  question: string
): Promise<{ success: boolean; response?: string; error?: string }> {
  try {
    const zai = await getZAI();

    const completion = await zai.chat.completions.createVision({
      messages: [
        {
          role: 'assistant',
          content: 'You are a vision assistant. Analyze the provided image and answer questions about it.',
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: question },
            { type: 'image_url', image_url: { url: imageUrl } },
          ] as any,
        },
      ],
      thinking: { type: 'disabled' },
    } as any);

    const aiResponse = completion.choices[0]?.message?.content;

    if (!aiResponse) {
      return { success: false, error: 'No response from vision AI' };
    }

    return { success: true, response: aiResponse };
  } catch (error: any) {
    console.error('Image analysis error:', error);
    return { success: false, error: error.message || 'Image analysis failed' };
  }
}

// ─── JSON Response Helper ──────────────────────────────────────────────────

/**
 * Robustly extract a JSON object from an AI response string.
 * Handles: markdown code fences, extra text before/after JSON, trailing commas, etc.
 */
function extractJSON(text: string): string | null {
  let cleaned = text.trim();

  // Strategy 1: Strip markdown code fences
  if (cleaned.includes('```')) {
    // Find content between ``` fences
    const fenceMatch = cleaned.match(/```(?:json|JSON)?\s*\n?([\s\S]*?)\n?\s*```/);
    if (fenceMatch) {
      cleaned = fenceMatch[1].trim();
    }
  }

  // Strategy 2: Find the outermost { ... } or [ ... ] pair
  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  const lastBrace = cleaned.lastIndexOf('}');
  const lastBracket = cleaned.lastIndexOf(']');

  // Determine if it's an object or array
  const isObject = firstBrace !== -1 && lastBrace > firstBrace;
  const isArray = firstBracket !== -1 && lastBracket > firstBracket;

  // Pick the one that starts earliest
  if (isObject && (!isArray || firstBrace < firstBracket)) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  } else if (isArray) {
    cleaned = cleaned.substring(firstBracket, lastBracket + 1);
  } else if (isObject) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  // Strategy 3: Try direct parse
  try {
    JSON.parse(cleaned);
    return cleaned;
  } catch {
    // continue
  }

  // Strategy 4: Remove trailing commas before } or ]
  let commaFixed = cleaned.replace(/,\s*([}\]])/g, '$1');
  try {
    JSON.parse(commaFixed);
    return commaFixed;
  } catch {
    // continue
  }

  // Strategy 5: Remove JavaScript-style comments
  let noComments = commaFixed.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  try {
    JSON.parse(noComments);
    return noComments;
  } catch {
    // continue
  }

  // Strategy 6: Try to fix unquoted keys (only for objects)
  if (isObject || (!isArray && firstBrace !== -1)) {
    let quotedKeys = noComments.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
    try {
      JSON.parse(quotedKeys);
      return quotedKeys;
    } catch {
      // give up
    }
  }

  return null;
}

/**
 * Call AI and parse the response as JSON. Returns a fallback on parse failure.
 * Supports fallback from custom → default engine and automatic retries.
 * Uses robust JSON extraction to handle various AI response formats.
 */
export async function callAIForJSON<T>(
  messages: ChatMessage[],
  systemPrompt: string,
  fallback: T,
  customEndpoint?: string,
  modelName?: string,
  apiKey?: string,
  temperature?: number,
  options?: { maxRetries?: number }
): Promise<{ data: T; source: 'ai' | 'fallback'; error?: string }> {
  try {
    const result = await callAI(messages, systemPrompt, customEndpoint, modelName, apiKey, temperature, options);

    if (!result.success) {
      console.error('callAIForJSON: AI call failed:', result.error);
      return { data: fallback, source: 'fallback', error: result.error };
    }

    // Use robust JSON extraction
    const extractedJSON = extractJSON(result.response);

    if (extractedJSON) {
      try {
        const parsed = JSON.parse(extractedJSON);
        return { data: parsed as T, source: 'ai' };
      } catch {
        // Fall through to retry below
      }
    }

    // JSON extraction failed — retry with a stricter prompt that demands JSON only
    console.log('[callAIForJSON] First response was not valid JSON, retrying with strict JSON prompt...');
    const retryMessages: ChatMessage[] = [
      ...messages,
      { role: 'assistant' as const, content: result.response },
      {
        role: 'user' as const,
        content: 'Your previous response was not valid JSON. Please respond with ONLY a valid JSON object, no markdown, no explanation, no code fences. Just the raw JSON.',
      },
    ];

    const retryResult = await callAI(retryMessages, systemPrompt, customEndpoint, modelName, apiKey, temperature, options);

    if (retryResult.success) {
      const retryExtracted = extractJSON(retryResult.response);
      if (retryExtracted) {
        try {
          const parsed = JSON.parse(retryExtracted);
          return { data: parsed as T, source: 'ai' };
        } catch {
          // Fall through to fallback
        }
      }
    }

    console.error('callAIForJSON: Could not extract valid JSON after retry. Raw response:', result.response?.substring(0, 300));
    return { data: fallback, source: 'fallback', error: 'Could not parse AI response as JSON' };
  } catch (error) {
    console.error('callAIForJSON: parse error:', error);
    return { data: fallback, source: 'fallback', error: String(error) };
  }
}
