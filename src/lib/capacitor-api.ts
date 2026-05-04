/**
 * Capacitor API Routing Patch
 *
 * In the Capacitor APK (static export), there are NO server-side API routes.
 * All fetch('/api/...') calls return the HTML index page instead of JSON,
 * causing: "Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON"
 *
 * This module patches global `fetch` in Capacitor native mode to automatically
 * rewrite /api/* URLs to use the user's configured remote server URL.
 *
 * Flow:
 *   Web mode:    fetch('/api/chat') → same-origin Next.js server
 *   APK mode:    fetch('/api/chat') → https://cloudflare-url/api/chat
 *
 * The server URL comes from the Zustand api-config store (localStorage persisted).
 *
 * Connection Types:
 *   - 'server':  URL points to a Syntra Next.js server (via tunnel).
 *                The server uses built-in AI (z-ai-web-dev-sdk).
 *                customEndpoint is NOT passed in request bodies.
 *   - Other:     URL points to an AI provider (LM Studio, Ollama, etc.)
 *                customEndpoint IS passed in request bodies.
 */

import { isCapacitorNative } from './capacitor-notifications';
import { isServerConnection } from './api-config';

/* ─── State ─── */

let _serverBaseUrl: string | null = null;
let _isPatched = false;
const _originalFetch = typeof window !== 'undefined' ? window.fetch.bind(window) : null;

/* ─── Public API ─── */

/**
 * Set the server base URL for API routing in Capacitor mode.
 * Called when the user configures their connection in the settings screen.
 */
export function setCapacitorServerUrl(url: string | null): void {
  _serverBaseUrl = url;
  console.log(`[CapacitorAPI] Server URL set to: ${url || '(none)'}`);
}

/**
 * Get the current server base URL.
 */
export function getCapacitorServerUrl(): string | null {
  // Try the in-memory variable first
  if (_serverBaseUrl) return _serverBaseUrl;

  // Fall back to reading from localStorage (Zustand persist store)
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('chatbot_api_config');
      if (raw) {
        const parsed = JSON.parse(raw);
        const state = parsed?.state;
        if (state) {
          const mode = state.mode;
          if (mode === 'custom' && state.customUrl) {
            return state.customUrl;
          }
          if (mode === 'default' && state.baseUrl) {
            return state.baseUrl;
          }
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  return null;
}

/**
 * Get the connection type from the persisted API config.
 * Used by the fetch patching to determine whether to strip customEndpoint.
 */
function getCapacitorConnectionType(): string | null {
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('chatbot_api_config');
      if (raw) {
        const parsed = JSON.parse(raw);
        const state = parsed?.state;
        if (state?.connectionType) {
          return state.connectionType;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }
  return null;
}

/**
 * Resolve an API path to a full URL.
 * In Capacitor native mode, prepends the server base URL.
 * In web mode, returns the path as-is (relative to same origin).
 */
export function resolveApiUrl(path: string): string {
  if (!isCapacitorNative()) return path;

  // Only rewrite /api/ paths
  if (!path.startsWith('/api/')) return path;

  const serverUrl = getCapacitorServerUrl();
  if (!serverUrl) {
    console.warn(`[CapacitorAPI] No server URL configured — API call to ${path} will likely fail. Configure your server URL in Settings → API Connection.`);
    return path;
  }

  // Clean up the server URL (remove trailing slash)
  const base = serverUrl.replace(/\/+$/, '');
  const fullUrl = `${base}${path}`;
  return fullUrl;
}

/**
 * Patch global fetch to rewrite /api/* URLs in Capacitor native mode.
 * This ensures ALL API calls across the app work in the APK without
 * needing to modify each individual fetch call.
 *
 * Also handles the 'server' connection type: when the URL points to
 * a Syntra server, the customEndpoint in request bodies is removed
 * so the server uses its built-in AI.
 */
export function patchFetchForCapacitor(): void {
  if (!isCapacitorNative() || _isPatched || !_originalFetch) {
    return;
  }

  console.log('[CapacitorAPI] Patching global fetch for API URL rewriting...');

  window.fetch = function patchedFetch(
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    let url: string | undefined;

    if (typeof input === 'string') {
      url = input;
    } else if (input instanceof URL) {
      url = input.toString();
    } else if (input instanceof Request) {
      url = input.url;
    }

    // Rewrite /api/* paths for Capacitor
    if (url && url.startsWith('/api/')) {
      const resolvedUrl = resolveApiUrl(url);
      if (resolvedUrl !== url) {
        console.log(`[CapacitorAPI] ${url} → ${resolvedUrl}`);

        // Reconstruct the fetch arguments with the resolved URL
        if (typeof input === 'string') {
          input = resolvedUrl;
        } else if (input instanceof URL) {
          input = new URL(resolvedUrl);
        } else if (input instanceof Request) {
          input = new Request(resolvedUrl, input);
        }

        // For server-type connections, strip customEndpoint from request body
        // so the server uses its built-in AI
        if (init?.body && typeof init.body === 'string') {
          try {
            const bodyObj = JSON.parse(init.body);
            const connectionType = getCapacitorConnectionType();
            if (isServerConnection(connectionType)) {
              // Remove customEndpoint — the server will use built-in AI
              if ('customEndpoint' in bodyObj) {
                delete bodyObj.customEndpoint;
                console.log('[CapacitorAPI] Stripped customEndpoint (server connection — using built-in AI)');
              }
            }
            init = { ...init, body: JSON.stringify(bodyObj) };
          } catch {
            // Body is not JSON, leave as-is
          }
        }
      }
    }

    return _originalFetch.call(window, input, init);
  };

  _isPatched = true;
  console.log('[CapacitorAPI] ✅ Global fetch patched successfully');
}

/**
 * Restore the original fetch (for testing or cleanup).
 */
export function unpatchFetch(): void {
  if (_isPatched && _originalFetch) {
    window.fetch = _originalFetch;
    _isPatched = false;
    console.log('[CapacitorAPI] Fetch patch removed');
  }
}

/**
 * Initialize the Capacitor API routing system.
 * Call this once when the app starts in Capacitor native mode.
 */
export function initializeCapacitorApi(): void {
  if (!isCapacitorNative()) {
    console.log('[CapacitorAPI] Not running in Capacitor, skipping API routing setup');
    return;
  }

  // 1. Patch fetch to rewrite /api/* URLs
  patchFetchForCapacitor();

  // 2. Load the server URL from persisted config
  const serverUrl = getCapacitorServerUrl();
  if (serverUrl) {
    setCapacitorServerUrl(serverUrl);
    console.log(`[CapacitorAPI] Loaded server URL from config: ${serverUrl}`);
  } else {
    console.warn('[CapacitorAPI] No server URL configured. API calls will fail until you configure one in Settings → API Connection.');
  }
}

/**
 * Check if the API routing is properly configured for Capacitor mode.
 * Returns an object with the status and any error message.
 */
export function checkCapacitorApiStatus(): { configured: boolean; serverUrl: string | null; message: string } {
  if (!isCapacitorNative()) {
    return { configured: true, serverUrl: null, message: 'Web mode — API routes available' };
  }

  const serverUrl = getCapacitorServerUrl();
  if (!serverUrl) {
    return {
      configured: false,
      serverUrl: null,
      message: 'No server URL configured. Open Settings → API Connection and enter your server URL (Cloudflare tunnel, ngrok, or local IP).',
    };
  }

  return {
    configured: true,
    serverUrl,
    message: `API calls will be routed to ${serverUrl}`,
  };
}
