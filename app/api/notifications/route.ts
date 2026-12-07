import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Exam, Notification, Profile, StudyTask } from "@/lib/models"

const updateSchema = z.object({ id: z.string().refine((value) => Types.ObjectId.isValid(value)).optional(), markAllRead: z.boolean().optional() }).strict().refine((value) => Boolean(value.id) !== Boolean(value.markAllRead))

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const now = new Date()
    const taskReminderUntil = new Date(now.getTime() + 24 * 60 * 60 * 1000)
    const examReminderUntil = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    const [profile, dueTasks, upcomingExams] = await Promise.all([
      Profile.findOne({ userId: user.id }).select("notificationPreferences").lean(),
      StudyTask.find({ userId: user.id, completedAt: null, dueAt: { $lte: taskReminderUntil } }).select("_id title dueAt").sort({ dueAt: 1 }).limit(20).lean(),
      Exam.find({ userId: user.id, examAt: { $gte: now, $lte: examReminderUntil } }).select("_id title examAt").sort({ examAt: 1 }).limit(20).lean(),
    ])
    const preferences = profile?.notificationPreferences ?? { studyReminders: true, examReminders: true }
    const reminders = [
      ...(preferences.studyReminders ? dueTasks.map((task) => ({
        userId: user.id,
        sourceKey: `task:${String(task._id)}`,
        kind: "deadline" as const,
        title: task.dueAt < now ? "Study task overdue" : "Study task due soon",
        body: `${task.title} · due ${new Date(task.dueAt).toLocaleString()}`,
      })) : []),
      ...(preferences.examReminders ? upcomingExams.map((exam) => ({
        userId: user.id,
        sourceKey: `exam:${String(exam._id)}`,
        kind: "exam" as const,
        title: "Exam coming up",
        body: `${exam.title} · ${new Date(exam.examAt).toLocaleString()}`,
      })) : []),
    ]
    await Promise.all(reminders.map(async (reminder) => {
      try {
        await Notification.updateOne(
          { userId: user.id, sourceKey: reminder.sourceKey },
          { $setOnInsert: reminder },
          { upsert: true },
        )
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === 11000)) throw error
      }
    }))
    const notifications = await Notification.find({ userId: user.id }).sort({ createdAt: -1 }).limit(100).lean()
    return NextResponse.json(notifications.map((item) => ({ id: String(item._id), kind: item.kind, title: item.title, body: item.body, readAt: item.readAt, createdAt: item.createdAt })))
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = updateSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    if (parsed.data.markAllRead) {
      await Notification.updateMany({ userId: user.id, readAt: null }, { $set: { readAt: new Date() } })
    } else {
      const result = await Notification.updateOne({ _id: parsed.data.id, userId: user.id }, { $set: { readAt: new Date() } })
      if (result.matchedCount === 0) return NextResponse.json({ error: "Notification not found." }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
