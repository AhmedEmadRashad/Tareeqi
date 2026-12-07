"use client"

import { useEffect, useMemo, useState, type FormEvent } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { ArrowLeft, Check, ClipboardCheck, Clock3, Plus, RotateCcw, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel, FieldSet, FieldLegend } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher, formatDate } from "@/components/workspace/data"
import type { ExamItem } from "@/components/workspace/types"

type Question = { prompt: string; options: string[] }
type Result = { score: number; correct: number; total: number; review: Array<{ prompt: string; selectedIndex: number; correctIndex: number; explanation: string }> }
type Draft = { title: string; subject: string; prompt: string; options: [string, string, string, string]; correctAnswerIndex: number; explanation: string; durationMinutes: number }

export function ExamsView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: exams, error, isLoading, mutate } = useSWR<ExamItem[]>("/api/exams", fetcher)
  const [open, setOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft>({ title: "", subject: "", prompt: "", options: ["", "", "", ""], correctAnswerIndex: 0, explanation: "", durationMinutes: 20 })
  const [sourceText, setSourceText] = useState("")
  const [sourceSubject, setSourceSubject] = useState("")
  const [activeExam, setActiveExam] = useState<ExamItem | null>(null)
  const [questionOrder, setQuestionOrder] = useState<number[]>([])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [expired, setExpired] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const t = (en: string, ar: string) => isArabic ? ar : en
  const progress = useMemo(() => activeExam ? Object.keys(answers).length : 0, [activeExam, answers])

  useEffect(() => {
    if (!activeExam || result || secondsLeft <= 0) return
    const timer = window.setInterval(() => setSecondsLeft((remaining) => Math.max(0, remaining - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [activeExam, result, secondsLeft])

  useEffect(() => {
    if (activeExam && !result && secondsLeft === 0) setExpired(true)
  }, [activeExam, result, secondsLeft])

  function startExam(exam: ExamItem) {
    const order = exam.questions.map((_, index) => index).sort(() => Math.random() - 0.5)
    setActiveExam(exam)
    setQuestionOrder(order)
    setAnswers({})
    setResult(null)
    setExpired(false)
    setSecondsLeft(exam.durationMinutes * 60)
  }

  function endExam() {
    setActiveExam(null)
    setResult(null)
    setAnswers({})
    setExpired(false)
  }

  async function submitExam() {
    if (!activeExam || busy || result) return
    if (Object.keys(answers).length !== activeExam.questions.length) {
      toast.error(t("Answer every question before submitting.", "أجب عن جميع الأسئلة قبل التسليم."))
      return
    }
    setBusy(true)
    try {
      const response = await jsonBody<Result>(`/api/exams/${activeExam.id}/submit`, "POST", { answers: activeExam.questions.map((_, index) => answers[index]) })
      setResult(response)
      await mutate()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t submit your exam.", "تعذر تسليم الاختبار."))
    } finally {
      setBusy(false)
    }
  }

  async function createManualExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      const response = await jsonBody<ExamItem>("/api/exams", "POST", {
        title: draft.title,
        subject: draft.subject,
        durationMinutes: draft.durationMinutes,
        questions: [{ prompt: draft.prompt, options: draft.options, correctAnswerIndex: draft.correctAnswerIndex, explanation: draft.explanation }],
      })
      await mutate()
      setOpen(false)
      setDraft({ title: "", subject: "", prompt: "", options: ["", "", "", ""], correctAnswerIndex: 0, explanation: "", durationMinutes: 20 })
      toast.success(t("Practice quiz created.", "تم إنشاء الاختبار التدريبي."))
      const created = (await apiRequest<ExamItem[]>("/api/exams")).find((exam) => exam.id === response.id) ?? response
      if (created.questions?.length) startExam(created)
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t create the quiz.", "تعذر إنشاء الاختبار."))
    } finally {
      setBusy(false)
    }
  }

  async function generateExam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      const generated = await jsonBody<{ exam: ExamItem }>("/api/ai/generate", "POST", { task: "quiz", subject: sourceSubject, text: sourceText, count: 5 })
      await mutate()
      setAiOpen(false)
      setSourceText("")
      setSourceSubject("")
      const created = (await apiRequest<ExamItem[]>("/api/exams")).find((exam) => exam.id === generated.exam.id) ?? generated.exam
      startExam(created)
      toast.success(t("A practice quiz is ready.", "الاختبار التدريبي جاهز."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t generate a quiz.", "تعذر إنشاء الاختبار."))
    } finally {
      setBusy(false)
    }
  }

  const clock = `${Math.floor(secondsLeft / 60).toString().padStart(2, "0")}:${(secondsLeft % 60).toString().padStart(2, "0")}`

  if (activeExam) return <div className="mx-auto flex max-w-3xl flex-col gap-5">
    <div className="flex items-center justify-between gap-3"><Button variant="ghost" onClick={endExam}><ArrowLeft className="size-4" data-icon="inline-start" />{t("Exit quiz", "إنهاء الاختبار")}</Button><Badge variant={expired ? "destructive" : "secondary"}><Clock3 className="size-3.5" data-icon="inline-start" />{clock}</Badge></div>
    <Card><CardHeader><CardTitle>{result ? t("Your result", "نتيجتك") : activeExam.title}</CardTitle><CardDescription>{result ? `${result.correct} / ${result.total} ${t("correct ·", "إجابة صحيحة ·")} ${result.score}%` : `${activeExam.subject} · ${progress} / ${activeExam.questions.length} ${t("answered", "تمت الإجابة")}`}</CardDescription></CardHeader><CardContent>
      {result ? <div className="flex flex-col gap-4"><div className="rounded-2xl bg-primary/5 p-5 text-center"><p className="text-4xl font-semibold text-primary">{result.score}%</p><p className="mt-1 text-sm text-muted-foreground">{result.correct} {t("correct answers", "إجابات صحيحة")}</p></div>{result.review.map((item, index) => <div key={`${index}-${item.prompt}`} className="rounded-xl border p-4"><p className="font-medium">{index + 1}. {item.prompt}</p><p className="mt-2 text-sm">{t("Your answer", "إجابتك")}: {activeExam.questions[index]?.options[item.selectedIndex] ?? t("No answer", "لا توجد إجابة")}</p><p className="mt-1 text-sm text-primary">{t("Correct answer", "الإجابة الصحيحة")}: {activeExam.questions[index]?.options[item.correctIndex]}</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.explanation}</p></div>)}<Button onClick={endExam} className="mt-2">{t("Back to exam center", "العودة إلى الاختبارات")}</Button></div> : <div className="flex flex-col gap-6">{expired && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{t("Time is up. Submit your answers to see the result.", "انتهى الوقت. أرسل إجاباتك لعرض النتيجة.")}</p>}{questionOrder.map((questionIndex, position) => {
        const question = activeExam.questions[questionIndex]
        return <FieldSet key={questionIndex} className="rounded-xl border p-4 sm:p-5"><FieldLegend className="max-w-full text-base leading-relaxed">{position + 1}. {question.prompt}</FieldLegend><div className="mt-3 grid gap-2">{question.options.map((option, optionIndex) => <button key={`${questionIndex}-${optionIndex}`} type="button" aria-pressed={answers[questionIndex] === optionIndex} onClick={() => setAnswers((previous) => ({ ...previous, [questionIndex]: optionIndex }))} className={`min-h-11 rounded-lg border px-3 text-start text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${answers[questionIndex] === optionIndex ? "border-primary bg-primary/5" : "hover:bg-muted"}`}><span className="me-2 inline-flex size-6 items-center justify-center rounded-full bg-muted text-xs font-medium">{String.fromCharCode(65 + optionIndex)}</span>{option}</button>)}</div></FieldSet>
      })}<Button onClick={submitExam} disabled={busy || progress !== activeExam.questions.length}>{busy ? t("Submitting…", "جارٍ التسليم…") : t("Submit exam", "إرسال الاختبار")}</Button></div>}
    </CardContent></Card>
  </div>

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Check what you know", "اختبر معلوماتك")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Exams & quizzes", "الاختبارات والتمارين")}</h1><p className="mt-2 text-muted-foreground">{t("Practice at your pace, then review every explanation.", "تدرب وفق وتيرتك وراجع تفسير كل إجابة.")}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setAiOpen(true)}><Sparkles className="size-4" data-icon="inline-start" />{t("Generate with AI", "أنشئ بالذكاء الاصطناعي")}</Button><Button onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Create quiz", "أنشئ اختبارًا")}</Button></div></div>
      {error && <p role="alert" className="text-sm text-destructive">{t("Exams couldn’t load.", "تعذر تحميل الاختبارات.")}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {isLoading ? [1,2,3].map((key) => <Card key={key} className="h-52 animate-pulse" />) : exams?.map((exam) => <Card key={exam.id}><CardHeader><div className="flex items-start justify-between gap-3"><div><CardTitle className="text-base">{exam.title}</CardTitle><CardDescription className="mt-1">{exam.subject}</CardDescription></div><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><ClipboardCheck className="size-5" /></span></div></CardHeader><CardContent><div className="flex flex-wrap gap-2 text-xs text-muted-foreground"><Badge variant="secondary">{exam.questions.length} {t("questions", "أسئلة")}</Badge><Badge variant="outline">{exam.durationMinutes} {t("min", "دقيقة")}</Badge>{exam.examAt && <Badge variant="outline">{formatDate(exam.examAt, locale)}</Badge>}</div><p className="mt-3 text-xs text-muted-foreground">{exam.attempts?.length ?? 0} {t("attempts", "محاولات")}{exam.attempts?.length ? ` · ${exam.attempts.at(-1)?.score}% ${t("latest", "الأخيرة")}` : ""}</p><Button className="mt-4 w-full" onClick={() => startExam(exam)}><ClipboardCheck className="size-4" data-icon="inline-start" />{t("Start practice", "ابدأ التدريب")}</Button></CardContent></Card>)}
      </div>
      {!isLoading && !exams?.length && <Card><CardContent className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center"><ClipboardCheck className="size-7 text-primary" /><h2 className="mt-3 font-semibold">{t("No exams yet.", "لا توجد اختبارات بعد.")}</h2><p className="mt-1 text-sm text-muted-foreground">{t("Create a quick quiz or generate questions from your study notes.", "أنشئ اختبارًا سريعًا أو ولّد أسئلة من ملاحظاتك.")}</p><div className="mt-4 flex gap-2"><Button onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Create quiz", "أنشئ اختبارًا")}</Button><Button variant="outline" onClick={() => setAiOpen(true)}><Sparkles className="size-4" data-icon="inline-start" />{t("Generate quiz", "أنشئ اختبارًا ذكيًا")}</Button></div></CardContent></Card>}

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{t("Create a practice quiz", "إنشاء اختبار تدريبي")}</DialogTitle><DialogDescription>{t("Build a one-question quiz. Add longer question sets from your notes with AI.", "أنشئ اختبارًا بسؤال واحد، أو أضف أسئلة متعددة من ملاحظاتك بالذكاء الاصطناعي.")}</DialogDescription></DialogHeader><form onSubmit={createManualExam} className="flex flex-col gap-5"><FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="exam-title">{t("Quiz title", "عنوان الاختبار")}</FieldLabel><Input id="exam-title" required maxLength={120} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></Field><Field><FieldLabel htmlFor="exam-subject">{t("Subject", "المادة")}</FieldLabel><Input id="exam-subject" required maxLength={60} value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} /></Field></div>
        <Field><FieldLabel htmlFor="exam-question">{t("Question", "السؤال")}</FieldLabel><Textarea id="exam-question" required maxLength={1200} rows={2} value={draft.prompt} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} /></Field>
        <FieldSet className="rounded-xl border p-4"><FieldLegend>{t("Answer options", "خيارات الإجابة")}</FieldLegend><FieldGroup className="mt-2">{draft.options.map((option, index) => <Field key={index}><FieldLabel htmlFor={`exam-option-${index}`}>{t("Option", "الخيار")} {String.fromCharCode(65 + index)}</FieldLabel><Input id={`exam-option-${index}`} required maxLength={400} value={option} onChange={(event) => setDraft({ ...draft, options: draft.options.map((value, i) => i === index ? event.target.value : value) as Draft["options"] })} /></Field>)}</FieldGroup></FieldSet>
        <div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel>{t("Correct option", "الخيار الصحيح")}</FieldLabel><Select value={String(draft.correctAnswerIndex)} onValueChange={(value) => value && setDraft({ ...draft, correctAnswerIndex: Number(value) })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectGroup>{draft.options.map((_, index) => <SelectItem key={index} value={String(index)}>{t("Option", "الخيار")} {String.fromCharCode(65 + index)}</SelectItem>)}</SelectGroup></SelectContent></Select></Field><Field><FieldLabel htmlFor="exam-duration">{t("Time limit (minutes)", "المدة بالدقائق")}</FieldLabel><Input id="exam-duration" type="number" min={5} max={180} value={draft.durationMinutes} onChange={(event) => setDraft({ ...draft, durationMinutes: Number(event.target.value) })} /></Field></div>
        <Field><FieldLabel htmlFor="exam-explanation">{t("Explanation", "التفسير")}</FieldLabel><Textarea id="exam-explanation" required maxLength={1500} rows={2} value={draft.explanation} onChange={(event) => setDraft({ ...draft, explanation: event.target.value })} /></Field>
      </FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}>{busy ? t("Creating…", "جارٍ الإنشاء…") : t("Create and start", "أنشئ وابدأ")}</Button></DialogFooter></form></DialogContent></Dialog>

      <Dialog open={aiOpen} onOpenChange={setAiOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"><DialogHeader><DialogTitle>{t("Generate a quiz from study material", "أنشئ اختبارًا من مواد الدراسة")}</DialogTitle><DialogDescription>{t("Only use material you have permission to share with the AI tutor.", "استخدم فقط المواد التي تملك صلاحية مشاركتها مع المعلم الذكي.")}</DialogDescription></DialogHeader><form onSubmit={generateExam} className="flex flex-col gap-5"><FieldGroup><Field><FieldLabel htmlFor="ai-exam-subject">{t("Subject", "المادة")}</FieldLabel><Input id="ai-exam-subject" required maxLength={60} value={sourceSubject} onChange={(event) => setSourceSubject(event.target.value)} /></Field><Field><FieldLabel htmlFor="ai-exam-source">{t("Study material", "المادة الدراسية")}</FieldLabel><Textarea id="ai-exam-source" required minLength={40} maxLength={15000} rows={8} value={sourceText} onChange={(event) => setSourceText(event.target.value)} placeholder={t("Paste your lesson text…", "الصق نص الدرس هنا…")} /></Field></FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setAiOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}>{busy ? t("Generating…", "جارٍ الإنشاء…") : <><Sparkles className="size-4" data-icon="inline-start" />{t("Generate quiz", "أنشئ الاختبار")}</>}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  )
}
