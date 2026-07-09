/**
 * Firebase & LocalStorage Service.
 * Implements a dual-mode service: Sandbox (localStorage + pre-seeded data) and Live (Firebase Auth/Firestore/Storage).
 */

// Pre-seeded study materials for immediately testing features
export const PRESEEDED_DOCUMENTS = [
  {
    id: "preseed-thermo",
    name: "Thermodynamics_101_ME201.pdf",
    sizeBytes: 154200,
    uploadDate: new Date("2026-06-01").toISOString(),
    isMock: true,
    pageCount: 5,
    pagesText: [
      {
        pageNum: 1,
        text: "Chapter 1: Foundations of Thermodynamics. Thermodynamics is the branch of physics that deals with heat, work, and temperature, and their relation to energy, radiation, and physical properties of matter. The behavior of these quantities is governed by the four laws of thermodynamics which convey a quantitative description using measurable macroscopic physical quantities, but may be explained in terms of microscopic constituents by statistical mechanics. Key concepts include system boundaries, closed vs open systems, and state variables (pressure P, volume V, temperature T)."
      },
      {
        pageNum: 2,
        text: "Chapter 2: The First Law of Thermodynamics. The First Law, also known as the Law of Conservation of Energy, states that energy cannot be created or destroyed, only transformed from one form to another. For a closed system, the change in internal energy (ΔU) is equal to the heat added to the system (Q) minus the work done by the system (W): ΔU = Q - W. Internal energy is a state function, meaning it depends only on the current state of the system, not on the path taken to reach that state. Work and heat, however, are path functions."
      },
      {
        pageNum: 3,
        text: "Chapter 3: The Second Law of Thermodynamics. The Second Law of Thermodynamics states that the total entropy of an isolated system can never decrease over time. It explains the direction of natural processes. Entropy (S) is a measure of molecular disorder or randomness. Another formulation by Clausius states that heat cannot spontaneously flow from a cooler body to a warmer body. A heat engine converts thermal energy into mechanical work, but no engine can be 100% efficient due to unavoidable heat rejection to a cold reservoir."
      },
      {
        pageNum: 4,
        text: "Chapter 4: The Carnot Cycle. The Carnot cycle is a theoretical thermodynamic cycle proposed by Nicolas Léonard Sadi Carnot in 1824. It provides the upper limit on the efficiency that any classical thermodynamic engine can achieve during the conversion of heat into work. The cycle consists of four reversible processes: 1. Isothermal expansion (heat input QH at high temp TH), 2. Adiabatic expansion (temp drops from TH to TC), 3. Isothermal compression (heat rejection QC at low temp TC), and 4. Adiabatic compression (temp rises back to TH). Carnot efficiency is given by: η = 1 - TC/TH."
      },
      {
        pageNum: 5,
        text: "Chapter 5: Entropy and Heat Engines. In practical terms, entropy production is associated with irreversibility, such as friction or rapid expansion. Real heat engines (such as Otto, Diesel, or Rankine cycles) have efficiencies significantly lower than the Carnot limit. Refrigerators and heat pumps are heat engines operating in reverse, where work input is used to transfer heat from a cold zone to a hot zone. The Coefficient of Performance (COP) is used to measure their performance instead of efficiency."
      }
    ]
  },
  {
    id: "preseed-circuits",
    name: "Linear_Circuit_Analysis_EE101.pdf",
    sizeBytes: 198500,
    uploadDate: new Date("2026-06-15").toISOString(),
    isMock: true,
    pageCount: 5,
    pagesText: [
      {
        pageNum: 1,
        text: "Unit 1: Basic Electrical Quantities and Ohm's Law. In electrical engineering, circuit analysis is the process of finding the voltages across and currents through all components in a network. Fundamental quantities are charge (Q, measured in coulombs), current (I = dq/dt, in amperes), voltage (V, in volts), and power (P = V * I, in watts). Ohm's Law states that the current through a conductor between two points is directly proportional to the voltage across the two points, written as: V = I * R, where R is the resistance (in ohms)."
      },
      {
        pageNum: 2,
        text: "Unit 2: Kirchhoff's Circuit Laws. Gustav Kirchhoff formulated two laws that are fundamental to circuit analysis: 1. Kirchhoff's Current Law (KCL): The algebraic sum of currents entering any node in a circuit is zero. This is a statement of conservation of electric charge. 2. Kirchhoff's Voltage Law (KVL): The algebraic sum of the electrical potential differences (voltage) around any closed loop in a circuit is zero. This is a statement of conservation of energy."
      },
      {
        pageNum: 3,
        text: "Unit 3: Nodal and Mesh Analysis. Nodal analysis (node-voltage method) uses KCL to write node equations, where the unknowns are the node voltages relative to a reference node (ground). Mesh analysis (mesh-current method) uses KVL to write loop equations, where the unknowns are mesh currents that flow around independent loops. Resistor networks can be simplified using series/parallel combinations: R_series = R1 + R2, and 1/R_parallel = 1/R1 + 1/R2."
      },
      {
        pageNum: 4,
        text: "Unit 4: AC Circuit Analysis and Impedance. Alternating Current (AC) circuits involve voltages and currents that vary sinusoidally over time: v(t) = Vm * cos(ωt + φ). Steady-state AC analysis is simplified using phasors, which represent sinusoidal signals as complex numbers. Resistors, capacitors, and inductors oppose AC current. Impedance (Z) generalizes resistance to AC: Z_R = R, Z_L = jωL (inductive reactance), and Z_C = 1 / (jωC) (capacitive reactance), where j is the imaginary unit."
      },
      {
        pageNum: 5,
        text: "Unit 5: Operational Amplifiers (Op-Amps). An operational amplifier is an integrated circuit that can amplify weak electric signals. An ideal op-amp has: 1. Infinite input impedance (zero input current: I+ = I- = 0), 2. Zero output impedance, and 3. Infinite open-loop gain. In a negative feedback configuration, the op-amp adjusts its output to make the voltage difference between its input terminals zero: V+ = V-. Common configurations include the inverting amplifier, non-inverting amplifier, and summing amplifier."
      }
    ]
  },
  {
    id: "preseed-python",
    name: "Python_Programming_CS101.pdf",
    sizeBytes: 125400,
    uploadDate: new Date("2026-07-01").toISOString(),
    isMock: true,
    pageCount: 5,
    pagesText: [
      {
        pageNum: 1,
        text: "Chapter 1: Python Introduction & Basics. Python is an interpreted, high-level, general-purpose programming language. Created by Guido van Rossum and first released in 1991, Python's design philosophy emphasizes code readability with its notable use of significant whitespace. Its language constructs and object-oriented approach aim to help programmers write clear, logical code for small and large-scale projects. Python is dynamically typed and garbage-collected. Variables do not require explicit declaration and can change type. Basic operators include addition +, subtraction -, multiplication *, division /, floor division //, and exponentiation **."
      },
      {
        pageNum: 2,
        text: "Chapter 2: Control Flow & Indentation. Unlike many other languages that use curly braces {} to define blocks of code, Python uses indentation. Code blocks are structured with a colon (:) followed by indented lines (usually 4 spaces). Basic control structures include if-elif-else statements for branching, for loops for iterating over sequences (lists, ranges), and while loops for conditional execution. For example, a loop running five times is written as: for i in range(5): print(i). Python also supports loop control keywords like break and continue."
      },
      {
        pageNum: 3,
        text: "Chapter 3: Core Data Structures. Python provides several highly optimized, built-in collection data types. Lists are ordered, mutable sequences of elements written as [1, 2, 3]. Tuples are ordered, immutable sequences written as (1, 2, 3) which cannot be modified after creation. Dictionaries are unordered key-value pairs written as {'key': 'value'}, allowing fast lookups. Sets are unordered collections of unique elements written as {1, 2, 3}, supporting operations like union and intersection."
      },
      {
        pageNum: 4,
        text: "Chapter 4: Functions & Modular Programming. Functions in Python are first-class citizens, meaning they can be passed as arguments, returned from other functions, and assigned to variables. They are defined using the def keyword. For example: def greet(name): return 'Hello ' + name. Functions support default argument values, keyword arguments (*args and **kwargs for variable arguments), and lambda functions for inline anonymous single-expression tasks: square = lambda x: x * x."
      },
      {
        pageNum: 5,
        text: "Chapter 5: NumPy & Pandas. NumPy is the core library for scientific computing in Python, providing support for large, multi-dimensional arrays and matrices, along with mathematical functions to operate on them: import numpy as np. Pandas is a data manipulation library providing high-performance, easy-to-use data structures like Series (1D) and DataFrames (2D tables) to perform operations on structured tabular data: import pandas as pd."
      }
    ]
  }
];

class FirebaseService {
  constructor() {
    this.mode = "sandbox"; // "sandbox" or "live"
    this.config = null;
    
    // Live Firebase references
    this.app = null;
    this.db = null;
    this.storage = null;
    this.auth = null;
    this.currentUser = { uid: "sandbox-user", name: "Guest Student", role: "student" };
    
    // Seed localStorage if empty
    this.initMockDatabase();
  }

  // Set up local storage seeds
  initMockDatabase() {
    if (!localStorage.getItem("study_docs")) {
      localStorage.setItem("study_docs", JSON.stringify([]));
    }
    if (!localStorage.getItem("qa_history")) {
      localStorage.setItem("qa_history", JSON.stringify([]));
    }
    if (!localStorage.getItem("quizzes")) {
      localStorage.setItem("quizzes", JSON.stringify([]));
    }
    if (!localStorage.getItem("cards_mastery")) {
      localStorage.setItem("cards_mastery", JSON.stringify({}));
    }
    if (!localStorage.getItem("shared_library")) {
      // Pre-seed some library entries
      const initialLibrary = [
        {
          id: "shared-1",
          docId: "preseed-thermo",
          title: "Thermodynamics I - Comprehensive Lecture Notes",
          description: "Detailed textbook chapters covering the first & second laws of thermodynamics, Carnot cycle, and entropy calculations. Perfect for midterms.",
          category: "Mechanical",
          uploaderName: "Alex Mercer",
          uploaderId: "student-alex",
          uploadDate: new Date("2026-06-20").toISOString(),
          upvotes: 42,
          upvotedBy: ["student-bob", "student-clara"]
        },
        {
          id: "shared-2",
          docId: "preseed-circuits",
          title: "EE101 AC Circuits & Op-Amps Crib Sheet",
          description: "A high-yield summary sheet covering Kirchhoff's laws, phasor diagrams, AC impedance formulas, and ideal Op-Amp formulas.",
          category: "Electrical",
          uploaderName: "Elena Rostova",
          uploaderId: "student-elena",
          uploadDate: new Date("2026-06-25").toISOString(),
          upvotes: 28,
          upvotedBy: ["student-bob"]
        }
      ];
      localStorage.setItem("shared_library", JSON.stringify(initialLibrary));
    }
  }

  /**
   * Initializes the service mode
   */
  async setConfig(mode, firebaseConfig = null) {
    this.mode = mode;
    
    if (mode === "live" && firebaseConfig) {
      try {
        this.config = firebaseConfig;
        
        // Dynamic imports for Firebase SDKs to avoid crash in sandbox mode
        const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js");
        const { getFirestore } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const { getStorage } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js");
        const { getAuth, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js");

        this.app = initializeApp(firebaseConfig);
        this.db = getFirestore(this.app);
        this.storage = getStorage(this.app);
        this.auth = getAuth(this.app);

        // Sign in anonymously for simple demo setup
        const userCredential = await signInAnonymously(this.auth);
        this.currentUser = {
          uid: userCredential.user.uid,
          name: "Live Student (" + userCredential.user.uid.substring(0, 5) + ")",
          role: localStorage.getItem("user_role") || "student"
        };
        console.log("Firebase initialized successfully in live mode.");
        return true;
      } catch (err) {
        console.error("Failed to initialize Firebase Live Mode:", err);
        this.mode = "sandbox";
        throw err;
      }
    } else {
      this.mode = "sandbox";
      this.currentUser = {
        uid: "sandbox-user",
        name: "Guest Student",
        role: localStorage.getItem("user_role") || "student"
      };
      return true;
    }
  }

  setRole(role) {
    this.currentUser.role = role;
    localStorage.setItem("user_role", role);
  }

  getRole() {
    return this.currentUser.role;
  }

  /**
   * Fetch all study documents
   */
  async getDocuments() {
    const localUploaded = JSON.parse(localStorage.getItem("study_docs") || "[]");
    const merged = [...PRESEEDED_DOCUMENTS, ...localUploaded];
    
    if (this.mode === "live" && this.db) {
      try {
        const { collection, getDocs, query, where } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const q = query(collection(this.db, "documents"), where("userId", "==", this.currentUser.uid));
        const querySnapshot = await getDocs(q);
        
        querySnapshot.forEach((docSnap) => {
          const docData = docSnap.data();
          // Avoid duplicate display of pre-seeded or already added documents
          if (!merged.some(d => d.id === docSnap.id)) {
            merged.push({
              id: docSnap.id,
              name: docData.name,
              sizeBytes: docData.sizeBytes,
              uploadDate: docData.uploadDate,
              pageCount: docData.pageCount,
              pagesText: docData.pagesText,
              isMock: false
            });
          }
        });
      } catch (err) {
        console.error("Error loading Firestore documents, falling back to local files:", err);
      }
    }
    
    return merged;
  }

  /**
   * Add a new document metadata + text
   */
  async addDocument(name, sizeBytes, pageCount, pagesText, fileBlob = null, onProgress = null) {
    const newId = "doc-" + Date.now();
    const docMeta = {
      id: newId,
      name,
      sizeBytes,
      uploadDate: new Date().toISOString(),
      pageCount,
      pagesText,
      isMock: this.mode === "sandbox"
    };

    if (this.mode === "live" && this.db) {
      try {
        const { collection, doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        
        // If file blob exists, upload it to Firebase Storage
        let downloadUrl = "";
        if (fileBlob && this.storage) {
          const { ref, uploadBytesResumable, getDownloadURL } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js");
          const storageRef = ref(this.storage, `pdfs/${this.currentUser.uid}/${newId}_${name}`);
          const uploadTask = uploadBytesResumable(storageRef, fileBlob);

          await new Promise((resolve, reject) => {
            uploadTask.on('state_changed', 
              (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                if (onProgress) onProgress(progress);
              }, 
              (error) => reject(error), 
              async () => {
                downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
                resolve();
              }
            );
          });
        }

        // Save doc metadata and texts directly into firestore
        const docRef = doc(collection(this.db, "documents"), newId);
        await setDoc(docRef, {
          name,
          sizeBytes,
          uploadDate: docMeta.uploadDate,
          pageCount,
          pagesText,
          userId: this.currentUser.uid,
          downloadUrl
        });
        
        return docMeta;
      } catch (err) {
        console.error("Firestore upload failed, fallback to local storage:", err);
      }
    }

    // Sandbox storage (base64 or just text list)
    const localUploaded = JSON.parse(localStorage.getItem("study_docs") || "[]");
    localUploaded.push(docMeta);
    localStorage.setItem("study_docs", JSON.stringify(localUploaded));
    if (onProgress) onProgress(100);
    return docMeta;
  }

  /**
   * Save QA Session history
   */
  async saveQASession(docId, question, answer, difficulty, citations) {
    const session = {
      id: "qa-" + Date.now(),
      docId,
      question,
      answer,
      difficulty,
      citations,
      timestamp: new Date().toISOString()
    };

    if (this.mode === "live" && this.db) {
      try {
        const { collection, addDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        await addDoc(collection(this.db, "qa_history"), {
          ...session,
          userId: this.currentUser.uid
        });
        return session;
      } catch (err) {
        console.error("Failed to write to firestore history:", err);
      }
    }

    const history = JSON.parse(localStorage.getItem("qa_history") || "[]");
    history.push(session);
    localStorage.setItem("qa_history", JSON.stringify(history));
    return session;
  }

  /**
   * Get Q&A history
   */
  async getQAHistory(docId) {
    if (this.mode === "live" && this.db) {
      try {
        const { collection, getDocs, query, where, orderBy } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const q = query(
          collection(this.db, "qa_history"), 
          where("userId", "==", this.currentUser.uid),
          where("docId", "==", docId)
        );
        const querySnapshot = await getDocs(q);
        const results = [];
        querySnapshot.forEach((docSnap) => {
          results.push(docSnap.data());
        });
        // Sort manually by timestamp
        return results.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      } catch (err) {
        console.error("Firestore history fetch failed:", err);
      }
    }

    const history = JSON.parse(localStorage.getItem("qa_history") || "[]");
    return history.filter(item => item.docId === docId);
  }

  /**
   * Clear Q&A History
   */
  async clearQAHistory(docId) {
    if (this.mode === "live" && this.db) {
      try {
        const { collection, getDocs, query, where, deleteDoc, doc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const q = query(
          collection(this.db, "qa_history"),
          where("userId", "==", this.currentUser.uid),
          where("docId", "==", docId)
        );
        const querySnapshot = await getDocs(q);
        const deletePromises = [];
        querySnapshot.forEach((docSnap) => {
          deletePromises.push(deleteDoc(doc(this.db, "qa_history", docSnap.id)));
        });
        await Promise.all(deletePromises);
        return;
      } catch (err) {
        console.error("Firestore history clear failed:", err);
      }
    }

    let history = JSON.parse(localStorage.getItem("qa_history") || "[]");
    history = history.filter(item => item.docId !== docId);
    localStorage.setItem("qa_history", JSON.stringify(history));
  }

  /**
   * Publish notes to the Shared Library
   */
  async publishDocument(docId, title, category, description) {
    const docs = await this.getDocuments();
    const docMeta = docs.find(d => d.id === docId);
    if (!docMeta) throw new Error("Document not found.");

    const sharedItem = {
      id: "shared-" + Date.now(),
      docId: docMeta.id,
      title,
      description,
      category,
      uploaderName: this.currentUser.name,
      uploaderId: this.currentUser.uid,
      uploadDate: new Date().toISOString(),
      upvotes: 0,
      upvotedBy: []
    };

    if (this.mode === "live" && this.db) {
      try {
        const { collection, doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        // Save the shared item, including the pagesText of the parent document so other students can study it!
        await setDoc(doc(collection(this.db, "shared_library"), sharedItem.id), {
          ...sharedItem,
          pagesText: docMeta.pagesText,
          name: docMeta.name,
          sizeBytes: docMeta.sizeBytes,
          pageCount: docMeta.pageCount
        });
        return sharedItem;
      } catch (err) {
        console.error("Firestore publish failed:", err);
      }
    }

    const sharedList = JSON.parse(localStorage.getItem("shared_library") || "[]");
    sharedList.push(sharedItem);
    localStorage.setItem("shared_library", JSON.stringify(sharedList));
    return sharedItem;
  }

  /**
   * Get all shared notes from the community library
   */
  async getSharedLibrary(category = "all", searchQuery = "") {
    let items = [];

    if (this.mode === "live" && this.db) {
      try {
        const { collection, getDocs } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const querySnapshot = await getDocs(collection(this.db, "shared_library"));
        querySnapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() });
        });
      } catch (err) {
        console.error("Firestore library fetch failed, using local library:", err);
        items = JSON.parse(localStorage.getItem("shared_library") || "[]");
      }
    } else {
      items = JSON.parse(localStorage.getItem("shared_library") || "[]");
    }

    // Filter by category
    if (category !== "all") {
      items = items.filter(item => item.category === category);
    }

    // Filter by search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(item => 
        item.title.toLowerCase().includes(q) || 
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.uploaderName.toLowerCase().includes(q)
      );
    }

    // Sort by upvotes (descending)
    return items.sort((a, b) => b.upvotes - a.upvotes);
  }

  /**
   * Upvote a shared document
   */
  async upvoteDocument(sharedId) {
    if (this.mode === "live" && this.db) {
      try {
        const { doc, runTransaction } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        const sfDocRef = doc(this.db, "shared_library", sharedId);
        
        await runTransaction(this.db, async (transaction) => {
          const sfDoc = await transaction.get(sfDocRef);
          if (!sfDoc.exists()) {
            throw "Document does not exist in library!";
          }

          const data = sfDoc.data();
          const upvotedBy = data.upvotedBy || [];
          const idx = upvotedBy.indexOf(this.currentUser.uid);
          
          let upvotes = data.upvotes || 0;
          if (idx === -1) {
            upvotedBy.push(this.currentUser.uid);
            upvotes += 1;
          } else {
            upvotedBy.splice(idx, 1);
            upvotes -= 1;
          }

          transaction.update(sfDocRef, { upvotes, upvotedBy });
        });
        return true;
      } catch (err) {
        console.error("Firestore upvote transaction failed:", err);
      }
    }

    // Local library upvotes
    const sharedList = JSON.parse(localStorage.getItem("shared_library") || "[]");
    const item = sharedList.find(i => i.id === sharedId);
    if (item) {
      item.upvotedBy = item.upvotedBy || [];
      const idx = item.upvotedBy.indexOf(this.currentUser.uid);
      if (idx === -1) {
        item.upvotedBy.push(this.currentUser.uid);
        item.upvotes += 1;
      } else {
        item.upvotedBy.splice(idx, 1);
        item.upvotes -= 1;
      }
      localStorage.setItem("shared_library", JSON.stringify(sharedList));
      return true;
    }
    return false;
  }

  /**
   * Delete a shared library item (Moderator only)
   */
  async deleteSharedItem(sharedId) {
    if (this.currentUser.role !== "moderator") {
      throw new Error("Access Denied: Only moderators can manage the shared library.");
    }

    if (this.mode === "live" && this.db) {
      try {
        const { doc, deleteDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        await deleteDoc(doc(this.db, "shared_library", sharedId));
        return true;
      } catch (err) {
        console.error("Firestore deletion failed:", err);
      }
    }

    let sharedList = JSON.parse(localStorage.getItem("shared_library") || "[]");
    sharedList = sharedList.filter(i => i.id !== sharedId);
    localStorage.setItem("shared_library", JSON.stringify(sharedList));
    return true;
  }

  /**
   * Save a generated quiz session score
   */
  saveQuizResult(docId, score, totalQuestions, details) {
    const quizResult = {
      id: "quiz-" + Date.now(),
      docId,
      score,
      totalQuestions,
      details,
      timestamp: new Date().toISOString()
    };
    const quizzes = JSON.parse(localStorage.getItem("quizzes") || "[]");
    quizzes.push(quizResult);
    localStorage.setItem("quizzes", JSON.stringify(quizzes));
    return quizResult;
  }

  getQuizCount() {
    return JSON.parse(localStorage.getItem("quizzes") || "[]").length;
  }

  // Load a document from shared library down to student's my documents list
  async downloadSharedDocument(sharedItem) {
    const docs = await this.getDocuments();
    if (docs.some(d => d.id === sharedItem.docId)) {
      return false; // Already downloaded
    }

    // Construct local metadata
    const docMeta = {
      id: sharedItem.docId,
      name: sharedItem.name || (sharedItem.title + ".pdf"),
      sizeBytes: sharedItem.sizeBytes || 100000,
      uploadDate: new Date().toISOString(),
      pageCount: sharedItem.pageCount || 1,
      pagesText: sharedItem.pagesText || [{ pageNum: 1, text: sharedItem.description }],
      isMock: this.mode === "sandbox"
    };

    if (this.mode === "live" && this.db) {
      try {
        const { collection, doc, setDoc } = await import("https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js");
        await setDoc(doc(collection(this.db, "documents"), docMeta.id), {
          name: docMeta.name,
          sizeBytes: docMeta.sizeBytes,
          uploadDate: docMeta.uploadDate,
          pageCount: docMeta.pageCount,
          pagesText: docMeta.pagesText,
          userId: this.currentUser.uid
        });
        return docMeta;
      } catch (err) {
        console.error("Failed to sync shared doc to personal firestore, using local fallback:", err);
      }
    }

    const localUploaded = JSON.parse(localStorage.getItem("study_docs") || "[]");
    localUploaded.push(docMeta);
    localStorage.setItem("study_docs", JSON.stringify(localUploaded));
    return docMeta;
  }
}

export const firebaseService = new FirebaseService();
