import React, { useState, useEffect } from 'react';
import {
  SUGGESTION_PROMPT,
  CHAT_SYSTEM_PROMPT,
  CLICK_EXPAND_PROMPT,
} from '../utils/prompts';

export default function SettingsModal({ isOpen, onClose, settings, onSave }) {
  const [local, setLocal] = useState({ ...settings });

  // Sync when settings change externally or modal opens
  useEffect(() => {
    if (isOpen) {
      setLocal({ ...settings });
    }
  }, [isOpen, settings]);

  const update = (key, value) => {
    setLocal((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    // Persist API key separately
    if (local.apiKey) {
      localStorage.setItem('groq_api_key', local.apiKey);
    } else {
      localStorage.removeItem('groq_api_key');
    }
    onSave(local);
    onClose();
  };

  return (
    <div className={`settings-overlay ${isOpen ? 'open' : ''}`} onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close-btn" onClick={onClose} id="settings-close-btn">
            ✕
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-api-key">
              Groq API Key
            </label>
            <input
              id="settings-api-key"
              className="settings-input"
              type="password"
              placeholder="gsk_..."
              value={local.apiKey || ''}
              onChange={(e) => update('apiKey', e.target.value)}
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-suggestion-prompt">
              Suggestion Prompt
            </label>
            <textarea
              id="settings-suggestion-prompt"
              className="settings-textarea"
              value={local.suggestionPrompt || ''}
              onChange={(e) => update('suggestionPrompt', e.target.value)}
              rows={8}
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-chat-prompt">
              Chat System Prompt
            </label>
            <textarea
              id="settings-chat-prompt"
              className="settings-textarea"
              value={local.chatSystemPrompt || ''}
              onChange={(e) => update('chatSystemPrompt', e.target.value)}
              rows={6}
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-expand-prompt">
              Click-Expand Prompt
            </label>
            <textarea
              id="settings-expand-prompt"
              className="settings-textarea"
              value={local.clickExpandPrompt || ''}
              onChange={(e) => update('clickExpandPrompt', e.target.value)}
              rows={6}
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-suggestion-ctx">
              Suggestion Context Window (words)
            </label>
            <input
              id="settings-suggestion-ctx"
              className="settings-input settings-number"
              type="number"
              min={100}
              max={5000}
              value={local.suggestionContextWindow || 800}
              onChange={(e) =>
                update('suggestionContextWindow', parseInt(e.target.value, 10) || 800)
              }
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-chat-ctx">
              Chat Context Window (words)
            </label>
            <input
              id="settings-chat-ctx"
              className="settings-input settings-number"
              type="number"
              min={100}
              max={10000}
              value={local.chatContextWindow || 1500}
              onChange={(e) =>
                update('chatContextWindow', parseInt(e.target.value, 10) || 1500)
              }
            />
          </div>

          <div className="settings-group">
            <label className="settings-label" htmlFor="settings-refresh-interval">
              Refresh Interval (seconds)
            </label>
            <input
              id="settings-refresh-interval"
              className="settings-input settings-number"
              type="number"
              min={5}
              max={300}
              value={local.refreshInterval || 30}
              onChange={(e) =>
                update('refreshInterval', parseInt(e.target.value, 10) || 30)
              }
            />
          </div>
        </div>

        <div className="settings-footer">
          <button className="settings-save-btn" onClick={handleSave} id="settings-save-btn">
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
}
