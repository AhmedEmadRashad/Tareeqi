import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudySession } from "@/lib/models"

const startSchema = z.object({ mode: z.enum(["study", "commute", "exam"]).default("study") }).strict()
const endSchema = z.object({ sessionId: z.string().refine((value) => Types.ObjectId.isValid(value)) }).strict()

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = startSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const session = await StudySession.create({ userId: user.id, mode: parsed.data.mode, startedAt: new Date() })
    return NextResponse.json({ id: String(session._id), startedAt: session.startedAt }, { status: 201 })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = endSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const session = await StudySession.findOne({ _id: parsed.data.sessionId, userId: user.id, endedAt: null })
    if (!session) return NextResponse.json({ error: "Session not found or already completed." }, { status: 404 })
    const endedAt = new Date()
    const elapsed = Math.max(0, Math.min(8 * 60 * 60, Math.floor((endedAt.getTime() - new Date(session.startedAt).getTime()) / 1000)))
    session.endedAt = endedAt
    session.activeSeconds = elapsed
    await session.save()
    return NextResponse.json({ ok: true, activeSeconds: elapsed })
  } catch {
    return serverError()
  }
}
