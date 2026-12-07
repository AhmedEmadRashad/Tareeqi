"use client"

import { useState, type ChangeEvent, type FormEvent } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { BookOpen, ClipboardList, FileUp, GraduationCap, Link2, Plus, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher } from "@/components/workspace/data"

type ClassSummary = { id: string; name: string; subject: string; inviteCode: string; students: string[]; studentCount: number }
type ClassDetail = { id: string; name: string; subject: string; inviteCode: string; studentCodes: string[]; studentCount: number; weakTopics: Array<{ subject: string; topic: string; reviews: number; accuracy: number }> }
type AccessRequest = { status: "none" | "pending" | "approved" | "denied"; message?: string }

export function TeacherView({ role, locale = "en" }: { role: string; locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const isTeacher = role === "teacher" || role === "admin"
  const { data: access, mutate: mutateAccess } = useSWR<AccessRequest>("/api/teacher/access", fetcher)
  const { data: classes, error, isLoading, mutate: mutateClasses } = useSWR<ClassSummary[]>(isTeacher ? "/api/teacher/classes" : null, fetcher)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState("")
  const [subject, setSubject] = useState("")
  const [requestMessage, setRequestMessage] = useState("")
  const [inviteCode, setInviteCode] = useState("")
  const [selectedClass, setSelectedClass] = useState<ClassDetail | null>(null)
  const [loadingClass, setLoadingClass] = useState(false)
  const t = (en: string, ar: string) => isArabic ? ar : en

  async function createClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      await jsonBody("/api/teacher/classes", "POST", { name, subject })
      await mutateClasses()
      setName("")
      setSubject("")
      setOpen(false)
      toast.success(t("Class created. Share its invite code with students.", "تم إنشاء الصف. شارك رمز الدعوة مع الطلاب."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t create the class.", "تعذر إنشاء الصف."))
    } finally {
      setBusy(false)
    }
  }

  async function requestAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      await jsonBody("/api/teacher/access", "POST", { message: requestMessage })
      await mutateAccess()
      toast.success(t("Teacher access request submitted.", "تم إرسال طلب صلاحية المعلم."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t send the request.", "تعذر إرسال الطلب."))
    } finally {
      setBusy(false)
    }
  }

  async function joinClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      await jsonBody("/api/teacher/join", "POST", { inviteCode })
      setInviteCode("")
      toast.success(t("You joined the class. Your teacher can now see class-level learning insights.", "انضممت إلى الصف. يمكن للمعلم الاطلاع على إحصاءات الصف.") )
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t join that class.", "تعذر الانضمام إلى الصف."))
    } finally {
      setBusy(false)
    }
  }

  async function openClass(classId: string) {
    setLoadingClass(true)
    try {
      setSelectedClass(await apiRequest<ClassDetail>(`/api/teacher/classes/${classId}`))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t load class insights.", "تعذر تحميل إحصاءات الصف."))
    } finally {
      setLoadingClass(false)
    }
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>, classId: string) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    const form = new FormData()
    form.set("file", file)
    setBusy(true)
    try {
      const result = await apiRequest<{ imported: number }>(`/api/teacher/classes/${classId}/questions`, { method: "POST", body: form })
      toast.success(t(`${result.imported} questions imported.`, `تم استيراد ${result.imported} سؤال.`))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t import that CSV.", "تعذر استيراد ملف CSV."))
    } finally {
      setBusy(false)
    }
  }

  if (!isTeacher) return <div className="flex flex-col gap-7">
    <div><p className="text-sm font-medium text-primary">{t("For educators", "للمعلمين")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Teacher workspace", "مساحة المعلم")}</h1><p className="mt-2 text-muted-foreground">{t("Create classes, share question banks, and review anonymized class-level progress.", "أنشئ صفوفًا وشارك بنك الأسئلة وراجع تقدم الصف بشكل مجهول.")}</p></div>
    <div className="grid gap-5 lg:grid-cols-2"><Card><CardHeader><span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="size-5" /></span><CardTitle className="pt-3">{t("Request teacher access", "اطلب صلاحية المعلم")}</CardTitle><CardDescription>{t("Requests must be approved by an administrator. Your role can’t be changed from this page.", "تحتاج الطلبات إلى موافقة المسؤول. لا يمكن تغيير دورك من هذه الصفحة.")}</CardDescription></CardHeader><CardContent>{access?.status === "pending" ? <div className="rounded-xl border bg-muted/40 p-4"><Badge variant="secondary">{t("Pending review", "قيد المراجعة")}</Badge><p className="mt-3 text-sm text-muted-foreground">{access.message || t("Your request has been sent for administrator review.", "تم إرسال طلبك لمراجعة المسؤول.")}</p></div> : access?.status === "denied" ? <p className="text-sm text-muted-foreground">{t("Your request wasn’t approved. Contact your Tareeqi administrator for details.", "لم تتم الموافقة على طلبك. تواصل مع مسؤول طريقي.")}</p> : <form onSubmit={requestAccess} className="flex flex-col gap-4"><Field><FieldLabel htmlFor="teacher-request">{t("Tell us briefly about your teaching role", "أخبرنا باختصار عن دورك التعليمي")}</FieldLabel><Textarea id="teacher-request" maxLength={500} rows={3} value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} /></Field><Button type="submit" disabled={busy}>{t("Submit request", "إرسال الطلب")}</Button></form>}</CardContent></Card>
      <Card><CardHeader><span className="flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Link2 className="size-5" /></span><CardTitle className="pt-3">{t("Join a class", "انضم إلى صف")}</CardTitle><CardDescription>{t("Use an invite code from your teacher. Only anonymized learning summaries are shared.", "استخدم رمز الدعوة من معلمك. تتم مشاركة ملخصات تعلم مجهولة فقط.")}</CardDescription></CardHeader><CardContent><form onSubmit={joinClass} className="flex flex-col gap-4"><Field><FieldLabel htmlFor="class-invite">{t("Invite code", "رمز الدعوة")}</FieldLabel><Input id="class-invite" required minLength={6} maxLength={24} value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} /></Field><Button type="submit" variant="outline" disabled={busy}>{t("Join class", "انضم إلى الصف")}</Button></form></CardContent></Card>
    </div>
  </div>

  return <div className="flex flex-col gap-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("For educators", "للمعلمين")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Teacher workspace", "مساحة المعلم")}</h1><p className="mt-2 text-muted-foreground">{t("Class-level insights only. No private student notes or account details.", "إحصاءات على مستوى الصف فقط، دون ملاحظات الطلاب أو تفاصيل حساباتهم.")}</p></div><Button onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Create class", "أنشئ صفًا")}</Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{t("Classes couldn’t load.", "تعذر تحميل الصفوف.")}</p>}
    {isLoading ? <Card><CardContent className="p-6 text-sm text-muted-foreground">{t("Loading classes…", "جارٍ تحميل الصفوف…")}</CardContent></Card> : classes?.length ? <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      <div className="flex flex-col gap-3">{classes.map((studyClass) => <Card key={studyClass.id}><CardHeader><CardTitle className="text-base">{studyClass.name}</CardTitle><CardDescription>{studyClass.subject} · {studyClass.studentCount} {t("students", "طلاب")}</CardDescription></CardHeader><CardContent className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-muted-foreground">{t("Invite code", "رمز الدعوة")}</p><p className="font-mono text-sm font-semibold tracking-widest">{studyClass.inviteCode}</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => openClass(studyClass.id)}>{loadingClass ? t("Loading…", "جارٍ التحميل…") : t("Class insights", "إحصاءات الصف")}</Button><label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium hover:bg-muted"><FileUp className="size-3.5" />{t("Import CSV", "استيراد CSV")}<input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(event) => importCsv(event, studyClass.id)} /></label></div></CardContent></Card>)}</div>
      <Card><CardHeader><CardTitle>{selectedClass?.name ?? t("Class insights", "إحصاءات الصف")}</CardTitle><CardDescription>{selectedClass ? `${selectedClass.subject} · ${selectedClass.studentCount} ${t("students", "طلاب")}` : t("Select a class to view anonymized metrics.", "اختر صفًا لعرض الإحصاءات المجهولة.")}</CardDescription></CardHeader><CardContent>{selectedClass ? <div className="flex flex-col gap-6"><section><h2 className="text-sm font-semibold">{t("Class-wide weak topics", "الموضوعات التي تحتاج دعمًا")}</h2>{selectedClass.weakTopics.length ? <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-start text-xs text-muted-foreground"><th className="py-2 text-start font-medium">{t("Topic", "الموضوع")}</th><th className="py-2 text-start font-medium">{t("Reviews", "مراجعات")}</th><th className="py-2 text-start font-medium">{t("Accuracy", "الدقة")}</th></tr></thead><tbody>{selectedClass.weakTopics.map((topic) => <tr key={`${topic.subject}-${topic.topic}`} className="border-b last:border-0"><td className="py-3">{topic.topic}<span className="ms-2 text-xs text-muted-foreground">{topic.subject}</span></td><td className="py-3">{topic.reviews}</td><td className="py-3"><Badge variant="outline">{topic.accuracy}%</Badge></td></tr>)}</tbody></table></div> : <p className="mt-3 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{t("Topic summaries appear after at least three class reviews to protect student privacy.", "تظهر ملخصات الموضوعات بعد ثلاث مراجعات على الأقل لحماية خصوصية الطلاب.")}</p>}</section><section><h2 className="text-sm font-semibold">{t("Anonymous student IDs", "معرّفات الطلاب المجهولة")}</h2><div className="mt-3 flex flex-wrap gap-2">{selectedClass.studentCodes.length ? selectedClass.studentCodes.map((code) => <Badge key={code} variant="secondary">{code}</Badge>) : <span className="text-sm text-muted-foreground">{t("No students have joined yet.", "لم ينضم أي طالب بعد.")}</span>}</div></section><p className="text-xs leading-relaxed text-muted-foreground">{t("Question bank CSV columns: subject, topic, question, answer. Keep student names and personal information out of the file.", "أعمدة ملف CSV: subject وtopic وquestion وanswer. لا تضع أسماء الطلاب أو معلوماتهم الشخصية في الملف.")}</p></div> : <div className="flex min-h-56 flex-col items-center justify-center text-center"><ClipboardList className="size-7 text-muted-foreground" /><p className="mt-3 font-medium">{t("Your class summary will appear here.", "سيظهر ملخص الصف هنا.")}</p></div>}</CardContent></Card>
    </div> : <Card><CardContent className="flex min-h-56 flex-col items-center justify-center text-center"><Users className="size-7 text-primary" /><p className="mt-3 font-semibold">{t("No classes yet.", "لا توجد صفوف بعد.")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Create your first class to share an invite code.", "أنشئ صفك الأول لمشاركة رمز الدعوة.")}</p><Button className="mt-4" onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Create class", "أنشئ صفًا")}</Button></CardContent></Card>}
    <Card><CardHeader><CardTitle>{t("Question bank import", "استيراد بنك الأسئلة")}</CardTitle><CardDescription>{t("Upload CSV rows to add class practice questions.", "ارفع ملف CSV لإضافة أسئلة تدريب للصف.")}</CardDescription></CardHeader><CardContent><p className="text-sm text-muted-foreground">{t("Expected columns: subject, topic, question, answer. Up to 500 rows and 1 MB. Never include names or student identifiers.", "الأعمدة المطلوبة: subject وtopic وquestion وanswer. حتى ٥٠٠ صف و١ ميغابايت. لا تضف أسماء أو معرّفات طلاب.")}</p></CardContent></Card>

    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{t("Create a class", "إنشاء صف")}</DialogTitle><DialogDescription>{t("Students join using the generated invite code.", "ينضم الطلاب باستخدام رمز الدعوة الذي سيتم إنشاؤه.")}</DialogDescription></DialogHeader><form onSubmit={createClass} className="flex flex-col gap-5"><FieldGroup><Field><FieldLabel htmlFor="class-name">{t("Class name", "اسم الصف")}</FieldLabel><Input id="class-name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></Field><Field><FieldLabel htmlFor="class-subject">{t("Subject", "المادة")}</FieldLabel><Input id="class-subject" required maxLength={60} value={subject} onChange={(event) => setSubject(event.target.value)} /></Field></FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}>{busy ? t("Creating…", "جارٍ الإنشاء…") : t("Create class", "أنشئ الصف")}</Button></DialogFooter></form></DialogContent></Dialog>
  </div>
}
