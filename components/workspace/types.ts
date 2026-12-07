export type CardItem = {
  id: string
  subject: string
  topic: string
  question: string
  answer: string
  dueAt: string
  intervalDays: number
  easeFactor: number
  repetitions: number
  lastReviewedAt?: string | null
}

export type StudyTask = {
  id: string
  title: string
  subject: string
  dueAt: string
  estimatedMinutes: number
  priority: "low" | "medium" | "high"
  completedAt: string | null
}

export type StudyNote = {
  id: string
  title: string
  content: string
  subject: string
  folder: string
  isFavorite: boolean
  updatedAt: string
}

export type ExamItem = {
  id: string
  title: string
  subject: string
  examAt: string | null
  difficulty: "easy" | "medium" | "hard"
  durationMinutes: number
  questions: Array<{ prompt: string; options: string[] }>
  attempts?: Array<{ score: number; completedAt: string }>
}

export type AnalyticsData = {
  totalCards: number
  reviewsCount: number
  studyMinutes: number
  examAttempts: number
  averageExamScore: number | null
  topicAccuracy: Array<{ subject: string; topic: string; reviews: number; accuracy: number }>
  dailyReviews: Array<{ period: string; count: number }>
  weeklyReviews: Array<{ period: string; count: number }>
  monthlyReviews: Array<{ period: string; count: number }>
  yearlyReviews: Array<{ period: string; count: number }>
  subjectPerformance: Array<{ subject: string; accuracy: number; reviews: number }>
  examHistory: Array<{ subject: string; score: number; completedAt: string }>
}

export type DashboardData = {
  profile: { studentCode: string; displayName: string; dailyGoalMinutes: number } | null
  metrics: { totalCards: number; totalReviews: number; reviewsToday: number; dueToday: number; reviewsThisWeek: number; accuracy: number | null; streak: number; minutesThisWeek: number; minutesToday: number; goalProgress: number }
  activity: Array<{ date: string; count: number }>
  weakTopics: Array<{ subject: string; topic: string; reviews: number; accuracy: number }>
  nextTasks: Array<{ id: string; title: string; subject: string; dueAt: string; priority: string }>
  upcomingExams: Array<{ id: string; title: string; subject: string; examAt: string }>
}
