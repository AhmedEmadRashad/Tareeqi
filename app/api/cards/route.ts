import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyCard } from "@/lib/models"

const createCardSchema = z.object({
  subject: z.string().trim().min(1).max(60),
  topic: z.string().trim().min(1).max(100),
  question: z.string().trim().min(1).max(2000),
  answer: z.string().trim().min(1).max(4000),
}).strict()

function serializeCard(card: Record<string, unknown>) {
  const { _id, userId: _userId, __v: _version, ...safeFields } = card
  return { id: String(_id), ...safeFields }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const url = new URL(request.url)
    const subject = url.searchParams.get("subject")?.trim()
    const dueOnly = url.searchParams.get("due") === "true"
    const filter: Record<string, unknown> = { userId: user.id }
    if (subject && subject !== "all") filter.subject = subject.slice(0, 60)
    if (dueOnly) filter.dueAt = { $lte: new Date() }
    const cards = await StudyCard.find(filter).sort({ dueAt: 1, createdAt: -1 }).limit(300).lean()
    return NextResponse.json(cards.map((card) => serializeCard(card as unknown as Record<string, unknown>)))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "card-create", 100, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the card creation limit for now." }, { status: 429 })
    const parsed = createCardSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const card = await StudyCard.create({ ...parsed.data, userId: user.id, dueAt: new Date() })
    return NextResponse.json(serializeCard(card.toObject() as unknown as Record<string, unknown>), { status: 201 })
  } catch {
    return serverError()
  }
}
