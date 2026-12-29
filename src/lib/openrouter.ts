import { fetch as expoFetch } from 'expo/fetch';
import { OpenRouterSettings } from '@/types/appforge';

export interface OpenRouterMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GenerateResult {
  content: string;
  model: string;
  durationMs: number;
}

export function getActiveModel(settings: OpenRouterSettings): string {
  if (settings.model === 'custom' && settings.customModel.trim()) {
    return settings.customModel.trim();
  }
  return settings.model || 'nvidia/nemotron-3.5-super-vl:free';
}

function buildFriendlyError(status: number, rawMessage: string, model: string): string {
  const msg = rawMessage || `Request failed (${status})`;
  if (status === 401) {
    return 'Invalid OpenRouter API key (401). Check Settings.';
  }
  if (status === 402) {
    return model.endsWith(':free')
      ? `OpenRouter account issue (402): ${msg}`
      : `Insufficient credits (402) for "${model}". Switch to a free model in Settings.`;
  }
  if (status === 429) {
    return 'Rate limited (429). Wait a moment and try again.';
  }
  if (status === 404) {
    return `Model "${model}" unavailable (404).`;
  }
  return `Error (${status}): ${msg}`;
}

export async function generateWithOpenRouter(
  messages: OpenRouterMessage[],
  settings: OpenRouterSettings,
  onDelta?: (fullText: string) => void,
  signal?: AbortSignal
): Promise<GenerateResult> {
  const key = settings.apiKey.trim();
  if (!key) throw new Error('NO_API_KEY');

  const model = getActiveModel(settings);
  const startTime = Date.now();
  const payload: Record<string, unknown> = {
    model,
    messages,
    stream: true,
    temperature: settings.temperature,
    max_tokens: 32768,
  };

  if (settings.reasoningEffort !== 'off') {
    payload.reasoning = { effort: settings.reasoningEffort };
  }

  const fetchImpl = process.env.EXPO_OS === 'web' ? fetch : expoFetch;

  const response = await fetchImpl('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'X-Title': 'AppForge Mobile',
    },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    let errMsg = '';
    try {
      const json = await response.json();
      errMsg = json?.error?.message || json?.message || '';
    } catch {
      errMsg = await response.text().catch(() => '');
    }
    throw new Error(buildFriendlyError(response.status, errMsg, model));
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    const text = await response.text();
    let fullContent = '';
    for (const rawLine of text.split('\n')) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(dataStr);
        const chunk = parsed?.choices?.[0]?.delta?.content;
        if (typeof chunk === 'string') fullContent += chunk;
      } catch {
        // skip
      }
    }
    if (!fullContent) throw new Error('Empty response from OpenRouter.');
    onDelta?.(fullContent);
    return { content: fullContent, model, durationMs: Date.now() - startTime };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let fullContent = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith('data:')) continue;
      const dataStr = line.slice(5).trim();
      if (dataStr === '[DONE]') continue;
      try {
        const parsed = JSON.parse(dataStr);
        const chunk = parsed?.choices?.[0]?.delta?.content;
        if (typeof chunk === 'string' && chunk) {
          fullContent += chunk;
          onDelta?.(fullContent);
        }
      } catch {
        // Ignore partial chunk
      }
    }
  }

  return {
    content: fullContent,
    model,
    durationMs: Date.now() - startTime,
  };
}

export async function testOpenRouterConnection(
  settings: OpenRouterSettings
): Promise<{ ok: boolean; message: string }> {
  const model = getActiveModel(settings);
  if (!settings.apiKey.trim()) {
    return { ok: false, message: 'Enter your OpenRouter API key first.' };
  }
  try {
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${settings.apiKey.trim()}`,
        'Content-Type': 'application/json',
        'X-Title': 'AppForge Mobile',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Reply with OK.' }],
        max_tokens: 16,
        stream: false,
      }),
    });

    if (!res.ok) {
      let errMsg = '';
      try {
        const json = await res.json();
        errMsg = json?.error?.message || json?.message || '';
      } catch {
        errMsg = await res.text().catch(() => '');
      }
      return { ok: false, message: buildFriendlyError(res.status, errMsg, model) };
    }

    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content?.trim() || 'Connected';
    return { ok: true, message: `Connected (${reply.slice(0, 20)})` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Network error',
    };
  }
}
