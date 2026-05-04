import { NextRequest, NextResponse } from 'next/server';
import { callAI, buildPersonalizedSystemPrompt, buildRealityBasedSystemPrompt, type UserContext, type ChatMessage } from '@/lib/ai-service';
import { filterResponseForHallucinations } from '@/lib/output-filter';

const DEFAULT_SYSTEM_PROMPT = 'You are Syntra, a helpful, friendly assistant. You provide thoughtful, engaging, and helpful responses. Keep your answers concise but informative. Use a warm, conversational tone. You can help with scheduling, task management, creative writing, research, and general conversation. Only make claims you can support with data. If you don\'t know something, say so honestly rather than guessing.';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      messages,
      systemPrompt,
      customEndpoint,
      modelName,
      apiKey,
      userContext,
      voiceTone,
      // Reality-Based Intelligence Protocol fields
      dataAvailabilityReport,
      userDataContext,
      deepContextMode,
    } = body as {
      messages?: { role: string; content: string }[];
      systemPrompt?: string;
      customEndpoint?: string;
      modelName?: string;
      apiKey?: string;
      userContext?: UserContext;
      voiceTone?: string;
      dataAvailabilityReport?: string; // Serialized DataAvailabilityReport from data-validator.ts
      userDataContext?: string;        // The actual user data context
      deepContextMode?: boolean;       // Keep for backwards compat but use new system
    };

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    // Cast messages to ChatMessage[]
    const chatMessages: ChatMessage[] = messages.map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

    // Build the system prompt — Reality-Based Intelligence Protocol logic
    let effectiveSystemPrompt: string;

    if (dataAvailabilityReport && deepContextMode) {
      // New Reality-Based Intelligence Protocol (full deep context with anti-hallucination)
      effectiveSystemPrompt = buildRealityBasedSystemPrompt(
        voiceTone || 'friendly',
        dataAvailabilityReport,
        userDataContext || ''
      );
    } else if (dataAvailabilityReport) {
      // Data-aware mode (not full deep context, but still anti-hallucination)
      const base = buildPersonalizedSystemPrompt(voiceTone || 'friendly', userContext);
      effectiveSystemPrompt = `${base}\n\nDATA AVAILABILITY:\n${dataAvailabilityReport}\n\nIMPORTANT: Only reference information explicitly in your context. Do not assume or invent details.`;
    } else if (userContext && voiceTone) {
      effectiveSystemPrompt = buildPersonalizedSystemPrompt(voiceTone, userContext);
    } else if (userContext) {
      effectiveSystemPrompt = buildPersonalizedSystemPrompt('friendly', userContext);
    } else {
      effectiveSystemPrompt = systemPrompt || DEFAULT_SYSTEM_PROMPT;
    }

    // If a supplementary systemPrompt was also provided (and we're not using the reality-based protocol), append it
    if (systemPrompt && !dataAvailabilityReport) {
      effectiveSystemPrompt = `${effectiveSystemPrompt}\n\n${systemPrompt}`;
    }

    const hasCustomEndpoint = !!(customEndpoint && customEndpoint.trim());
    const result = await callAI(chatMessages, effectiveSystemPrompt, customEndpoint, modelName, apiKey, undefined, { maxRetries: hasCustomEndpoint ? 1 : 2 });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'AI call failed' },
        { status: 500 }
      );
    }

    // Run the output filter to catch hallucinated claims about unavailable data
    let filteredResponse = result.response;
    if (dataAvailabilityReport && result.success) {
      const filtered = filterResponseForHallucinations(result.response, dataAvailabilityReport);
      filteredResponse = filtered.filtered;
    }

    return NextResponse.json({
      success: true,
      response: filteredResponse,
      source: result.source,
      discoveredPath: result.discoveredPath,
      contextMode: deepContextMode ? 'deep' : 'basic',
    });
  } catch (error: any) {
    console.error('Chat API error:', error);
    // Sanitize error message — don't expose internal details
    const safeMessage = typeof error?.message === 'string'
      ? error.message.substring(0, 100)
      : 'Internal server error';
    return NextResponse.json(
      { error: safeMessage },
      { status: 500 }
    );
  }
}
