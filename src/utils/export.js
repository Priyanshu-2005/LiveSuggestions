export function exportSession({ transcript, suggestionBatches, messages }) {
  const data = {
    exportedAt: new Date().toISOString(),
    transcript: transcript.map((chunk) => ({
      timestamp: chunk.timestamp,
      text: chunk.text,
    })),
    suggestionBatches: suggestionBatches.map((batch) => ({
      timestamp: batch.timestamp,
      suggestions: batch.suggestions.map((s) => ({
        type: s.type,
        preview: s.preview,
        fullDetail: s.fullDetail,
      })),
    })),
    chat: messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp,
    })),
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });

  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `session-${ts}.json`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
