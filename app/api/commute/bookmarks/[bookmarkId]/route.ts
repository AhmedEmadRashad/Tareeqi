import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { RouteBookmark } from "@/lib/models"

export async function DELETE(request: Request, { params }: { params: Promise<{ bookmarkId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { bookmarkId } = await params
    if (!Types.ObjectId.isValid(bookmarkId)) return badRequest()
    const result = await RouteBookmark.findOneAndDelete({ _id: bookmarkId, userId: user.id })
    if (!result) return NextResponse.json({ error: "Saved route not found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
