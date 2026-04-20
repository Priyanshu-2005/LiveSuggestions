import React, { useState, useCallback } from 'react';
import TranscriptPanel from './components/TranscriptPanel';
import SuggestionsPanel from './components/SuggestionsPanel';
import ChatPanel from './components/ChatPanel';
import SettingsModal from './components/SettingsModal';
import { useAudioRecorder } from './hooks/useAudioRecorder';
import { useSuggestions } from './hooks/useSuggestions';
import { useChat } from './hooks/useChat';
import { exportSession } from './utils/export';
import {
  SUGGESTION_PROMPT,
  CHAT_SYSTEM_PROMPT,
  CLICK_EXPAND_PROMPT,
} from './utils/prompts';

const DEFAULT_SETTINGS = {
  apiKey: localStorage.getItem('groq_api_key') || '',
  suggestionPrompt: SUGGESTION_PROMPT,
  chatSystemPrompt: CHAT_SYSTEM_PROMPT,
  clickExpandPrompt: CLICK_EXPAND_PROMPT,
  suggestionContextWindow: 800,
  chatContextWindow: 1500,
  refreshInterval: 30,
};

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const hasApiKey = !!settings.apiKey;

  const {
    isRecording,
    transcript,
    currentChunk,
    startRecording,
    stopRecording,
    manualHarvest,
  } = useAudioRecorder();

  const {
    suggestionBatches,
    isLoading: suggestionsLoading,
    error: suggestionsError,
    refresh: refreshSuggestions,
    countdown,
  } = useSuggestions(transcript, currentChunk, settings, isRecording);

  const {
    messages,
    sendMessage,
    clickSuggestion,
    isStreaming,
  } = useChat(transcript, settings);

  const handleToggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecording();
    } else {
      if (!hasApiKey) {
        setSettingsOpen(true);
        return;
      }
      startRecording();
    }
  }, [isRecording, hasApiKey, startRecording, stopRecording]);

  // Manual reload: harvest transcript first, then refresh suggestions
  const handleReload = useCallback(async () => {
    if (isRecording) {
      await manualHarvest();
    }
    await refreshSuggestions();
  }, [isRecording, manualHarvest, refreshSuggestions]);

  const handleExport = useCallback(() => {
    exportSession({ transcript, suggestionBatches, messages });
  }, [transcript, suggestionBatches, messages]);

  const handleSaveSettings = useCallback((newSettings) => {
    setSettings(newSettings);
  }, []);

  return (
    <div className="app-shell">
      {/* API Key Banner */}
      {!hasApiKey && (
        <div className="api-key-banner">
          ⚠ Add your Groq API key in{' '}
          <span onClick={() => setSettingsOpen(true)}>⚙ Settings</span> to get started.
        </div>
      )}

      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-left">
          <span className="topbar-brand">TwinMind — Live Suggestions Web App</span>
        </div>
        <div className="topbar-right">
          <div className="topbar-nav">
            <span>3 column layout</span>
            <span className="topbar-nav-dot">·</span>
            <span>Transcript</span>
            <span className="topbar-nav-dot">·</span>
            <span>Live Suggestions</span>
            <span className="topbar-nav-dot">·</span>
            <span>Chat</span>
          </div>
          <button className="topbar-btn" onClick={handleExport} id="export-btn">
            ⬇ Export
          </button>
          <button className="topbar-btn" onClick={() => setSettingsOpen(true)} id="settings-btn">
            ⚙ Settings
          </button>
        </div>
      </header>

      {/* 3-Column Layout */}
      <main className="main-grid">
        <TranscriptPanel
          isRecording={isRecording}
          transcript={transcript}
          onToggleRecording={handleToggleRecording}
        />

        <SuggestionsPanel
          suggestionBatches={suggestionBatches}
          isLoading={suggestionsLoading}
          error={suggestionsError}
          countdown={countdown}
          isRecording={isRecording}
          onReload={handleReload}
          onClickSuggestion={clickSuggestion}
        />

        <ChatPanel
          messages={messages}
          isStreaming={isStreaming}
          onSendMessage={sendMessage}
        />
      </main>

      {/* Settings */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onSave={handleSaveSettings}
      />
    </div>
  );
}
