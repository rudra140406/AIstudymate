import React, { useState } from "react";
import { StudentProfile } from "../types";
import { BookOpen, GraduationCap, ChevronRight, Sparkles } from "lucide-react";
import { motion } from "motion/react";

interface OnboardingProps {
  onComplete: (profile: StudentProfile) => void;
}

const COMMON_BRANCHES: { [key: string]: string[] } = {
  "Computer Engineering / CS": [
    "Operating Systems (OS)",
    "Database Management Systems (DBMS)",
    "Theory of Computation (TOC)",
    "Data Structures & Algorithms (DSA)",
  ],
  "Mechanical Engineering": [
    "Thermodynamics",
    "Fluid Mechanics & Hydraulics",
    "Theory of Machines",
    "Strength of Materials",
  ],
  "Electrical & Electronics": [
    "Control Systems",
    "Power Electronics",
    "Signals & Systems",
    "Electromagnetic Fields",
  ],
  "Civil Engineering": [
    "Structural Analysis",
    "Geotechnical Engineering",
    "Environmental Engineering",
    "Fluid Mechanics",
  ],
};

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [name, setName] = useState("");
  const [branch, setBranch] = useState("Computer Engineering / CS");
  const [isCustomBranch, setIsCustomBranch] = useState(false);
  const [customBranchName, setCustomBranchName] = useState("");
  const [semester, setSemester] = useState("Semester 4");
  const [goals, setGoals] = useState("");
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(COMMON_BRANCHES["Computer Engineering / CS"]);
  const [inputSubject, setInputSubject] = useState("");

  const handleBranchChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === "custom") {
      setIsCustomBranch(true);
      setSelectedSubjects([]);
    } else {
      setIsCustomBranch(false);
      setBranch(val);
      setSelectedSubjects(COMMON_BRANCHES[val] || []);
    }
  };

  const toggleSubject = (sub: string) => {
    if (selectedSubjects.includes(sub)) {
      setSelectedSubjects(selectedSubjects.filter((s) => s !== sub));
    } else {
      setSelectedSubjects([...selectedSubjects, sub]);
    }
  };

  const addCustomSubject = () => {
    if (inputSubject.trim() && !selectedSubjects.includes(inputSubject.trim())) {
      setSelectedSubjects([...selectedSubjects, inputSubject.trim()]);
      setInputSubject("");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const finalBranch = isCustomBranch ? customBranchName.trim() || "Custom Engineering" : branch;
    onComplete({
      name: name.trim(),
      branch: finalBranch,
      semester,
      subjects: selectedSubjects.length > 0 ? selectedSubjects : ["Engineering Math", "Professional Ethics"],
      goals: goals.trim() || "Achieve conceptual mastery and secure research placement",
      isOnboarded: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center p-4">
      {/* Background radial soft light blobs for elegant depth */}
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-2xl bg-[#111827] border border-gray-800 rounded-2xl shadow-2xl overflow-hidden p-6 md:p-10 relative z-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-emerald-500/10 rounded-xl mb-4 border border-emerald-500/20">
            <GraduationCap className="h-8 w-8 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-display font-bold text-white tracking-tight">
            AI StudyMate
          </h1>
          <p className="text-gray-400 text-sm mt-2 max-w-md mx-auto">
            SDG 4: Quality Education • Personalized adaptive curriculum generator, study optimizer, and 24/7 engineering companion tutor.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Core Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Your Full Name
              </label>
              <input
                type="text"
                required
                placeholder="E.g. Alan Turing"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 text-sm transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Current Semester
              </label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-emerald-500 text-sm transition"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                  <option key={sem} value={`Semester ${sem}`}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 2: Branch Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Engineering Stream
              </label>
              <select
                onChange={handleBranchChange}
                className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-white focus:outline-none focus:border-emerald-500 text-sm transition"
              >
                {Object.keys(COMMON_BRANCHES).map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
                <option value="custom">Other / Custom Branch</option>
              </select>
            </div>

            {isCustomBranch && (
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                  Custom Stream Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Aerospace Engineering"
                  value={customBranchName}
                  onChange={(e) => setCustomBranchName(e.target.value)}
                  className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 text-sm transition"
                />
              </div>
            )}
          </div>

          {/* Section 3: Subject Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Select or Add Subjects to Master
            </label>
            <div className="text-gray-500 text-xs mb-3">
              We highly recommend targeting 3-4 principal subjects to optimize the diagnostic model scoring.
            </div>

            {/* Existing predefined list */}
            {!isCustomBranch && COMMON_BRANCHES[branch] && (
              <div className="flex flex-wrap gap-2.5 mb-3">
                {COMMON_BRANCHES[branch].map((sub) => {
                  const isSelected = selectedSubjects.includes(sub);
                  return (
                    <button
                      type="button"
                      key={sub}
                      onClick={() => toggleSubject(sub)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-150 ${
                        isSelected
                          ? "bg-emerald-500/10 border-emerald-500 text-emerald-400 font-medium"
                          : "bg-[#1f2937] border-gray-700 text-gray-300 hover:border-gray-600"
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Custom subjects entry */}
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add custom subject (e.g. Compiler Design)"
                value={inputSubject}
                onChange={(e) => setInputSubject(e.target.value)}
                className="flex-1 bg-[#1f2937] border border-gray-700 rounded-lg py-2 px-3 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 text-xs transition"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSubject();
                  }
                }}
              />
              <button
                type="button"
                onClick={addCustomSubject}
                className="bg-[#374151] hover:bg-gray-600 text-white px-3 rounded-lg text-xs transition"
              >
                Add
              </button>
            </div>

            {/* List of custom added subjects */}
            {selectedSubjects.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-semibold text-gray-400 mb-1.5">Target Curriculum List:</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSubjects.map((sub, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-xs bg-gray-800 text-white rounded px-2.5 py-1 border border-gray-700"
                    >
                      <BookOpen className="h-3 w-3 text-emerald-400" />
                      {sub}
                      <button
                        type="button"
                        onClick={() => toggleSubject(sub)}
                        className="text-red-400 hover:text-red-300 ml-1.5 focus:outline-none"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Academic Goals */}
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Specific Learning Goals or Career Targets
            </label>
            <textarea
              rows={3}
              placeholder="E.g., Clear DBMS university finals with high marks, master CPU scheduling, and solve previous GATE exam papers."
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              className="w-full bg-[#1f2937] border border-gray-700 rounded-lg py-2.5 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 text-sm transition"
            />
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={selectedSubjects.length === 0 || !name.trim()}
              className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-emerald-800/40 disabled:text-gray-500 text-[#0b0f19] font-medium py-3 rounded-lg text-sm transition shadow-lg shadow-emerald-500/10 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Configure AI Companion & Assessment
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
