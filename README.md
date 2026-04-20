# TwinMind -- Live Suggestions

A real-time AI meeting copilot that captures microphone audio, transcribes it continuously, and surfaces context-aware suggestions while a conversation is happening. Clicking any suggestion opens a detailed, actionable answer in a dedicated chat panel.

**Video Demo:** https://www.youtube.com/watch?v=hJCMytK7xvI <br>
**Deployed site:** https://live-suggestions-task.vercel.app/ <br>
**Repository:** https://github.com/Priyanshu-2005/LiveSuggestions <br>

---

## Table of Contents

1. [Overview](#overview)
2. [Screenshots](#screenshots)
3. [Architecture](#architecture)
4. [Getting Started](#getting-started)
5. [How It Works](#how-it-works)
   - [Audio Capture and Transcription](#audio-capture-and-transcription)
   - [Live Suggestion Generation](#live-suggestion-generation)
   - [Chat and Click-to-Expand](#chat-and-click-to-expand)
   - [Session Export](#session-export)
   - [Settings and Configurability](#settings-and-configurability)
6. [Prompt Engineering Strategy](#prompt-engineering-strategy)
7. [Tech Stack](#tech-stack)
8. [Project Structure](#project-structure)
9. [Design and Tradeoff Decisions](#design-and-tradeoff-decisions)
10. [Future Scope](#future-scope)

---

## Overview

TwinMind Live Suggestions is a fully client-side web application built with React and Vite. It uses Groq's hosted APIs for both speech-to-text (Whisper Large V3) and language model inference (GPT-OSS 120B). The entire application runs in the browser with no backend server -- the only network calls are to Groq's API endpoints.

The interface follows a strict 3-column layout:

| Column                         | Purpose                                                                                                                                                                                                                                            |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Left -- Mic and Transcript** | Start/stop microphone recording. Timestamped transcript chunks append every ~30 seconds. Auto-scrolls to the latest entry.                                                                                                                         |
| **Center -- Live Suggestions** | Three fresh suggestion cards generated after each transcription cycle. Each card is typed (Answer, Question, Fact Check, Talking Point, Clarify, Next Step) and delivers standalone value in its preview text. Older batches remain visible below. |
| **Right -- Chat**              | Clicking a suggestion or typing a question opens a detailed, streaming response from the AI with the full transcript as context. One continuous session per page load.                                                                             |

---

## Screenshots

### Initial State

When the app loads for the first time, the user sees the 3-column layout in its idle state. A banner at the top prompts the user to add their Groq API key via the Settings panel before recording can begin.

![Initial state of the application showing the 3-column layout with the API key prompt banner](screenshots/01_initial_state.png)

### Settings Panel

The settings panel slides in from the right and exposes every configurable parameter: the Groq API key, all three system prompts (suggestion generation, chat, click-expand), the context window sizes for suggestions and chat, and the auto-refresh interval.

![Settings panel showing editable prompts, API key field, context window sizes, and refresh interval](screenshots/02_settings_modal.png)

### Active Session

During an active recording session, the transcript populates in real time on the left, suggestion cards appear in batches of three in the center column, and the chat panel on the right shows streaming responses when a suggestion is clicked or a question is typed.

![Active session with transcript, suggestion cards, and chat responses](screenshots/03_active_Session.png)

---

## Architecture

![architecture](screenshots/architecture.png)

All state lives in React hooks. There is no backend, no database, and no server-side logic. The API key is stored in `localStorage` and never leaves the browser except in the `Authorization` header to Groq.

---

## Getting Started

### Prerequisites

- Node.js 18 or later
- A Groq API key (obtain one at [console.groq.com/keys](https://console.groq.com/keys) -- the free tier is sufficient)

### Install and Run

```bash
git clone <repository-url>
cd twinmind-live-suggestions

npm install
npm run dev
```

The development server starts at `http://localhost:5173`.

### First-Time Setup

1. Open the app in a Chromium-based browser (Chrome, Edge, Brave). Firefox also works but Chromium provides the best MediaRecorder codec support.
2. Click **Settings** in the top bar.
3. Paste your Groq API key into the API Key field.
4. Click **Save and Apply**.
5. Click the microphone button in the Transcript column and grant microphone permission when the browser prompts.

Recording begins immediately. The first transcript chunk will appear after approximately 30 seconds of speech.

---

## How It Works

### Audio Capture and Transcription

The `useAudioRecorder` hook manages the full audio lifecycle:

1. **Microphone access** -- Uses `navigator.mediaDevices.getUserMedia({ audio: true })` to obtain a media stream.
2. **MediaRecorder** -- Creates a `MediaRecorder` instance with the best available codec (`audio/webm;codecs=opus` preferred, falling back to `audio/webm`, `audio/ogg;codecs=opus`, or `audio/mp4`).
3. **Harvest cycle** -- Every 30 seconds, the recorder is stopped, the accumulated audio chunks are combined into a single `Blob`, and a new recorder is immediately started on the same stream so no audio is lost during the gap.
4. **Transcription** -- The audio blob is wrapped in a `File` object with the correct extension and sent to Groq's `/audio/transcriptions` endpoint using Whisper Large V3. The response is plain text.
5. **Transcript state** -- Each transcribed chunk is timestamped and appended to an array. The transcript panel auto-scrolls to the latest entry.
6. **Manual harvest** -- The reload button triggers an immediate harvest-and-transcribe cycle without waiting for the 30-second interval.

Small audio blobs (under 1KB, typically silence) are discarded to avoid sending empty requests to the API.

### Live Suggestion Generation

The `useSuggestions` hook manages suggestion generation:

1. **Context window** -- Before generating suggestions, the hook assembles two context segments:
   - **Older context**: The trailing N words of the full transcript (excluding the most recent chunk), where N is configurable (default 800 words). This gives the LLM awareness of the broader conversation.
   - **Recent chunk**: The latest 30-second transcription. This is weighted more heavily in the prompt so suggestions are anchored to what was just said.
2. **Auto-refresh** -- When recording is active, suggestions regenerate automatically on the same interval as the transcript (default 30 seconds), staggered by 5 seconds so the transcript has time to land first.
3. **Manual refresh** -- The reload button first triggers a transcript harvest, then immediately regenerates suggestions.
4. **Batch display** -- Each generation produces exactly 3 suggestion cards. New batches prepend to the top of the list; older batches remain visible below with timestamp separators.
5. **Countdown timer** -- A visible countdown shows the user how many seconds until the next auto-refresh.

### Chat and Click-to-Expand

The `useChat` hook handles two interaction modes:

1. **Click-to-expand** -- When a user clicks a suggestion card, the suggestion's type and preview text are sent to the chat as a user message (prefixed with "Tell me more:"). The AI responds with a detailed, actionable expansion using the click-expand prompt, which includes the full transcript for context.
2. **Direct questions** -- Users can type any question in the chat input. The AI responds using the chat system prompt with the full transcript injected as context.
3. **Streaming** -- All chat responses are streamed token-by-token using Groq's SSE streaming endpoint. The response renders incrementally in the chat panel as tokens arrive, giving fast time-to-first-token feedback.
4. **Session continuity** -- The full chat history is maintained in state and sent with each request, enabling follow-up questions that reference earlier answers.

### Session Export

A single "Export" button in the top bar downloads the complete session as a JSON file containing:

- **Transcript**: Every chunk with its timestamp.
- **Suggestion batches**: Every batch of 3 suggestions with their types, previews, full detail text, and batch timestamps.
- **Chat history**: Every message (user and assistant) with role, content, and timestamp.

The file is named with an ISO timestamp for easy identification (e.g., `session-2026-04-20T14-32-05-123Z.json`).

### Settings and Configurability

The settings panel exposes the following parameters, all of which take effect immediately on save:

| Setting                   | Default                    | Purpose                                                                                                                            |
| ------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Groq API Key              | (empty)                    | Authentication for all API calls. Stored in `localStorage`.                                                                        |
| Suggestion Prompt         | See `src/utils/prompts.js` | The full prompt template used to generate the 3 suggestion cards. Includes placeholders for `{FULL_CONTEXT}` and `{RECENT_CHUNK}`. |
| Chat System Prompt        | See `src/utils/prompts.js` | The system message for chat responses. Includes a `{TRANSCRIPT}` placeholder.                                                      |
| Click-Expand Prompt       | See `src/utils/prompts.js` | The prompt template used when a suggestion card is clicked. Includes `{TYPE}`, `{PREVIEW}`, and `{TRANSCRIPT}` placeholders.       |
| Suggestion Context Window | 800 words                  | How many words of older transcript to include when generating suggestions.                                                         |
| Chat Context Window       | 1500 words                 | How many words of transcript to inject into the chat system prompt.                                                                |
| Refresh Interval          | 30 seconds                 | How often the transcript harvests and suggestions regenerate.                                                                      |

---

## Prompt Engineering Strategy

The prompt design is the core of this project. The goal is to produce suggestions that are useful, varied, and anchored to what was actually said -- not generic advice.

### Suggestion Prompt Design

The suggestion prompt uses a **dual-context architecture**:

- **Older context** (up to 800 words of prior transcript) gives the model awareness of the meeting's trajectory, recurring themes, and established facts.
- **Recent chunk** (the last 30 seconds) is explicitly marked and weighted more heavily. The prompt instructs the model to prioritize recency so suggestions respond to what just happened.

The prompt enforces **type diversity** by requiring that the 3 suggestions use different types from the available set: `ANSWER`, `FACT_CHECK`, `QUESTION`, `TALKING_POINT`, `CLARIFY`, and `NEXT_STEP`. Contextual rules further guide type selection:

- If someone just asked a question, at least one suggestion must be an `ANSWER`.
- If a claim or statistic was stated, one suggestion should be a `FACT_CHECK`.
- If the topic shifted, a `CLARIFY` or `TALKING_POINT` is prioritized.

The output format is strict JSON (enforced via `response_format: { type: "json_object" }`), and the prompt explicitly forbids markdown or preamble to avoid parsing failures.

### Chat and Expansion Prompts

The **chat system prompt** is deliberately concise: it tells the model to be sharp, direct, and use bullet points. The full transcript is injected so follow-up questions can reference anything said during the meeting.

The **click-expand prompt** is structured to produce a specific format: a direct answer (2-3 sentences), supporting detail (bullet points), and a concrete next step. This ensures expansions are actionable rather than just paraphrasing the suggestion preview. The response is capped at 200 words to keep it scannable during a live meeting.

### Model Choice Rationale

All inference uses **GPT-OSS 120B** on Groq. This model was chosen for its strong instruction-following on structured JSON output, good factual grounding, and very low latency on Groq's inference infrastructure. Whisper Large V3 is used for transcription as it provides the best accuracy-to-latency ratio for real-time use.

### Latency Considerations

- Suggestions use a temperature of 0.7 for creative variety but cap `max_tokens` at 1024 to keep generation fast.
- Click-expand uses a lower temperature (0.5) for more factual, grounded responses.
- Chat uses streaming so the first token appears almost immediately, making the interface feel responsive even for longer answers.
- The 5-second stagger between transcript harvest and suggestion generation ensures the model always has the latest context.

---

## Tech Stack

| Layer         | Technology            | Rationale                                                                                                                       |
| ------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| UI Framework  | React 19              | Component-based architecture with hooks for clean state management.                                                             |
| Bundler       | Vite 6                | Fast HMR during development, minimal configuration, native ESM support.                                                         |
| Transcription | Groq Whisper Large V3 | Best accuracy for real-time meeting audio at low latency.                                                                       |
| LLM           | Groq GPT-OSS 120B     | Strong instruction-following for structured JSON output, fast inference.                                                        |
| Audio Capture | Web MediaRecorder API | Native browser API, no dependencies needed.                                                                                     |
| Styling       | Vanilla CSS           | Custom dark theme with design tokens, glassmorphism surfaces, and color-coded suggestion badges. No utility framework overhead. |
| Deployment    | Vercel / Netlify      | Static site hosting with zero server-side requirements.                                                                         |

---

## Project Structure

```
twinmind-live-suggestions/
|-- index.html                       Entry point
|-- package.json                     Dependencies and scripts
|-- vite.config.js                   Vite configuration
|-- screenshots/                     Screenshots for documentation
|   |-- 01_initial_state.png
|   |-- 02_settings_modal.png
|   +-- 03_active_session.png
+-- src/
    |-- main.jsx                     React DOM mount point
    |-- App.jsx                      Root component: state, layout, event wiring
    |-- components/
    |   |-- TranscriptPanel.jsx      Left column: mic button, transcript feed
    |   |-- SuggestionsPanel.jsx     Center column: reload, batches, cards
    |   |-- SuggestionCard.jsx       Individual suggestion card with type badge
    |   |-- ChatPanel.jsx            Right column: message list, input, streaming
    |   +-- SettingsModal.jsx        Slide-in settings panel
    |-- hooks/
    |   |-- useAudioRecorder.js      MediaRecorder lifecycle, harvest cycle
    |   |-- useSuggestions.js        Auto-refresh, context windowing, batch state
    |   +-- useChat.js               Chat messages, streaming, click-expand
    |-- services/
    |   +-- groq.js                  Groq API client: transcription, suggestions, chat streaming
    |-- utils/
    |   |-- prompts.js               Default prompt templates
    |   +-- export.js                Session export to JSON
    +-- styles/
        +-- globals.css              Design tokens, reset, full application styles
```

---

## Design and Tradeoff Decisions

### Client-Side Only

The entire application runs in the browser with no backend. This was a deliberate choice:

- **Simplicity** -- No server to deploy, no CORS configuration, no session management.
- **Privacy** -- Audio never touches a third-party server other than Groq's transcription endpoint. The API key stays in `localStorage`.
- **Tradeoff** -- The API key is visible in network requests from the browser. In a production system, a thin backend proxy would wrap the Groq calls to keep the key server-side.

### Harvest-and-Restart Pattern

Rather than using `MediaRecorder.requestData()` with timeslice (which produces inconsistent chunk sizes across browsers), the recorder is fully stopped and restarted every 30 seconds. This guarantees each audio blob has a proper container header and plays well with Whisper's input requirements. The brief gap (~300ms) during restart is negligible for meeting transcription.

### Suggestion Context Windowing

Sending the full transcript to the suggestion prompt would exceed token limits for long meetings and dilute recency. Instead, the context is split into "older" (trailing 800 words) and "recent" (last 30 seconds) segments. The prompt explicitly instructs the model to weight the recent chunk more heavily. This keeps suggestions anchored to the current moment while still having enough background to understand running themes.

### Streaming for Chat Only

Suggestions use a standard (non-streaming) request because the entire JSON array needs to be parsed atomically. Chat uses SSE streaming because showing tokens as they arrive makes the interface feel responsive during a live conversation.

### No Persistence

The app does not persist sessions across page reloads. This keeps the implementation focused and avoids introducing storage dependencies. The export button ensures no data is lost if the user needs to preserve a session.

---

## Future Scope

### Speaker Diarization

Integrate a speaker identification model so the transcript can distinguish between multiple participants. This would allow suggestions to be targeted at specific speakers (e.g., "You could respond to Sarah's question about...") and make the copilot more useful in multi-person meetings.

### Keyboard Shortcuts

Add keyboard shortcuts for common actions: toggle recording, reload suggestions, focus the chat input, and export the session. This would let power users operate the copilot without reaching for the mouse during a meeting.

### Suggestion Pinning and Dismissal

Allow users to pin useful suggestions to keep them visible, or dismiss irrelevant ones. Pinned suggestions could influence future batches (e.g., "The user found this angle useful, generate more like it").

### Summary Generation

Add a "Summarize" button that generates a structured meeting summary (key decisions, action items, open questions) from the full transcript at the end of a session. This is a natural extension of the existing LLM integration.

### Multilingual Support

Whisper Large V3 already supports 90+ languages. Exposing a language selector in settings would allow the app to transcribe and generate suggestions in the meeting's actual language rather than defaulting to English.

### Configurable Suggestion Count

Allow users to choose how many suggestions per batch (e.g., 1, 3, or 5) depending on their preference. Some users may want fewer, higher-quality suggestions; others may want more coverage.

### Offline Transcript Review

Add a mode where users can upload a previously exported session JSON and review the transcript, suggestions, and chat history without needing to be in an active recording. This would be useful for post-meeting review and sharing.

---

## License

This project is open source. See the repository for license details.
