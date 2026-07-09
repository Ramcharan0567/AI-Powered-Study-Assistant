import { PdfService } from "./services/pdf.js";
import { geminiService } from "./services/gemini.js";
import { firebaseService } from "./services/firebase.js";

async function fetchWithRetry(url, options, maxRetries = 3, initialDelay = 1000) {
  let retries = 0;
  while (true) {
    try {
      const resp = await fetch(url, options);
      if (resp.status === 429) {
        if (retries >= maxRetries) {
          return resp;
        }
        
        let delay = initialDelay * Math.pow(2, retries);
        const retryAfter = resp.headers.get("Retry-After");
        if (retryAfter) {
          const parsed = parseFloat(retryAfter);
          if (!isNaN(parsed)) {
            delay = parsed * 1000;
          }
        } else {
          try {
            const clone = resp.clone();
            const errJson = await clone.json();
            const errMsg = errJson?.error?.message || "";
            const match = errMsg.match(/try again in ([\d\.]+)s/i);
            if (match) {
              delay = (parseFloat(match[1]) + 0.5) * 1000;
            }
          } catch (e) {
            // ignore
          }
        }
        
        console.warn(`Rate limit reached (429). Retrying in ${delay}ms...`);
        if (typeof toast === "function") {
          toast(`Rate limit reached. Retrying automatically in ${Math.round(delay/100)/10}s...`, "warning");
        }
        await new Promise(resolve => setTimeout(resolve, delay));
        retries++;
        continue;
      }
      return resp;
    } catch (err) {
      if (retries >= maxRetries) {
        throw err;
      }
      const delay = initialDelay * Math.pow(2, retries);
      console.warn(`Fetch error: ${err.message}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      retries++;
    }
  }
}

// =============================================
//  StudyBot AI — app.js
//  Multi-engine Study Assistant
// =============================================

// ---- State ----
const state = {
  doc: null,            // { id, name, pageCount, pagesText, sizeBytes, isMock }
  activeTab: "chat",    // "chat" | "quiz" | "flashcards" | "history" | "library"
  messages: [],         // chat messages for chatbot view [{ role, text, citations }]
  qaItems: [],          // sidebar generated Q&A items

  // Quiz Mode
  quizQuestions: [],    // 10 MCQs
  quizCurrentIdx: 0,
  quizScore: 0,

  // Flashcards Mode
  flashcards: [],       // list of card terms
  cardCurrentIdx: 0,

  // Podcast Mode
  podcastScript: [],    // [{ host: "Dave" | "Sarah", text: "..." }]
  podcastCurrentIdx: -1,// active spoken turn index
  podcastPlaying: false,
  podcastProgress: 0,   // elapsed duration percentage or current index
  podcastDuration: 0,   // total mock duration in seconds or word count
  podcastDaveVoiceName: "",
  podcastSarahVoiceName: "",

  // Guides Mode
  guideType: "study-guide", // "study-guide" | "faq" | "timeline" | "briefing"
  generatedGuides: {},      // { "study-guide": "markdown text", ... }
  guideTheme: "dark",       // "dark" | "sepia" | "light"

  // Filters
  libraryCategory: "all",
  librarySearch: "",
  historySearch: "",
};

// ---- DOM Refs ----
const appNav             = document.getElementById("app-nav");
const uploadScreen       = document.getElementById("upload-screen");
const chatScreen         = document.getElementById("chat-screen");
const dropZone           = document.getElementById("drop-zone");
const pdfInput           = document.getElementById("pdf-upload");
const uploadProgressWrap = document.getElementById("upload-progress-wrap");
const progressFill       = document.getElementById("progress-fill");
const uploadPctLabel     = document.getElementById("upload-pct-label");
const uploadFileName     = document.getElementById("upload-file-name");
const uploadStatusMsg    = document.getElementById("upload-status-msg");
const sidebarDocName     = document.getElementById("sidebar-doc-name");
const sidebarDocMeta     = document.getElementById("sidebar-doc-meta");
const chatDocName        = document.getElementById("chat-doc-name");
const chatHeaderSub      = document.getElementById("chat-header-sub");
const statusText         = document.getElementById("status-text");
const qaLoading          = document.getElementById("qa-loading");
const qaList             = document.getElementById("qa-list");
const qaCountBadge       = document.getElementById("qa-count-badge");
const chatMessages       = document.getElementById("chat-messages");
const chatInput          = document.getElementById("chat-input");
const sendBtn            = document.getElementById("send-btn");
const sidebar            = document.getElementById("sidebar");
const sidebarToggleBtn   = document.getElementById("sidebar-toggle-btn");
const uploadNewBtn       = document.getElementById("upload-new-btn");
const clearChatBtn       = document.getElementById("clear-chat-btn");
const settingsBtn        = document.getElementById("settings-btn");
const toastsContainer    = document.getElementById("toasts");

// Navigation Tabs
const navTabs = document.querySelectorAll(".nav-tab");

// View panels
const viewPanels = document.querySelectorAll(".view-panel");

// Podcast View elements
const podcastIntroScreen   = document.getElementById("podcast-intro-screen");
const podcastLoadingScreen = document.getElementById("podcast-loading-screen");
const podcastActiveScreen  = document.getElementById("podcast-active-screen");
const startPodcastBtn      = document.getElementById("start-podcast-btn");
const podcastDocTitle      = document.getElementById("podcast-doc-title");
const podcastPlayBtn       = document.getElementById("podcast-play-btn");
const podcastRewindBtn     = document.getElementById("podcast-rewind-btn");
const podcastForwardBtn    = document.getElementById("podcast-forward-btn");
const podcastStopBtn       = document.getElementById("podcast-stop-btn");
const podcastTimeCur       = document.getElementById("podcast-time-cur");
const podcastTimeTotal     = document.getElementById("podcast-time-total");
const podcastProgressSlider = document.getElementById("podcast-progress-slider");
const voiceDaveSelect      = document.getElementById("voice-dave-select");
const voiceSarahSelect     = document.getElementById("voice-sarah-select");
const podcastTranscriptList = document.getElementById("podcast-transcript-list");
const playerRecordDisc     = document.getElementById("player-record-disc");
const playerWaveAnim       = document.getElementById("player-wave-anim");

// Guides View elements
const guideIntroScreen     = document.getElementById("guide-intro-screen");
const guideLoadingScreen   = document.getElementById("guide-loading-screen");
const guideActiveScreen    = document.getElementById("guide-active-screen");
const generateGuideBtn     = document.getElementById("generate-guide-btn");
const guideTypesRow        = document.getElementById("guide-types-row");
const guideDocumentContent = document.getElementById("guide-document-content");
const guideCopyBtn         = document.getElementById("guide-copy-btn");
const guideDownloadBtn     = document.getElementById("guide-download-btn");
const guideIntroTitle      = document.getElementById("guide-intro-title");
const guideIntroDesc       = document.getElementById("guide-intro-desc");
const guideLoadingMsg      = document.getElementById("guide-loading-msg");
const themeBtns            = document.querySelectorAll(".theme-btn");

// Global Difficulty Select
const globalDifficulty = document.getElementById("global-difficulty");

// Settings Modal elements
const settingsModal       = document.getElementById("settings-modal");
const closeSettingsBtn    = document.getElementById("close-settings-btn");
const cancelSettingsBtn   = document.getElementById("cancel-settings-btn");
const saveSettingsBtn     = document.getElementById("save-settings-btn");
const aiProviderSelect    = document.getElementById("ai-provider-select");
const appModeSandboxBtn   = document.getElementById("mode-sandbox-btn");
const appModeLiveBtn      = document.getElementById("mode-live-btn");
const groqKeyInput        = document.getElementById("groq-key-input");
const geminiKeyInput      = document.getElementById("gemini-key-input");
const firebaseConfigInput = document.getElementById("firebase-config-input");
const roleSelect          = document.getElementById("role-select");
const groqKeyGroup        = document.getElementById("groq-key-group");
const geminiKeyGroup      = document.getElementById("gemini-key-group");
const firebaseConfigGroup = document.getElementById("firebase-config-group");

// Quiz Mode elements
const quizIntroScreen        = document.getElementById("quiz-intro-screen");
const quizLoadingScreen      = document.getElementById("quiz-loading-screen");
const quizActiveScreen       = document.getElementById("quiz-active-screen");
const quizResultsScreen      = document.getElementById("quiz-results-screen");
const startQuizBtn           = document.getElementById("start-quiz-btn");
const quizCurrentNum         = document.getElementById("quiz-current-num");
const quizScoreVal           = document.getElementById("quiz-score-val");
const quizProgressBar        = document.getElementById("quiz-progress-bar");
const quizQuestionDisplay    = document.getElementById("quiz-question-display");
const quizOptionsList        = document.getElementById("quiz-options-list");
const quizExplanationBox     = document.getElementById("quiz-explanation-box");
const quizExplanationText    = document.getElementById("quiz-explanation-text");
const quizNextQuestionBtn    = document.getElementById("quiz-next-question-btn");
const quizRetakeBtn          = document.getElementById("quiz-retake-btn");
const resultsIcon            = document.getElementById("results-icon");
const resultsTitle           = document.getElementById("results-title");
const resultsScoreTxt        = document.getElementById("results-score-txt");
const resultsGradeTxt        = document.getElementById("results-grade-txt");

// Flashcards Mode elements
const cardsIntroScreen      = document.getElementById("cards-intro-screen");
const cardsLoadingScreen    = document.getElementById("cards-loading-screen");
const cardsViewerScreen     = document.getElementById("cards-viewer-screen");
const startCardsBtn         = document.getElementById("start-cards-btn");
const regenerateCardsBtn    = document.getElementById("regenerate-cards-btn");
const flashcardElement      = document.getElementById("flashcard-element");
const cardCategoryFront     = document.getElementById("card-category-front");
const cardCategoryBack      = document.getElementById("card-category-back");
const cardFrontText         = document.getElementById("card-front-text");
const cardBackText          = document.getElementById("card-back-text");
const cardPrevBtn           = document.getElementById("card-prev-btn");
const cardFlipBtn           = document.getElementById("card-flip-btn");
const cardNextBtn           = document.getElementById("card-next-btn");
const deckCounterLabel      = document.getElementById("deck-counter-label");
const cardMasteredCheckbox  = document.getElementById("card-mastered-checkbox");
const cardMasteredBadge     = document.getElementById("card-mastered-badge");
const masterySummaryText    = document.getElementById("mastery-summary-text");

// Study History elements
const wipeHistoryBtn        = document.getElementById("wipe-history-btn");
const historySearchInput    = document.getElementById("history-search-input");
const historyListContainer  = document.getElementById("history-list-container");

// Shared Library elements
const publishCurrentNotesBtn = document.getElementById("publish-current-notes-btn");
const librarySearchInput     = document.getElementById("library-search-input");
const libraryCategoriesRow   = document.getElementById("library-categories-row");
const libraryGridContainer   = document.getElementById("library-grid-container");
const browseLibraryLandingBtn = document.getElementById("browse-library-landing-btn");

// Publish Modal elements
const publishModal       = document.getElementById("publish-modal");
const closePublishBtn    = document.getElementById("close-publish-btn");
const cancelPublishBtn   = document.getElementById("cancel-publish-btn");
const savePublishBtn     = document.getElementById("save-publish-btn");
const publishTitle       = document.getElementById("publish-title");
const publishCategory    = document.getElementById("publish-category");
const publishDescription = document.getElementById("publish-description");

// =============================================
//  API KEYS & APP SETTINGS INITIALIZATION
// =============================================

function getProvider() {
  return localStorage.getItem("ai_provider") || "groq";
}

function getApiKey(provider = null) {
  const p = provider || getProvider();
  if (p === "gemini") {
    return localStorage.getItem("gemini_api_key") || "";
  }
  return localStorage.getItem("groq_api_key") || "";
}

function getAppMode() {
  return localStorage.getItem("app_mode") || "sandbox";
}

function getDifficulty() {
  return localStorage.getItem("global_difficulty") || "medium";
}

function getRole() {
  return localStorage.getItem("user_role") || "student";
}

// Set up UI values in modal and service
async function syncSettings() {
  const mode = getAppMode();
  const provider = getProvider();
  const groqKey = localStorage.getItem("groq_api_key") || "";
  const geminiKey = localStorage.getItem("gemini_api_key") || "";
  const role = getRole();
  
  let firebaseConfig = null;
  try {
    const rawConfig = localStorage.getItem("firebase_config");
    if (rawConfig) firebaseConfig = JSON.parse(rawConfig);
  } catch (e) {
    console.error("Firebase config parse error:", e);
  }

  // Sync to services
  geminiService.setApiKey(geminiKey);
  try {
    await firebaseService.setConfig(mode, firebaseConfig);
    firebaseService.setRole(role);
  } catch (e) {
    console.error("Firebase initialization failed:", e);
    toast("Live Database Mode failed. Falling back to Sandbox Mode.", "warning");
    localStorage.setItem("app_mode", "sandbox");
    await firebaseService.setConfig("sandbox", null);
  }

  // Update Settings Modal toggles & states
  appModeSandboxBtn.classList.toggle("active", mode === "sandbox");
  appModeLiveBtn.classList.toggle("active", mode === "live");
  aiProviderSelect.value = provider;
  groqKeyInput.value = groqKey;
  geminiKeyInput.value = geminiKey;
  firebaseConfigInput.value = localStorage.getItem("firebase_config") || "";
  roleSelect.value = role;

  groqKeyGroup.style.display = provider === "groq" ? "flex" : "none";
  geminiKeyGroup.style.display = provider === "gemini" ? "flex" : "none";
  firebaseConfigGroup.style.display = mode === "live" ? "flex" : "none";

  globalDifficulty.value = getDifficulty();
}

// =============================================
//  HELPERS
// =============================================

function toast(message, type = "info") {
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = message;
  toastsContainer.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateX(30px)";
    el.style.transition = "0.3s";
    setTimeout(() => el.remove(), 350);
  }, 3800);
}
window.toast = toast;

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const k = 1024, sizes = ["B", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatTime(d = new Date()) {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function buildContext(pagesText, maxChars = 12000) {
  let ctx = "";
  for (const p of pagesText) {
    const chunk = `[Page ${p.pageNum}]\n${p.text}\n\n`;
    if ((ctx + chunk).length > maxChars) break;
    ctx += chunk;
  }
  return ctx.trim();
}

// =============================================
//  UNIFIED REST AI CLIENTS (GROQ & GEMINI)
// =============================================

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.1-8b-instant";

async function callGroqREST(systemPrompt, userMessage, apiKey, maxTokens = 800) {
  const resp = await fetchWithRetry(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: userMessage  }
      ],
      temperature: 0.3,
      max_tokens: maxTokens,
    })
  });

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err?.error?.message || `HTTP ${resp.status}`);
  }

  const data = await resp.json();
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

// Unified call askAI checks which provider is active
async function askAI(question, pagesText, history, difficulty) {
  const provider = getProvider();
  const apiKey = getApiKey(provider);
  const appMode = getAppMode();

  if (appMode === "sandbox" && !apiKey) {
    // Sandbox mode simulation
    return geminiService.askQuestion(question, { id: state.doc.id, name: state.doc.name, pagesText }, difficulty);
  }

  if (!apiKey) throw new Error("NO_KEY");

  let explanationPrompt = "";
  if (difficulty === "easy") {
    explanationPrompt = "Explain in easy, accessible language. Use everyday analogies and avoid dense mathematical terms. Match the context of a junior student.";
  } else if (difficulty === "medium") {
    explanationPrompt = "Provide college-undergraduate level explanations. Be mathematically precise and use appropriate engineering terminology.";
  } else if (difficulty === "hard") {
    explanationPrompt = "Provide rigorous doctoral/PhD-level analysis. Go deep into derivations, structural variables, tradeoffs, and edge cases.";
  }

  if (provider === "gemini") {
    // Let geminiService handle the REST call
    return geminiService.askQuestion(question, { id: state.doc.id, name: state.doc.name, pagesText }, difficulty);
  } else {
    // Call Groq
    const context = buildContext(pagesText, 6000);
    const systemPrompt = `You are a helpful engineering study assistant. The student has uploaded a document.
Answer questions ONLY based on the document content provided. Be clear, educational, and concise. Never dump raw text — explain with intelligence.
Provide your response matching this difficulty guideline: ${explanationPrompt}

At the very end of your answer, add a new line strictly formatted as: PAGES: followed by comma-separated page numbers you referenced (e.g. PAGES: 1,3). If no specific page, write PAGES: none.

DOCUMENT CONTENT:
${context}`;

    const historyLines = history.slice(-6).map(m =>
      `${m.role === "user" ? "Student" : "Assistant"}: ${m.text}`
    ).join("\n");

    const userMsg = historyLines
      ? `Previous conversation:\n${historyLines}\n\nStudent's question: ${question}`
      : question;

    const raw = await callGroqREST(systemPrompt, userMsg, apiKey, 700);

    const pagesMatch = raw.match(/\nPAGES:\s*([\d,\s]+|none)\s*$/im);
    let citations = [];
    if (pagesMatch && pagesMatch[1] !== "none") {
      citations = pagesMatch[1].split(",").map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    }
    const answer = raw.replace(/\n?PAGES:\s*([\d,\s]+|none)\s*$/im, "").trim();

    return { answer, citations };
  }
}

// Generate Auto-Q&As (8 questions)
async function generateAutoQA(pagesText) {
  const provider = getProvider();
  const apiKey = getApiKey(provider);
  const appMode = getAppMode();

  if (appMode === "sandbox" && !apiKey) {
    // Generate simulated questions based on keywords
    await new Promise(r => setTimeout(r, 700));
    return [
      { question: "Can you summarize the main objectives of this document?", answer: "This textbook chapter outlines the core properties, variables, and models associated with the topic, providing mathematical formulas and design constraints." },
      { question: "What are the key terms introduced in Section 1?", answer: "The introductory section defines parameters, coordinates, boundaries, and variables, ensuring a robust framework for system analysis." }
    ];
  }

  if (!apiKey) throw new Error("NO_KEY");

  const context = buildContext(pagesText, 5000);
  const systemPrompt = `You are an educational assistant. Return ONLY a valid JSON array, no markdown fences, no formatting wraps, no comments.`;
  const userMsg = `Analyze this document content and generate 8 study questions with concise answers.
Return a JSON array of 8 objects. Format: [{"question": "string", "answer": "string"}].
DOCUMENT CONTENT:
${context}`;

  let raw = "";
  if (provider === "gemini") {
    const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt + "\n" + userMsg }] }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    if (!response.ok) throw new Error(`Gemini status ${response.status}`);
    const data = await response.json();
    raw = data.candidates[0].content.parts[0].text;
  } else {
    raw = await callGroqREST(systemPrompt, userMsg, apiKey, 1500);
  }

  const clean = raw.replace(/```json|```/g, "").trim();
  const match = clean.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Invalid response format");
  const result = JSON.parse(match[0]);
  return Array.isArray(result) ? result.slice(0, 8) : [];
}

// Generate Quiz (10 MCQs)
async function generateQuizAI(documentMeta, difficulty) {
  const provider = getProvider();
  const apiKey = getApiKey(provider);
  const appMode = getAppMode();

  if (appMode === "sandbox" && !apiKey) {
    return geminiService.generateQuiz(documentMeta, difficulty);
  }

  if (!apiKey) throw new Error("NO_KEY");

  if (provider === "gemini") {
    return geminiService.generateQuiz(documentMeta, difficulty);
  } else {
    // Generate MCQ using Groq
    const context = buildContext(documentMeta.pagesText, 5000);
    const systemPrompt = `You are an exam generator. Return ONLY a valid JSON array. Do not include markdown \`\`\`json wraps.`;
    const userMsg = `Based on this document, create exactly 10 multiple-choice questions (MCQs) for revision.
Return a JSON array of 10 objects: [{"question": "string", "options": ["A", "B", "C", "D"], "answerIndex": number, "explanation": "string"}].
Difficulty level: ${difficulty.toUpperCase()}.

DOCUMENT:
${context}`;

    const raw = await callGroqREST(systemPrompt, userMsg, apiKey, 1600);
    const clean = raw.replace(/```json|```/g, "").trim();
    const match = clean.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Quiz parsing failed");
    return JSON.parse(match[0]).slice(0, 10);
  }
}

// Generate Flashcards
async function generateFlashcardsAI(documentMeta) {
  const provider = getProvider();
  const apiKey = getApiKey(provider);
  const appMode = getAppMode();

  if (appMode === "sandbox" && !apiKey) {
    return geminiService.generateFlashcards(documentMeta);
  }

  if (!apiKey) throw new Error("NO_KEY");

  if (provider === "gemini") {
    return geminiService.generateFlashcards(documentMeta);
  } else {
    // Generate using Groq
    const context = buildContext(documentMeta.pagesText, 5000);
    const systemPrompt = `You are a revision helper. Return ONLY a valid JSON array. Do not include markdown wraps.`;
    const userMsg = `Extract between 6 to 10 key terms, formulas, or equations from this document.
Return a JSON array: [{"category": "string", "front": "term/symbol", "back": "definition/description"}].

DOCUMENT:
${context}`;

    const raw = await callGroqREST(systemPrompt, userMsg, apiKey, 1500);
    const clean = raw.replace(/```json|```/g, "").trim();
    const match = clean.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("Flashcards parsing failed");
    return JSON.parse(match[0]);
  }
}

// =============================================
//  VIEW STATE ROUTING (updateUIForState)
// =============================================

function switchTab(tabName) {
  state.activeTab = tabName;

  // Highlight button
  navTabs.forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
  });

  updateUIForState();
}

function updateUIForState() {
  const hasDoc = state.doc !== null;
  const isLib = state.activeTab === "library";

  if (isLib) {
    // Community library is full-screen, hide sidebar and upload landing
    uploadScreen.style.display = "none";
    chatScreen.style.display = "flex";
    sidebar.style.display = "none";
    sidebar.classList.add("collapsed");

    // Display library view
    viewPanels.forEach(panel => {
      panel.style.display = panel.id === "library-view" ? "flex" : "none";
    });

    renderLibraryGrid();
  } else {
    // document context tab (chat, quiz, flashcards, history)
    sidebar.style.display = "flex";
    if (window.innerWidth > 680) sidebar.classList.remove("collapsed");

    if (!hasDoc) {
      // If no document is active, show upload landing page
      chatScreen.style.display = "none";
      uploadScreen.style.display = "flex";
    } else {
      // document active, show workspace
      uploadScreen.style.display = "none";
      chatScreen.style.display = "flex";

      // Show relevant panel
      viewPanels.forEach(panel => {
        const matchingId = `${state.activeTab}-view`;
        panel.style.display = panel.id === matchingId ? "flex" : "none";
      });

      // Update placeholders
      const placeholders = document.querySelectorAll(".active-doc-placeholder");
      placeholders.forEach(el => el.textContent = state.doc.name);

      // Trigger panel renders
      if (state.activeTab === "history") {
        renderHistoryList();
      } else if (state.activeTab === "quiz") {
        renderQuizScreen();
      } else if (state.activeTab === "flashcards") {
        renderFlashcardScreen();
      } else if (state.activeTab === "podcast") {
        renderPodcastScreen();
      } else if (state.activeTab === "guides") {
        renderGuidesScreen();
      }
    }
  }
  
  // Enable/Disable publish button based on active document
  publishCurrentNotesBtn.disabled = !hasDoc;
}

// =============================================
//  DOCUMENT STATE MANAGEMENT
// =============================================

function resetDocumentState(doc) {
  state.doc = doc;
  state.messages = [];
  state.qaItems = [];
  state.quizQuestions = [];
  state.quizCurrentIdx = 0;
  state.quizScore = 0;
  state.flashcards = [];
  state.cardCurrentIdx = 0;
  state.podcastScript = [];
  state.podcastCurrentIdx = -1;
  state.generatedGuides = {};
  if (activeUtterance) {
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  
  qaList.innerHTML = "";
  qaCountBadge.textContent = "0";
  chatMessages.innerHTML = "";
}

// =============================================
//  PDF UPLOAD FLOW
// =============================================

function setProgress(pct, label) {
  progressFill.style.width = `${pct}%`;
  uploadPctLabel.textContent = `${pct}%`;
  if (label) uploadStatusMsg.textContent = label;
}

async function handleFileUpload(file) {
  if (file.type !== "application/pdf") {
    toast("Only PDF files are supported.", "danger"); return;
  }
  if (file.size > 25 * 1024 * 1024) {
    toast("File exceeds 25 MB limit.", "danger"); return;
  }

  uploadFileName.textContent = file.name;
  uploadProgressWrap.style.display = "flex";
  dropZone.style.display = "none";
  setProgress(0, "Reading file…");

  try {
    const arrayBuffer = await file.arrayBuffer();
    setProgress(20, "Parsing PDF pages…");

    const pdfSvc = new PdfService();
    await pdfSvc.loadDocument(new Uint8Array(arrayBuffer));
    const pageCount = pdfSvc.numPages();
    const pagesText = pdfSvc.getPagesText();

    setProgress(55, "Saving document meta…");

    // Add document to firebaseService
    const docMeta = await firebaseService.addDocument(
      file.name, 
      file.size, 
      pageCount, 
      pagesText, 
      file, 
      (pct) => setProgress(55 + pct * 0.2, "Uploading blocks…")
    );

    setProgress(85, "Analyzing context…");

    resetDocumentState(docMeta);

    setProgress(95, "Finalizing…");
    setTimeout(() => {
      switchTab("chat");
      generateQnA();
    }, 400);

  } catch (err) {
    console.error(err);
    toast("Failed to process PDF: " + err.message, "danger");
    uploadProgressWrap.style.display = "none";
    dropZone.style.display = "block";
  }
}

// =============================================
//  CHAT RENDERING
// =============================================

function renderWelcome() {
  const hasKey = !!getApiKey();
  chatMessages.innerHTML = `
    <div class="chat-welcome">
      <div class="welcome-avatar">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
      </div>
      <h3>Ready to help!</h3>
      <p>
        Loaded <strong>${state.doc.name}</strong> (${state.doc.pageCount} pages).<br>
        ${hasKey
          ? `Engine: <strong>${getProvider() === "gemini" ? "Gemini 1.5 Flash" : "LLaMA 3.1"}</strong> — ${getDifficulty().toUpperCase()} Mode ⚡`
          : `<span style="color:var(--warning);">⚠️ No API key set. Add your key in Settings.</span>`}
      </p>
      ${!hasKey ? `<button class="btn-set-key" id="inline-set-key-btn">Set API Key</button>` : ""}
    </div>
  `;
  if (!hasKey) {
    document.getElementById("inline-set-key-btn")?.addEventListener("click", () => settingsModal.showModal());
  }
}

function appendMessage(role, text, citations = []) {
  chatMessages.querySelector(".chat-welcome")?.remove();

  const msgEl = document.createElement("div");
  msgEl.className = `message ${role}`;

  const citesHtml = citations.length
    ? `<div class="message-citations">${citations.map(p => `<span class="cite-badge">Page ${p}</span>`).join("")}</div>`
    : "";

  msgEl.innerHTML = `
    <div class="message-avatar">${role === "user" ? "You" : "AI"}</div>
    <div class="message-body">
      <div class="message-bubble">${formatText(text)}</div>
      ${citesHtml}
      <span class="message-time">${formatTime()}</span>
    </div>
  `;

  chatMessages.appendChild(msgEl);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  state.messages.push({ role, text });
}

function formatText(text) {
  return String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/^[-•]\s+(.+)$/gm, "<li>$1</li>")
    .replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>")
    .replace(/\n/g, "<br>");
}

function showTyping() {
  chatMessages.querySelector(".chat-welcome")?.remove();
  const el = document.createElement("div");
  el.className = "message ai";
  el.id = "typing-msg";
  el.innerHTML = `
    <div class="message-avatar">AI</div>
    <div class="message-body">
      <div class="typing-indicator"><span></span><span></span><span></span></div>
    </div>`;
  chatMessages.appendChild(el);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return el;
}

// =============================================
//  SEND MESSAGE & STUDY HISTORY SAVE
// =============================================

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text || !state.doc) return;

  const activeProvider = getProvider();
  if (!getApiKey(activeProvider) && getAppMode() === "live") {
    toast(`Please configure your ${activeProvider.toUpperCase()} API key in settings ⚙️`, "warning");
    settingsModal.showModal();
    return;
  }

  chatInput.value = "";
  chatInput.style.height = "auto";
  sendBtn.disabled = true;

  appendMessage("user", text);
  const typingEl = showTyping();

  const difficulty = getDifficulty();

  try {
    const { answer, citations } = await askAI(text, state.doc.pagesText, state.messages, difficulty);
    typingEl.remove();
    appendMessage("ai", answer, citations);

    // PERSIST Q&A SESSION TO HISTORY
    await firebaseService.saveQASession(state.doc.id, text, answer, difficulty, citations);
  } catch (err) {
    typingEl.remove();
    appendMessage("ai", `Sorry, I ran into an error: ${err.message}`);
    toast("Error: " + err.message, "danger");
    console.error(err);
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
}

// =============================================
//  AUTO Q&A GENERATION
// =============================================

async function generateQnA() {
  qaLoading.style.display = "flex";
  qaList.innerHTML = "";
  qaCountBadge.textContent = "0";

  const p = getProvider();
  if (!getApiKey(p) && getAppMode() === "live") {
    qaLoading.style.display = "none";
    qaList.innerHTML = `<p class="qa-empty-msg">Configure your ${p.toUpperCase()} API key in Settings ⚙️ to generate auto Q&amp;As.</p>`;
    return;
  }

  try {
    const items = await generateAutoQA(state.doc.pagesText);
    state.qaItems = items;
    qaLoading.style.display = "none";
    qaCountBadge.textContent = items.length;
    renderQaList();
    toast(`${items.length} auto-Q&As generated!`, "success");
  } catch (err) {
    qaLoading.style.display = "none";
    qaList.innerHTML = `<p class="qa-empty-msg">Auto generation failed: ${err.message}</p>`;
    console.error(err);
  }
}

function renderQaList() {
  qaList.innerHTML = "";
  state.qaItems.forEach((item, idx) => {
    const el = document.createElement("div");
    el.className = "qa-item";
    el.innerHTML = `
      <div class="qa-question">
        <span class="qa-q-marker">Q</span>
        <span>${escapeHtml(item.question)}</span>
      </div>
      <div class="qa-answer">
        <div class="qa-answer-tag">Answer</div>
        <p>${escapeHtml(item.answer)}</p>
        <button class="qa-use-btn" data-idx="${idx}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          Ask in chat
        </button>
      </div>
    `;
    el.querySelector(".qa-question").addEventListener("click", () => el.classList.toggle("open"));
    el.querySelector(".qa-use-btn").addEventListener("click", e => {
      e.stopPropagation();
      chatInput.value = item.question;
      chatInput.focus();
      if (window.innerWidth < 680) sidebar.classList.add("collapsed");
    });
    qaList.appendChild(el);
  });
}

function escapeHtml(str) {
  return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

// =============================================
//  QUIZ ENGINE (FEATURE 1)
// =============================================

function renderQuizScreen() {
  if (state.quizQuestions.length > 0) {
    // Quiz already active or finished, don't revert to intro
    return;
  }
  
  quizIntroScreen.style.display = "block";
  quizLoadingScreen.style.display = "none";
  quizActiveScreen.style.display = "none";
  quizResultsScreen.style.display = "none";
}

startQuizBtn.addEventListener("click", async () => {
  quizIntroScreen.style.display = "none";
  quizLoadingScreen.style.display = "block";

  const diff = getDifficulty();
  try {
    const list = await generateQuizAI(state.doc, diff);
    if (!list || list.length === 0) throw new Error("Empty quiz array generated");

    state.quizQuestions = list;
    state.quizCurrentIdx = 0;
    state.quizScore = 0;

    quizLoadingScreen.style.display = "none";
    quizActiveScreen.style.display = "block";
    renderCurrentQuizQuestion();
  } catch (err) {
    console.error("Quiz generation failed:", err);
    toast("Quiz generation failed: " + err.message, "danger");
    quizIntroScreen.style.display = "block";
    quizLoadingScreen.style.display = "none";
  }
});

function renderCurrentQuizQuestion() {
  const q = state.quizQuestions[state.quizCurrentIdx];
  quizCurrentNum.textContent = state.quizCurrentIdx + 1;
  quizScoreVal.textContent = state.quizScore;
  quizProgressBar.style.width = `${((state.quizCurrentIdx + 1) / state.quizQuestions.length) * 100}%`;

  quizQuestionDisplay.textContent = q.question;
  quizOptionsList.innerHTML = "";
  quizExplanationBox.style.display = "none";
  quizNextQuestionBtn.style.display = "none";

  q.options.forEach((optText, idx) => {
    const btn = document.createElement("button");
    btn.className = "quiz-option";
    btn.textContent = optText;
    
    btn.addEventListener("click", () => handleQuizAnswerSelection(idx, btn));
    quizOptionsList.appendChild(btn);
  });
}

function handleQuizAnswerSelection(selectedIdx, clickedBtn) {
  const q = state.quizQuestions[state.quizCurrentIdx];
  const optionButtons = quizOptionsList.querySelectorAll(".quiz-option");

  // Disable all options
  optionButtons.forEach(btn => {
    btn.classList.add("disabled");
  });

  const isCorrect = selectedIdx === q.answerIndex;
  if (isCorrect) {
    clickedBtn.classList.add("correct");
    state.quizScore++;
    quizScoreVal.textContent = state.quizScore;
    toast("Correct answer! 🎉", "success");
  } else {
    clickedBtn.classList.add("incorrect");
    // Show correct option
    optionButtons[q.answerIndex].classList.add("correct");
    toast("Incorrect answer.", "danger");
  }

  // Display explanation
  quizExplanationText.textContent = q.explanation || "No explanation provided.";
  quizExplanationBox.style.display = "block";

  // Show Next button
  if (state.quizCurrentIdx < state.quizQuestions.length - 1) {
    quizNextQuestionBtn.textContent = "Next Question →";
  } else {
    quizNextQuestionBtn.textContent = "Finish Quiz & See Results";
  }
  quizNextQuestionBtn.style.display = "block";
}

quizNextQuestionBtn.addEventListener("click", () => {
  if (state.quizCurrentIdx < state.quizQuestions.length - 1) {
    state.quizCurrentIdx++;
    renderCurrentQuizQuestion();
  } else {
    // Show Results
    quizActiveScreen.style.display = "none";
    quizResultsScreen.style.display = "block";

    resultsScoreTxt.textContent = `${state.quizScore} / ${state.quizQuestions.length}`;
    
    const pct = state.quizScore / state.quizQuestions.length;
    if (pct === 1) {
      resultsIcon.textContent = "🏆";
      resultsTitle.textContent = "Perfect Score!";
      resultsGradeTxt.textContent = "Grade: Master Scholar 🎓";
    } else if (pct >= 0.8) {
      resultsIcon.textContent = "🥇";
      resultsTitle.textContent = "Outstanding Job!";
      resultsGradeTxt.textContent = "Grade: Excellent 🌟";
    } else if (pct >= 0.6) {
      resultsIcon.textContent = "🥈";
      resultsTitle.textContent = "Good effort!";
      resultsGradeTxt.textContent = "Grade: Passed 👍";
    } else {
      resultsIcon.textContent = "📚";
      resultsTitle.textContent = "Keep Practicing!";
      resultsGradeTxt.textContent = "Grade: Needs Review 📝";
    }

    // Save quiz result
    firebaseService.saveQuizResult(state.doc.id, state.quizScore, state.quizQuestions.length, state.quizQuestions);
  }
});

quizRetakeBtn.addEventListener("click", () => {
  state.quizQuestions = [];
  renderQuizScreen();
});

// =============================================
//  FLASHCARD VIEW ENGINE (FEATURE 2)
// =============================================

function renderFlashcardScreen() {
  if (state.flashcards.length > 0) {
    return;
  }
  cardsIntroScreen.style.display = "block";
  cardsLoadingScreen.style.display = "none";
  cardsViewerScreen.style.display = "none";
}

startCardsBtn.addEventListener("click", loadFlashcardsDeck);
regenerateCardsBtn.addEventListener("click", loadFlashcardsDeck);

async function loadFlashcardsDeck() {
  cardsIntroScreen.style.display = "none";
  cardsLoadingScreen.style.display = "block";
  cardsViewerScreen.style.display = "none";

  try {
    const list = await generateFlashcardsAI(state.doc);
    if (!list || list.length === 0) throw new Error("Empty cards array generated");
    
    state.flashcards = list;
    state.cardCurrentIdx = 0;

    cardsLoadingScreen.style.display = "none";
    cardsViewerScreen.style.display = "block";
    renderActiveFlashcard();
  } catch (err) {
    console.error("Flashcards extraction failed:", err);
    toast("Flashcards extraction failed: " + err.message, "danger");
    cardsIntroScreen.style.display = "block";
    cardsLoadingScreen.style.display = "none";
  }
}

function renderActiveFlashcard() {
  const card = state.flashcards[state.cardCurrentIdx];
  flashcardElement.classList.remove("flipped");

  cardCategoryFront.textContent = card.category || "CONCEPT";
  cardCategoryBack.textContent = card.category || "EXPLANATION";
  cardFrontText.textContent = card.front;
  cardBackText.textContent = card.back;

  deckCounterLabel.textContent = `Card ${state.cardCurrentIdx + 1} of ${state.flashcards.length}`;

  // Check mastery status
  const masteryDB = JSON.parse(localStorage.getItem("cards_mastery") || "{}");
  const isMastered = !!masteryDB[`${state.doc.id}-${state.cardCurrentIdx}`];

  cardMasteredCheckbox.checked = isMastered;
  cardMasteredBadge.style.display = isMastered ? "inline-block" : "none";

  // Re-calculate deck progress
  let masteredCount = 0;
  for (let i = 0; i < state.flashcards.length; i++) {
    if (masteryDB[`${state.doc.id}-${i}`]) masteredCount++;
  }
  masterySummaryText.textContent = `Mastery progress: ${masteredCount} / ${state.flashcards.length} cards`;
}

// Flip card events
flashcardElement.addEventListener("click", () => {
  flashcardElement.classList.toggle("flipped");
});
cardFlipBtn.addEventListener("click", () => {
  flashcardElement.classList.toggle("flipped");
});

// Prev / Next card events
cardPrevBtn.addEventListener("click", () => {
  if (state.cardCurrentIdx > 0) {
    state.cardCurrentIdx--;
  } else {
    state.cardCurrentIdx = state.flashcards.length - 1; // wrap around
  }
  renderActiveFlashcard();
});

cardNextBtn.addEventListener("click", () => {
  if (state.cardCurrentIdx < state.flashcards.length - 1) {
    state.cardCurrentIdx++;
  } else {
    state.cardCurrentIdx = 0; // wrap around
  }
  renderActiveFlashcard();
});

// Mastery checkbox event
cardMasteredCheckbox.addEventListener("change", (e) => {
  const isChecked = e.target.checked;
  const masteryDB = JSON.parse(localStorage.getItem("cards_mastery") || "{}");
  
  if (isChecked) {
    masteryDB[`${state.doc.id}-${state.cardCurrentIdx}`] = true;
  } else {
    delete masteryDB[`${state.doc.id}-${state.cardCurrentIdx}`];
  }
  localStorage.setItem("cards_mastery", JSON.stringify(masteryDB));
  renderActiveFlashcard();
});

// =============================================
//  PODCAST ENGINE (FEATURE 4)
// =============================================

let voices = [];
let activeUtterance = null;
function populateVoices() {
  if (typeof speechSynthesis === "undefined" || !voiceDaveSelect || !voiceSarahSelect) return;
  voices = speechSynthesis.getVoices();
  
  voiceDaveSelect.innerHTML = "";
  voiceSarahSelect.innerHTML = "";
  
  let daveIndex = 0;
  let sarahIndex = 0;
  
  voices.forEach((voice, i) => {
    const name = `${voice.name} (${voice.lang})`;
    const optDave = document.createElement("option");
    optDave.value = voice.name;
    optDave.textContent = name;
    voiceDaveSelect.appendChild(optDave);
    
    const optSarah = document.createElement("option");
    optSarah.value = voice.name;
    optSarah.textContent = name;
    voiceSarahSelect.appendChild(optSarah);
    
    const nameLower = voice.name.toLowerCase();
    if (voice.lang.startsWith("en")) {
      if (nameLower.includes("david") || nameLower.includes("google us english") || nameLower.includes("daniel") || nameLower.includes("male") || nameLower.includes("guy")) {
        daveIndex = i;
      }
      if (nameLower.includes("zira") || nameLower.includes("samantha") || nameLower.includes("female") || nameLower.includes("google uk english female") || nameLower.includes("karen") || nameLower.includes("hazel")) {
        sarahIndex = i;
      }
    }
  });

  if (voices.length > 0) {
    voiceDaveSelect.selectedIndex = daveIndex;
    voiceSarahSelect.selectedIndex = sarahIndex;
  }
}

if (typeof speechSynthesis !== "undefined" && speechSynthesis.onvoiceschanged !== undefined) {
  speechSynthesis.onvoiceschanged = populateVoices;
}

function renderPodcastScreen() {
  if (state.podcastScript.length > 0) {
    podcastIntroScreen.style.display = "none";
    podcastLoadingScreen.style.display = "none";
    podcastActiveScreen.style.display = "block";
    return;
  }
  
  podcastIntroScreen.style.display = "block";
  podcastLoadingScreen.style.display = "none";
  podcastActiveScreen.style.display = "none";
}

startPodcastBtn.addEventListener("click", async () => {
  podcastIntroScreen.style.display = "none";
  podcastLoadingScreen.style.display = "block";
  podcastActiveScreen.style.display = "none";

  try {
    const script = await geminiService.generatePodcast(state.doc);
    if (!script || script.length === 0) throw new Error("Empty podcast array generated");
    
    state.podcastScript = script;
    state.podcastCurrentIdx = -1;
    state.podcastPlaying = false;
    
    podcastLoadingScreen.style.display = "none";
    podcastActiveScreen.style.display = "block";
    
    // Set title
    podcastDocTitle.textContent = state.doc.name;
    
    // Populate voices if empty
    populateVoices();
    
    // Render transcript
    renderPodcastTranscript();
    stopPodcast();
  } catch (err) {
    console.error("Podcast generation failed:", err);
    toast("Podcast generation failed: " + err.message, "danger");
    podcastIntroScreen.style.display = "block";
    podcastLoadingScreen.style.display = "none";
  }
});

function renderPodcastTranscript() {
  podcastTranscriptList.innerHTML = "";
  state.podcastScript.forEach((turn, idx) => {
    const bubble = document.createElement("div");
    bubble.className = `transcript-bubble ${turn.host.toLowerCase()}`;
    bubble.setAttribute("data-idx", idx);
    bubble.innerHTML = `
      <span class="speaker-badge">${turn.host}</span>
      <p>${escapeHtml(turn.text)}</p>
    `;
    
    bubble.addEventListener("click", () => {
      playPodcastTurn(idx);
    });
    
    podcastTranscriptList.appendChild(bubble);
  });
}

function highlightTranscriptTurn(idx) {
  const bubbles = podcastTranscriptList.querySelectorAll(".transcript-bubble");
  bubbles.forEach((b, i) => {
    if (i === idx) {
      b.classList.add("active-speech");
      b.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      b.classList.remove("active-speech");
    }
  });
}

function playPodcastTurn(idx) {
  if (typeof speechSynthesis === "undefined") return;
  
  if (activeUtterance) {
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
  }
  speechSynthesis.cancel();
  
  if (idx < 0 || idx >= state.podcastScript.length) {
    stopPodcast();
    return;
  }
  
  state.podcastCurrentIdx = idx;
  state.podcastPlaying = true;
  
  const turn = state.podcastScript[idx];
  const utterance = new SpeechSynthesisUtterance(turn.text);
  activeUtterance = utterance;
  
  const selectedVoiceName = turn.host === "Dave" ? voiceDaveSelect.value : voiceSarahSelect.value;
  const voice = voices.find(v => v.name === selectedVoiceName);
  if (voice) {
    utterance.voice = voice;
  }
  
  utterance.onstart = () => {
    highlightTranscriptTurn(idx);
    podcastPlayBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    playerRecordDisc.classList.add("playing");
    playerWaveAnim.classList.add("playing");
    updatePlaybackProgress();
  };
  
  utterance.onend = () => {
    if (state.podcastPlaying) {
      if (state.podcastCurrentIdx + 1 < state.podcastScript.length) {
        playPodcastTurn(state.podcastCurrentIdx + 1);
      } else {
        stopPodcast();
        toast("Podcast completed! 🎙️", "success");
      }
    }
  };
  
  utterance.onerror = (e) => {
    console.error("SpeechSynthesis error:", e);
  };
  
  speechSynthesis.speak(utterance);
}

function updatePlaybackProgress() {
  const currentSeconds = Math.max(0, state.podcastCurrentIdx) * 8;
  const totalSeconds = state.podcastScript.length * 8;
  
  podcastTimeCur.textContent = formatPodcastTime(currentSeconds);
  podcastTimeTotal.textContent = formatPodcastTime(totalSeconds);
  
  const pct = ((state.podcastCurrentIdx + 1) / state.podcastScript.length) * 100;
  podcastProgressSlider.value = pct;
}

function formatPodcastTime(secs) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

podcastPlayBtn.addEventListener("click", () => {
  if (state.podcastScript.length === 0) return;
  
  if (state.podcastPlaying) {
    pausePodcast();
  } else {
    resumePodcast();
  }
});

function pausePodcast() {
  if (typeof speechSynthesis === "undefined") return;
  state.podcastPlaying = false;
  speechSynthesis.pause();
  podcastPlayBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" id="play-icon-svg"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
  playerRecordDisc.classList.remove("playing");
  playerWaveAnim.classList.remove("playing");
}

function resumePodcast() {
  if (typeof speechSynthesis === "undefined") return;
  state.podcastPlaying = true;
  
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
    podcastPlayBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
    playerRecordDisc.classList.add("playing");
    playerWaveAnim.classList.add("playing");
  } else {
    const startIdx = state.podcastCurrentIdx >= 0 ? state.podcastCurrentIdx : 0;
    playPodcastTurn(startIdx);
  }
}

function stopPodcast() {
  if (typeof speechSynthesis === "undefined") return;
  state.podcastPlaying = false;
  state.podcastCurrentIdx = -1;
  if (activeUtterance) {
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  speechSynthesis.cancel();
  
  podcastPlayBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" id="play-icon-svg"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
  playerRecordDisc.classList.remove("playing");
  playerWaveAnim.classList.remove("playing");
  
  podcastTimeCur.textContent = "0:00";
  podcastProgressSlider.value = 0;
  
  const bubbles = podcastTranscriptList.querySelectorAll(".transcript-bubble");
  bubbles.forEach(b => b.classList.remove("active-speech"));
}

podcastProgressSlider.addEventListener("input", (e) => {
  if (state.podcastScript.length === 0) return;
  const pct = parseInt(e.target.value);
  const targetIdx = Math.min(
    state.podcastScript.length - 1,
    Math.floor((pct / 100) * state.podcastScript.length)
  );
  playPodcastTurn(targetIdx);
});

podcastRewindBtn.addEventListener("click", () => {
  if (state.podcastScript.length === 0) return;
  const newIdx = Math.max(0, state.podcastCurrentIdx - 1);
  playPodcastTurn(newIdx);
});

podcastForwardBtn.addEventListener("click", () => {
  if (state.podcastScript.length === 0) return;
  const newIdx = Math.min(state.podcastScript.length - 1, state.podcastCurrentIdx + 1);
  playPodcastTurn(newIdx);
});

podcastStopBtn.addEventListener("click", stopPodcast);

// =============================================
//  STUDY GUIDES ENGINE (FEATURE 7)
// =============================================

function renderGuidesScreen() {
  updateGuideSplashText();
  
  if (state.generatedGuides[state.guideType]) {
    guideIntroScreen.style.display = "none";
    guideLoadingScreen.style.display = "none";
    guideActiveScreen.style.display = "block";
    renderGuideDocument();
    return;
  }
  
  guideIntroScreen.style.display = "block";
  guideLoadingScreen.style.display = "none";
  guideActiveScreen.style.display = "none";
}

function updateGuideSplashText() {
  if (state.guideType === "study-guide") {
    guideIntroTitle.textContent = "Generate Study Guide";
    guideIntroDesc.textContent = "Compiles an executive summary, list of key terms with definitions, core formulas/equations, and high-yield review questions from your document.";
    guideLoadingMsg.textContent = "Analyzing textbook topics and compiling study guide layout...";
  } else if (state.guideType === "faq") {
    guideIntroTitle.textContent = "Generate FAQ Sheet";
    guideIntroDesc.textContent = "Compiles the 6 to 8 most common questions students ask about this subject matter, with clear, step-by-step explanatory answers.";
    guideLoadingMsg.textContent = "Formulating conceptual FAQs and mapping page references...";
  } else if (state.guideType === "timeline") {
    guideIntroTitle.textContent = "Generate Conceptual Timeline";
    guideIntroDesc.textContent = "Maps out the logical progression of concepts from start to finish, tracking how definitions build on each other or chronological breakthroughs.";
    guideLoadingMsg.textContent = "Structuring progression map and tracking conceptual phases...";
  } else if (state.guideType === "briefing") {
    guideIntroTitle.textContent = "Generate Technical Briefing";
    guideIntroDesc.textContent = "Summarizes core parameters, mathematical constraints, design methodologies, and critical engineering trade-offs.";
    guideLoadingMsg.textContent = "Extracting design constraints and summarizing trade-offs...";
  }
}

generateGuideBtn.addEventListener("click", async () => {
  guideIntroScreen.style.display = "none";
  guideLoadingScreen.style.display = "block";
  guideActiveScreen.style.display = "none";
  
  try {
    const text = await geminiService.generateGuide(state.doc, state.guideType);
    if (!text) throw new Error("Empty guide text generated");
    
    state.generatedGuides[state.guideType] = text;
    
    guideLoadingScreen.style.display = "none";
    guideActiveScreen.style.display = "block";
    renderGuideDocument();
  } catch (err) {
    console.error("Guide generation failed:", err);
    toast("Guide generation failed: " + err.message, "danger");
    guideIntroScreen.style.display = "block";
    guideLoadingScreen.style.display = "none";
  }
});

function renderGuideDocument() {
  const md = state.generatedGuides[state.guideType] || "";
  guideDocumentContent.innerHTML = parseMarkdown(md);
  
  // Theme sync
  guideDocumentContent.className = `guide-document-pane theme-${state.guideTheme}`;
  themeBtns.forEach(btn => {
    btn.classList.toggle("active", btn.getAttribute("data-theme") === state.guideTheme);
  });
}

function parseMarkdown(text) {
  let lines = text.split("\n");
  let inList = false;
  let htmlLines = [];
  
  lines.forEach(line => {
    let trimmed = line.trim();
    
    if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
      if (!inList) {
        htmlLines.push("<ul>");
        inList = true;
      }
      const itemContent = trimmed.substring(2);
      htmlLines.push(`<li>${formatInlineMarkdown(itemContent)}</li>`);
      return;
    } else {
      if (inList) {
        htmlLines.push("</ul>");
        inList = false;
      }
    }
    
    if (trimmed.startsWith("# ")) {
      htmlLines.push(`<h1>${formatInlineMarkdown(trimmed.substring(2))}</h1>`);
    } else if (trimmed.startsWith("## ")) {
      htmlLines.push(`<h2>${formatInlineMarkdown(trimmed.substring(3))}</h2>`);
    } else if (trimmed.startsWith("### ")) {
      htmlLines.push(`<h3>${formatInlineMarkdown(trimmed.substring(4))}</h3>`);
    } else if (trimmed === "---" || trimmed === "***") {
      htmlLines.push("<hr>");
    } else if (trimmed.length > 0) {
      htmlLines.push(`<p>${formatInlineMarkdown(trimmed)}</p>`);
    } else {
      htmlLines.push("<p></p>");
    }
  });
  
  if (inList) {
    htmlLines.push("</ul>");
  }
  
  return htmlLines.join("\n");
}

function formatInlineMarkdown(text) {
  return String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

guideTypesRow.addEventListener("click", (e) => {
  const pill = e.target.closest(".category-pill");
  if (!pill) return;
  
  guideTypesRow.querySelectorAll(".category-pill").forEach(p => p.classList.remove("active"));
  pill.classList.add("active");
  
  state.guideType = pill.getAttribute("data-type");
  renderGuidesScreen();
});

themeBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    state.guideTheme = btn.getAttribute("data-theme");
    renderGuideDocument();
  });
});

guideCopyBtn.addEventListener("click", () => {
  const text = state.generatedGuides[state.guideType];
  if (!text) return;
  
  navigator.clipboard.writeText(text).then(() => {
    toast("Guide copied to clipboard! 📋", "success");
  }).catch(err => {
    toast("Copy failed: " + err.message, "danger");
  });
});

guideDownloadBtn.addEventListener("click", () => {
  const text = state.generatedGuides[state.guideType];
  if (!text) return;
  
  const blob = new Blob([text], { type: "text/markdown;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  
  const typeLabel = state.guideType.replace("-", "_");
  const docNameClean = state.doc.name.replace(".pdf", "").replace(/\s+/g, "_");
  a.download = `${docNameClean}_${typeLabel}.md`;
  
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  toast("Guide download started! 📥", "success");
});

// =============================================
//  STUDY HISTORY ENGINE (FEATURE 3)
// =============================================

async function renderHistoryList() {
  historyListContainer.innerHTML = "";
  
  try {
    const list = await firebaseService.getQAHistory(state.doc.id);
    
    // filter
    const query = state.historySearch.toLowerCase().trim();
    const filtered = list.filter(item => 
      item.question.toLowerCase().includes(query) || 
      item.answer.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      historyListContainer.innerHTML = `
        <div class="history-empty">
          <div class="history-empty-icon">📜</div>
          <p>${query ? "No results match your search." : "No study history saved for this subject yet.<br>Ask questions in the chatbot to record your revision cards!"}</p>
        </div>
      `;
      return;
    }

    filtered.forEach(item => {
      const card = document.createElement("div");
      card.className = "history-card";
      
      const timeStr = new Date(item.timestamp).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
      const diffLabel = item.difficulty ? item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1) : "Medium";
      const diffClass = item.difficulty || "medium";

      card.innerHTML = `
        <div class="history-q">
          <span>Q</span>
          <div>${escapeHtml(item.question)}</div>
        </div>
        <div class="history-a">
          <span>A</span>
          <div>${formatText(item.answer)}</div>
        </div>
        <div class="history-meta">
          <span>🕒 ${timeStr}</span>
          <span class="diff-badge ${diffClass}">${diffLabel} Mode</span>
        </div>
      `;
      historyListContainer.appendChild(card);
    });
  } catch (err) {
    console.error("Failed to load study history:", err);
    historyListContainer.innerHTML = `<p class="qa-empty-msg">Error loading history: ${err.message}</p>`;
  }
}

wipeHistoryBtn.addEventListener("click", async () => {
  if (!confirm("Wipe all saved Q&A history for this document? This cannot be undone.")) return;
  try {
    await firebaseService.clearQAHistory(state.doc.id);
    toast("Study history cleared.", "info");
    renderHistoryList();
  } catch (err) {
    toast("Wipe failed: " + err.message, "danger");
  }
});

historySearchInput.addEventListener("input", (e) => {
  state.historySearch = e.target.value;
  renderHistoryList();
});

// =============================================
//  SHARED COMMUNITY LIBRARY (FEATURE 5)
// =============================================

async function renderLibraryGrid() {
  libraryGridContainer.innerHTML = `
    <div class="qa-loading" style="grid-column: 1/-1;">
      <div class="qa-loading-dots">
        <span></span><span></span><span></span>
      </div>
      <p>Loading shared community library…</p>
    </div>
  `;

  try {
    const list = await firebaseService.getSharedLibrary(state.libraryCategory, state.librarySearch);
    libraryGridContainer.innerHTML = "";

    if (list.length === 0) {
      libraryGridContainer.innerHTML = `
        <div class="history-empty" style="grid-column: 1/-1;">
          <div class="history-empty-icon">👥</div>
          <p>No study notes found. Be the first to share notes with your class!</p>
        </div>
      `;
      return;
    }

    const curUserId = firebaseService.currentUser.uid;
    const isMod = getRole() === "moderator";

    list.forEach(item => {
      const card = document.createElement("div");
      card.className = "library-card";
      
      const category = item.category || "General";
      const votes = item.upvotes || 0;
      const uploader = item.uploaderName || "Anonymous";
      
      const dateStr = item.uploadDate ? new Date(item.uploadDate).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
      
      const upvotedList = item.upvotedBy || [];
      const hasUpvoted = upvotedList.includes(curUserId);

      card.innerHTML = `
        <div class="library-card-top">
          <span class="library-card-cat">${category}</span>
          <h4 class="library-card-title">${escapeHtml(item.title)}</h4>
          <p class="library-card-desc">${escapeHtml(item.description)}</p>
        </div>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div class="library-card-uploader">
            <span>👤 By: <strong>${escapeHtml(uploader)}</strong></span>
            <span>📅 Published: ${dateStr}</span>
          </div>
          <div class="library-card-actions">
            <button class="upvote-btn ${hasUpvoted ? "upvoted" : ""}" data-id="${item.id}">
              ▲ ${votes}
            </button>
            <button class="btn-primary study-shared-btn" data-id="${item.id}" style="padding: 0.35rem 0.85rem; font-size: 0.8rem;">
              📖 Study This
            </button>
            ${isMod ? `<button class="moderator-delete-btn" data-id="${item.id}" title="Delete material (Moderator)">🗑️</button>` : ""}
          </div>
        </div>
      `;

      // Upvote listener
      card.querySelector(".upvote-btn").addEventListener("click", async (e) => {
        e.stopPropagation();
        try {
          await firebaseService.upvoteDocument(item.id);
          renderLibraryGrid();
        } catch (err) {
          toast(err.message, "danger");
        }
      });

      // Study listener
      card.querySelector(".study-shared-btn").addEventListener("click", async () => {
        toast("Importing and loading study notes…", "info");
        try {
          const docMeta = await firebaseService.downloadSharedDocument(item);
          
          if (docMeta) {
            resetDocumentState(docMeta);
            toast(`Imported "${docMeta.name}" into your documents!`, "success");
            switchTab("chat");
            generateQnA();
          } else {
            // Already downloaded, just select it
            const docs = await firebaseService.getDocuments();
            const existing = docs.find(d => d.id === item.docId);
            if (existing) {
              resetDocumentState(existing);
              toast(`Loaded "${existing.name}" from your local collection.`, "info");
              switchTab("chat");
              generateQnA();
            }
          }
        } catch (err) {
          console.error(err);
          toast("Failed to import notes: " + err.message, "danger");
        }
      });

      // Moderator delete
      if (isMod) {
        card.querySelector(".moderator-delete-btn").addEventListener("click", async () => {
          if (!confirm(`Delete "${item.title}" from community shared library? (Moderator Action)`)) return;
          try {
            await firebaseService.deleteSharedItem(item.id);
            toast("Shared notes removed.", "info");
            renderLibraryGrid();
          } catch (err) {
            toast(err.message, "danger");
          }
        });
      }

      libraryGridContainer.appendChild(card);
    });
  } catch (err) {
    console.error("Shared library loading failed:", err);
    libraryGridContainer.innerHTML = `<p class="qa-empty-msg" style="grid-column:1/-1;">Failed to load library notes: ${err.message}</p>`;
  }
}

// Search filter shared library
librarySearchInput.addEventListener("input", (e) => {
  state.librarySearch = e.target.value;
  renderLibraryGrid();
});

// Category filter shared library
libraryCategoriesRow.addEventListener("click", (e) => {
  const pill = e.target.closest(".category-pill");
  if (!pill) return;

  libraryCategoriesRow.querySelectorAll(".category-pill").forEach(p => p.classList.remove("active"));
  pill.classList.add("active");

  state.libraryCategory = pill.getAttribute("data-cat");
  renderLibraryGrid();
});

// Publish Notes modal handling
publishCurrentNotesBtn.addEventListener("click", () => {
  if (!state.doc) return;
  publishTitle.value = state.doc.name.replace(".pdf", "") + " Lecture Notes";
  publishDescription.value = "";
  publishModal.showModal();
});

closePublishBtn.addEventListener("click", () => publishModal.close());
cancelPublishBtn.addEventListener("click", () => publishModal.close());

savePublishBtn.addEventListener("click", async () => {
  const title = publishTitle.value.trim();
  const cat = publishCategory.value;
  const desc = publishDescription.value.trim();

  if (!title || !desc) {
    toast("Please enter a Title and a Brief Description.", "warning"); return;
  }

  try {
    toast("Publishing notes to Community Library…", "info");
    await firebaseService.publishDocument(state.doc.id, title, cat, desc);
    publishModal.close();
    toast("Study notes published successfully! 🚀", "success");
    renderLibraryGrid();
  } catch (err) {
    toast("Publish failed: " + err.message, "danger");
  }
});

// Browse library button on file upload landing screen
browseLibraryLandingBtn.addEventListener("click", () => {
  switchTab("library");
});

// =============================================
//  DIFFICULTY PERSISTENCE (FEATURE 6)
// =============================================

globalDifficulty.addEventListener("change", (e) => {
  const diffVal = e.target.value;
  localStorage.setItem("global_difficulty", diffVal);
  toast(`AI Explanation Level set to: ${diffVal.toUpperCase()}`, "info");
  
  if (state.doc) {
    // Re-render chat welcome or notify change
    renderWelcome();
  }
});

// =============================================
//  SETTINGS DIALOG HANDLERS
// =============================================

settingsBtn.addEventListener("click", () => {
  syncSettings();
  settingsModal.showModal();
});

closeSettingsBtn.addEventListener("click", () => settingsModal.close());
cancelSettingsBtn.addEventListener("click", () => settingsModal.close());

saveSettingsBtn.addEventListener("click", async () => {
  const provider = aiProviderSelect.value;
  const groqKey = groqKeyInput.value.trim();
  const geminiKey = geminiKeyInput.value.trim();
  const firebaseConfigRaw = firebaseConfigInput.value.trim();
  const role = roleSelect.value;

  // Mode check
  const mode = appModeLiveBtn.classList.contains("active") ? "live" : "sandbox";

  // Validate live settings
  if (mode === "live" && firebaseConfigRaw) {
    try {
      JSON.parse(firebaseConfigRaw);
    } catch (e) {
      toast("Invalid Firebase Configuration JSON structure.", "danger"); return;
    }
  }

  // Save to local storage
  localStorage.setItem("app_mode", mode);
  localStorage.setItem("ai_provider", provider);
  localStorage.setItem("groq_api_key", groqKey);
  localStorage.setItem("gemini_api_key", geminiKey);
  localStorage.setItem("firebase_config", firebaseConfigRaw);
  localStorage.setItem("user_role", role);

  settingsModal.close();
  toast("Study engine settings saved! ✅", "success");

  // Re-sync all configurations
  await syncSettings();

  // If a document is loaded, refresh views
  if (state.doc) {
    renderWelcome();
    state.qaItems = [];
    generateQnA();
  }
});

// App settings provider selector toggle inputs display
aiProviderSelect.addEventListener("change", (e) => {
  const provider = e.target.value;
  groqKeyGroup.style.display = provider === "groq" ? "flex" : "none";
  geminiKeyGroup.style.display = provider === "gemini" ? "flex" : "none";
});

// Mode buttons triggers toggles inside modal
appModeSandboxBtn.addEventListener("click", () => {
  appModeSandboxBtn.classList.add("active");
  appModeLiveBtn.classList.remove("active");
  firebaseConfigGroup.style.display = "none";
});

appModeLiveBtn.addEventListener("click", () => {
  appModeLiveBtn.classList.add("active");
  appModeSandboxBtn.classList.remove("active");
  firebaseConfigGroup.style.display = "flex";
});

settingsModal.addEventListener("click", e => {
  if (e.target === settingsModal) settingsModal.close();
});

// =============================================
//  UI NAVIGATION EVENTS
// =============================================

navTabs.forEach(btn => {
  btn.addEventListener("click", () => {
    const tabName = btn.getAttribute("data-tab");
    switchTab(tabName);
  });
});

sidebarToggleBtn.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
});

uploadNewBtn.addEventListener("click", () => {
  if (confirm("Upload a new document? Current session will be cleared.")) {
    resetDocumentState(null);
    switchTab("chat");
  }
});

clearChatBtn.addEventListener("click", () => {
  if (!confirm("Clear chat messages? This only clears active chatbot text.")) return;
  state.messages = [];
  renderWelcome();
  toast("Chat messages cleared.", "info");
});

// Drag and drop listeners
["dragenter", "dragover", "dragleave", "drop"].forEach(e => dropZone.addEventListener(e, ev => ev.preventDefault()));
["dragenter", "dragover"].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.add("dragover")));
["dragleave", "drop"].forEach(e => dropZone.addEventListener(e, () => dropZone.classList.remove("dragover")));
dropZone.addEventListener("drop", e => { const f = e.dataTransfer?.files[0]; if (f) handleFileUpload(f); });
pdfInput.addEventListener("change", e => { const f = e.target.files[0]; if (f) handleFileUpload(f); e.target.value = ""; });

sendBtn.addEventListener("click", sendMessage);
chatInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});
chatInput.addEventListener("input", () => {
  chatInput.style.height = "auto";
  chatInput.style.height = Math.min(chatInput.scrollHeight, 160) + "px";
});

// Initialize on page load
(async function init() {
  await syncSettings();
  
  // By default, check if we have preseeded documents in sandbox mode
  const docs = await firebaseService.getDocuments();
  if (docs.length > 0) {
    // Show documents available locally if needed, but let student upload or click community library.
    // For a starting demo state, we don't automatically select the doc to let them explore upload screen first,
    // but the library has thermodynamics notes preseeded!
  }

  // Load UI state
  updateUIForState();
})();
