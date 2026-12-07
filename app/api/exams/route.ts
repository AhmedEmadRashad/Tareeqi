import { NextResponse } from "next/server"
import { z } from "zod"
import { allowRate, badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Exam } from "@/lib/models"

const questionSchema = z.object({
  prompt: z.string().trim().min(1).max(1200),
  options: z.array(z.string().trim().min(1).max(400)).min(2).max(6),
  correctAnswerIndex: z.number().int().min(0).max(5),
  explanation: z.string().trim().min(1).max(1500),
}).strict().refine((question) => question.correctAnswerIndex < question.options.length)

const examSchema = z.object({
  title: z.string().trim().min(1).max(120),
  subject: z.string().trim().min(1).max(60),
  examAt: z.string().datetime().nullable().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  durationMinutes: z.number().int().min(5).max(180).default(20),
  questions: z.array(questionSchema).min(1).max(50),
}).strict()

function publicExam(exam: Record<string, unknown>) {
  const { _id, userId: _userId, __v: _version, questions, ...details } = exam
  return {
    id: String(_id),
    ...details,
    questions: Array.isArray(questions) ? questions.map((question) => {
      const { prompt, options } = question as { prompt: string; options: string[] }
      return { prompt, options }
    }) : [],
  }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const exams = await Exam.find({ userId: user.id }).sort({ examAt: 1, createdAt: -1 }).limit(100).lean()
    return NextResponse.json(exams.map((exam) => publicExam(exam as unknown as Record<string, unknown>)))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (!await allowRate(user.id, "exam-create", 25, 60 * 60 * 1000)) return NextResponse.json({ error: "You’ve reached the exam creation limit for now." }, { status: 429 })
    const parsed = examSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const exam = await Exam.create({
      ...parsed.data,
      examAt: parsed.data.examAt ? new Date(parsed.data.examAt) : null,
      userId: user.id,
    })
    return NextResponse.json({ id: String(exam._id), title: exam.title, subject: exam.subject, examAt: exam.examAt, difficulty: exam.difficulty, durationMinutes: exam.durationMinutes, questions: (exam.questions as Array<{ prompt: string; options: string[] }>).map(({ prompt, options }) => ({ prompt, options })) }, { status: 201 })
  } catch {
    return serverError()
  }
}
