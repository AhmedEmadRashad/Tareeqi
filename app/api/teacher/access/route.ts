import { NextResponse } from "next/server"
import { z } from "zod"
import { getAuthorizedUser, badRequest, serverError, unauthorized } from "@/lib/api"
import { TeacherAccessRequest } from "@/lib/models"

const requestSchema = z.object({ message: z.string().trim().max(500).default("") }).strict()

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role === "teacher" || user.role === "admin") return NextResponse.json({ status: "approved" })
    const existing = await TeacherAccessRequest.findOne({ userId: user.id }).select("status message createdAt").lean()
    return NextResponse.json(existing ? { status: existing.status, message: existing.message, createdAt: existing.createdAt } : { status: "none" })
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role === "teacher" || user.role === "admin") return NextResponse.json({ status: "approved" })
    const parsed = requestSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const accessRequest = await TeacherAccessRequest.findOneAndUpdate(
      { userId: user.id },
      { $set: { message: parsed.data.message }, $setOnInsert: { status: "pending" } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).select("status message createdAt").lean()
    return NextResponse.json({ status: accessRequest?.status ?? "pending" }, { status: 202 })
  } catch {
    return serverError()
  }
}
