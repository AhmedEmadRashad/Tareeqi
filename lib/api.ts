import { NextResponse } from "next/server"
import { getRequestUser } from "@/lib/auth-session"
import { connectMongo } from "@/lib/mongo"
import { RateLimit } from "@/lib/models"

function hasSafeRequestOrigin(request: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) return true
  const origin = request.headers.get("origin")
  if (!origin) return false
  try {
    return new URL(origin).origin === new URL(request.url).origin
  } catch {
    return false
  }
}

export async function getAuthorizedUser(request: Request) {
  if (!hasSafeRequestOrigin(request)) return null
  const user = await getRequestUser(request)
  if (!user) return null
  await connectMongo()
  return user
}

export function badRequest(message = "Check the submitted information.") {
  return NextResponse.json({ error: message }, { status: 400 })
}

export function unauthorized() {
  return NextResponse.json({ error: "Sign in to continue." }, { status: 401 })
}

export function forbidden() {
  return NextResponse.json({ error: "You don’t have permission to do that." }, { status: 403 })
}

export function serverError() {
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 })
}

export async function allowRate(userId: string, action: string, limit: number, windowMs: number) {
  const now = Date.now()
  const windowStart = new Date(Math.floor(now / windowMs) * windowMs)
  const expiresAt = new Date(windowStart.getTime() + windowMs * 2)
  const result = await RateLimit.findOneAndUpdate(
    { userId, action, windowStart },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean()
  return Boolean(result && result.count <= limit)
}
