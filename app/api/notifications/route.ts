import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Notification } from "@/lib/models"

const updateSchema = z.object({ id: z.string().refine((value) => Types.ObjectId.isValid(value)).optional(), markAllRead: z.boolean().optional() }).strict().refine((value) => Boolean(value.id) !== Boolean(value.markAllRead))

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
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
