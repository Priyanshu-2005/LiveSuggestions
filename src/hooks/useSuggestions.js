
import { useState, useRef, useCallback, useEffect } from 'react';
import { generateSuggestions } from '../services/groq';

export function useSuggestions(transcript, currentChunk, settings, isRecording) {
  const [suggestionBatches, setSuggestionBatches] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [countdown, setCountdown] = useState(settings.refreshInterval || 30);

  const intervalRef = useRef(null);
  const countdownRef = useRef(null);
  const isMountedRef = useRef(true);
  const refreshRef = useRef(null);

  const getContextWindow = useCallback(() => {
    const limit = settings.suggestionContextWindow || 800;
    const olderText = transcript.slice(0, -1).map((c) => c.text).join(' ');
    const olderWords = olderText.split(/\s+/).filter(Boolean);
    const olderContext = olderWords.slice(-(limit - 150)).join(' ');
    const recentChunk = (currentChunk && currentChunk.trim().length > 20)
      ? currentChunk
      : transcript.at(-1)?.text || ''; return { olderContext, recentChunk };
  }, [transcript, currentChunk, settings.suggestionContextWindow]);

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('groq_api_key')) return;
    if (transcript.length === 0) return;

    const { olderContext, recentChunk } = getContextWindow();

    console.log('Generating suggestions with:', {
      olderContextLength: olderContext.length,
      recentChunkLength: recentChunk.length,
    });

    if (!recentChunk || recentChunk.trim().length < 20) {
      console.log('Skipping suggestions: no recent speech');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const suggestions = await generateSuggestions(
        olderContext,
        recentChunk,
        settings.suggestionPrompt
      );
      if (isMountedRef.current) {
        setSuggestionBatches((prev) => [
          {
            timestamp: new Date().toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: false,
            }),
            suggestions,
          },
          ...prev,
        ]);
      }
    } catch (err) {
      console.error('Suggestion error:', err);
      if (isMountedRef.current) setError(err.message);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
        setCountdown(settings.refreshInterval || 30);
      }
    }
  }, [transcript, currentChunk, settings, getContextWindow]);

  refreshRef.current = refresh;


  useEffect(() => {
    if (!isRecording) {
      clearInterval(intervalRef.current);
      clearInterval(countdownRef.current);
      return;
    }

    const intervalSeconds = settings.refreshInterval || 30;
    const intervalMs = intervalSeconds * 1000;
    const STAGGER_MS = 5000;
    setCountdown(intervalSeconds);

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? intervalSeconds : prev - 1));
    }, 1000);

    const firstTimeout = setTimeout(() => {
      refreshRef.current();

      intervalRef.current = setInterval(() => {
        refreshRef.current();
      }, intervalMs);
    }, intervalMs + STAGGER_MS);

    return () => {
      clearTimeout(firstTimeout);
      clearInterval(intervalRef.current);
      clearInterval(countdownRef.current);
    };
  }, [isRecording, settings.refreshInterval]);
  useEffect(() => {
    isMountedRef.current = true;
    return () => { isMountedRef.current = false; };
  }, []);

  return { suggestionBatches, isLoading, error, refresh, countdown };
}