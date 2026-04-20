const GROQ_BASE = 'https://api.groq.com/openai/v1';

function getApiKey() {
  return localStorage.getItem('groq_api_key') || '';
}

function headers(isJson = true) {
  const h = {
    Authorization: `Bearer ${getApiKey()}`,
  };
  if (isJson) h['Content-Type'] = 'application/json';
  return h;
}

/**
 * Transcribe audio blob via Groq Whisper API.
 * Wraps the raw blob in a File so Whisper receives a named file with
 * a valid container header + extension.
 */
export async function transcribeAudio(audioBlob) {
  // Determine a sensible extension from the blob's MIME type
  const ext = (audioBlob.type || 'audio/webm').includes('ogg') ? 'ogg'
    : (audioBlob.type || '').includes('mp4') ? 'mp4'
      : 'webm';

  const file = new File([audioBlob], `audio.${ext}`, { type: audioBlob.type || 'audio/webm' });

  const formData = new FormData();
  formData.append('file', file);
  formData.append('model', 'whisper-large-v3');
  formData.append('response_format', 'text');
  formData.append('language', 'en');

  // Do NOT set Content-Type header — let the browser set the
  // multipart/form-data boundary automatically
  const res = await fetch(`${GROQ_BASE}/audio/transcriptions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${getApiKey()}` },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Transcription failed: ${res.status} — ${err}`);
  }

  const text = await res.text();
  return text.trim();
}

/**
 * Generate 3 suggestion objects from transcript context
 */
// ✅ REPLACE WITH
export async function generateSuggestions(olderContext, recentChunk, customPrompt) {
  const prompt = customPrompt
    .replace('{OLDER_CONTEXT}', olderContext || '(no prior context)')
    .replace('{RECENT_CHUNK}', recentChunk || '(no recent audio)');
  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1024,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Suggestions failed: ${res.status} — ${err}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || '[]';

  try {
    // ✅ REPLACE WITH
    const parsed = JSON.parse(content);

    // json_object mode always returns an object — extract the array
    const suggestions = Array.isArray(parsed)
      ? parsed
      : parsed.suggestions ?? parsed.items ?? Object.values(parsed)[0] ?? [];

    if (!Array.isArray(suggestions)) throw new Error('No suggestions array in response');
    return suggestions.slice(0, 3);
  } catch {
    throw new Error('Failed to parse suggestions JSON');
  }
}
// ✅ ADD this after generateSuggestions()

/**
 * Get detailed expansion when user clicks a suggestion card
 */
export async function expandSuggestion(type, preview, fullTranscript, customPrompt) {
  const prompt = customPrompt
    .replace('{TYPE}', type)
    .replace('{PREVIEW}', preview)
    .replace('{TRANSCRIPT}', fullTranscript || '(no transcript yet)');

  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.5,      // lower temp for factual expansions
      max_tokens: 512,
      stream: false,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Expand failed: ${res.status} — ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() ?? '';
}
/**
 * Stream a chat response token-by-token
 */
export async function streamChatResponse(messages, systemPrompt, onToken, onDone) {
  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b',
      messages: apiMessages,
      temperature: 0.7,
      max_tokens: 2048,
      stream: true,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Chat failed: ${res.status} — ${err}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const payload = trimmed.slice(6);
      if (payload === '[DONE]') {
        onDone();
        return;
      }
      try {
        const json = JSON.parse(payload);
        const token = json.choices?.[0]?.delta?.content;
        if (token) onToken(token);
      } catch {
        // skip malformed SSE lines
      }
    }
  }

  onDone();
}
