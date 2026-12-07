import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyNote } from "@/lib/models"

const patchSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  content: z.string().max(30000).optional(),
  subject: z.string().trim().max(60).optional(),
  folder: z.string().trim().max(80).optional(),
  isFavorite: z.boolean().optional(),
}).strict().refine((value) => Object.keys(value).length > 0)

export async function PATCH(request: Request, { params }: { params: Promise<{ noteId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { noteId } = await params
    if (!Types.ObjectId.isValid(noteId)) return badRequest()
    const parsed = patchSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const note = await StudyNote.findOneAndUpdate({ _id: noteId, userId: user.id }, { $set: parsed.data }, { new: true, runValidators: true }).lean()
    if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 })
    const { _id, userId: _userId, __v: _version, ...safeFields } = note
    return NextResponse.json({ id: String(_id), ...safeFields })
  } catch {
    return serverError()
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ noteId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { noteId } = await params
    if (!Types.ObjectId.isValid(noteId)) return badRequest()
    const deleted = await StudyNote.findOneAndDelete({ _id: noteId, userId: user.id })
    if (!deleted) return NextResponse.json({ error: "Note not found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch {
    return serverError()
  }
}
