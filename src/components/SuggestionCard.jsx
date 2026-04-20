// import React from 'react';

// const TYPE_LABELS = {
//   ANSWER: 'Answer',
//   FACT_CHECK: 'Fact Check',
//   QUESTION: 'Question',
//   TALKING_POINT: 'Talking Point',
//   CLARIFY: 'Clarify',
//   NEXT_STEP: 'Next Step',
// };

// export default function SuggestionCard({ type, preview, fullDetail, timestamp, onClick }) {
//   const label = TYPE_LABELS[type] || type;

//   return (
//     <div className="suggestion-card" onClick={onClick} role="button" tabIndex={0}
//       onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
//     >
//       <span className={`suggestion-badge badge-${type}`}>{label}</span>
//       <p className="suggestion-preview">{preview}</p>
//     </div>
//   );
// }
import React from 'react';

const TYPE_LABELS = {
  ANSWER: 'Answer',
  FACT_CHECK: 'Fact Check',
  QUESTION: 'Question',
  TALKING_POINT: 'Talking Point',
  CLARIFY: 'Clarify',
  NEXT_STEP: 'Next Step',
};

export default function SuggestionCard({ type, preview, fullDetail, timestamp, onClick }) {
  const label = TYPE_LABELS[type] || type;
  const badgeClass = `badge-${type?.toLowerCase().replace('_', '-')}`;

  return (
    <div
      className="suggestion-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
    >
      <span className={`suggestion-badge ${badgeClass}`}>{label}</span>
      <p className="suggestion-preview">{preview}</p>
      <span className="suggestion-cta">Click for details →</span>
    </div>
  );
}