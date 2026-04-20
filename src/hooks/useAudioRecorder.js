import { useState, useRef, useCallback } from 'react';
import { transcribeAudio } from '../services/groq';

function getSupportedMimeType() {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/mp4',
  ];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export function useAudioRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState([]);
  const [currentChunk, setCurrentChunk] = useState('');

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const cycleIntervalRef = useRef(null);
  const mimeTypeRef = useRef('');

  const makeTimestamp = () =>
    new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

  // Create and start a fresh MediaRecorder on the given stream
  const createRecorder = useCallback((stream) => {
    const mimeType = mimeTypeRef.current;
    const options = mimeType ? { mimeType } : undefined;
    const recorder = new MediaRecorder(stream, options);

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        audioChunksRef.current.push(event.data);
      }
    };

    // Record continuously (no timeslice — we stop/restart manually)
    recorder.start();
    mediaRecorderRef.current = recorder;
    return recorder;
  }, []);

  // Harvest all collected chunks, transcribe, then restart recorder
  const harvestAndTranscribe = useCallback(async () => {
    const recorder = mediaRecorderRef.current;
    const stream = streamRef.current;
    if (!recorder || !stream) return;

    // Stop current recorder to flush its final dataavailable
    if (recorder.state !== 'inactive') {
      recorder.stop();
    }

    // Wait briefly for the final ondataavailable to fire
    await new Promise((r) => setTimeout(r, 300));

    const chunks = audioChunksRef.current;
    audioChunksRef.current = [];

    // Start a fresh recorder immediately so we don't miss audio
    if (stream.active) {
      createRecorder(stream);
    }

    // Combine all chunks into one complete blob
    if (chunks.length === 0) return;
    const mimeType = mimeTypeRef.current || 'audio/webm';
    const completeBlob = new Blob(chunks, { type: mimeType });

    // Skip tiny blobs (silence / noise)
    if (completeBlob.size < 1000) return;

    try {
      const text = await transcribeAudio(completeBlob);
      if (text && text.trim().length > 0) {
        const timestamp = makeTimestamp();
        setCurrentChunk(text.trim());
        setTranscript((prev) => [...prev, { timestamp, text: text.trim() }]);
      }
    } catch (err) {
      console.error('Transcription error:', err);
      const timestamp = makeTimestamp();
      setTranscript((prev) => [
        ...prev,
        { timestamp, text: '[transcription error]', isError: true },
      ]);
    }
  }, [createRecorder]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      mimeTypeRef.current = getSupportedMimeType();
      audioChunksRef.current = [];

      createRecorder(stream);
      setIsRecording(true);

      // Harvest cycle every 30 seconds
      cycleIntervalRef.current = setInterval(() => {
        harvestAndTranscribe();
      }, 30000);
    } catch (err) {
      console.error('Microphone access denied:', err);
    }
  }, [createRecorder, harvestAndTranscribe]);

  const stopRecording = useCallback(async () => {
    // Clear the harvest cycle
    if (cycleIntervalRef.current) {
      clearInterval(cycleIntervalRef.current);
      cycleIntervalRef.current = null;
    }

    // Do one final harvest of whatever audio remains
    await harvestAndTranscribe();

    // Clean up stream tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    mediaRecorderRef.current = null;
    setIsRecording(false);
  }, [harvestAndTranscribe]);

  return {
    isRecording,
    transcript,
    currentChunk,
    startRecording,
    stopRecording,
    manualHarvest: harvestAndTranscribe,
  };
}
