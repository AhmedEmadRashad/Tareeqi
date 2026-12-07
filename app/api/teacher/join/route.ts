import { NextResponse } from "next/server"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyClass } from "@/lib/models"

const joinSchema = z.object({ inviteCode: z.string().trim().min(6).max(24).toUpperCase() }).strict()

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = joinSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const result = await StudyClass.updateOne({ inviteCode: parsed.data.inviteCode }, { $addToSet: { studentIds: user.id } })
    if (!result.matchedCount) return NextResponse.json({ error: "That invite code wasn’t found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
