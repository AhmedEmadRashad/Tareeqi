import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { z } from "zod"
import { badRequest, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { Exam } from "@/lib/models"

const answerSchema = z.object({
  answers: z.array(z.number().int().min(-1).max(5)).max(50),
}).strict()

export async function POST(request: Request, { params }: { params: Promise<{ examId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const { examId } = await params
    if (!Types.ObjectId.isValid(examId)) return badRequest()
    const parsed = answerSchema.safeParse(await request.json())
    if (!parsed.success) return badRequest()
    const exam = await Exam.findOne({ _id: examId, userId: user.id }).lean()
    if (!exam) return NextResponse.json({ error: "Exam not found." }, { status: 404 })
    const questions = exam.questions as Array<{ prompt: string; options: string[]; correctAnswerIndex: number; explanation: string }>
    if (parsed.data.answers.length !== questions.length) return badRequest("Answer every question before submitting.")
    const correct = questions.reduce((count, question, index) => count + (parsed.data.answers[index] === question.correctAnswerIndex ? 1 : 0), 0)
    const score = Math.round((correct / exam.questions.length) * 100)
    const completedAt = new Date()
    await Exam.updateOne({ _id: examId, userId: user.id }, { $push: { attempts: { answers: parsed.data.answers, score, completedAt } } })
    return NextResponse.json({ score, correct, total: questions.length, completedAt, review: questions.map((question, index) => ({ prompt: question.prompt, selectedIndex: parsed.data.answers[index], correctIndex: question.correctAnswerIndex, explanation: question.explanation })) })
  } catch {
    return serverError()
  }
}
