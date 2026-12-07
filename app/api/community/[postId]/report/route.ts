import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { CommunityPost, CommunityReport } from "@/lib/models"

const reportSchema = z.object({ reason: z.enum(["spam", "harassment", "unsafe", "other"]) }).strict()

export async function POST(request: Request, { params }: { params: Promise<{ postId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "community-report", 10, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the report limit for now." }, { status: 429 })
    const { postId } = await params
    if (!Types.ObjectId.isValid(postId)) return badRequest()
    const parsed = reportSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const post = await CommunityPost.findOne({ _id: postId, status: { $ne: "hidden" } }).select("userId").lean()
    if (!post || post.userId === user.id) return NextResponse.json({ error: "Post not found." }, { status: 404 })
    try {
      await CommunityReport.create({ postId, reporterId: user.id, reason: parsed.data.reason })
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === 11000) return NextResponse.json({ ok: true, alreadyReported: true })
      throw error
    }
    const updated = await CommunityPost.findByIdAndUpdate(postId, { $inc: { reportCount: 1 } }, { new: true }).select("reportCount").lean()
    if (updated && updated.reportCount >= 3) await CommunityPost.updateOne({ _id: postId, status: "visible" }, { $set: { status: "under-review" } })
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
