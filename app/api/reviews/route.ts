import { NextResponse } from "next/server"
import mongoose, { Types } from "mongoose"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Review, StudyCard } from "@/lib/models"

const reviewSchema = z.object({
  cardId: z.string().refine((value) => Types.ObjectId.isValid(value)),
  clientReviewId: z.string().uuid(),
  rating: z.enum(["missed", "hard", "easy"]),
  responseTimeSeconds: z.number().int().min(0).max(3600).default(0),
}).strict()

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "card-review", 360, 60 * 60 * 1000)) return NextResponse.json({ error: "Please take a short break before reviewing more cards." }, { status: 429 })
    const parsed = reviewSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const { cardId, clientReviewId, rating, responseTimeSeconds } = parsed.data
    const prior = await Review.findOne({ userId: user.id, clientReviewId }).lean()
    if (prior) return NextResponse.json({ ok: true, duplicate: true })

    let dueAt: Date | null = null
    await mongoose.connection.transaction(async (session) => {
      const card = await StudyCard.findOne({ _id: cardId, userId: user.id }).session(session)
      if (!card) throw new Error("CARD_NOT_FOUND")
      const now = new Date()
      let intervalDays = card.intervalDays || 1
      let repetitions = card.repetitions || 0
      let easeFactor = card.easeFactor || 2.5

      if (rating === "missed") {
        intervalDays = 1 / 1440
        repetitions = 0
        easeFactor = Math.max(1.3, easeFactor - 0.2)
      } else if (rating === "hard") {
        intervalDays = Math.max(1, intervalDays) * 1.2
        repetitions += 1
        easeFactor = Math.max(1.3, easeFactor - 0.15)
      } else {
        intervalDays = Math.max(1, intervalDays) * 2.5
        repetitions += 1
        easeFactor = Math.min(3.2, easeFactor + 0.1)
      }

      dueAt = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000)
      card.set({ intervalDays, repetitions, easeFactor, dueAt, lastReviewedAt: now })
      await card.save({ session })
      await Review.create([{
        userId: user.id,
        cardId: card._id,
        clientReviewId,
        subject: card.subject,
        topic: card.topic,
        rating,
        reviewedAt: now,
        responseTimeSeconds,
      }], { session })
    })
    return NextResponse.json({ ok: true, dueAt })
  } catch (error) {
    if (error instanceof Error && error.message === "CARD_NOT_FOUND") return NextResponse.json({ error: "Card not found." }, { status: 404 })
    if (error && typeof error === "object" && "code" in error && error.code === 11000) return NextResponse.json({ ok: true, duplicate: true })
    return serverError()
  }
}
