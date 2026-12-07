import { NextResponse } from "next/server"
import { getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Exam, Profile, Review, StudyCard, StudySession, StudyTask } from "@/lib/models"

function utcDateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const now = new Date()
    const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
    const sevenDaysAgo = new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(today.getTime() - 60 * 24 * 60 * 60 * 1000)
    const [profile, totalCards, totalReviews, reviewsToday, dueToday, reviews, recentReviews, nextTasks, upcomingExams, sessions, todaySessions] = await Promise.all([
      Profile.findOne({ userId: user.id }).select("studentCode displayName dailyGoalMinutes").lean(),
      StudyCard.countDocuments({ userId: user.id }),
      Review.countDocuments({ userId: user.id }),
      Review.countDocuments({ userId: user.id, reviewedAt: { $gte: today } }),
      StudyCard.countDocuments({ userId: user.id, dueAt: { $lte: now } }),
      Review.find({ userId: user.id, reviewedAt: { $gte: sevenDaysAgo } }).select("subject topic rating reviewedAt").lean(),
      Review.find({ userId: user.id, reviewedAt: { $gte: sixtyDaysAgo } }).select("reviewedAt").sort({ reviewedAt: -1 }).lean(),
      StudyTask.find({ userId: user.id, completedAt: null, dueAt: { $gte: today } }).select("title subject dueAt priority").sort({ dueAt: 1 }).limit(4).lean(),
      Exam.find({ userId: user.id, examAt: { $gte: today } }).select("title subject examAt").sort({ examAt: 1 }).limit(4).lean(),
      StudySession.find({ userId: user.id, startedAt: { $gte: sevenDaysAgo } }).select("startedAt activeSeconds").lean(),
      StudySession.find({ userId: user.id, startedAt: { $gte: today } }).select("activeSeconds").lean(),
    ])

    const dayMap = new Map<string, number>()
    for (let offset = 0; offset < 7; offset += 1) dayMap.set(utcDateKey(new Date(today.getTime() - offset * 86400000)), 0)
    for (const review of reviews) {
      const key = utcDateKey(new Date(review.reviewedAt))
      dayMap.set(key, (dayMap.get(key) ?? 0) + 1)
    }
    const activity = [...dayMap.entries()].reverse().map(([date, count]) => ({ date, count }))

    const activeDays = new Set(recentReviews.map((review) => utcDateKey(new Date(review.reviewedAt))))
    let streak = 0
    let cursor = activeDays.has(utcDateKey(today)) ? today : new Date(today.getTime() - 86400000)
    while (activeDays.has(utcDateKey(cursor)) && streak < 60) {
      streak += 1
      cursor = new Date(cursor.getTime() - 86400000)
    }

    const outcomes = reviews.reduce((acc, review) => {
      acc.total += 1
      if (review.rating === "easy") acc.points += 1
      if (review.rating === "hard") acc.points += 0.5
      return acc
    }, { total: 0, points: 0 })
    const topicTotals = new Map<string, { subject: string; topic: string; total: number; points: number }>()
    for (const review of reviews) {
      const key = `${review.subject}::${review.topic}`
      const row = topicTotals.get(key) ?? { subject: review.subject, topic: review.topic, total: 0, points: 0 }
      row.total += 1
      if (review.rating === "easy") row.points += 1
      if (review.rating === "hard") row.points += 0.5
      topicTotals.set(key, row)
    }
    const weakTopics = [...topicTotals.values()].map((row) => ({
      subject: row.subject,
      topic: row.topic,
      reviews: row.total,
      accuracy: Math.round((row.points / row.total) * 100),
    })).sort((a, b) => a.accuracy - b.accuracy).slice(0, 4)

    const secondsThisWeek = sessions.reduce((sum, session) => sum + (session.activeSeconds ?? 0), 0)
    const secondsToday = todaySessions.reduce((sum, session) => sum + (session.activeSeconds ?? 0), 0)
    const progress = profile?.dailyGoalMinutes ? Math.min(100, Math.round((secondsToday / 60 / profile.dailyGoalMinutes) * 100)) : 0

    return NextResponse.json({
      profile: profile ? { studentCode: profile.studentCode, displayName: profile.displayName, dailyGoalMinutes: profile.dailyGoalMinutes } : null,
      metrics: {
        totalCards,
        totalReviews,
        reviewsToday,
        dueToday,
        reviewsThisWeek: outcomes.total,
        accuracy: outcomes.total ? Math.round((outcomes.points / outcomes.total) * 100) : null,
        streak,
        minutesThisWeek: Math.round(secondsThisWeek / 60),
        minutesToday: Math.round(secondsToday / 60),
        goalProgress: progress,
      },
      activity,
      weakTopics,
      nextTasks: nextTasks.map((task) => ({ id: String(task._id), title: task.title, subject: task.subject, dueAt: task.dueAt, priority: task.priority })),
      upcomingExams: upcomingExams.map((exam) => ({ id: String(exam._id), title: exam.title, subject: exam.subject, examAt: exam.examAt })),
    })
  } catch {
    return serverError()
  }
}
