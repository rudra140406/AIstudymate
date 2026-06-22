import React, { useState, useEffect } from "react";
import Onboarding from "./components/Onboarding";
import Diagnostics from "./components/Diagnostics";
import Dashboard from "./components/Dashboard";
import { StudentProfile, StudyPlan } from "./types";
import { BookOpen, Sparkles, Loader2, GraduationCap } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [profile, setProfile] = useState<StudentProfile | null>(() => {
    const saved = localStorage.getItem("studymate_profile");
    return saved ? JSON.parse(saved) : null;
  });

  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(() => {
    const saved = localStorage.getItem("studymate_plan");
    return saved ? JSON.parse(saved) : null;
  });

  const [initialScores, setInitialScores] = useState<{ [key: string]: number }>(() => {
    const saved = localStorage.getItem("studymate_scores");
    return saved ? JSON.parse(saved) : {};
  });

  const [loadingHealth, setLoadingHealth] = useState(true);

  // Validate backend API health on startup
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data) => {
        console.log("Backend probe state:", data);
      })
      .catch((err) => {
        console.warn("Backend server not compiling currently or offline:", err);
      })
      .finally(() => {
        setLoadingHealth(false);
      });
  }, []);

  const handleOnboardingComplete = (newProfile: StudentProfile) => {
    setProfile(newProfile);
    localStorage.setItem("studymate_profile", JSON.stringify(newProfile));
  };

  const handlePlanGenerated = (plan: StudyPlan, scores: { [key: string]: number }) => {
    setStudyPlan(plan);
    setInitialScores(scores);
    localStorage.setItem("studymate_plan", JSON.stringify(plan));
    localStorage.setItem("studymate_scores", JSON.stringify(scores));
  };

  const handleReset = () => {
    if (window.confirm("Are you sure you want to reset your study profile and restart the onboarding process?")) {
      setProfile(null);
      setStudyPlan(null);
      setInitialScores({});
      localStorage.removeItem("studymate_profile");
      localStorage.removeItem("studymate_plan");
      localStorage.removeItem("studymate_scores");
      if (profile?.name) {
        localStorage.removeItem(`studyHours_${profile.name}`);
        localStorage.removeItem(`tasks_${profile.name}`);
        localStorage.removeItem(`streak_${profile.name}`);
        localStorage.removeItem(`streakClaimed_${profile.name}`);
        localStorage.removeItem(`practice_${profile.name}`);
        localStorage.removeItem(`chats_${profile.name}`);
      }
    }
  };

  if (loadingHealth) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex flex-col items-center justify-center p-6 text-center">
        <div className="space-y-4">
          <div className="inline-flex p-3.5 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl">
            <GraduationCap className="h-10 w-10 text-emerald-400 animate-bounce" />
          </div>
          <h2 className="text-xl font-display font-bold text-white tracking-tight">AI StudyMate</h2>
          <p className="text-xs text-gray-400 font-mono flex items-center justify-center gap-1.5 max-w-sm">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            Warming up full-stack node-orchestrator environment...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f19] select-none text-gray-100 antialiased font-sans">
      <AnimatePresence mode="wait">
        
        {/* STEP 1: Not Onboarded yet */}
        {!profile && (
          <motion.div
            key="onboarding"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Onboarding onComplete={handleOnboardingComplete} />
          </motion.div>
        )}

        {/* STEP 2: Onboarded, but diagnostic assessment is pending */}
        {profile && !studyPlan && (
          <motion.div
            key="diagnostics"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Diagnostics
              profile={profile}
              onPlanGenerated={handlePlanGenerated}
            />
          </motion.div>
        )}

        {/* STEP 3: Onboarded + diagnostics complete + Study plan compiled */}
        {profile && studyPlan && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Dashboard
              profile={profile}
              plan={studyPlan}
              initialScores={initialScores}
              onReset={handleReset}
            />
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
