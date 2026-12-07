import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { badRequest, forbidden, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Profile, StudyClass } from "@/lib/models"

const classSchema = z.object({ name: z.string().trim().min(2).max(100), subject: z.string().trim().min(1).max(60) }).strict()

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const classes = await StudyClass.find({ teacherId: user.id }).sort({ createdAt: -1 }).lean()
    const studentIds = [...new Set(classes.flatMap((item) => item.studentIds))]
    const profiles = studentIds.length ? await Profile.find({ userId: { $in: studentIds } }).select("userId studentCode").lean() : []
    const codeById = new Map(profiles.map((profile) => [profile.userId, profile.studentCode]))
    return NextResponse.json(classes.map((item) => ({
      id: String(item._id),
      name: item.name,
      subject: item.subject,
      inviteCode: item.inviteCode,
      students: item.studentIds.map((studentId: string) => codeById.get(studentId)).filter(Boolean),
      studentCount: item.studentIds.length,
    })))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const parsed = classSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const inviteCode = randomBytes(5).toString("hex").toUpperCase()
    const studyClass = await StudyClass.create({ ...parsed.data, teacherId: user.id, inviteCode })
    return NextResponse.json({ id: String(studyClass._id), name: studyClass.name, subject: studyClass.subject, inviteCode: studyClass.inviteCode, students: [], studentCount: 0 }, { status: 201 })
  } catch {
    return serverError()
  }
}
