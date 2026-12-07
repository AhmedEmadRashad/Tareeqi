import { NextResponse } from "next/server"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { RouteBookmark } from "@/lib/models"

const routeSchema = z.object({ from: z.string().trim().min(1).max(80), to: z.string().trim().min(1).max(80) }).strict().refine((route) => route.from !== route.to)

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const routes = await RouteBookmark.find({ userId: user.id }).sort({ updatedAt: -1 }).limit(50).lean()
    return NextResponse.json(routes.map((route) => ({ id: String(route._id), from: route.from, to: route.to, updatedAt: route.updatedAt })))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = routeSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    try {
      const route = await RouteBookmark.create({ ...parsed.data, userId: user.id })
      return NextResponse.json({ id: String(route._id), from: route.from, to: route.to }, { status: 201 })
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return NextResponse.json({ saved: true, duplicate: true })
      throw error
    }
  } catch {
    return serverError()
  }
}
