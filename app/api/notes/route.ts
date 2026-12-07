import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { StudyNote } from "@/lib/models"

const noteSchema = z.object({
  title: z.string().trim().min(1).max(160),
  content: z.string().max(30000).default(""),
  subject: z.string().trim().max(60).default(""),
  folder: z.string().trim().max(80).default("General"),
  isFavorite: z.boolean().default(false),
}).strict()

function serialize(note: Record<string, unknown>) {
  const { _id, userId: _userId, __v: _version, ...fields } = note
  return { id: String(_id), ...fields }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const query = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100)
    const filter: Record<string, unknown> = { userId: user.id }
    if (query) filter.$or = [
      { title: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
      { content: { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    ]
    const notes = await StudyNote.find(filter).sort({ isFavorite: -1, updatedAt: -1 }).limit(150).lean()
    return NextResponse.json(notes.map((note) => serialize(note as unknown as Record<string, unknown>)))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "note-create", 80, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the note creation limit for now." }, { status: 429 })
    const parsed = noteSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const note = await StudyNote.create({ ...parsed.data, userId: user.id })
    return NextResponse.json(serialize(note.toObject() as unknown as Record<string, unknown>), { status: 201 })
  } catch {
    return serverError()
  }
}
