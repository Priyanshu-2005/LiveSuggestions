// import React from 'react';
// import SuggestionCard from './SuggestionCard';

// export default function SuggestionsPanel({
//   suggestionBatches,
//   isLoading,
//   error,
//   countdown,
//   isRecording,
//   onReload,
//   onClickSuggestion,
// }) {
//   const batchCount = suggestionBatches.length;

//   return (
//     <div className="column" id="suggestions-panel">
//       <div className="column-header">
//         <div className="column-header-left">
//           <h2><span className="column-header-num">2.</span> Live Suggestions</h2>
//         </div>
//         <span className="column-header-badge">{batchCount} Batches</span>
//       </div>
//       <div className="column-body">
//         {/* Reload row */}
//         <div className="reload-row">
//           <button
//             className="reload-btn"
//             onClick={onReload}
//             disabled={isLoading}
//             id="reload-suggestions-btn"
//           >
//             ↻ Reload suggestions
//           </button>
//           {isRecording && (
//             <span className="reload-timer">auto-refresh in {countdown}s</span>
//           )}
//         </div>

//         {/* Info box */}
//         <div className="info-box">
//           On reload (or auto every ~30s), generate <strong>3 fresh suggestions</strong> from
//           recent transcript context. New batch appears at the top; older batches push down (faded).
//           Each is a tappable card: a <span className="highlight-green">question</span> to ask,
//           a <span className="highlight-purple">talking point</span>,
//           an <span className="highlight">answer</span>,
//           or a <span className="highlight-orange">fact-check</span>.
//           The preview alone should already be useful.
//         </div>

//         {/* Loading state */}
//         {isLoading && batchCount === 0 && (
//           <div className="suggestions-loading">
//             <div className="chat-thinking">
//               <span className="thinking-dot" />
//               <span className="thinking-dot" />
//               <span className="thinking-dot" />
//               <span style={{ marginLeft: 8 }}>Analyzing conversation…</span>
//             </div>
//           </div>
//         )}

//         {/* Error state */}
//         {error && (
//           <div className="suggestions-error">
//             <p>{error}</p>
//             <button onClick={onReload}>Retry</button>
//           </div>
//         )}

//         {/* Empty state */}
//         {!isRecording && batchCount === 0 && !isLoading && (
//           <div className="empty-state">
//             Suggestions appear here once recording starts.
//           </div>
//         )}

//         {/* Batches */}
//         {suggestionBatches.map((batch, batchIndex) => (
//           <div className="suggestion-batch" key={batchIndex}>
//             <div className="batch-separator">
//               <span className="batch-separator-line" />
//               <span className="batch-separator-time">
//                 Batch {batchCount - batchIndex} · {batch.timestamp}
//               </span>
//               <span className="batch-separator-line" />
//             </div>
//             {batch.suggestions.map((suggestion, sIndex) => (
//               <SuggestionCard
//                 key={`${batchIndex}-${sIndex}`}
//                 type={suggestion.type}
//                 preview={suggestion.preview}
//                 fullDetail={suggestion.fullDetail}
//                 timestamp={batch.timestamp}
//                 onClick={() => onClickSuggestion(suggestion)}
//               />
//             ))}
//           </div>
//         ))}
//       </div>
//     </div>
//   );
// }

import React from 'react';
import SuggestionCard from './SuggestionCard';

export default function SuggestionsPanel({
  suggestionBatches,
  isLoading,
  error,
  countdown,
  isRecording,
  onReload,
  onClickSuggestion,
}) {
  const batchCount = suggestionBatches.length;

  return (
    <div className="column" id="suggestions-panel">
      <div className="column-header">
        <div className="column-header-left">
          <h2><span className="column-header-num">2.</span> Live Suggestions</h2>
        </div>
        <span className="column-header-badge">{batchCount} Batches</span>
      </div>

      <div className="column-body">
        {/* Reload row */}
        <div className="reload-row">
          <button
            className="reload-btn"
            onClick={onReload}
            disabled={isLoading}
            id="reload-suggestions-btn"
          >
            ↻ Reload suggestions
          </button>
          {isRecording && (
            <span className="reload-timer">auto-refresh in {countdown}s</span>
          )}
        </div>

        {/* Info box */}
        <div className="info-box">
          On reload (or auto every ~30s), generate <strong>3 fresh suggestions</strong> from
          recent transcript context. New batch appears at the top; older batches push down (faded).
          Each is a tappable card: a <span className="highlight-green">question</span> to ask,
          a <span className="highlight-purple">talking point</span>,
          an <span className="highlight">answer</span>,
          or a <span className="highlight-orange">fact-check</span>.
          The preview alone should already be useful.
        </div>

        {/* Loading — first batch */}
        {isLoading && batchCount === 0 && (
          <div className="suggestions-loading">
            <div className="chat-thinking">
              <span className="thinking-dot" />
              <span className="thinking-dot" />
              <span className="thinking-dot" />
              <span style={{ marginLeft: 8 }}>Analyzing conversation…</span>
            </div>
          </div>
        )}

        {/* Loading — subsequent batches */}
        {isLoading && batchCount > 0 && (
          <div className="suggestions-refreshing">↻ Refreshing suggestions…</div>
        )}

        {/* Error */}
        {error && (
          <div className="suggestions-error">
            <p>{error}</p>
            <button onClick={onReload}>Retry</button>
          </div>
        )}

        {/* Empty — before recording */}
        {!isRecording && batchCount === 0 && !isLoading && (
          <div className="empty-state">
            Suggestions appear here once recording starts.
          </div>
        )}

        {/* Empty — during recording, waiting for first batch */}
        {isRecording && batchCount === 0 && !isLoading && (
          <div className="empty-state">
            First suggestions will appear after ~30 seconds of speech.
          </div>
        )}

        {/* Batches */}
        {suggestionBatches.map((batch, batchIndex) => (
          <div className="suggestion-batch" key={batchIndex}>
            <div className="batch-separator">
              <span className="batch-separator-line" />
              <span className="batch-separator-time">
                Batch {batchCount - batchIndex} · {batch.timestamp}
              </span>
              <span className="batch-separator-line" />
            </div>
            {batch.suggestions.map((suggestion, sIndex) => (
              <SuggestionCard
                key={`${batchIndex}-${sIndex}`}
                type={suggestion.type}
                preview={suggestion.preview}
                fullDetail={suggestion.fullDetail}
                timestamp={batch.timestamp}
                onClick={() => onClickSuggestion({
                  type: suggestion.type,
                  preview: suggestion.preview,
                  fullDetail: suggestion.fullDetail,
                })}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}