# 🎓 StudyBot AI — Advanced Multi-Engine Study Assistant

<p align="center">
  <img src="https://img.shields.io/badge/Release-v1.0.0-blueviolet?style=for-the-badge" alt="Release Version">
  <img src="https://img.shields.io/badge/Aesthetics-Glassmorphism%20%7C%20Dark%20Mode-cyan?style=for-the-badge" alt="Rich Aesthetics">
  <img src="https://img.shields.io/badge/Engines-Gemini%20%7C%20Groq-gold?style=for-the-badge" alt="Engines">
</p>

StudyBot AI is a premium, client-side web application designed to act as a **NotebookLM-level study environment**. Students can upload textbooks, lecture notes, or research papers in PDF format and instantly generate interactive study materials, practice exams, flashcards, audio podcasts, and multi-themed study guides.

---

## 🎙️ Premium NotebookLM Features

### 1. Audio Overview (Podcast Generator)
* **Dual-Host Discussions**: Dave (the curious listener) and Sarah (the expert engineer) discuss your document in a natural, banter-rich dialogue.
* **Web Speech Synthesis**: Uses the native browser SpeechSynthesis API, choosing distinct male and female voices dynamically.
* **Interactive Scroll & Highlights**: Transcript bubbles scroll and light up as host turns speak. You can click any speech bubble to immediately skip or jump the audio to that turn!
* **Aesthetic Media Controls**: Features album art, a spinning record disc, duration slider counters, volume adjustments, and a pulsing CSS equalizer visualizer.

### 2. Study Guides Creator
* **Dynamic compilation**: Instant compile of **Study Guides**, **FAQ Sheets**, **Conceptual Timelines**, and **Technical Briefings** from the PDF contents.
* **Reader Customization**: Toggle between sepia (warm eye-friendly reading), clean light mode, or default dark theme.
* **Asset Utilities**: Single-click copy to clipboard, or download as standard Markdown (`.md`) files to take notes offline.

### 3. Practice Quiz & Flashcards
* **Practice Exams**: Standard-compliant MCQ engine producing 10 questions of easy, medium, or hard difficulty with immediate grading, explanations, and grade milestones.
* **Revision Flashcards**: Extract key formulas, equations, or laws. Features card flipping animations, deck counters, and mastery checkpoints saved in LocalStorage.

---

## 🛠️ Architecture & Tech Stack

- **Core Frontend**: HTML5 (semantic layout), Vanilla CSS (glassmorphic styling, custom scrollbars, transitions), ES6 Javascript modules.
- **REST integrations**:
  - **Gemini API** (`gemini-1.5-flash` model for live extraction, document Q&A, and dialogues).
  - **Groq API** (`llama-3.1-8b-instant` for blazing-fast alternative question processing).
- **Dual Mode Database Layer**:
  - **Sandbox Mode**: Operates entirely offline using pre-seeded local engineering files (Thermodynamics, Circuits, Python) and simulated responses.
  - **Live Mode**: Dynamically initializes and hooks into **Firebase Auth** (anonymous credentials), **Cloud Firestore** (real-time chat history and quiz scores), and **Firebase Storage** (PDF uploads).
- **Auto API Rate Limit (429) Retrying**: Transparent API fetch wrappers that catch 429 status codes, parse `"try again in Xs"` messages or `Retry-After` headers, and retry requests automatically with exponential backoff.

---

## 🚀 Running Locally

### Prerequisites
* **Python 3**: To launch the lightweight dev web server.
* **API Keys (Optional)**: A Groq or Gemini API key to run in Live mode (configured directly in the UI settings menu).

### Installation & Launch
1. Clone the repository:
   ```bash
   git clone https://github.com/Ramcharan0567/AI-Powered-Study-Assistant.git
   cd AI-Powered-Study-Assistant
   ```
2. Launch the dev server:
   ```bash
   npm run dev
   ```
3. Open your browser and navigate to:
   ```url
   http://localhost:3000
   ```

---

## ⚙️ Configuration (Live Database mode)
To activate Live mode:
1. Click the **Settings Gear Icon ⚙️** in the top right header.
2. Select **Live Database Mode**.
3. Input your Firebase Configuration JSON:
   ```json
   {
     "apiKey": "...",
     "authDomain": "...",
     "projectId": "...",
     "storageBucket": "...",
     "messagingSenderId": "...",
     "appId": "..."
   }
   ```
4. Enter your Gemini or Groq API credentials. Your workspace settings will persist securely in your browser's local store.
