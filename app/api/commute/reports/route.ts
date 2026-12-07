import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { CommuteReport } from "@/lib/models"

const reportSchema = z.object({
  from: z.string().trim().min(1).max(80),
  to: z.string().trim().min(1).max(80),
  details: z.string().trim().min(5).max(500),
}).strict().refine((data) => data.from !== data.to)

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const reports = await CommuteReport.find({ userId: user.id }).select("from to details status createdAt").sort({ createdAt: -1 }).limit(20).lean()
    return NextResponse.json(reports.map((report) => ({ id: String(report._id), from: report.from, to: report.to, details: report.details, status: report.status, createdAt: report.createdAt })))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "commute-report", 10, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the report limit for now." }, { status: 429 })
    const parsed = reportSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const report = await CommuteReport.create({ ...parsed.data, userId: user.id })
    return NextResponse.json({ id: String(report._id), status: report.status }, { status: 201 })
  } catch {
    return serverError()
  }
}
