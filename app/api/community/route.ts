import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { CommunityPost, Profile } from "@/lib/models"

const postSchema = z.object({
  subject: z.string().trim().min(1).max(60),
  content: z.string().trim().min(8).max(1800),
}).strict()

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const posts = await CommunityPost.find({ status: "visible" }).sort({ createdAt: -1 }).limit(50).lean()
    return NextResponse.json(posts.map((post) => ({
      id: String(post._id),
      studentCode: post.studentCode,
      subject: post.subject,
      content: post.content,
      createdAt: post.createdAt,
      isOwn: post.userId === user.id,
    })))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "community-post", 5, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the posting limit for now." }, { status: 429 })
    const parsed = postSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const profile = await Profile.findOne({ userId: user.id }).select("studentCode").lean()
    if (!profile) return NextResponse.json({ error: "Account setup is still loading." }, { status: 409 })
    const post = await CommunityPost.create({ ...parsed.data, userId: user.id, studentCode: profile.studentCode })
    return NextResponse.json({ id: String(post._id), studentCode: post.studentCode, subject: post.subject, content: post.content, createdAt: post.createdAt, isOwn: true }, { status: 201 })
  } catch {
    return serverError()
  }
}
