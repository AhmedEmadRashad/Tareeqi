import { NextResponse } from "next/server"
import { Types } from "mongoose"
import { badRequest, forbidden, getAuthorizedUser, serverError, unauthorized } from "@/lib/api"
import { QuestionBankItem, StudyClass } from "@/lib/models"

type CsvRow = string[]

function parseCsv(text: string): CsvRow[] {
  const rows: CsvRow[] = []
  let row: string[] = []
  let cell = ""
  let quoted = false
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { cell += '"'; index += 1 }
      else quoted = !quoted
    } else if (char === "," && !quoted) {
      row.push(cell.trim()); cell = ""
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1
      row.push(cell.trim())
      if (row.some(Boolean)) rows.push(row)
      row = []; cell = ""
    } else {
      cell += char
    }
  }
  if (quoted) throw new Error("CSV_QUOTE")
  row.push(cell.trim())
  if (row.some(Boolean)) rows.push(row)
  return rows
}

export async function GET(request: Request, { params }: { params: Promise<{ classId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const { classId } = await params
    if (!Types.ObjectId.isValid(classId)) return badRequest()
    const studyClass = await StudyClass.findOne({ _id: classId, teacherId: user.id }).select("_id").lean()
    if (!studyClass) return NextResponse.json({ error: "Class not found." }, { status: 404 })
    const items = await QuestionBankItem.find({ teacherId: user.id, classId }).sort({ createdAt: -1 }).limit(500).lean()
    return NextResponse.json(items.map((item) => ({ id: String(item._id), subject: item.subject, topic: item.topic, question: item.question, answer: item.answer })))
  } catch {
    return serverError()
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ classId: string }> }) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    if (user.role !== "teacher" && user.role !== "admin") return forbidden()
    const { classId } = await params
    if (!Types.ObjectId.isValid(classId)) return badRequest()
    const studyClass = await StudyClass.findOne({ _id: classId, teacherId: user.id }).select("subject").lean()
    if (!studyClass) return NextResponse.json({ error: "Class not found." }, { status: 404 })
    const form = await request.formData()
    const file = form.get("file")
    if (!(file instanceof File) || file.size === 0 || file.size > 1024 * 1024 || !file.name.toLowerCase().endsWith(".csv")) return badRequest("Choose a CSV file under 1 MB.")
    const text = await file.text()
    if (text.length > 1024 * 1024) return badRequest("That CSV file is too large.")
    let rows: CsvRow[]
    try { rows = parseCsv(text) } catch { return badRequest("The CSV formatting is invalid.") }
    if (rows.length < 2 || rows.length > 501) return badRequest("Include a header row and no more than 500 questions.")
    const header = rows[0].map((value) => value.toLowerCase())
    if (header.join(",") !== "subject,topic,question,answer") return badRequest("Use exactly these columns: subject, topic, question, answer. Do not include names or student details.")
    const items = rows.slice(1).map((row) => ({
      teacherId: user.id,
      classId,
      subject: row[0]?.trim() || studyClass.subject,
      topic: row[1]?.trim(),
      question: row[2]?.trim(),
      answer: row[3]?.trim(),
    }))
    if (items.some((item) => !item.subject || item.subject.length > 60 || !item.topic || item.topic.length > 100 || !item.question || item.question.length > 2000 || !item.answer || item.answer.length > 4000)) return badRequest("One or more rows are missing a field or exceed the allowed length.")
    await QuestionBankItem.insertMany(items, { ordered: true })
    return NextResponse.json({ imported: items.length }, { status: 201 })
  } catch {
    return serverError()
  }
}
