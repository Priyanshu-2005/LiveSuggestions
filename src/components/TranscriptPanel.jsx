import React, { useEffect, useRef } from 'react';

export default function TranscriptPanel({ isRecording, transcript, onToggleRecording }) {
  const bodyRef = useRef(null);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [transcript]);

  return (
    <div className="column" id="transcript-panel">
      <div className="column-header">
        <div className="column-header-left">
          <h2><span className="column-header-num">1.</span> Mic &amp; Transcript</h2>
        </div>
        <span className="column-header-badge">
          {isRecording ? '● Recording' : 'Idle'}
        </span>
      </div>
      <div className="column-body" ref={bodyRef}>
        <div className="mic-row">
          <button
            className={`mic-btn ${isRecording ? 'recording' : ''}`}
            onClick={onToggleRecording}
            id="rec-button"
            aria-label={isRecording ? 'Stop recording' : 'Start recording'}
          >
            {isRecording ? '■' : '🎤'}
          </button>
          <div className="mic-label">
            {isRecording ? (
              <>
                <span className="mic-label-status recording">Recording…</span> Transcript appends every ~30s.
              </>
            ) : (
              <>
                Click mic to start. <span className="mic-label-status">Transcript appends every ~30s.</span>
              </>
            )}
          </div>
        </div>

        <div className="info-box">
          The transcript scrolls and appends new chunks every ~30 seconds while recording.
          Use the mic button to start/stop. Include an export button (not shown) so we can pull the full session.
        </div>

        {transcript.length === 0 ? (
          <div className="empty-state">No transcript yet — start the mic.</div>
        ) : (
          transcript.map((chunk, i) => (
            <div className="transcript-chunk" key={i}>
              <div className="transcript-timestamp">{chunk.timestamp}</div>
              <p className={`transcript-text ${chunk.isError ? 'transcript-error' : ''}`}>
                {chunk.text}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
