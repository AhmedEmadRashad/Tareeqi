import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyCard } from "@/lib/models"

const cardPatchSchema = z.object({
  subject: z.string().trim().min(1).max(60).optional(),
  topic: z.string().trim().min(1).max(100).optional(),
  question: z.string().trim().min(1).max(2000).optional(),
  answer: z.string().trim().min(1).max(4000).optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

function serializeCard(card: Record<string, unknown>) {
  const { _id, userId: _userId, __v: _version, ...safeFields } = card
  return { id: String(_id), ...safeFields }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ cardId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { cardId } = await params
    if (!Types.ObjectId.isValid(cardId)) return badRequest()
    const parsed = cardPatchSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const card = await StudyCard.findOneAndUpdate({ _id: cardId, userId: user.id }, { $set: parsed.data }, { new: true, runValidators: true }).lean()
    if (!card) return NextResponse.json({ error: "Card not found." }, { status: 404 })
    return NextResponse.json(serializeCard(card as unknown as Record<string, unknown>))
  } catch {
    return serverError()
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ cardId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { cardId } = await params
    if (!Types.ObjectId.isValid(cardId)) return badRequest()
    const deleted = await StudyCard.findOneAndDelete({ _id: cardId, userId: user.id })
    if (!deleted) return NextResponse.json({ error: "Card not found." }, { status: 404 })
    await import("@/lib/models").then(({ Review }) => Review.deleteMany({ userId: user.id, cardId }))
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
