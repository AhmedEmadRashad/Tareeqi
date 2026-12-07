import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyTask } from "@/lib/models"

const taskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subject: z.string().trim().max(60).default(""),
  dueAt: z.string().datetime(),
  estimatedMinutes: z.number().int().min(5).max(480).default(25),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
}).strict()

function serialize(task: Record<string, unknown>) {
  const { _id, userId: _userId, __v: _version, ...fields } = task
  return { id: String(_id), ...fields }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const tasks = await StudyTask.find({ userId: user.id }).sort({ dueAt: 1 }).limit(200).lean()
    return NextResponse.json(tasks.map((task) => serialize(task as unknown as Record<string, unknown>)))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "planner-create", 100, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the task creation limit for now." }, { status: 429 })
    const parsed = taskSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const task = await StudyTask.create({ ...parsed.data, dueAt: new Date(parsed.data.dueAt), userId: user.id })
    return NextResponse.json(serialize(task.toObject() as unknown as Record<string, unknown>), { status: 201 })
  } catch {
    return serverError()
  }
}
