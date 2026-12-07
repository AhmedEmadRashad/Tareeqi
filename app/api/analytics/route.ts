import { NextResponse } from "next/server"
import { getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Exam, Review, StudyCard, StudySession } from "@/lib/models"

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const since = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
    const [reviews, totalCards, sessions, exams] = await Promise.all([
      Review.find({ userId: user.id, reviewedAt: { $gte: since } }).select("subject topic rating reviewedAt").sort({ reviewedAt: 1 }).limit(10000).lean(),
      StudyCard.countDocuments({ userId: user.id }),
      StudySession.find({ userId: user.id, startedAt: { $gte: since } }).select("startedAt activeSeconds").lean(),
      Exam.find({ userId: user.id }).select("attempts subject").lean(),
    ])
    const topics = new Map<string, { subject: string; topic: string; total: number; points: number }>()
    const days = new Map<string, number>()
    const weeks = new Map<string, number>()
    const months = new Map<string, number>()
    const years = new Map<string, number>()
    const subjects = new Map<string, { total: number; points: number }>()
    for (const review of reviews) {
      const date = new Date(review.reviewedAt)
      const dayKey = date.toISOString().slice(0, 10)
      days.set(dayKey, (days.get(dayKey) ?? 0) + 1)
      const weekday = date.getUTCDay() || 7
      const monday = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - weekday + 1))
      const weekKey = monday.toISOString().slice(0, 10)
      weeks.set(weekKey, (weeks.get(weekKey) ?? 0) + 1)
      const monthKey = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`
      months.set(monthKey, (months.get(monthKey) ?? 0) + 1)
      const yearKey = String(date.getUTCFullYear())
      years.set(yearKey, (years.get(yearKey) ?? 0) + 1)
      const topicKey = `${review.subject}::${review.topic}`
      const topic = topics.get(topicKey) ?? { subject: review.subject, topic: review.topic, total: 0, points: 0 }
      topic.total += 1
      if (review.rating === "easy") topic.points += 1
      if (review.rating === "hard") topic.points += 0.5
      topics.set(topicKey, topic)
      const subject = subjects.get(review.subject) ?? { total: 0, points: 0 }
      subject.total += 1
      if (review.rating === "easy") subject.points += 1
      if (review.rating === "hard") subject.points += 0.5
      subjects.set(review.subject, subject)
    }
    const examAttempts = (exams as Array<{ subject: string; attempts: Array<{ score: number; completedAt: Date }> }>).flatMap((exam) => exam.attempts.map((attempt) => ({ subject: exam.subject, score: attempt.score, completedAt: attempt.completedAt })))
    const totalSeconds = sessions.reduce((sum, session) => sum + Math.max(0, session.activeSeconds ?? 0), 0)
    const toSeries = (map: Map<string, number>) => [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([period, count]) => ({ period, count }))
    return NextResponse.json({
      totalCards,
      reviewsCount: reviews.length,
      studyMinutes: Math.round(totalSeconds / 60),
      examAttempts: examAttempts.length,
      averageExamScore: examAttempts.length ? Math.round(examAttempts.reduce((sum, attempt) => sum + attempt.score, 0) / examAttempts.length) : null,
      topicAccuracy: [...topics.values()].map((topic) => ({ subject: topic.subject, topic: topic.topic, reviews: topic.total, accuracy: Math.round((topic.points / topic.total) * 100) })).sort((a, b) => a.accuracy - b.accuracy),
      dailyReviews: toSeries(days).slice(-30),
      weeklyReviews: toSeries(weeks).slice(-12),
      monthlyReviews: toSeries(months).slice(-12),
      yearlyReviews: toSeries(years).slice(-5),
      subjectPerformance: [...subjects.entries()].map(([subject, value]) => ({ subject, accuracy: Math.round((value.points / value.total) * 100), reviews: value.total })).sort((a, b) => a.accuracy - b.accuracy),
      examHistory: examAttempts.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()).slice(-20),
    })
  } catch {
    return serverError()
  }
}
