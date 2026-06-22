export interface DiagnosticQuestion {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface StudyDay {
  dayName: string;
  focusedSubject: string;
  durationMinutes: number;
  topicToLearn: string;
  tasks: string[];
}

export interface StudyPlan {
  weeklySummary: string;
  schedule: StudyDay[];
  coachingTips: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "model" | "system";
  content: string;
  timestamp: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ResourceRecommend {
  topicName: string;
  academicSummary: string;
  coreDefinitions: string[];
  textbooks: {
    title: string;
    targetSection: string;
  }[];
  searchTags: string[];
  mindsetChallenge: string;
}

export interface StudentProfile {
  name: string;
  branch: string;
  semester: string;
  subjects: string[];
  goals: string;
  isOnboarded: boolean;
}

export interface PracticeResult {
  id: string;
  topic: string;
  subject: string;
  score: number;
  totalQuestions: number;
  date: string;
}

export interface PerformancePrediction {
  predictedExamScore: number;
  gradeTier: string;
  riskLevel: string; // 'Low Risk' | 'Moderate Risk' | 'High Risk'
  quantitativeBreakdown: string[];
  remedialRoadmap: string[];
}
