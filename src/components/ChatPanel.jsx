import React, { useRef, useEffect, useState } from 'react';

export default function ChatPanel({ messages, isStreaming, onSendMessage }) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || isStreaming) return;
    onSendMessage(input);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = '36px';
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    const textarea = e.target;
    textarea.style.height = '36px';
    textarea.style.height = Math.min(textarea.scrollHeight, 100) + 'px';
  };

  return (
    <div className="column" id="chat-panel" style={{ display: 'flex', flexDirection: 'column' }}>
      <div className="column-header">
        <div className="column-header-left">
          <h2><span className="column-header-num">3.</span> Chat (Detailed Answers)</h2>
        </div>
        <span className="column-header-badge">Session-only</span>
      </div>

      <div className="chat-messages">
        {/* Info box at top */}
        <div className="info-box">
          Clicking a suggestion adds it to this chat and streams a detailed answer
          (separate prompt, more context). User can also type questions
          <strong> directly</strong>. One continuous chat per session — no login, no persistence.
        </div>

        {messages.length === 0 && !isStreaming && (
          <div className="empty-state">
            Click a suggestion or type a question below.
          </div>
        )}

        {messages.map((msg, i) => (
          <div className="chat-message" key={i}>
            <div className="chat-message-header">
              <span className={`chat-role ${msg.role}`}>
                {msg.role === 'user' ? 'You' : 'Copilot'}
              </span>
              <span className="chat-message-time">{msg.timestamp}</span>
            </div>
            <div className="chat-message-content">{msg.content}</div>
          </div>
        ))}

        {isStreaming && messages.length > 0 && messages[messages.length - 1].content === '' && (
          <div className="chat-thinking">
            <span className="thinking-dot" />
            <span className="thinking-dot" />
            <span className="thinking-dot" />
            <span style={{ marginLeft: 8, color: 'var(--muted)', fontSize: 12 }}>thinking…</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-wrapper">
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          placeholder="Ask anything..."
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          rows={1}
          id="chat-input"
        />
        <button
          className="chat-send-btn"
          onClick={handleSend}
          disabled={!input.trim() || isStreaming}
          id="chat-send-btn"
        >
          Send
        </button>
      </div>
    </div>
  );
}
