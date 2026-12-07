import { NextResponse } from "next/server"
import { getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { CommunityPost, CommuteReport, Exam, Notification, Profile, Review, RouteBookmark, StudyCard, StudyClass, StudyNote, StudySession, StudyTask } from "@/lib/models"

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const [profile, cards, reviews, tasks, notes, exams, sessions, posts, commuteReports, routeBookmarks, notifications, classes] = await Promise.all([
      Profile.findOne({ userId: user.id }).select("studentCode displayName locale theme dailyGoalMinutes favoriteSubjects notificationPreferences createdAt").lean(),
      StudyCard.find({ userId: user.id }).select("subject topic question answer easeFactor intervalDays repetitions dueAt lastReviewedAt createdAt").lean(),
      Review.find({ userId: user.id }).select("cardId subject topic rating reviewedAt responseTimeSeconds").lean(),
      StudyTask.find({ userId: user.id }).select("title subject dueAt estimatedMinutes priority completedAt createdAt").lean(),
      StudyNote.find({ userId: user.id }).select("title content subject folder isFavorite createdAt updatedAt").lean(),
      Exam.find({ userId: user.id }).select("title subject examAt difficulty durationMinutes questions attempts createdAt").lean(),
      StudySession.find({ userId: user.id }).select("mode startedAt endedAt cardsReviewed activeSeconds").lean(),
      CommunityPost.find({ userId: user.id }).select("studentCode subject content status createdAt").lean(),
      CommuteReport.find({ userId: user.id }).select("from to details status createdAt").lean(),
      RouteBookmark.find({ userId: user.id }).select("from to createdAt").lean(),
      Notification.find({ userId: user.id }).select("kind title body readAt createdAt").lean(),
      StudyClass.find({ teacherId: user.id }).select("name subject inviteCode createdAt").lean(),
    ])
    const removeMongoFields = <T extends { _id: unknown; __v?: unknown }>(rows: T[]) => rows.map(({ _id, __v: _version, ...fields }) => ({ id: String(_id), ...fields }))
    const payload = {
      exportedAt: new Date().toISOString(),
      account: { id: user.id, name: user.name, email: user.email },
      profile,
      cards: removeMongoFields(cards as unknown as Array<{ _id: unknown; __v?: unknown }>),
      reviews: removeMongoFields(reviews as unknown as Array<{ _id: unknown; __v?: unknown }>),
      tasks: removeMongoFields(tasks as unknown as Array<{ _id: unknown; __v?: unknown }>),
      notes: removeMongoFields(notes as unknown as Array<{ _id: unknown; __v?: unknown }>),
      exams: removeMongoFields(exams as unknown as Array<{ _id: unknown; __v?: unknown }>),
      sessions: removeMongoFields(sessions as unknown as Array<{ _id: unknown; __v?: unknown }>),
      communityPosts: removeMongoFields(posts as unknown as Array<{ _id: unknown; __v?: unknown }>),
      commuteReports: removeMongoFields(commuteReports as unknown as Array<{ _id: unknown; __v?: unknown }>),
      savedRoutes: removeMongoFields(routeBookmarks as unknown as Array<{ _id: unknown; __v?: unknown }>),
      notifications: removeMongoFields(notifications as unknown as Array<{ _id: unknown; __v?: unknown }>),
      teacherClasses: removeMongoFields(classes as unknown as Array<{ _id: unknown; __v?: unknown }>),
    }
    return new NextResponse(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"tareeqi-data-export.json\"",
        "Cache-Control": "private, no-store",
      },
    })
  } catch {
    return serverError()
  }
}
