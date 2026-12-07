import { openDB, type DBSchema } from "idb"

export type CachedStudyCard = {
  id: string
  subject: string
  topic: string
  question: string
  answer: string
  dueAt: string | Date
  intervalDays: number
  easeFactor: number
  repetitions: number
  [key: string]: unknown
}

export type QueuedReview = {
  clientReviewId: string
  cardId: string
  rating: "missed" | "hard" | "easy"
  responseTimeSeconds: number
}

type CardRecord = { key: string; userId: string; card: CachedStudyCard }
type ReviewRecord = QueuedReview & { userId: string }

interface TareeqiOfflineDB extends DBSchema {
  cards: { key: string; value: CardRecord }
  reviews: { key: string; value: ReviewRecord }
}

const database = openDB<TareeqiOfflineDB>("tareeqi-offline", 1, {
  upgrade(db) {
    db.createObjectStore("cards", { keyPath: "key" })
    db.createObjectStore("reviews", { keyPath: "clientReviewId" })
  },
})

export async function cacheStudyCards(userId: string, cards: CachedStudyCard[]) {
  const db = await database
  const tx = db.transaction("cards", "readwrite")
  const existing = await tx.store.getAll()
  for (const record of existing) if (record.userId === userId) await tx.store.delete(record.key)
  for (const card of cards) await tx.store.put({ key: `${userId}:${card.id}`, userId, card })
  await tx.done
}

export async function cacheStudyCard(userId: string, card: CachedStudyCard) {
  const db = await database
  await db.put("cards", { key: `${userId}:${card.id}`, userId, card })
}

export async function getCachedStudyCards(userId: string) {
  const db = await database
  const records = await db.getAll("cards")
  return records.filter((record) => record.userId === userId).map((record) => record.card)
}

export async function queueReview(userId: string, review: QueuedReview) {
  const db = await database
  await db.put("reviews", { ...review, userId })
}

export async function getQueuedReviews(userId: string) {
  const db = await database
  const records = await db.getAll("reviews")
  return records.filter((record) => record.userId === userId)
}

export async function syncQueuedReviews(userId: string) {
  const db = await database
  const pending = await getQueuedReviews(userId)
  let synced = 0
  for (const review of pending) {
    const response = await fetch("/api/reviews", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        clientReviewId: review.clientReviewId,
        cardId: review.cardId,
        rating: review.rating,
        responseTimeSeconds: review.responseTimeSeconds,
      }),
    })
    if (response.ok) {
      await db.delete("reviews", review.clientReviewId)
      synced += 1
    } else if (response.status === 401 || response.status === 403 || response.status === 404) {
      break
    }
  }
  return { synced, remaining: (await getQueuedReviews(userId)).length }
}

export async function clearOfflineUserCache(userId: string) {
  const db = await database
  const tx = db.transaction(["cards", "reviews"], "readwrite")
  const [cards, reviews] = await Promise.all([tx.objectStore("cards").getAll(), tx.objectStore("reviews").getAll()])
  for (const card of cards) if (card.userId === userId) await tx.objectStore("cards").delete(card.key)
  for (const review of reviews) if (review.userId === userId) await tx.objectStore("reviews").delete(review.clientReviewId)
  await tx.done
}
