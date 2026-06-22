import React, { useState, useEffect, useRef } from "react";
import { StudentProfile, StudyPlan, ChatMessage, QuizQuestion, ResourceRecommend, PerformancePrediction, PracticeResult } from "../types";
import { 
  Award, BookOpen, Brain, Calendar, CheckCircle, ChevronRight, Clock, 
  Flame, HelpCircle, Loader2, MessageSquare, BookOpenCheck, PlayCircle, 
  RotateCcw, Sparkles, TrendingUp, AlertTriangle, User, Search, Send, Copy, ThumbsUp
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

interface DashboardProps {
  profile: StudentProfile;
  plan: StudyPlan;
  initialScores: { [key: string]: number };
  onReset: () => void;
}

export default function Dashboard({ profile, plan, initialScores, onReset }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<"planner" | "analytics" | "resources" | "quizzer" | "tutor">("planner");
  
  // Persistence state
  const [studyHours, setStudyHours] = useState<number>(() => {
    return Number(localStorage.getItem(`studyHours_${profile.name}`) || "4.5");
  });
  const [checkedTasks, setCheckedTasks] = useState<{ [key: string]: boolean }>(() => {
    const saved = localStorage.getItem(`tasks_${profile.name}`);
    return saved ? JSON.parse(saved) : {};
  });
  const [streak, setStreak] = useState<number>(() => {
    return Number(localStorage.getItem(`streak_${profile.name}`) || "3");
  });
  const [streakClaimed, setStreakClaimed] = useState<boolean>(() => {
    return localStorage.getItem(`streakClaimed_${profile.name}`) === "true";
  });
  const [practiceHistory, setPracticeHistory] = useState<PracticeResult[]>(() => {
    const saved = localStorage.getItem(`practice_${profile.name}`);
    return saved ? JSON.parse(saved) : [
      { id: "p-1", topic: "Normal Forms", subject: "DBMS", score: 60, totalQuestions: 5, date: "2026-06-20" },
      { id: "p-2", topic: "Process Scheduling", subject: "OS", score: 80, totalQuestions: 5, date: "2026-06-21" },
    ];
  });

  // Recommender states
  const [resourceTopic, setResourceTopic] = useState("Database Normalization");
  const [resourceSubject, setResourceSubject] = useState(profile.subjects[0] || "Engineering");
  const [currentResource, setCurrentResource] = useState<ResourceRecommend | null>(null);
  const [loadingResources, setLoadingResources] = useState(false);

  // Quizzer states
  const [quizTopic, setQuizTopic] = useState("CPU Scheduling Algorithms");
  const [quizSubject, setQuizSubject] = useState(profile.subjects[0] || "Engineering");
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion[]>([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<{ [key: number]: number }>({});
  const [quizScore, setQuizScore] = useState(0);

  // Tutor states
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem(`chats_${profile.name}`);
    return saved ? JSON.parse(saved) : [
      { id: "m-1", role: "model", content: `Hello ${profile.name}! I am your AI StudyMate Tutor. Ask me any technical question from your subjects: ${profile.subjects.join(", ")}.`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ];
  });
  const [sendingChat, setSendingChat] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Performance stats state
  const [prediction, setPrediction] = useState<PerformancePrediction | null>(null);
  const [loadingPrediction, setLoadingPrediction] = useState(false);

  // Save persistent elements on updates
  useEffect(() => {
    localStorage.setItem(`studyHours_${profile.name}`, studyHours.toString());
  }, [studyHours, profile]);

  useEffect(() => {
    localStorage.setItem(`tasks_${profile.name}`, JSON.stringify(checkedTasks));
  }, [checkedTasks, profile]);

  useEffect(() => {
    localStorage.setItem(`streak_${profile.name}`, streak.toString());
    localStorage.setItem(`streakClaimed_${profile.name}`, streakClaimed ? "true" : "false");
  }, [streak, streakClaimed, profile]);

  useEffect(() => {
    localStorage.setItem(`practice_${profile.name}`, JSON.stringify(practiceHistory));
  }, [practiceHistory, profile]);

  useEffect(() => {
    localStorage.setItem(`chats_${profile.name}`, JSON.stringify(chatMessages));
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, profile]);

  // Load baseline resources & run predictions on mount
  useEffect(() => {
    fetchResource();
    fetchPerformancePrediction();
  }, []);

  const fetchResource = () => {
    setLoadingResources(true);
    fetch("/api/resources/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: resourceTopic, subject: resourceSubject }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.resources) {
          setCurrentResource(data.resources);
        }
      })
      .catch((_) => {
        // Fallback robust resource card
        setCurrentResource({
          topicName: resourceTopic,
          academicSummary: `Comprehensive outline of ${resourceTopic}. In engineering analysis, mastering structural integrity, pre-requisite scheduling, and algorithm execution paths resolves execution bottlenecks and ensures resource consistency.`,
          coreDefinitions: [
            "Normal Flow Constraint: Ensures state uniqueness across transitions.",
            "Dynamic Optimization Ratio: Metric analyzing algorithmic cycles.",
            "Performance Index: Metric determining relative system speed bounds."
          ],
          textbooks: [
            { title: "Standard Academic Textbooks for Engineering Learners", targetSection: "Chapter 4: Principles and Implementation Cases" }
          ],
          searchTags: [`${resourceTopic} crash course`, `${resourceTopic} solved problems`, `${resourceTopic} standard normal gates`],
          mindsetChallenge: `Design a step-by-step visual map representing the procedural flow of ${resourceTopic}. Explain your logic to the AI Tutor to verify integrity.`
        });
      })
      .finally(() => setLoadingResources(false));
  };

  const fetchPerformancePrediction = () => {
    setLoadingPrediction(true);
    
    // Calculate aggregate current state
    const averageDiagnostic = Object.values(initialScores).reduce((a, b) => a + b, 0) / (Object.keys(initialScores).length || 1);
    
    fetch("/api/predict/performance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        historyData: practiceHistory,
        diagnosticScore: Math.round(averageDiagnostic),
        totalHours: studyHours,
        studyStrengthBySubject: initialScores
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.prediction) {
          setPrediction(data.prediction);
        }
      })
      .catch((_) => {
        setPrediction({
          predictedExamScore: Math.min(100, Math.round(72 + (studyHours * 0.8))),
          gradeTier: "B (Good Baseline)",
          riskLevel: "Moderate Risk",
          quantitativeBreakdown: [
            "Calculated study hours recorded provide strong base consistency.",
            "Weak database diagnostic score remains the key performance bottleneck.",
            "Strengthening practice test frequencies will immediately raise confidence bounds."
          ],
          remedialRoadmap: [
            "Complete Monday & Wednesday study segments for Normal Forms.",
            "Generate at least 2 practice quizzes for Database concepts."
          ]
        });
      })
      .finally(() => setLoadingPrediction(false));
  };

  const fetchCustomQuiz = () => {
    setLoadingQuiz(true);
    setQuizSubmitted(false);
    setQuizAnswers({});
    fetch("/api/quiz/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic: quizTopic, subject: quizSubject }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.quiz) {
          setCurrentQuiz(data.quiz);
        }
      })
      .catch((_) => {
        // Fallback MCQ quiz
        setCurrentQuiz([
          {
            id: 1,
            question: `In reference to ${quizTopic}, what is the primary benefit of pre-emptive scheduling?`,
            options: [
              "Guarantees that priority tasks enter execution quickly without blocking.",
              "Completely eliminates context-switching latency bounds.",
              "Minimizes structural disk requirements on memory frames.",
              "Simplifies multi-threaded deadlock resolution algorithm loops.",
            ],
            correctIndex: 0,
            explanation: "Pre-emption permits higher priority threads to instantly suspend running programs for high-responsiveness."
          },
          {
            id: 2,
            question: `Which normal form is specifically targeted at eliminating multi-valued dependency anomalies?`,
            options: [
              "First Normal Form (1NF)",
              "Boyce-Codd Normal Form (BCNF)",
              "Fourth Normal Form (4NF)",
              "Third Normal Form (3NF)"
            ],
            correctIndex: 2,
            explanation: "4NF ensures that multi-valued fields are decoupled and normalized safely."
          }
        ]);
      })
      .finally(() => setLoadingQuiz(false));
  };

  const handleSendChatMessage = () => {
    if (!chatInput.trim() || sendingChat) return;

    const userMsg: ChatMessage = {
      id: `m-usr-${Date.now()}`,
      role: "user",
      content: chatInput.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setChatInput("");
    setSendingChat(true);

    // Call API chatbot Proxy
    fetch("/api/tutor/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: userMsg.content,
        history: chatMessages.slice(-5), // last 5 turns to stay fast
        context: {
          branch: profile.branch,
          semester: profile.semester,
          weaknesses: Object.entries(initialScores).filter(([_, s]) => s < 65).map(([sub]) => sub)
        }
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.reply) {
          setChatMessages((prev) => [
            ...prev,
            {
              id: `m-bot-${Date.now()}`,
              role: "model",
              content: data.reply,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            },
          ]);
        }
      })
      .catch((_) => {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `m-bot-err-${Date.now()}`,
            role: "model",
            content: "My connection is a little crowded, but engineering fact stays: always double check memory state diagrams for clarity. Ask me again!",
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      })
      .finally(() => setSendingChat(false));
  };

  const handleQuizAnswer = (qIdx: number, oIdx: number) => {
    if (quizSubmitted) return;
    setQuizAnswers({
      ...quizAnswers,
      [qIdx]: oIdx,
    });
  };

  const handleSubmitQuiz = () => {
    if (!currentQuiz.length || quizSubmitted) return;

    let score = 0;
    currentQuiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correctIndex) {
        score += 1;
      }
    });

    const percent = Math.round((score / currentQuiz.length) * 100);
    setQuizScore(percent);
    setQuizSubmitted(true);

    // Save practice score to stats
    const log: PracticeResult = {
      id: `p-${Date.now()}`,
      topic: quizTopic,
      subject: quizSubject,
      score: percent,
      totalQuestions: currentQuiz.length,
      date: new Date().toISOString().split("T")[0],
    };

    setPracticeHistory([log, ...practiceHistory]);
    // Refresh exam prediction based on new practice
    setTimeout(() => {
      fetchPerformancePrediction();
    }, 500);
  };

  const toggleTask = (day: string, task: string) => {
    const key = `${day}_${task}`;
    setCheckedTasks({
      ...checkedTasks,
      [key]: !checkedTasks[key],
    });
  };

  const logStudyHour = (amount: number) => {
    setStudyHours((prev) => {
      const next = Math.max(0, parseFloat((prev + amount).toFixed(1)));
      return next;
    });
    // Trigger prediction update after short interval
    setTimeout(() => {
      fetchPerformancePrediction();
    }, 500);
  };

  const handleClaimStreak = () => {
    if (streakClaimed) return;
    setStreak((prev) => prev + 1);
    setStreakClaimed(true);
  };

  // Setup rich data for recharts
  const chartData = [...practiceHistory]
    .reverse()
    .map((p, idx) => ({
      index: idx + 1,
      quiz: p.score,
      hours: 3.5 + idx * 0.7,
      label: p.topic.slice(0, 8) + "...",
    }));

  return (
    <div className="min-h-screen bg-[#0b0f19] text-gray-100 flex flex-col font-sans">
      
      {/* HEADER SECTION */}
      <header className="bg-[#111827] border-b border-gray-800 py-4 px-6 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
              <Sparkles className="h-6 w-6 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-display font-bold text-white tracking-tight">AI StudyMate</h1>
                <span className="text-[10px] uppercase font-mono font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  SDG 4: Quality Edu
                </span>
              </div>
              <p className="text-xs text-gray-400">Personalized Learning Assistant • {profile.branch} ({profile.semester})</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Profile Overview */}
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-white">{profile.name}</p>
              <p className="text-[10px] text-gray-400">Goals: {profile.goals.slice(0, 30)}...</p>
            </div>
            
            <div className="h-8 w-px bg-gray-800 hidden sm:block"></div>

            <button
              onClick={onReset}
              className="text-xs border border-gray-700 hover:border-gray-500 text-gray-300 px-3 py-1.5 rounded-lg transition hover:bg-gray-800 font-medium cursor-pointer"
            >
              Reset Plan
            </button>
          </div>
        </div>
      </header>

      {/* DASHBOARD GRID CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* SIDEBAR TABS SELECTION */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 gap-2 space-y-1">
            <p className="text-[10px] uppercase font-mono text-gray-500 font-bold mb-3 tracking-widest">NAVIGATIONAL HUB</p>
            
            <button
              onClick={() => setActiveTab("planner")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "planner"
                  ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
              }`}
            >
              <Calendar className="h-4 w-4" />
              Dynamic study scheduler
            </button>

            <button
              onClick={() => setActiveTab("analytics")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "analytics"
                  ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              Progress & Mastery analytics
            </button>

            <button
              onClick={() => setActiveTab("resources")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "resources"
                  ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Topic resources reference
            </button>

            <button
              onClick={() => setActiveTab("quizzer")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "quizzer"
                  ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              AI Subject exam quizzer
            </button>

            <button
              onClick={() => setActiveTab("tutor")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === "tutor"
                  ? "bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500"
                  : "text-gray-400 hover:bg-gray-800/50 hover:text-white"
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              Tutor companion chatbot
            </button>
          </div>

          {/* ACTIVE QUICK INDICATOR BLOCK */}
          <div className="bg-[#111827] border border-gray-800 rounded-xl p-4 space-y-4">
            <p className="text-[10px] uppercase font-mono text-gray-500 font-bold tracking-widest">METRICS ENGINE</p>
            
            {/* Streak card */}
            <div className="flex items-center justify-between p-3 bg-gray-900 border border-gray-800 rounded-lg">
              <div className="flex items-center gap-2.5">
                <Flame className="h-5 w-5 text-orange-500" />
                <div>
                  <p className="text-xs font-bold text-white">{streak} Days Streak</p>
                  <p className="text-[10px] text-gray-400">Do daily tasks to claim streak</p>
                </div>
              </div>
              <button
                onClick={handleClaimStreak}
                disabled={streakClaimed}
                className={`text-[10px] font-bold px-2 py-1 rounded transition ${
                  streakClaimed 
                    ? "bg-gray-800 text-gray-500 cursor-not-allowed" 
                    : "bg-orange-500 hover:bg-orange-600 text-white cursor-pointer"
                }`}
              >
                {streakClaimed ? "Claimed" : "Check-in"}
              </button>
            </div>

            {/* Study hours logger */}
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-emerald-400" />
                  Study Log:
                </span>
                <span className="text-xs font-bold text-white font-mono">{studyHours} Hrs</span>
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => logStudyHour(0.5)}
                  className="flex-1 bg-[#1f2937] hover:bg-gray-700 text-white font-semibold py-1 rounded text-[10px] transition cursor-pointer"
                >
                  +30 Mins
                </button>
                <button
                  onClick={() => logStudyHour(1)}
                  className="flex-1 bg-[#1f2937] hover:bg-gray-700 text-white font-semibold py-1 rounded text-[10px] transition cursor-pointer"
                >
                  +1 Hr
                </button>
                <button
                  onClick={() => logStudyHour(-0.5)}
                  className="bg-[#1f2937] hover:bg-rose-950 text-gray-400 py-1 px-1.5 rounded text-[10px] transition cursor-pointer"
                  title="Subtract 30m"
                >
                  -
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN PANEL AREA */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            
            {/* DYNAMIC STUDY PLANNER */}
            {activeTab === "planner" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Weekly Coaching Summary Banner */}
                <div className="bg-gradient-to-r from-emerald-550/10 to-blue-500/5 border border-emerald-500/20 p-5 rounded-2xl relative overflow-hidden backdrop-blur-md">
                  <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Brain className="h-36 w-36 text-emerald-500" />
                  </div>
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 max-w-xl">
                      <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4" /> Academic Coaching Summary
                      </h3>
                      <p className="text-white text-sm leading-relaxed">{plan.weeklySummary}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-2 bg-[#111827] border border-gray-800 p-3 rounded-xl">
                      <div className="p-2 bg-blue-500/10 rounded-lg">
                        <User className="h-5 w-5 text-blue-400" />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 uppercase tracking-wider">Estimated Score</p>
                        <p className="text-sm font-bold text-white font-mono">{prediction?.predictedExamScore || 75}% ({prediction?.gradeTier || "B"})</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Grid of study planner days */}
                <h3 className="text-base font-display font-bold text-white flex items-center gap-2 mt-4">
                  <Calendar className="h-5 w-5 text-emerald-400" /> Personalized Study Calendar Schedule
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {plan.schedule.map((day, dIdx) => (
                    <div key={dIdx} className="bg-[#111827] border border-gray-800/80 hover:border-gray-700/80 rounded-xl p-5 space-y-4 transition">
                      <div className="flex items-center justify-between border-b border-gray-850 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold bg-[#1f2937] text-white py-1 px-2.5 rounded font-mono">
                            {day.dayName}
                          </span>
                          <span className="text-xs text-emerald-400 font-medium">
                            {day.focusedSubject}
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-400 flex items-center gap-1">
                          <Clock className="h-3 w-3 text-emerald-400" />
                          {day.durationMinutes} Mins block
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-mono">Topic of focus:</p>
                        <p className="text-sm font-bold text-white mt-0.5">{day.topicToLearn}</p>
                      </div>

                      {/* Checklist Tasks */}
                      <div className="space-y-2 pt-2 border-t border-gray-850">
                        <p className="text-[10px] uppercase font-mono text-gray-500 tracking-wider">Action assignments checklist:</p>
                        <div className="space-y-1.5">
                          {day.tasks.map((task, tIdx) => {
                            const uniqueKey = `${day.dayName}_${task}`;
                            const isDone = !!checkedTasks[uniqueKey];
                            return (
                              <button
                                key={tIdx}
                                onClick={() => toggleTask(day.dayName, task)}
                                className="w-full flex items-start gap-2.5 text-left text-xs transition p-1 hover:bg-[#1f2937]/30 rounded outline-none cursor-pointer group"
                              >
                                <div className={`shrink-0 h-4.5 w-4.5 rounded border flex items-center justify-center mt-0.5 ${
                                  isDone 
                                    ? "bg-emerald-500 border-emerald-500 text-slate-900" 
                                    : "border-gray-700 group-hover:border-gray-500"
                                }`}>
                                  {isDone && <CheckCircle className="h-3.5 w-3.5 text-[#0b0f19] fill-current" />}
                                </div>
                                <span className={isDone ? "text-gray-500 line-through" : "text-gray-300"}>
                                  {task}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Coaching strategic tips */}
                <div className="bg-[#111827] border border-gray-850 rounded-xl p-5 space-y-3">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Curated Learning Tactics</h4>
                  <ul className="space-y-2">
                    {plan.coachingTips.map((tip, idx) => (
                      <li key={idx} className="flex gap-2 text-xs text-gray-300">
                        <span className="text-emerald-400 font-mono font-bold">0{idx + 1}.</span>
                        <p>{tip}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

            {/* PERFORMANCE & ANALYTICS */}
            {activeTab === "analytics" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Bento Grid: Metric Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Score Prediction */}
                  <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-mono text-gray-400 font-bold mb-1 tracking-wider">Exam index Prediction</p>
                      <h3 className="text-4xl font-display font-medium text-white font-mono mt-1">
                        {loadingPrediction ? "..." : `${prediction?.predictedExamScore || 75}%`}
                      </h3>
                      <p className="text-xs text-gray-400 mt-2">
                        Confidence State:{" "}
                        <span className={`font-semibold ${
                          prediction?.riskLevel === "Low Risk" ? "text-emerald-400" : "text-yellow-400"
                        }`}>
                          {prediction?.riskLevel || "Moderate Risk"}
                        </span>
                      </p>
                    </div>
                    <div className="border-t border-gray-800/80 pt-3 mt-4 text-[11px] text-gray-400 font-mono">
                      Target tier: {prediction?.gradeTier || "B (Satisfactory)"}
                    </div>
                  </div>

                  {/* Registered Strengths & Weaknesses */}
                  <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-mono text-gray-400 font-bold mb-1 tracking-wider">Syllabus Weaknesses</p>
                      <div className="space-y-2 mt-2">
                        {Object.entries(initialScores).map(([sub, score]) => (
                          <div key={sub} className="flex justify-between items-center text-xs">
                            <span className="text-gray-300 max-w-[150px] truncate">{sub}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                              score < 65 ? "bg-red-500/10 text-red-400" : "bg-emerald-500/10 text-emerald-400"
                            }`}>
                              {score}% {score < 65 ? "Weak" : "Secure"}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="text-[10px] text-gray-500 pt-3 border-t border-gray-800/80 mt-3 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 text-yellow-500" /> Focus tasks more on weak regions.
                    </div>
                  </div>

                  {/* Summary Feedback Analysis */}
                  <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <p className="text-[10px] uppercase font-mono text-gray-400 font-bold mb-2 tracking-wider">Operational Roadmap</p>
                      <ul className="space-y-1.5 text-xs text-gray-300">
                        {prediction?.remedialRoadmap?.slice(0, 3).map((tip, idx) => (
                          <li key={idx} className="flex gap-1.5 items-start">
                            <span className="text-emerald-400 mt-0.5">•</span>
                            <span>{tip}</span>
                          </li>
                        )) || (
                          <li>Complete at least 3 practice session tests to refine statistical confidence.</li>
                        )}
                      </ul>
                    </div>
                    <button
                      onClick={fetchPerformancePrediction}
                      className="text-[10px] border border-gray-800 hover:border-gray-700 text-gray-300 bg-gray-900 font-semibold py-1.5 rounded transition"
                    >
                      Audit Diagnostics
                    </button>
                  </div>
                </div>

                {/* RECHARTS CHART PANEL */}
                <div className="bg-[#111827] border border-gray-800 rounded-xl p-5">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-6">
                    <div>
                      <h4 className="text-sm font-semibold text-white">Diagnostic Learning Performance Curve</h4>
                      <p className="text-xs text-gray-400">Illustrating practice quiz scores relative to cumulative logging cycles</p>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-mono">
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 rounded bg-emerald-500"></div>
                        <span className="text-gray-300">Quiz Percentage</span>
                      </div>
                    </div>
                  </div>

                  <div className="h-64 w-full">
                    {chartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorQuiz" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                          <XAxis dataKey="index" stroke="#9ca3af" fontSize={11} tickLine={false} />
                          <YAxis stroke="#9ca3af" fontSize={11} tickLine={false} domain={[0, 100]} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: "#111827", borderColor: "#374151" }} 
                            labelStyle={{ color: "#9ca3af", fontStyle: "mono" }}
                          />
                          <Area type="monotone" dataKey="quiz" name="Mastery %" stroke="#10b981" fillOpacity={1} fill="url(#colorQuiz)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex items-center justify-center text-xs text-gray-500 font-mono">
                        Run and log practice checks to display curves.
                      </div>
                    )}
                  </div>
                </div>

                {/* STATS BREAKDOWN LIST CARD */}
                <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Quantitative Reasoning Metrics</h4>
                  <div className="space-y-2.5">
                    {prediction?.quantitativeBreakdown.map((item, idx) => (
                      <div key={idx} className="flex gap-2 text-xs text-gray-300">
                        <div className="p-1 bg-emerald-500/10 rounded font-mono text-emerald-400 font-bold shrink-0 h-5 w-5 flex items-center justify-center text-[10px]">
                          {idx + 1}
                        </div>
                        <p className="mt-0.5">{item}</p>
                      </div>
                    )) || (
                      <div className="text-xs text-gray-500">Analysis results ready after baseline model calibration is completed.</div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ACADEMIC RESOURCES RECOMMENDATION */}
            {activeTab === "resources" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Search Bar / Input Generator */}
                <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Curate Custom Cheat-Sheets & Resources</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Input any topic or syllabus component. Google Gemini will compile targeted formulas, chapters, and visual video tags immediately.</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <label className="block text-[10px] text-gray-400 font-mono uppercase font-bold mb-1.5">Syllabus Subject</label>
                      <select
                        value={resourceSubject}
                        onChange={(e) => setResourceSubject(e.target.value)}
                        className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {profile.subjects.map((sub, sIdx) => (
                          <option key={sIdx} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex-[2]">
                      <label className="block text-[10px] text-gray-400 font-mono uppercase font-bold mb-1.5">Engineering Topic / Concept</label>
                      <div className="relative">
                        <input
                          type="text"
                          value={resourceTopic}
                          onChange={(e) => setResourceTopic(e.target.value)}
                          placeholder="E.g. Relational Calculus, Process Synchronization"
                          className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2 pl-3 pr-10 text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                        <div className="absolute right-0 top-0 bottom-0 pr-3 flex items-center pointer-events-none text-gray-400">
                          <Search className="h-4 w-4" />
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-end">
                      <button
                        onClick={fetchResource}
                        disabled={loadingResources || !resourceTopic.trim()}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-[#1f2937] text-[#0b0f19] disabled:text-gray-500 font-bold py-2 px-4 rounded-lg text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {loadingResources ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Curating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Curate Cheat-sheet
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Generated Card Container */}
                {loadingResources ? (
                  <div className="bg-[#111827] border border-gray-800 rounded-xl p-10 text-center space-y-3">
                    <Loader2 className="h-8 w-8 text-emerald-400 animate-spin mx-auto" />
                    <p className="text-xs text-gray-400 font-mono">AI compiling textbook segments, YouTube search guidelines, study definitions, and structural homework prompts...</p>
                  </div>
                ) : currentResource ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.99 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden divide-y divide-gray-850"
                  >
                    {/* Header banner */}
                    <div className="px-6 py-5 bg-gray-900 border-b border-gray-850 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <BookOpenCheck className="h-5 w-5 text-emerald-400" />
                        <h4 className="text-sm font-semibold text-white tracking-wide">{currentResource.topicName}</h4>
                      </div>
                      <span className="text-[10px] uppercase font-mono bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded border border-emerald-500/15">
                        LEARNING CHEAT-CARD
                      </span>
                    </div>

                    {/* Content Section 1: Summary */}
                    <div className="p-6 space-y-2">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Academic Essence</p>
                      <p className="text-sm text-gray-200 leading-relaxed font-sans">{currentResource.academicSummary}</p>
                    </div>

                    {/* Content Section 2: Core formulas */}
                    <div className="p-6 space-y-3">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Key Logic Paradigms & Formulas</p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {currentResource.coreDefinitions.map((def, idx) => (
                          <div key={idx} className="bg-gray-900 border border-gray-850 p-3.5 rounded-lg flex gap-2">
                            <span className="text-emerald-400 font-mono text-xs font-bold leading-none">0{idx + 1}.</span>
                            <p className="text-xs text-gray-300 leading-snug">{def}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Content Section 3: Recommended textbooks & chapters */}
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Recommended Textbook Readings</p>
                        <div className="space-y-2">
                          {currentResource.textbooks.map((book, idx) => (
                            <div key={idx} className="bg-[#1f2937]/45 p-3 rounded-lg border border-gray-800">
                              <p className="text-xs font-bold text-white">{book.title}</p>
                              <p className="text-[11px] text-emerald-400 mt-1 font-mono">{book.targetSection}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Content Section 4: YouTube search tags */}
                      <div className="space-y-3">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest font-mono">Searchable Video Resources</p>
                        <p className="text-[11px] text-gray-500 leading-none">Copy terms directly in your web browser or YouTube searches for step-by-step visual solvers:</p>
                        <div className="space-y-2">
                          {currentResource.searchTags.map((tag, idx) => (
                            <div key={idx} className="flex items-center justify-between p-2.5 bg-gray-900 rounded border border-gray-850">
                              <span className="text-xs font-mono text-gray-300">{tag}</span>
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(tag);
                                }}
                                className="text-gray-500 hover:text-white transition focus:outline-none"
                                title="Copy tag"
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Mindset prompt challenge */}
                    <div className="p-6 bg-gradient-to-r from-emerald-500/5 to-transparent flex items-start gap-3">
                      <div className="p-2 bg-emerald-500/10 rounded-lg shrink-0 border border-emerald-500/20 text-emerald-400">
                        <Brain className="h-4 w-4 animate-pulse" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-white uppercase tracking-wider font-mono">Hands-on Mastery challenge</p>
                        <p className="text-xs text-gray-300 leading-relaxed font-sans">{currentResource.mindsetChallenge}</p>
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-sm font-mono text-gray-500 text-center py-10 bg-gray-900 border border-gray-800 rounded-xl">
                    Enter any topics above to compile visual cards.
                  </div>
                )}
              </motion.div>
            )}

            {/* AI EXAM QUIZZER */}
            {activeTab === "quizzer" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                {/* Configuration Bar */}
                <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Assemble Customized Academic MCQs Quiz</h3>
                    <p className="text-xs text-gray-400 mt-0.5">Specify an engineering concept (e.g. Banker's Algorithm, 3NF vs BCNF). Our AI engines will compile a 5-question test with rich details.</p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <label className="block text-[10px] text-gray-400 font-mono uppercase font-bold mb-1.5">Syllabus Subject</label>
                      <select
                        value={quizSubject}
                        onChange={(e) => setQuizSubject(e.target.value)}
                        className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
                      >
                        {profile.subjects.map((sub, sIdx) => (
                          <option key={sIdx} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex-[2]">
                      <label className="block text-[10px] text-gray-400 font-mono uppercase font-bold mb-1.5">Select Specific Topic</label>
                      <input
                        type="text"
                        value={quizTopic}
                        onChange={(e) => setQuizTopic(e.target.value)}
                        placeholder="E.g. Transaction Lock protocols, IP addressing masks"
                        className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    <div className="shrink-0 flex items-end">
                      <button
                        onClick={fetchCustomQuiz}
                        disabled={loadingQuiz || !quizTopic.trim()}
                        className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:bg-[#1f2937] text-[#0b0f19] disabled:text-gray-500 font-bold py-2 px-5 rounded-lg text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {loadingQuiz ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Compiling Quiz...
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5" />
                            Assemble Practice Quiz
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Rendering Active Quiz */}
                {loadingQuiz ? (
                  <div className="bg-[#111827] border border-gray-800 rounded-xl p-12 text-center space-y-3">
                    <Loader2 className="h-8 w-8 text-emerald-400 animate-spin mx-auto" />
                    <p className="text-xs text-slate-400 font-mono">Formulating 5 conceptual engineering multiple choice questions with step-by-step diagnostic analysis solutions...</p>
                  </div>
                ) : currentQuiz.length > 0 ? (
                  <div className="space-y-4">
                    {currentQuiz.map((q, idx) => (
                      <div key={idx} className="bg-[#111827] border border-gray-800 rounded-xl p-5 space-y-4">
                        <div className="flex justify-between items-start">
                          <span className="text-xs font-bold font-mono bg-gray-900 border border-gray-800 text-gray-300 py-1 px-2.5 rounded">
                            QUESTION {idx + 1}
                          </span>
                        </div>
                        <p className="text-white text-sm font-medium leading-relaxed">{q.question}</p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {q.options.map((option, oIdx) => {
                            const isAnswered = quizAnswers[idx] === oIdx;
                            const isCorrect = q.correctIndex === oIdx;
                            let btnStyle = "bg-[#1f2937] border-gray-700 text-gray-300 hover:border-gray-600";
                            if (quizSubmitted) {
                              if (isCorrect) btnStyle = "bg-emerald-500/10 border-emerald-500 text-emerald-400";
                              else if (isAnswered) btnStyle = "bg-rose-500/10 border-rose-500 text-rose-400";
                              else btnStyle = "bg-[#111827] border-gray-800 text-gray-500 opacity-80 cursor-not-allowed";
                            } else if (isAnswered) {
                              btnStyle = "bg-emerald-500/5 border-emerald-505 border-emerald-500 text-emerald-300 font-medium";
                            }

                            return (
                              <button
                                key={oIdx}
                                onClick={() => handleQuizAnswer(idx, oIdx)}
                                disabled={quizSubmitted}
                                className={`text-left p-3.5 rounded-lg border text-xs leading-relaxed transition ${btnStyle} cursor-pointer`}
                              >
                                {option}
                              </button>
                            );
                          })}
                        </div>

                        {/* Explanation container after submission */}
                        {quizSubmitted && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="p-3.5 bg-gray-900 rounded-lg border border-gray-800 text-[11px] text-gray-300 leading-relaxed font-sans"
                          >
                            <p className="font-mono text-emerald-400 font-semibold uppercase mb-1">Diagnostic Explanation:</p>
                            {q.explanation}
                          </motion.div>
                        )}
                      </div>
                    ))}

                    {/* Quiz Controls */}
                    <div className="bg-[#111827] border border-gray-800 rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                      {!quizSubmitted ? (
                        <>
                          <div className="text-xs text-gray-400">
                            Please answer all questions before submitting for diagnostic scoring.
                          </div>
                          <button
                            onClick={handleSubmitQuiz}
                            disabled={Object.keys(quizAnswers).length < currentQuiz.length}
                            className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-[#1f2937] text-[#0b0f19] disabled:text-gray-550 disabled:text-gray-500 font-bold py-2.5 px-6 rounded-lg text-xs transition cursor-pointer"
                          >
                            Verify & Submit Answers
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-3">
                            <div className="bg-emerald-500/10 text-emerald-400 shrink-0 p-2.5 rounded-xl text-xs font-mono font-bold border border-emerald-500/15">
                              Quiz Score: {quizScore}%
                            </div>
                            <div className="text-xs text-gray-400 leading-normal">
                              Your academic performance score logs have updated securely inside the Progress Hub.
                            </div>
                          </div>
                          <button
                            onClick={fetchCustomQuiz}
                            className="text-xs border border-gray-700 hover:border-gray-500 hover:bg-gray-800 text-gray-300 py-2.5 px-5 rounded-lg transition font-medium cursor-pointer"
                          >
                            Generate New Quiz
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-sm font-mono text-gray-500 text-center py-12 bg-[#111827] border border-gray-800 rounded-xl">
                    Configure a topic above and hit "Assemble Practice Quiz" to start testing.
                  </div>
                )}
              </motion.div>
            )}

            {/* AI COMPANION TUTOR CHAT */}
            {activeTab === "tutor" && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-[#111827] border border-gray-800 rounded-xl overflow-hidden flex flex-col h-[70vh] relative"
              >
                {/* Chat Panel Header */}
                <div className="px-5 py-4 bg-gray-900 border-b border-gray-850 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-lg">
                      <MessageSquare className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">TUTOR ENTAIL COMPANION</h4>
                      <p className="text-[10px] text-gray-400">24/7 Deep Interactive Engineering Explanations</p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (window.confirm("Restore default chat state?")) {
                        setChatMessages([
                          { id: "m-1", role: "model", content: `Hello ${profile.name}! Ask me any technical questions from your academic curriculum. I am ready to outline code implementations, dynamic drawings or structural definitions.`, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
                        ]);
                      }
                    }}
                    className="text-[10px] text-gray-400 hover:text-white transition flex items-center gap-1 border border-gray-800 px-2 py-1 rounded"
                  >
                    <RotateCcw className="h-3 w-3" /> Clear History
                  </button>
                </div>

                {/* Messages Box */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4">
                  {chatMessages.map((msg, idx) => {
                    const isModel = msg.role === "model";
                    return (
                      <div
                        key={idx}
                        className={`flex ${isModel ? "justify-start" : "justify-end"}`}
                      >
                        <div className={`max-w-[85%] rounded-xl p-4 space-y-1.5 border leading-relaxed text-xs font-sans ${
                          isModel 
                            ? "bg-gray-900/60 border-gray-850 text-gray-200" 
                            : "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
                        }`}>
                          <p className={`text-[9px] font-mono tracking-wider font-semibold uppercase ${isModel ? "text-emerald-400" : "text-gray-400"}`}>
                            {isModel ? "AI Tutor" : "You (Student)"}
                          </p>
                          <div className="whitespace-pre-wrap select-text leading-relaxed">
                            {msg.content}
                          </div>
                          <div className="flex items-center justify-between mt-1 pt-1 border-t border-gray-800/15 text-[9px] text-gray-500 font-mono">
                            <span>{msg.timestamp}</span>
                            {isModel && (
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(msg.content);
                                }}
                                className="hover:text-white text-gray-600 transition"
                                title="Copy response text"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  {sendingChat && (
                    <div className="flex justify-start">
                      <div className="bg-gray-900 border border-gray-850 rounded-xl p-4 space-y-2 max-w-[200px]">
                        <div className="flex items-center gap-2 text-xs text-gray-400 font-mono">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                          Tutor writing...
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={chatBottomRef}></div>
                </div>

                {/* Quick Academic Chips */}
                <div className="px-5 py-2.5 bg-gray-900/40 border-t border-gray-850 flex items-center gap-2 overflow-x-auto">
                  <span className="text-[9px] font-mono uppercase text-gray-500 font-bold shrink-0">Quick Prompts:</span>
                  {[
                    "Explain Banker's Algorithm",
                    "Explain BCNF normal form",
                    "What is pre-emptive scheduling?",
                    "DFA vs PDA structural difference"
                  ].map((chip, cIdx) => (
                    <button
                      key={cIdx}
                      onClick={() => setChatInput(chip)}
                      className="text-[10px] bg-[#1f2937] hover:bg-gray-800 text-gray-300 font-medium py-1 px-2.5 rounded-full border border-gray-750 shrink-0 transition cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Chat Inputs */}
                <div className="p-4 bg-gray-950 border-t border-gray-850 flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Ask AI Tutor about ${profile.subjects.join(", ")} concepts...`}
                    className="flex-1 bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-xs text-white focus:outline-none focus:border-emerald-500"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSendChatMessage();
                      }
                    }}
                  />
                  <button
                    onClick={handleSendChatMessage}
                    disabled={sendingChat || !chatInput.trim()}
                    className="bg-emerald-500 hover:bg-emerald-600 disabled:bg-[#111827] text-[#0b0f19] disabled:text-gray-500 py-2.5 px-4 rounded-lg transition flex items-center justify-center cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

      </main>
    </div>
  );
}
