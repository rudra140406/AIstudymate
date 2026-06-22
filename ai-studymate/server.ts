import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Set up server-side Gemini client
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

app.use(express.json());

// API: Health probe
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "AI StudyMate Engine is fully compiled and active." });
});

// API: Generate Diagnostic Test
app.post("/api/diagnostics/generate", async (req, res) => {
  try {
    const { branch, semester, subjects } = req.body;
    
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0) {
      return res.status(400).json({ error: "Please provide a non-empty array of subjects." });
    }

    const prompt = `Generate a rigorous engineering diagnostic assessment test of exactly 8 multiple-choice questions for a student in Branch "${branch}", Semester "${semester}". 
The test must cover the following subjects: ${subjects.join(", ")}.
Distribute the questions evenly across these subjects. Design them to test conceptual fundamentals, common mistakes, and technical logic.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert engineering professor. Generate diagnostic quizzes in a structured, clean JSON format. Each question should have 4 options and test deep fundamentals. Avoid overly simple definitions.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "An array of 8 multiple choice diagnostic questions matching the subjects requested.",
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING, description: "Unique identifier like 'q-1'" },
              subject: { type: Type.STRING, description: "The specific subject of the question (e.g. Operating Systems)" },
              question: { type: Type.STRING, description: "The conceptual multiple choice question." },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Array of exactly 4 plausible engineering-level answer choices."
              },
              correctOptionIndex: { type: Type.INTEGER, description: "The 0-based index of the correct answer (0 to 3)." },
              explanation: { type: Type.STRING, description: "A highly concise step-by-step technical explanation on why that choice is the correct answer." }
            },
            required: ["id", "subject", "question", "options", "correctOptionIndex", "explanation"]
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    res.json({ questions: data });
  } catch (error) {
    console.error("Error generating diagnostic quiz:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to generate assessment" });
  }
});

// API: Generate Custom Study Plan
app.post("/api/study-plan/generate", async (req, res) => {
  try {
    const { branch, semester, subjects, initialScores, goals } = req.body;

    const scoresStr = Object.entries(initialScores || {})
      .map(([sub, score]) => `${sub}: ${score}%`)
      .join(", ");

    const prompt = `Generate an optimized study plan for a student in "${branch}" (Semester ${semester}) aiming to achieve: "${goals}".
The student's diagnostic/prior subject mastery scores are: ${scoresStr}.
Identify weak areas (scores below 65%) and prioritize them. Balanced study distribution should focus more study time on weaker subjects, and maintain baseline prep for stronger ones.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an elite academic tutor. Create organized, adaptive study schedules. Guide students with professional encouragement. Do not suggest impossible study regimes; instead, propose realistic, high-efficiency block hours.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            weeklySummary: { type: Type.STRING, description: "A personalized 2-sentence feedback discussing their diagnostic results, strengths, and priority areas." },
            schedule: {
              type: Type.ARRAY,
              description: "A comprehensive weekly plan from Monday to Saturday.",
              items: {
                type: Type.OBJECT,
                properties: {
                  dayName: { type: Type.STRING, description: "E.g., Monday, Tuesday..." },
                  focusedSubject: { type: Type.STRING, description: "The subject targeted for this day." },
                  durationMinutes: { type: Type.INTEGER, description: "Recommended focus study block duration in minutes (e.g., 90, 120)." },
                  topicToLearn: { type: Type.STRING, description: "The target subtopic or core concept to master." },
                  tasks: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "3-4 actionable steps for the day, such as 'Diagram process states', 'Solve 3 normal form exercises'."
                  }
                },
                required: ["dayName", "focusedSubject", "durationMinutes", "topicToLearn", "tasks"]
              }
            },
            coachingTips: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 3 distinct, practical engineering study/exam-taking tactics customized based on their weak topics."
            }
          },
          required: ["weeklySummary", "schedule", "coachingTips"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json({ plan: data });
  } catch (error) {
    console.error("Error generating study plan:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to generate study plan" });
  }
});

// API: AI Tutor Chatbot
app.post("/api/tutor/chat", async (req, res) => {
  try {
    const { history, message, context } = req.body;

    const chatHistory = (history || []).map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    const systemPrompt = `You are "AI StudyMate Tutor", a brilliant engineering academic helper. 
Your goal is to explain complex computer engineering and other engineering concepts clearly, with step-by-step logic, code structures, or ascii schemas if applicable.
Keep answers structured. Use bullet points and clean headers.
Student details: Branch ${context?.branch || "General Engineering"}, Semester ${context?.semester || "Undergrad"}. Weak areas: ${JSON.stringify(context?.weaknesses || [])}.
Keep your explanations conceptually deep but accessible, never patronizing. Use formatting cleanly.`;

    const chatClient = ai.chats.create({
      model: "gemini-3.5-flash",
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    // Feed in previous messages if any (to retain history)
    // Wait, let's verify if `chatClient.history` can be seeded or if we just send the conversation in a single block.
    // Standard chats.create from @google/genai supports seed history:
    // const chat = ai.chats.create({ history: [...] });
    // Let's seed it:
    const finalChat = ai.chats.create({
      model: "gemini-3.5-flash",
      history: chatHistory,
      config: {
        systemInstruction: systemPrompt,
        temperature: 0.7,
      }
    });

    const chatResponse = await finalChat.sendMessage({ message: message });
    res.json({ reply: chatResponse.text });
  } catch (error) {
    console.error("Tutor chat failed:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Tutor assistance unavailable" });
  }
});

// API: Custom Quiz Generator
app.post("/api/quiz/generate", async (req, res) => {
  try {
    const { topic, subject } = req.body;

    if (!topic) {
      return res.status(400).json({ error: "Please specify a topic to generate a quiz." });
    }

    const prompt = `Generate a dedicated, highly targeted practice quiz of exactly 5 multiple choice questions on the engineering topic "${topic}" in the subject "${subject || 'Engineering'}".
Design questions of increasing difficulty. Focus on critical thinking, algorithmic logic, and fundamental paradigms.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an engineering examiner. Generate excellent, targeted testing questions with detailed explanations. Output strictly in structural JSON schema format.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "Array of exactly 5 unique multiple choice quiz questions on the specified topic.",
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER, description: "A 1-based index score" },
              question: { type: Type.STRING, description: "The quiz question." },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Exactly 4 options."
              },
              correctIndex: { type: Type.INTEGER, description: "Index of correct option in options array (0 to 3)." },
              explanation: { type: Type.STRING, description: "A rich explanation of why it is right and why the other choices are incorrect definitions." }
            },
            required: ["id", "question", "options", "correctIndex", "explanation"]
          }
        }
      }
    });

    const data = JSON.parse(response.text || "[]");
    res.json({ quiz: data });
  } catch (error) {
    console.error("Error generating quiz:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to compile custom quiz" });
  }
});

// API: Recommender / Cheat-sheet Generator
app.post("/api/resources/recommend", async (req, res) => {
  try {
    const { topic, subject } = req.body;

    const prompt = `Develop a targeted engineering masterclass study card and personalized resources list for the topic "${topic}" (Subject: "${subject}").
Provide an academic summary, key definitions/formulas, textbooks reference, and highly searchable high-yield YouTube search terms.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an elite academic curator. Detail specific textbooks, formulas, and visual search tags to optimize student performance.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topicName: { type: Type.STRING },
            academicSummary: { type: Type.STRING, description: "A beautifully clear 3-sentence summary of the core concepts, working rules, and purpose." },
            coreDefinitions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Array of exactly 3 crucial mathematical/logical definitions or formulas (e.g., 'Page Fault Query Ratio = Pf / Total references')."
            },
            textbooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "E.g., Operating System Concepts by Galvin" },
                  targetSection: { type: Type.STRING, description: "E.g., Chapter 8.4: Page Replacement Strategies" }
                },
                required: ["title", "targetSection"]
              }
            },
            searchTags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 precise search terms to find excellent educational videos (e.g. 'Bankers Algorithm resource allocation trace gate Smasher')."
            },
            mindsetChallenge: { type: Type.STRING, description: "A practical practice prompt for the student to write down, draw, or implement to consolidate understanding." }
          },
          required: ["topicName", "academicSummary", "coreDefinitions", "textbooks", "searchTags", "mindsetChallenge"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json({ resources: data });
  } catch (error) {
    console.error("Error generating resource recommendations:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to load curated resources" });
  }
});

// API: Predicted Grades and Analytics feedback
app.post("/api/predict/performance", async (req, res) => {
  try {
    const { historyData, diagnosticScore, totalHours, studyStrengthBySubject } = req.body;

    const prompt = `Analyze a college engineering student's study statistics to predict exam performance and supply advice:
- Diagnostic Average Assessment Score: ${diagnosticScore}%
- Total Recorded Study Hours: ${totalHours} hours
- Subject Mastery / Strengths: ${JSON.stringify(studyStrengthBySubject || {})}
- Historical quiz logs: ${JSON.stringify(historyData || [])}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a quantitative academic auditor. Use statistical patterns of revision frequency, baseline score metrics, and total logged hours to yield professional grade-performance predictions and targeted improvement metrics.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            predictedExamScore: { type: Type.INTEGER, description: "Plausible predicted score out of 100 on their upcoming final engineering exams (typically 40-100)." },
            gradeTier: { type: Type.STRING, description: "The predicted scale tier (e.g. 'A (Excellent)', 'B (Good)', 'C (Satisfactory)', 'D (Borderline/Warning)')." },
            riskLevel: { type: Type.STRING, description: "Confidence/Risk state: 'Low Risk', 'Moderate Risk', 'High Risk'" },
            quantitativeBreakdown: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "A bulleted breakdown of why this score is predicted (e.g., '15 hrs study logged meets ideal revision thresholds', 'DBMS diagnostic at 45% represents serious vulnerability')."
            },
            remedialRoadmap: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 2 targeted operational actions to immediately raise their score prediction by 5-10%."
            }
          },
          required: ["predictedExamScore", "gradeTier", "riskLevel", "quantitativeBreakdown", "remedialRoadmap"]
        }
      }
    });

    const data = JSON.parse(response.text || "{}");
    res.json({ prediction: data });
  } catch (error) {
    console.error("Performance prediction failed:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Grade analysis prediction failing" });
  }
});

// Set up Vite development server middleware / static file configuration
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware registered successfully.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production assets from client build directory.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI StudyMate engine running on http://localhost:${PORT}`);
  });
}

startServer();
