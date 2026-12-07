import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, forbidden, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Profile, Review, StudyClass } from "@/lib/models"

const patchSchema = z.object({ name: z.string().trim().min(2).max(100).optional(), subject: z.string().trim().min(1).max(60).optional() }).strict().refine((value) => Object.keys(value).length > 0)

export async function GET(request: Request, { params }: { params: Promise<{ classId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const { classId } = await params
    if (!Types.ObjectId.isValid(classId)) return badRequest()
    const studyClass = await StudyClass.findOne({ _id: classId, teacherId: user.id }).lean()
    if (!studyClass) return NextResponse.json({ error: "Class not found." }, { status: 404 })
    const studentIds = studyClass.studentIds as string[]
    const [profiles, weakTopics] = await Promise.all([
      studentIds.length ? Profile.find({ userId: { $in: studentIds } }).select("userId studentCode").lean() : [],
      studentIds.length ? Review.aggregate([
        { $match: { userId: { $in: studentIds }, reviewedAt: { $gte: new Date(Date.now() - 7 * 86400000) } } },
        { $group: { _id: { subject: "$subject", topic: "$topic" }, total: { $sum: 1 }, score: { $sum: { $switch: { branches: [{ case: { $eq: ["$rating", "easy"] }, then: 1 }, { case: { $eq: ["$rating", "hard"] }, then: 0.5 }], default: 0 } } } } },
        { $match: { total: { $gte: 3 } } },
        { $project: { _id: 0, subject: "$_id.subject", topic: "$_id.topic", reviews: "$total", accuracy: { $round: [{ $multiply: [{ $divide: ["$score", "$total"] }, 100] }, 0] } } },
        { $sort: { accuracy: 1 } },
        { $limit: 10 },
      ]) : [],
    ])
    return NextResponse.json({ id: String(studyClass._id), name: studyClass.name, subject: studyClass.subject, inviteCode: studyClass.inviteCode, studentCodes: profiles.map((profile) => profile.studentCode), studentCount: studentIds.length, weakTopics })
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ classId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const { classId } = await params
    if (!Types.ObjectId.isValid(classId)) return badRequest()
    const parsed = patchSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const updated = await StudyClass.findOneAndUpdate({ _id: classId, teacherId: user.id }, { $set: parsed.data }, { new: true, runValidators: true }).lean()
    if (!updated) return NextResponse.json({ error: "Class not found." }, { status: 404 })
    return NextResponse.json({ id: String(updated._id), name: updated.name, subject: updated.subject })
  } catch {
    return serverError()
  }
}
