import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyTask } from "@/lib/models"

const patchSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  subject: z.string().trim().max(60).optional(),
  dueAt: z.string().datetime().optional(),
  estimatedMinutes: z.number().int().min(5).max(480).optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
  completed: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export async function PATCH(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { taskId } = await params
    if (!Types.ObjectId.isValid(taskId)) return badRequest()
    const parsed = patchSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const { completed, dueAt, ...fields } = parsed.data
    const update: Record<string, unknown> = { ...fields }
    if (dueAt) update.dueAt = new Date(dueAt)
    if (completed !== undefined) update.completedAt = completed ? new Date() : null
    const task = await StudyTask.findOneAndUpdate({ _id: taskId, userId: user.id }, { $set: update }, { new: true, runValidators: true }).lean()
    if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 })
    const { _id, userId: _userId, __v: _version, ...safeFields } = task
    return NextResponse.json({ id: String(_id), ...safeFields })
  } catch {
    return serverError()
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ taskId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { taskId } = await params
    if (!Types.ObjectId.isValid(taskId)) return badRequest()
    const deleted = await StudyTask.findOneAndDelete({ _id: taskId, userId: user.id })
    if (!deleted) return NextResponse.json({ error: "Task not found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
