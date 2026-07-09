/**
 * Gemini AI Integration Service.
 * Implements REST calls to the Gemini API and provides an advanced Mock Engine for Sandbox Mode.
 */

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
        if (typeof window !== "undefined" && typeof window.toast === "function") {
          window.toast(`Rate limit reached. Retrying automatically in ${Math.round(delay/100)/10}s...`, "warning");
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

// Seedeed Mock Quiz databases
const MOCK_QUIZZES = {
  "preseed-thermo": [
    {
      question: "What is the primary focus of Thermodynamics as a branch of physics?",
      options: [
        "The study of motion and acceleration in vacuum",
        "Relations between heat, work, temperature, and physical properties of matter",
        "The transmission of electromagnetic waves in cables",
        "The behavior of subatomic particles under gravity"
      ],
      answerIndex: 1,
      explanation: "Thermodynamics deals with heat, work, and temperature, and their relation to energy, radiation, and physical properties of matter (Source: Page 1)."
    },
    {
      question: "Which equation states the First Law of Thermodynamics for a closed system?",
      options: [
        "ΔU = Q + W",
        "ΔU = Q - W",
        "PV = nRT",
        "η = 1 - TC/TH"
      ],
      answerIndex: 1,
      explanation: "The change in internal energy (ΔU) is equal to heat added (Q) minus work done by the system (W), written as ΔU = Q - W (Source: Page 2)."
    },
    {
      question: "Why are work (W) and heat (Q) referred to as 'path functions'?",
      options: [
        "They only depend on the final state of the system",
        "Their values depend on the specific transition process taken between states",
        "They describe the geographical route of the system",
        "They do not involve energy changes"
      ],
      answerIndex: 1,
      explanation: "Work and heat are path functions because their values depend on the path/process taken to transition between states, unlike internal energy which is a state function (Source: Page 2)."
    },
    {
      question: "The Second Law of Thermodynamics states that the total entropy of an isolated system must:",
      options: [
        "Always decrease over time",
        "Remain constant at absolute zero",
        "Never decrease over time",
        "Be equal to the work input"
      ],
      answerIndex: 2,
      explanation: "The Second Law states that the total entropy of an isolated system can never decrease over time (Source: Page 3)."
    },
    {
      question: "What is entropy (S) a measure of in thermodynamics?",
      options: [
        "Total heat content of the system",
        "Molecular disorder or randomness",
        "Pressure gradients across boundaries",
        "The speed of isothermal expansion"
      ],
      answerIndex: 1,
      explanation: "Entropy is defined as a measure of molecular disorder or randomness (Source: Page 3)."
    },
    {
      question: "How many reversible processes constitute a Carnot cycle?",
      options: [
        "Two: isothermal compression and isobaric expansion",
        "Four: two isothermal and two adiabatic processes",
        "Three: isothermal, isobaric, and isochoric",
        "Six: matching standard engine strokes"
      ],
      answerIndex: 1,
      explanation: "The Carnot cycle consists of four reversible processes: two isothermal and two adiabatic processes (Source: Page 4)."
    },
    {
      question: "What is the formula for the maximum theoretical efficiency (η) of a classical thermodynamic engine?",
      options: [
        "η = 1 - TH/TC",
        "η = 1 - TC/TH",
        "η = TH - TC",
        "η = Q_in / W_out"
      ],
      answerIndex: 1,
      explanation: "The maximum efficiency is the Carnot efficiency, given by the formula η = 1 - TC/TH, where TC is the cold temperature and TH is the hot temperature (Source: Page 4)."
    },
    {
      question: "In thermodynamics, what is irreversibility (such as friction) directly associated with?",
      options: [
        "Decreasing temperature",
        "Entropy production",
        "Ideal gas expansion",
        "Zero work output"
      ],
      answerIndex: 1,
      explanation: "In practical systems, entropy production is directly associated with irreversibility, like friction (Source: Page 5)."
    },
    {
      question: "How do refrigerators and heat pumps differ from normal heat engines?",
      options: [
        "They operate without any cold reservoir",
        "They operate as heat engines in reverse, using work input to transfer heat from cold to hot",
        "They do not obey the First Law of Thermodynamics",
        "Their efficiency is measured using the Carnot limit"
      ],
      answerIndex: 1,
      explanation: "Refrigerators and heat pumps are heat engines operating in reverse, utilizing work input to pump heat from a cold zone to a hot zone (Source: Page 5)."
    },
    {
      question: "What parameter is used to gauge the effectiveness of refrigerators and heat pumps?",
      options: [
        "Thermal Efficiency",
        "Coefficient of Performance (COP)",
        "Isentropic Efficiency",
        "Volumetric ratio"
      ],
      answerIndex: 1,
      explanation: "Because they operate in reverse, their performance is measured using the Coefficient of Performance (COP) rather than efficiency (Source: Page 5)."
    }
  ],
  "preseed-circuits": [
    {
      question: "What is Ohm's Law in circuit analysis?",
      options: [
        "V = I / R",
        "V = I * R",
        "P = V * I",
        "I = dq/dt"
      ],
      answerIndex: 1,
      explanation: "Ohm's Law states that current is directly proportional to voltage, represented as V = I * R (Source: Page 1)."
    },
    {
      question: "Kirchhoff's Current Law (KCL) is based on the conservation of which quantity?",
      options: [
        "Energy",
        "Electric charge",
        "Magnetic flux",
        "Momentum"
      ],
      answerIndex: 1,
      explanation: "KCL states that the algebraic sum of currents entering any node is zero, which is a statement of conservation of electric charge (Source: Page 2)."
    },
    {
      question: "Kirchhoff's Voltage Law (KVL) is based on the conservation of which quantity?",
      options: [
        "Electric charge",
        "Energy",
        "Resistance",
        "Magnetic inductivity"
      ],
      answerIndex: 1,
      explanation: "KVL states that the sum of potential differences around any closed loop is zero, which is a statement of conservation of energy (Source: Page 2)."
    },
    {
      question: "What is the algebraic sum of currents entering any node in a circuit according to KCL?",
      options: [
        "Infinite",
        "Zero",
        "Equal to input resistance",
        "Depends on the loop voltage"
      ],
      answerIndex: 1,
      explanation: "KCL states that the sum of currents entering a node is exactly zero (Source: Page 2)."
    },
    {
      question: "In AC circuits, what represents sinusoidal currents and voltages as complex numbers?",
      options: [
        "Reactance vectors",
        "Phasors",
        "Fourier metrics",
        "Op-amp matrices"
      ],
      answerIndex: 1,
      explanation: "Sinusoidal signals in AC circuits are simplified and represented as complex numbers called phasors (Source: Page 4)."
    },
    {
      question: "What is the electrical impedance (Z) of an ideal inductor with inductance L at frequency ω?",
      options: [
        "Z_L = R",
        "Z_L = jωL",
        "Z_L = 1/jωL",
        "Z_L = 1/jωC"
      ],
      answerIndex: 1,
      explanation: "Impedance of an inductor is given by Z_L = jωL, representing inductive reactance (Source: Page 4)."
    },
    {
      question: "What is the impedance (Z) of an ideal capacitor with capacitance C at frequency ω?",
      options: [
        "Z_C = jωC",
        "Z_C = 1 / (jωC)",
        "Z_C = jωL",
        "Z_C = R"
      ],
      answerIndex: 1,
      explanation: "Impedance of a capacitor is given by Z_C = 1 / (jωC), representing capacitive reactance (Source: Page 4)."
    },
    {
      question: "Which nodal method equations use Kirchhoff's Current Law (KCL)?",
      options: [
        "Mesh-current equations",
        "Node-voltage equations",
        "RLC series combinations",
        "Impedance phasors"
      ],
      answerIndex: 1,
      explanation: "Nodal analysis uses KCL to write node equations with node voltages as unknowns (Source: Page 3)."
    },
    {
      question: "What are the two golden rules of an ideal operational amplifier (Op-Amp) with negative feedback?",
      options: [
        "Input impedance is zero, and output current is zero",
        "Input currents are zero (I+ = I- = 0), and input voltages are equal (V+ = V-)",
        "Gain is zero, and loop voltages cancel out",
        "Reactance is capacitive, and resistance is infinite"
      ],
      answerIndex: 1,
      explanation: "An ideal op-amp with negative feedback has zero input currents (I+=I-=0 due to infinite input impedance) and equal input terminal voltages (V+=V-) (Source: Page 5)."
    },
    {
      question: "Which amplifier configurations can be built using an operational amplifier?",
      options: [
        "Only non-inverting types",
        "Inverting, non-inverting, and summing configurations",
        "Inductive impedance bridges",
        "Only series resistor loops"
      ],
      answerIndex: 1,
      explanation: "Common op-amp configurations include inverting, non-inverting, and summing amplifiers (Source: Page 5)."
    }
  ],
  "preseed-python": [
    {
      question: "Which of the following describes Python's type system?",
      options: [
        "Statically typed, requiring explicit variable declarations",
        "Dynamically typed, meaning variables can change type and don't need explicit declarations",
        "Un-typed, operating only on raw bytes",
        "Weakly typed, automatically converting strings to floats"
      ],
      answerIndex: 1,
      explanation: "Python is dynamically typed; variables do not need explicit type declarations and can change types at runtime (Source: Page 1)."
    },
    {
      question: "How does Python define blocks of code (such as inside a loop or function)?",
      options: [
        "Using curly braces {}",
        "Using begin and end keywords",
        "Using indentation (usually 4 spaces)",
        "Using parentheses ()"
      ],
      answerIndex: 2,
      explanation: "Python uses indentation (whitespace) to define code blocks instead of curly braces or keywords (Source: Page 2)."
    },
    {
      question: "Which data structure in Python is ordered and mutable?",
      options: [
        "Tuple",
        "List",
        "Set",
        "Dictionary key collection"
      ],
      answerIndex: 1,
      explanation: "Lists are ordered, mutable sequences of elements written as [1, 2, 3] (Source: Page 3)."
    },
    {
      question: "What is the key difference between a List and a Tuple in Python?",
      options: [
        "Lists are mutable while Tuples are immutable and cannot be modified",
        "Tuples can hold duplicate values while Lists cannot",
        "Lists use curly braces while Tuples use brackets",
        "Tuples are only used for numerical values"
      ],
      answerIndex: 0,
      explanation: "Lists are mutable (can be changed after creation), whereas tuples are immutable (cannot be changed after creation) (Source: Page 3)."
    },
    {
      question: "How is an inline anonymous single-expression function defined in Python?",
      options: [
        "Using the def keyword",
        "Using the function keyword",
        "Using a lambda expression",
        "Using a callback method"
      ],
      answerIndex: 2,
      explanation: "Anonymous single-expression functions are defined using the lambda keyword (Source: Page 4)."
    },
    {
      question: "Which package provides high-performance DataFrames for tabular data analysis in Python?",
      options: [
        "NumPy",
        "Pandas",
        "Matplotlib",
        "SciPy"
      ],
      answerIndex: 1,
      explanation: "Pandas provides high-performance data structures like Series (1D) and DataFrames (2D tables) to perform operations on structured tabular data (Source: Page 5)."
    }
  ]
};

// Seeded Mock Flashcard databases
const MOCK_FLASHCARDS = {
  "preseed-thermo": [
    { category: "Basic", front: "Thermodynamics", back: "The branch of physics dealing with heat, work, temperature, and their relation to energy and physical properties." },
    { category: "State Function", front: "First Law of Thermodynamics", back: "Energy cannot be created or destroyed. For a closed system: ΔU = Q - W." },
    { category: "Irreversibility", front: "Second Law of Thermodynamics", back: "The total entropy of an isolated system can never decrease over time. Explains process directions." },
    { category: "Formula", front: "Entropy (S)", back: "A measure of molecular disorder or randomness in a thermodynamic system." },
    { category: "Cycle", front: "Carnot Cycle Processes", back: "1. Isothermal expansion, 2. Adiabatic expansion, 3. Isothermal compression, 4. Adiabatic compression." },
    { category: "Formula", front: "Carnot Efficiency Limit", back: "The maximum efficiency of classical heat engines: η = 1 - TC/TH." },
    { category: "Heat Pumps", front: "Coefficient of Performance (COP)", back: "The parameter used to measure the effectiveness of refrigerators and heat pumps instead of efficiency." }
  ],
  "preseed-circuits": [
    { category: "Law", front: "Ohm's Law", back: "Voltage across a resistor is proportional to the current flowing through it: V = I * R." },
    { category: "KCL", front: "Kirchhoff's Current Law", back: "The algebraic sum of currents entering any node in a circuit is zero. Conservs charge." },
    { category: "KVL", front: "Kirchhoff's Voltage Law", back: "The algebraic sum of potential differences around any closed loop is zero. Conservs energy." },
    { category: "AC", front: "Phasors", back: "Complex numbers representing sinusoidal currents or voltages in steady-state AC analysis." },
    { category: "Reactance", front: "Inductor Impedance", back: "Z_L = jωL. Opposes AC changes, proportional to frequency." },
    { category: "Reactance", front: "Capacitor Impedance", back: "Z_C = 1 / (jωC). Opposes AC, inversely proportional to frequency." },
    { category: "Amplifier", front: "Ideal Op-Amp Rules", back: "1. Input currents are zero (I+ = I- = 0). 2. Input terminal voltages are equal in feedback (V+ = V-)." }
  ],
  "preseed-python": [
    { category: "Syntax", front: "Python Readability", back: "Emphasizes code readability, notably using significant whitespace / indentation instead of curly braces." },
    { category: "Type System", front: "Dynamic Typing", back: "Variables do not require explicit type declaration and can dynamically change type at runtime." },
    { category: "Control Flow", front: "Indentation Block Rules", back: "Code blocks are defined using colons followed by indented lines (usually 4 spaces)." },
    { category: "Data Structure", front: "List vs Tuple", back: "Lists are mutable sequences [1, 2, 3] whereas Tuples are immutable (cannot be changed) (1, 2, 3)." },
    { category: "Data Structure", front: "Set", back: "An unordered collection of unique elements written as {1, 2, 3}." },
    { category: "Functions", front: "Lambda Functions", back: "Inline anonymous single-expression functions: lambda arguments: expression." },
    { category: "Libraries", front: "NumPy vs Pandas", back: "NumPy provides multi-dimensional arrays and math functions; Pandas provides tabular DataFrames." }
  ]
};

class GeminiService {
  constructor() {
    this.apiKey = localStorage.getItem("gemini_api_key") || "";
  }

  setApiKey(key) {
    this.apiKey = key;
    localStorage.setItem("gemini_api_key", key);
  }

  hasKey() {
    return !!this.apiKey;
  }

  /**
   * Main chat Q&A function
   */
  async askQuestion(question, documentMeta, difficulty) {
    if (!documentMeta) {
      return {
        answer: "Please upload or select an active document first.",
        citations: []
      };
    }

    const isLive = localStorage.getItem("app_mode") === "live" && this.apiKey;
    
    if (isLive) {
      return this.liveQA(question, documentMeta, difficulty);
    } else {
      return this.mockQA(question, documentMeta, difficulty);
    }
  }

  /**
   * Generates a 10-question MCQ quiz
   */
  async generateQuiz(documentMeta, difficulty) {
    const isLive = localStorage.getItem("app_mode") === "live" && this.apiKey;

    if (isLive) {
      return this.liveGenerateQuiz(documentMeta, difficulty);
    } else {
      return this.mockGenerateQuiz(documentMeta);
    }
  }

  /**
   * Generates revision flashcards
   */
  async generateFlashcards(documentMeta) {
    const isLive = localStorage.getItem("app_mode") === "live" && this.apiKey;

    if (isLive) {
      return this.liveGenerateFlashcards(documentMeta);
    } else {
      return this.mockGenerateFlashcards(documentMeta);
    }
  }

  async generatePodcast(documentMeta) {
    const isLive = localStorage.getItem("app_mode") === "live" && this.apiKey;

    if (isLive) {
      return this.liveGeneratePodcast(documentMeta);
    } else {
      return this.mockGeneratePodcast(documentMeta);
    }
  }

  async generateGuide(documentMeta, guideType) {
    const isLive = localStorage.getItem("app_mode") === "live" && this.apiKey;

    if (isLive) {
      return this.liveGenerateGuide(documentMeta, guideType);
    } else {
      return this.mockGenerateGuide(documentMeta, guideType);
    }
  }

  // --- LIVE CHANNELS (GEMINI REST) ---

  async liveQA(question, documentMeta, difficulty) {
    // Construct page content context block
    let contextBlock = "";
    documentMeta.pagesText.forEach(p => {
      contextBlock += `--- PAGE ${p.pageNum} ---\n${p.text}\n\n`;
    });

    let explanationGuideline = "";
    if (difficulty === "easy") {
      explanationGuideline = "Explain in easy, accessible language. Use everyday analogies and avoid overly dense mathematical terms where possible. Explain it to a junior student.";
    } else if (difficulty === "medium") {
      explanationGuideline = "Provide standard college/undergraduate level engineering explanations. Be mathematically precise and use appropriate technical terminology.";
    } else if (difficulty === "hard") {
      explanationGuideline = "Provide highly advanced, rigorous, post-graduate/doctoral level analysis. Go deep into derivations, structural variables, edge cases, and engineering implications.";
    }

    const prompt = `You are a helpful Engineering Study Assistant.
You are assisting a student at a difficulty tier of "${difficulty.toUpperCase()}".
Guidelines:
- ${explanationGuideline}
- Answer the student's question strictly utilizing the PDF context provided below.
- Do NOT include any references to page numbers, "this page", "that page", "on page X", or text citation tags like "[Page X]" in the text of your answer. Keep the answer text clean and focused directly on explaining the engineering concepts.
- Respond with a JSON object containing two fields:
  1. "answer": A string containing your detailed explanation (with math formulas formatted in standard text or Markdown, but without any page numbers or citation strings).
  2. "citations": An array of integers containing the page numbers where the information was found (e.g., [1, 2]).

CONTEXT DOCUMENT:
${contextBlock}

STUDENT QUESTION:
${question}

Your JSON response:`;

    try {
      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API Error: Status ${response.status}`);
      }

      const resData = await response.json();
      const rawText = resData.candidates[0].content.parts[0].text;
      const parsed = JSON.parse(rawText);
      
      return {
        answer: parsed.answer || "",
        citations: Array.isArray(parsed.citations) ? parsed.citations.sort((a, b) => a - b) : []
      };
    } catch (err) {
      console.error("Gemini Live Q&A failed, falling back to mockQA:", err);
      return this.mockQA(question, documentMeta, difficulty);
    }
  }

  async liveGenerateQuiz(documentMeta, difficulty) {
    let contextBlock = "";
    documentMeta.pagesText.forEach(p => {
      contextBlock += `--- PAGE ${p.pageNum} ---\n${p.text}\n\n`;
    });

    const prompt = `Analyze this engineering document text and generate exactly 10 multiple-choice questions (MCQs) for revision.
Return the output STRICTLY as a JSON array. Do not include markdown wraps like \`\`\`json.
Each object in the array must have the exact keys:
1. "question": string
2. "options": array of 4 strings
3. "answerIndex": number (0 to 3, representing the correct choice)
4. "explanation": string (explaining why it is correct and referencing the source page)

DOCUMENT CONTENT:
${contextBlock}

Desired difficulty tier: ${difficulty.toUpperCase()}. Ensure the questions are technically robust and test actual comprehension.`;

    try {
      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) throw new Error(`Gemini Status ${response.status}`);
      
      const resData = await response.json();
      const rawText = resData.candidates[0].content.parts[0].text;
      
      // Parse JSON safely
      const cleanJsonStr = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
      const quiz = JSON.parse(cleanJsonStr);
      return Array.isArray(quiz) ? quiz.slice(0, 10) : [];
    } catch (err) {
      console.error("Gemini Quiz generation failed:", err);
      return this.mockGenerateQuiz(documentMeta);
    }
  }

  async liveGenerateFlashcards(documentMeta) {
    let contextBlock = "";
    documentMeta.pagesText.forEach(p => {
      contextBlock += `--- PAGE ${p.pageNum} ---\n${p.text}\n\n`;
    });

    const prompt = `Examine this engineering document text. Extract high-yield concepts, definitions, formulas, or rules.
Format the output as a JSON array of objects. Do not include markdown wraps like \`\`\`json.
Each object must have the exact keys:
1. "category": string (e.g. Formula, Concept, Law, Circuit)
2. "front": string (Question, term, or formula symbol)
3. "back": string (Definition, description, or formula explanation)

Generate between 6 to 10 high-quality revision cards.

DOCUMENT CONTENT:
${contextBlock}`;

    try {
      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) throw new Error(`Gemini Status ${response.status}`);
      
      const resData = await response.json();
      const rawText = resData.candidates[0].content.parts[0].text;
      
      const cleanJsonStr = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
      const cards = JSON.parse(cleanJsonStr);
      return Array.isArray(cards) ? cards : [];
    } catch (err) {
      console.error("Gemini Flashcard generation failed:", err);
      return this.mockGenerateFlashcards(documentMeta);
    }
  }

  async liveGeneratePodcast(documentMeta) {
    let contextBlock = "";
    documentMeta.pagesText.forEach(p => {
      contextBlock += `--- PAGE ${p.pageNum} ---\n${p.text}\n\n`;
    });

    const prompt = `You are a professional audio script writer for a popular educational podcast called "Deep Dive".
Write a highly engaging, conversational podcast script between two co-hosts:
1. Dave: An inquisitive, friendly co-host who asks practical, real-world questions and represents the listener.
2. Sarah: An expert engineer who explains complex concepts with simple analogies, math precision, and clarity.

They should discuss and explain the key findings, concepts, laws, and formulas present in the engineering document content provided below.
The conversation should feel natural, complete with banter, "wow" moments, and clear examples.
Generate 8 to 12 back-and-forth turns of dialogue.

Format the output strictly as a JSON array of objects. Do not include markdown wraps like \`\`\`json.
Each object in the array must have the exact keys:
1. "host": string (either "Dave" or "Sarah")
2. "text": string (the dialogue line spoken)

DOCUMENT CONTENT:
${contextBlock}`;

    try {
      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (!response.ok) throw new Error(`Gemini Status ${response.status}`);
      const resData = await response.json();
      const rawText = resData.candidates[0].content.parts[0].text;
      const cleanJsonStr = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
      return JSON.parse(cleanJsonStr);
    } catch (err) {
      console.error("Gemini podcast generation failed:", err);
      return this.mockGeneratePodcast(documentMeta);
    }
  }

  async liveGenerateGuide(documentMeta, guideType) {
    let contextBlock = "";
    documentMeta.pagesText.forEach(p => {
      contextBlock += `--- PAGE ${p.pageNum} ---\n${p.text}\n\n`;
    });

    let formatInstructions = "";
    if (guideType === "study-guide") {
      formatInstructions = "Generate a comprehensive Study Guide. Include: 1) Executive Summary, 2) Key Terms & Definitions, 3) Important Formulas/Equations with variable definitions, and 4) Three high-yield review questions with detailed answers. Format in beautiful Markdown.";
    } else if (guideType === "faq") {
      formatInstructions = "Generate a structured FAQ (Frequently Asked Questions) document. Compile 6 to 8 questions that students are likely to ask, complete with clear, explanatory answers referencing page numbers. Format in beautiful Markdown.";
    } else if (guideType === "timeline") {
      formatInstructions = "Generate a logical Timeline of Events / Conceptual Progression list. Map out how the concepts build on each other from Page 1 to the end, or trace historical breakthroughs mentioned. Format in beautiful Markdown.";
    } else if (guideType === "briefing") {
      formatInstructions = "Generate an executive Briefing Document for a team of engineers. Summarize core parameters, constraints, methodologies, and engineering trade-offs presented in the text. Format in beautiful Markdown.";
    }

    const prompt = `Review this engineering document context and generate an educational asset.
Asset Type: ${guideType.toUpperCase()}
Instructions:
${formatInstructions}

CONTEXT:
${contextBlock}`;

    try {
      const response = await fetchWithRetry(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }]
        })
      });

      if (!response.ok) throw new Error(`Gemini Status ${response.status}`);
      const resData = await response.json();
      return resData.candidates[0].content.parts[0].text;
    } catch (err) {
      console.error("Gemini guide generation failed:", err);
      return this.mockGenerateGuide(documentMeta, guideType);
    }
  }

  // --- LOCAL SIMULATION ENGINE (SANDBOX MODE) ---

  async mockQA(question, documentMeta, difficulty) {
    await new Promise(resolve => setTimeout(resolve, 800)); // Simulate thinking latency
    
    const qLower = question.toLowerCase();
    let textToAnalyze = "";
    documentMeta.pagesText.forEach(p => textToAnalyze += ` ${p.text}`);
    
    // Default reply
    let answer = "";
    let citations = [];

    // Simple keyword rule matcher based on text matches
    if (qLower.includes("python") || qLower.includes("indentation") || qLower.includes("data structure") || qLower.includes("list") || qLower.includes("tuple") || qLower.includes("lambda") || qLower.includes("numpy") || qLower.includes("pandas")) {
      citations = [1, 2, 3, 4, 5];
      if (difficulty === "easy") {
        answer += "Python is a very user-friendly programming language designed to read almost like plain English. It is dynamically typed (meaning you don't have to declare variable types) and uses indentation (whitespace) to structure code blocks instead of curly braces. Its core data structures are lists (changeable sequences) and tuples (unchangeable).";
      } else if (difficulty === "medium") {
        answer += "Python is an interpreted, dynamically-typed high-level language. Code blocks are defined using colons and significant indentation (usually 4 spaces). Core structures include lists `[1, 2]`, tuples `(1, 2)`, dictionaries `{'a': 1}`, and sets `{1, 2}`. Library packages like NumPy provide fast array support and Pandas handles structured tabular DataFrames.";
      } else {
        answer += "Python is an interpreted language with dynamic binding and automatic memory management (garbage collection via reference counting and cycle detection). Indentation defines lexical block boundaries. The language supports object-oriented, functional (via lambdas and generator expressions), and procedural paradigms. Scientific computing leverages NumPy's vectorized operations on contiguous C-arrays, and Pandas constructs column-oriented DataFrames for data alignment and execution.";
      }
    } else if (qLower.includes("carnot") || qLower.includes("efficiency")) {
      citations = [4];
      if (difficulty === "easy") {
        answer += "Think of Sadi Carnot's cycle like the ultimate playground slide: it describes the absolute steepest and smoothest slide possible for converting heat into work. The efficiency is governed by the temperature gap between the hot boiler and cold sink: `η = 1 - TC/TH`. To get maximum efficiency, you want the hot reservoir to be extremely hot, and the cold reservoir to be as freezing as possible!";
      } else if (difficulty === "medium") {
        answer += "The Carnot cycle, proposed by Nicolas Léonard Sadi Carnot in 1824, defines the maximum efficiency limit that any thermodynamic engine can achieve. The cycle consists of four reversible processes: two isothermal steps and two adiabatic steps. The thermodynamic efficiency is expressed as: `η_max = 1 - TC/TH`, where temperatures must be in Kelvin.";
      } else {
        answer += "Rigorous analysis of Carnot efficiency arises from the integral definition of entropy changes around a closed reversible path. Because entropy is a state function: `∮ dQ_rev / T = 0`. For the four Carnot boundaries, this requires `QH/TH = QC/TC`, which yields Sadi Carnot's boundary efficiency limit `η = 1 - TC/TH`. In practical engineering, this limit is unreachable due to irreversibilities (like friction and finite-time heat transfer gradients) which produce positive entropy.";
      }
    } else if (qLower.includes("first law") || qLower.includes("conservation of energy") || qLower.includes("internal energy")) {
      citations = [2];
      if (difficulty === "easy") {
        answer += "The First Law of Thermodynamics is basically a rule: energy is a cosmic currency that can never be destroyed or created from nothing, only swapped around. In a closed system, any change in internal energy (like how hot or excited the gas inside is, `ΔU`) equals the heat energy you pumped in (`Q`) minus the work done by the system (`W`): `ΔU = Q - W`.";
      } else if (difficulty === "medium") {
        answer += "The First Law of Thermodynamics states the conservation of energy for closed networks. The net change in internal energy (ΔU) is the difference between heat energy transferred in (Q) and work output (W) done by the boundaries: `ΔU = Q - W`. While internal energy U is a state function depending only on the system's coordinates, heat and work are path functions.";
      } else {
        answer += "The First Law is formulated as a conservation law for closed systems: `dU = dQ - dW` where dU is an exact differential representing changes in the state function, while dQ and dW are inexact differentials representing path-dependent fluxes. For expansion work, `dW = P * dV`. In state coordinates, this dictates that the integration of state changes relies solely on endpoints, whereas work and heat calculations demand integration across the entire process pathway.";
      }
    } else if (qLower.includes("second law") || qLower.includes("entropy")) {
      citations = [3];
      if (difficulty === "easy") {
        answer += "The Second Law tells us that the universe is naturally messy! It states that a measure of molecular messiness, called **entropy (S)**, must always increase in an isolated system. It is also why heat won't flow from your cold soda to your warm hands on its own—it always flows from hot to cold.";
      } else if (difficulty === "medium") {
        answer += "The Second Law of Thermodynamics governs the natural direction of energy flows. It states that the total entropy (S) of any isolated system can never decrease over time: `dS_system + dS_surroundings >= 0`. It establishes that no classical engine can convert 100% of heat input into work, as some heat must always be rejected to a low-temperature sink.";
      } else {
        answer += "The Second Law defines the absolute vector of thermodynamic processes. In terms of classical thermodynamics, it states that entropy production `dS >= dQ/T` holds, with equality only for reversible transitions. For isolated systems, `dQ = 0`, thus `dS >= 0`. In terms of statistical mechanics, it highlights that a system naturally migrates toward macrostates of higher probability (increased molecular microstates). This enforces the Carnot limit and prevents perpetual motion machines of the second kind.";
      }
    } else if (qLower.includes("ohm") || qLower.includes("v = ir")) {
      citations = [1];
      if (difficulty === "easy") {
        answer += "Ohm's Law is like water flowing through a hose! Voltage (V) is the pressure pushing the water, current (I) is the speed the water is flowing, and resistance (R) is a clog in the hose. The rule is `V = I * R`. If you increase the resistance (clog), you need more voltage (pressure) to keep the same current (water speed)!";
      } else if (difficulty === "medium") {
        answer += "Ohm's law defines the linear relationship between voltage and current across a conductor. It states that voltage drop (V) is directly proportional to current (I) times the resistance (R): `V = I * R`, measured in Ohms. The corresponding power dissipated by this resistance is `P = I^2 * R` or `P = V^2 / R`.";
      } else {
        answer += "Ohm's law is a constitutive relation describing carrier drift velocity under an electric field within isotropic materials. Mathematically, in point form: `J = σ * E`, where J is current density vector, σ is conductivity, and E is electric field intensity. Integrating this across a uniform conductor yields the familiar macroscopic formula `V = I * R`.";
      }
    } else if (qLower.includes("kirchhoff") || qLower.includes("kcl") || qLower.includes("kvl")) {
      citations = [2];
      if (difficulty === "easy") {
        answer += "Gustav Kirchhoff gave us two simple bookkeeping rules for electricity:\n" +
          "1. **KCL (Current Law)**: Any current entering a junction must come out. Think of it like a pipe intersection—what goes in must come out.\n" +
          "2. **KVL (Voltage Law)**: If you hike around a closed trail (a loop) and end up back where you started, your net elevation change is zero. In circuits, the sum of voltage rises equals voltage drops.";
      } else if (difficulty === "medium") {
        answer += "Kirchhoff's Circuit Laws are the foundation of network analysis:\n" +
          "- **Kirchhoff's Current Law (KCL)**: The algebraic sum of currents entering any node is zero. It represents the conservation of electrical charge.\n" +
          "- **Kirchhoff's Voltage Law (KVL)**: The algebraic sum of voltages around any closed loop is zero. It represents the conservation of energy.";
      } else {
        answer += "Kirchhoff's laws are low-frequency approximations of Maxwell's equations.\n" +
          "- **KCL** represents the conservation of electric charge: `∮ J · dS = -dq/dt = 0` in steady state, which dictates `∑ I_node = 0`.\n" +
          "- **KVL** asserts that the electric field is conservative in static conditions: `∮ E · dl = -dΦ/dt = 0` (no time-varying magnetic fields), resulting in `∑ V_loop = 0` around a closed circuit loop.";
      }
    } else if (qLower.includes("op-amp") || qLower.includes("amplifier")) {
      citations = [5];
      if (difficulty === "easy") {
        answer += "An Operational Amplifier (op-amp) is like a megaphone for electric signals. It takes a tiny voltage difference between its input pins and amplifies it to be huge. When we connect feedback (a loop from the output to input), it follows two magical rules: it draws zero current (no load) and keeps its input voltages equal.";
      } else if (difficulty === "medium") {
        answer += "An ideal operational amplifier (Op-Amp) is characterized by infinite input impedance, zero output impedance, and infinite open-loop gain. Under negative feedback configurations, we apply the two golden rules: 1. Zero input current (`I+ = I- = 0`), and 2. Virtual short circuit at the inputs (`V+ = V-`). Common configurations include inverting, non-inverting, and summing amplifiers.";
      } else {
        answer += "An ideal operational amplifier is an active voltage-controlled voltage source (VCVS) modeled with infinity gain `A_ol -> ∞`, infinite input resistance `R_in -> ∞`, and zero output resistance `R_out -> 0`. Under negative feedback loops, the infinite gain forces the differential input voltage to zero (`V_diff = V+ - V- = 0`) to maintain a finite output voltage. Feedback loop equations yield closed-loop gain. For an inverting op-amp: `V_out/V_in = -R_feedback / R_input`.";
      }
    } else {
      // General fallbacks: search for a paragraph in the doc containing keywords
      let matchedPage = 1;
      let matchedSnippet = "";
      const words = qLower.split(/\s+/).filter(w => w.length > 3);
      
      for (const p of documentMeta.pagesText) {
        for (const word of words) {
          if (p.text.toLowerCase().includes(word)) {
            matchedPage = p.pageNum;
            matchedSnippet = p.text;
            break;
          }
        }
        if (matchedSnippet) break;
      }

      if (matchedSnippet) {
        citations = [matchedPage];
        // Directly output the matching paragraph/text snippet from the document, without references like "page X"
        answer += matchedSnippet;
      } else {
        citations = [1];
        answer += "Based on general engineering principles:\n\n" +
          "In engineering, we model systems by defining boundaries, state variables, and conservation laws (such as mass, momentum, charge, and energy). Please try asking about specific terms in the text like laws, formulas, or concepts.";
      }
    }

    return { answer, citations };
  }

  mockGenerateQuiz(documentMeta) {
    // If the document is one of the preseeds, return the preseeded quiz
    if (MOCK_QUIZZES[documentMeta.id]) {
      return MOCK_QUIZZES[documentMeta.id];
    }
    
    // Otherwise, dynamically generate a simulated quiz using text snippets of the custom document
    const generated = [];
    const pageCount = documentMeta.pagesText.length;
    
    for (let i = 0; i < 10; i++) {
      const targetPageIdx = i % pageCount;
      const page = documentMeta.pagesText[targetPageIdx];
      const pageNum = page.pageNum;
      
      // Pull a slice of text to show dynamic intelligence
      const text = page.text;
      const words = text.split(/\s+/).filter(w => w.length > 5);
      const keyword = words[i % words.length] || "Concept";
      
      generated.push({
        question: `Based on the terminology in [Page ${pageNum}], which of the following best describes the context of the term "${keyword}"?`,
        options: [
          `A mathematical parameter related to ${keyword} as detailed on Page ${pageNum}`,
          `The thermal dissipation limit of the boundary layers`,
          `An ideal component representing electric resistance`,
          `A redundant variable that is omitted in calculations`
        ],
        answerIndex: 0,
        explanation: `According to the text on Page ${pageNum}, this relates to the discussion surrounding "${keyword}" in engineering calculations.`
      });
    }
    return generated;
  }

  mockGenerateFlashcards(documentMeta) {
    if (MOCK_FLASHCARDS[documentMeta.id]) {
      return MOCK_FLASHCARDS[documentMeta.id];
    }
    
    // Generate simulated cards from pages
    const cards = [];
    documentMeta.pagesText.forEach((p, idx) => {
      const words = p.text.split(/\s+/).filter(w => w.length > 6);
      const keyword = words[idx % words.length] || "Formula";
      const snippet = p.text.substring(0, 100) + "...";
      
      cards.push({
        category: "Extracted",
        front: `${keyword} (Context Page ${p.pageNum})`,
        back: `Concepts discussed on page ${p.pageNum}: "${snippet}"`
      });
    });
    
    return cards.slice(0, 10);
  }

  mockGeneratePodcast(documentMeta) {
    if (documentMeta.id === "preseed-thermo") {
      return [
        { "host": "Dave", "text": "Hi everyone! Welcome to another Deep Dive study session. Today, we are breaking down a foundational engineering subject: Thermodynamics. And I've got our engineering expert, Sarah, here with us." },
        { "host": "Sarah", "text": "Hi Dave! Yes, thermodynamics is the study of energy transfers. In simple terms: how heat, work, and temperature relate to each other in physical systems." },
        { "host": "Dave", "text": "So let's start with the basics. The First Law. I keep hearing it's about energy conservation." },
        { "host": "Sarah", "text": "Exactly. The First Law states energy cannot be created or destroyed, only transformed. Mathematically, it's Delta U equals Q minus W. The change in internal energy equals heat added minus work done by the system." },
        { "host": "Dave", "text": "Ah! So if I heat a gas cylinder, that energy either makes the gas molecules jump around faster, raising the internal energy, or it pushes a piston, doing mechanical work!" },
        { "host": "Sarah", "text": "Spot on, Dave! That is a perfect physical picture. But remember: while internal energy is a state function—meaning it only depends on the start and endpoints—heat and work are path functions. The path you take matters." },
        { "host": "Dave", "text": "Got it. Now, what about the Second Law? That's where entropy comes in, right? The general chaos of the universe?" },
        { "host": "Sarah", "text": "Yes, entropy is a measure of molecular disorder. The Second Law says the total entropy of an isolated system can never decrease over time. Things naturally get more disordered, and heat will never spontaneously flow from cold to hot." },
        { "host": "Dave", "text": "Makes sense. It explains why my hot cup of coffee cools down, but a cold cup never warms itself up! What about heat engines? Can we build a perfect engine?" },
        { "host": "Sarah", "text": "Unfortunately, no. The Second Law dictates that no engine can convert one hundred percent of heat into work. Sadi Carnot proved that the maximum efficiency limit is given by η equals 1 minus TC over TH, where TC is the cold reservoir and TH is the hot reservoir." },
        { "host": "Dave", "text": "Wow, so we are always limited by the temperatures of our reservoirs! That's a huge engineering constraint." },
        { "host": "Sarah", "text": "Exactly. In the real world, friction and other losses create even more entropy, making real engines even less efficient than the Carnot limit." }
      ];
    } else if (documentMeta.id === "preseed-circuits") {
      return [
        { "host": "Dave", "text": "Hey there! Welcome to the Deep Dive. Today we are exploring the world of circuit analysis. Sarah, where do we start when analyzing a circuit?" },
        { "host": "Sarah", "text": "Hi Dave! We start with the bedrock: Ohm's Law. It defines the linear relation between voltage, current, and resistance. Simply put: V equals I times R." },
        { "host": "Dave", "text": "Right, V equals I R. So voltage is the electric pressure, current is the flow of charge, and resistance is what opposes that flow." },
        { "host": "Sarah", "text": "Perfect analogy! Now, when we have complex networks of components, we use Kirchhoff's laws: KCL and KVL." },
        { "host": "Dave", "text": "Let's unpack KCL first. The Current Law." },
        { "host": "Sarah", "text": "KCL states that the sum of currents entering any node must equal zero. It represents the conservation of electric charge. What goes in must come out!" },
        { "host": "Dave", "text": "Right! And KVL? The Voltage Law?" },
        { "host": "Sarah", "text": "KVL says the sum of voltages around any closed loop must equal zero. This represents the conservation of energy. If you loop around a circuit and return to the same point, the net electrical potential difference is zero." },
        { "host": "Dave", "text": "That makes mathematical sense. It's like hiking a circular trail: whatever elevation you gain on the way up, you must lose on the way down." },
        { "host": "Sarah", "text": "Exactly! Now, what happens when we introduce operational amplifiers, or Op-Amps?" },
        { "host": "Dave", "text": "Ah, Op-Amps! They look like triangles in schematics and amplify small differences." },
        { "host": "Sarah", "text": "Yes! An ideal op-amp has infinite gain and input resistance. Under negative feedback, we use two golden rules: no current enters the inputs, and the voltage difference between the input terminals is forced to zero." }
      ];
    }

    const title = documentMeta.name;
    let allText = "";
    documentMeta.pagesText.forEach(p => allText += ` ${p.text}`);
    const words = allText.split(/\s+/).filter(w => w.length > 6);
    const keywords = [...new Set(words)].slice(0, 5);
    const mainTopic = keywords[0] || "Engineering";
    const subTopic1 = keywords[1] || "Systems";
    const subTopic2 = keywords[2] || "Calculations";

    return [
      { "host": "Dave", "text": `Hello and welcome! In today's session, we are exploring a document titled "${title}". I'm joined by Sarah to help us understand it.` },
      { "host": "Sarah", "text": `Hi Dave! Yes, this document covers some very important topics, particularly focusing on elements like ${mainTopic} and its practical applications.` },
      { "host": "Dave", "text": `Interesting. In the opening sections, the author spends a lot of time on the core definitions of ${mainTopic}. Why is that so crucial?` },
      { "host": "Sarah", "text": `Well, in engineering, establishing clear boundary definitions is everything. For instance, on Page 1, it emphasizes how these variables act as the building blocks for modeling the physical system.` },
      { "host": "Dave", "text": `I noticed that! And as we move deeper into the document, it transitions into analyzing ${subTopic1}.` },
      { "host": "Sarah", "text": `Right, because once you establish the boundaries, you need equations of state. The document uses ${subTopic1} to represent the rate changes or balance equations within the system boundaries.` },
      { "host": "Dave", "text": `Ah! So it's about tracking how things flow in and out. That sounds like a conservation principle.` },
      { "host": "Sarah", "text": `Exactly. Whether it is charge, mass, or energy, conservation laws are the absolute law of physics. The calculations for ${subTopic2} shown later in the text demonstrate exactly how engineers apply this under real-world constraints.` },
      { "host": "Dave", "text": `This makes the complex math feel a lot more approachable. Thanks for breaking it down, Sarah!` },
      { "host": "Sarah", "text": `Anytime, Dave! It's all about connecting the equations to the physical behaviors they represent.` }
    ];
  }

  mockGenerateGuide(documentMeta, guideType) {
    if (guideType === "study-guide") {
      return `# Comprehensive Study Guide: ${documentMeta.name}

## 1. Executive Summary
This document provides a detailed overview of the core principles of engineering as applied to the topic. It establishes system boundaries, governing equations, and practical design methodologies.

## 2. Key Terms & Definitions
- **System**: The specific region of space or collection of matter under investigation.
- **Boundary**: The real or imaginary envelope enclosing the system, separating it from the surroundings.
- **State Variables**: Macroscopic properties (such as pressure, volume, temperature, voltage, current) that define the system's condition.

## 3. Core Equations & Formulas
- **Conservation Law**: \`Input - Output + Generation = Accumulation\`
- **Gradient Flux**: \`Flux = -D * dC/dx\` (Governs transfer rates under concentration gradients)

## 4. Review Questions
1. **What is the difference between a state function and a path function?**
   - State functions depend only on endpoints; path functions depend on the specific transition process.`;
    } else if (guideType === "faq") {
      return `# FAQ Sheet: ${documentMeta.name}

### Q1: What is the primary engineering objective of this text?
The text aims to model physical behaviors using conservation equations, allowing engineers to size components and predict system performance.

### Q2: Which boundaries or domains are assumed?
It assumes continuous, isotropic domains under steady-state or low-frequency conditions, neglecting high-order transient fluctuations unless specified.

### Q3: How do we apply these formulas to real-world designs?
By matching the boundary conditions (e.g., constant temperature, zero input current) to the physical constraints of the hardware.`;
    } else if (guideType === "timeline") {
      return `# Timeline of Conceptual Progression

- **Stage 1: System Definitions (Page 1)**: Introduction of the problem space, coordinates, and primitive variables.
- **Stage 2: Core Governing Laws (Pages 2-3)**: Implementation of conservation principles (first/second laws, circuit laws) that constrain the variables.
- **Stage 3: Component Models (Pages 4-5)**: Modeling specific components (engines, amplifiers, capacitors) within the network.
- **Stage 4: System Integration (Page 5+)**: Combining components into complete networks or cycles and calculating overall efficiency.`;
    } else {
      return `# Technical Briefing Document: ${documentMeta.name}

## 1. Overview
A technical brief outlining the physical parameters, operational constraints, and mathematical models required for design verification.

## 2. Key Constraints & Parameters
- **Primary Metrics**: System efficiency, power dissipation, or charge transfer rates.
- **Operational Boundaries**: Operating temperatures, voltage limits, or fluid pressures.

## 3. Engineering Trade-offs
- High efficiency requires extreme temperature gradients (Carnot) or high-quality components, which increase structural cost and size.
- Active components (like Op-Amps) require power supply rails and stability feedback loops to prevent oscillations.`;
    }
  }
}

export const geminiService = new GeminiService();
