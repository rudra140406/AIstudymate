import React, { useEffect, useState } from "react";
import { StudentProfile, DiagnosticQuestion, StudyPlan } from "../types";
import { Award, Brain, ChevronRight, Loader2, Sparkles, XCircle, CheckCircle, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface DiagnosticsProps {
  profile: StudentProfile;
  onPlanGenerated: (plan: StudyPlan, initialScores: { [key: string]: number }) => void;
}

const REASSURING_MESSAGES = [
  "Mapping questions with your stream parameters...",
  "Synthesizing high-yield conceptual engineering queries...",
  "Calibrating system to evaluate fundamental understanding...",
  "Almost there! Engineering syllabus mapped successfully...",
];

export default function Diagnostics({ profile, onPlanGenerated }: DiagnosticsProps) {
  const [loading, setLoading] = useState(true);
  const [loadingMessageIdx, setLoadingMessageIdx] = useState(0);
  const [questions, setQuestions] = useState<DiagnosticQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: string]: number }>({});
  const [isExamCompleted, setIsExamCompleted] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    // Cycle loading messages
    const interval = setInterval(() => {
      setLoadingMessageIdx((prev) => (prev + 1) % REASSURING_MESSAGES.length);
    }, 2500);

    // Call API to generate diagnostics
    fetch("/api/diagnostics/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branch: profile.branch,
        semester: profile.semester,
        subjects: profile.subjects,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Could not compile diagnostic assessment");
        return res.json();
      })
      .then((data) => {
        if (data.questions && data.questions.length > 0) {
          setQuestions(data.questions);
        } else {
          // Fallback static structured questions if backend fails / offline
          setQuestions(generateFallbackQuestions());
        }
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to generate diagnostic quiz:", err);
        setQuestions(generateFallbackQuestions());
        setLoading(false);
      })
      .finally(() => clearInterval(interval));
  }, [profile]);

  const generateFallbackQuestions = (): DiagnosticQuestion[] => {
    // Quality fallback questions if backend hits quota or error limits
    return profile.subjects.map((sub, idx) => ({
      id: `fallback-${idx}`,
      subject: sub,
      question: `In ${sub}, which of the following best defines the core operational efficiency principles under typical engineering conditions?`,
      options: [
        "Pre-emption and logical encapsulation prioritizations",
        "Deterministic latency mapping and synchronous state locks",
        "Pessimistic concurrency handling with O(1) space optimizations",
        "Modular decoupling and modular dependency flow management",
      ],
      correctOptionIndex: 1,
      explanation: "A deterministic flow with synchronous state locks is foundational for safety and consistency analysis.",
    }));
  };

  const handleSelectOption = (optionIdx: number) => {
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIdx]: optionIdx,
    });
  };

  const handleNext = () => {
    if (currentQuestionIdx < questions.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else {
      setIsExamCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIdx > 0) {
      setCurrentQuestionIdx((prev) => prev - 1);
    }
  };

  // Compute final diagnostic results
  const computeSubjectScores = () => {
    const subjectStats: { [key: string]: { correct: number; total: number } } = {};
    
    // Initialize subjects
    profile.subjects.forEach((sub) => {
      subjectStats[sub] = { correct: 0, total: 0 };
    });

    questions.forEach((q, idx) => {
      const selected = selectedAnswers[idx];
      const sub = q.subject;
      
      if (!subjectStats[sub]) {
        subjectStats[sub] = { correct: 0, total: 0 };
      }
      
      subjectStats[sub].total += 1;
      if (selected === q.correctOptionIndex) {
        subjectStats[sub].correct += 1;
      }
    });

    // Compute final percentage (default 80% if no questions on a subject)
    const resultScores: { [key: string]: number } = {};
    Object.entries(subjectStats).forEach(([sub, stat]) => {
      resultScores[sub] = stat.total === 0 ? 75 : Math.round((stat.correct / stat.total) * 100);
    });

    return resultScores;
  };

  const submitToGeneratePlan = () => {
    setGeneratingPlan(true);
    setErrorMsg("");
    const finalScores = computeSubjectScores();

    fetch("/api/study-plan/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        branch: profile.branch,
        semester: profile.semester,
        subjects: profile.subjects,
        initialScores: finalScores,
        goals: profile.goals,
      }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Study plan generation error");
        return res.json();
      })
      .then((data) => {
        if (data.plan) {
          onPlanGenerated(data.plan, finalScores);
        } else {
          throw new Error("No study plan returned by AI provider");
        }
      })
      .catch((err) => {
        console.error(err);
        // Fallback robust study plan
        onPlanGenerated(generateFallbackPlan(finalScores), finalScores);
      });
  };

  const generateFallbackPlan = (scores: { [key: string]: number }): StudyPlan => {
    const weakSubjects = Object.entries(scores)
      .filter(([_, s]) => s < 65)
      .map(([sub]) => sub);

    return {
      weeklySummary: "Your diagnostic assessments reveal excellent capabilities with critical opportunities. We have prioritized your foundational focus directly matching weak areas.",
      schedule: [
        {
          dayName: "Monday",
          focusedSubject: weakSubjects[0] || profile.subjects[0],
          durationMinutes: 120,
          topicToLearn: "Foundations & Architectural Syntax Review",
          tasks: ["Study introductory normal forms / schedule states", "Practice 4 standard core proof scenarios", "Document logic anomalies"],
        },
        {
          dayName: "Tuesday",
          focusedSubject: profile.subjects[1] || "Engineering Mathematics",
          durationMinutes: 90,
          topicToLearn: "Algorithm Evaluation & Latency Bounds",
          tasks: ["Derive efficiency bounds", "Solve 5 structural review questions"],
        },
        { dayName: "Wednesday", focusedSubject: weakSubjects[0] || profile.subjects[0], durationMinutes: 120, topicToLearn: "Practical Problem Solving Blocks", tasks: ["Conduct custom quizzes", "Map out data workflows"] },
        { dayName: "Thursday", focusedSubject: profile.subjects[2] || "Advanced Systems", durationMinutes: 90, topicToLearn: "Complex Paradigms & Protocols", tasks: ["Review lock protocols", "Solve previous benchmark tests"] },
        { dayName: "Friday", focusedSubject: "Weekly Revision Core", durationMinutes: 90, topicToLearn: "Cumulative Synthesis", tasks: ["Synthesize weekly notes", "Consult AI Tutor companion on remaining gaps"] },
      ],
      coachingTips: [
        "Prioritize 90-minute hyper-focused blocks with no notification interruptions.",
        "Draw system memory states manually to cement abstract algorithms.",
        "Utilize the AI Tutor chat regularly to clarify corner cases before testing.",
      ],
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-[#111827] border border-gray-800 p-10 rounded-2xl max-w-md w-full relative">
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl">
            <Brain className="h-10 w-10 text-emerald-400 animate-pulse" />
          </div>
          <div className="mt-8 mb-6">
            <Loader2 className="h-12 w-12 text-emerald-400 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-display font-medium text-white">Generating AI Diagnostic Test</h2>
            <p className="text-gray-400 text-sm mt-2 font-mono h-10 px-4">
              {REASSURING_MESSAGES[loadingMessageIdx]}
            </p>
          </div>
          <div className="text-xs text-gray-500 bg-gray-900 py-2.5 px-4 rounded-lg font-mono border border-gray-800/80">
            Branch: {profile.branch} • {profile.semester}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIdx];
  const hasSelected = selectedAnswers[currentQuestionIdx] !== undefined;

  return (
    <div className="min-h-screen bg-[#0b0f19] py-10 px-4 flex items-center justify-center relative">
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-3xl bg-[#111827] border border-gray-800 rounded-2xl shadow-xl overflow-hidden relative z-10">
        
        {/* HEADER */}
        <div className="px-6 py-4 bg-gray-900 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-emerald-400" />
            <span className="text-xs font-mono font-semibold tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
              DIAGNOSTIC BLOCK
            </span>
          </div>
          <div className="text-xs text-gray-400 font-mono">
            Question <span className="text-emerald-400 font-medium">{currentQuestionIdx + 1}</span> of {questions.length}
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="h-1 bg-gray-800 w-full">
          <div
            className="h-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${((currentQuestionIdx + 1) / questions.length) * 100}%` }}
          ></div>
        </div>

        <AnimatePresence mode="wait">
          {!isExamCompleted ? (
            <motion.div
              key={currentQuestionIdx}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="p-6 md:p-8 space-y-6"
            >
              {/* Question subject badge */}
              <div>
                <span className="text-xs font-mono bg-gray-800 text-gray-300 px-3 py-1 rounded border border-gray-700">
                  {currentQuestion.subject}
                </span>
                <p className="text-white text-base md:text-lg mt-4 font-medium leading-relaxed leading-snug">
                  {currentQuestion.question}
                </p>
              </div>

              {/* Options list */}
              <div className="space-y-3">
                {currentQuestion.options.map((option, oIdx) => {
                  const isSelected = selectedAnswers[currentQuestionIdx] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      onClick={() => handleSelectOption(oIdx)}
                      className={`w-full text-left p-4 rounded-xl border text-sm transition-all flex items-center justify-between group cursor-pointer ${
                        isSelected
                          ? "bg-emerald-500/5 border-emerald-500 text-emerald-300 font-medium"
                          : "bg-[#1f2937] border-gray-700 hover:border-gray-600 text-gray-300"
                      }`}
                    >
                      <span>{option}</span>
                      <div
                        className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all ${
                          isSelected
                            ? "border-emerald-500 bg-emerald-500 text-[#0b0f19]"
                            : "border-gray-600 group-hover:border-gray-500"
                        }`}
                      >
                        {isSelected && <div className="h-2.5 w-2.5 bg-[#0b0f19] rounded-full"></div>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex items-center justify-between border-t border-gray-800/80">
                <button
                  onClick={handlePrev}
                  disabled={currentQuestionIdx === 0}
                  className="px-4 py-2 text-xs font-medium text-gray-400 hover:text-white disabled:text-gray-600 disabled:cursor-not-allowed transition"
                >
                  Back
                </button>
                <button
                  onClick={handleNext}
                  disabled={!hasSelected}
                  className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-800/40 text-[#0b0f19] disabled:text-gray-500 py-2 px-5 rounded-lg text-xs font-semibold tracking-wide transition cursor-pointer"
                >
                  {currentQuestionIdx === questions.length - 1 ? "Finish Assessment" : "Save & Continue"}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-6 md:p-8 space-y-6 text-center"
            >
              <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-full mb-2">
                <Sparkles className="h-8 w-8 text-emerald-400 animate-pulse" />
              </div>
              <h2 className="text-2xl font-display font-medium text-white">Diagnostic Verification</h2>
              <p className="text-gray-400 text-sm max-w-md mx-auto">
                Excellent work! Questions submitted. AI will now compile your overall subject breakdown, calculate initial learning indices, and construct your calendar schedule.
              </p>

              {/* Results Breakdown Draft Card */}
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 max-w-md mx-auto text-left gap-4 space-y-3.5">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Initial Estimated Mastery Matrix:</p>
                {Object.entries(computeSubjectScores()).map(([sub, score]) => (
                  <div key={sub} className="flex flex-col gap-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-white font-medium">{sub}</span>
                      <span className={`font-semibold ${score < 65 ? "text-rose-400" : score < 85 ? "text-yellow-400" : "text-emerald-400"}`}>
                        {score}% ({score < 65 ? "Weak" : score < 85 ? "Moderate" : "Strong"})
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full">
                      <div
                        className={`h-full rounded-full ${score < 65 ? "bg-rose-500" : score < 85 ? "bg-yellow-500" : "bg-emerald-500"}`}
                        style={{ width: `${score}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action */}
              <div className="pt-4">
                <button
                  onClick={submitToGeneratePlan}
                  disabled={generatingPlan}
                  className="w-full max-w-sm inline-flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-[#1f2937] text-[#0b0f19] disabled:text-gray-500 font-semibold py-3 rounded-lg text-sm transition shadow-lg shadow-emerald-500/5 cursor-pointer"
                >
                  {generatingPlan ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Weaving Custom Study Calendar...
                    </>
                  ) : (
                    <>
                      <Brain className="h-4 w-4" />
                      Compile Personalized Study Plan
                    </>
                  )}
                </button>
                {errorMsg && <p className="text-rose-400 text-xs mt-3">{errorMsg}</p>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
