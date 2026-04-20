import { useState, useCallback, useRef } from 'react';
import { streamChatResponse } from '../services/groq';

export function useChat(transcript, settings) {
  const [messages, setMessages] = useState([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef(false);

  const getTranscriptText = useCallback(() => {
    const fullText = transcript.map((c) => c.text).join(' ');
    const words = fullText.split(/\s+/);
    const limit = settings.chatContextWindow || 1500;
    return words.slice(-limit).join(' ');
  }, [transcript, settings.chatContextWindow]);

  const sendMessage = useCallback(
    async (text) => {
      if (!text.trim() || isStreaming) return;
      if (!localStorage.getItem('groq_api_key')) return;

      const timestamp = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });

      const userMsg = { role: 'user', content: text.trim(), timestamp };
      setMessages((prev) => [...prev, userMsg]);

      const systemPrompt = (settings.chatSystemPrompt || '').replace(
        '{TRANSCRIPT}',
        getTranscriptText()
      );

      setIsStreaming(true);
      abortRef.current = false;

      const assistantTimestamp = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      });

      // Add empty assistant message that we'll stream into
      const assistantMsg = {
        role: 'assistant',
        content: '',
        timestamp: assistantTimestamp,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      try {
        const chatHistory = [...messages, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        await streamChatResponse(
          chatHistory,
          systemPrompt,
          (token) => {
            if (abortRef.current) return;
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              updated[updated.length - 1] = {
                ...last,
                content: last.content + token,
              };
              return updated;
            });
          },
          () => {
            setIsStreaming(false);
          }
        );
      } catch (err) {
        console.error('Chat stream error:', err);
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          updated[updated.length - 1] = {
            ...last,
            content: 'Response interrupted. Try again.',
          };
          return updated;
        });
        setIsStreaming(false);
      }
    },
    [messages, isStreaming, settings, getTranscriptText]
  );

  const clickSuggestion = useCallback(
    async (suggestion) => {
      const expandPrompt = (settings.clickExpandPrompt || '')
        .replace('{TYPE}', suggestion.type)
        .replace('{PREVIEW}', suggestion.preview)
        .replace('{TRANSCRIPT}', getTranscriptText());

      await sendMessage(`Tell me more: ${suggestion.preview}`);
    },
    [settings, getTranscriptText, sendMessage]
  );

  return {
    messages,
    sendMessage,
    clickSuggestion,
    isStreaming,
  };
}
