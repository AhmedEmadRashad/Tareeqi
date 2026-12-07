"use client"

import { useMemo, useState, type FormEvent } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { CalendarDays, Check, Clock3, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher, formatDateTime } from "@/components/workspace/data"
import type { StudyTask } from "@/components/workspace/types"

type Range = "all" | "today" | "week" | "month"
type TaskDraft = { title: string; subject: string; dueAt: string; estimatedMinutes: number; priority: "low" | "medium" | "high" }

function initialDueAt() {
  const date = new Date(Date.now() + 60 * 60 * 1000)
  date.setMinutes(0, 0, 0)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function PlannerView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: tasks, error, isLoading, mutate } = useSWR<StudyTask[]>("/api/planner", fetcher)
  const [range, setRange] = useState<Range>("week")
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<TaskDraft>({ title: "", subject: "", dueAt: initialDueAt(), estimatedMinutes: 25, priority: "medium" })
  const t = (en: string, ar: string) => isArabic ? ar : en
  const filtered = useMemo(() => {
    const items = tasks ?? []
    if (range === "all") return items
    const now = new Date()
    const end = new Date(now)
    if (range === "today") end.setHours(23, 59, 59, 999)
    if (range === "week") end.setDate(end.getDate() + 7)
    if (range === "month") end.setMonth(end.getMonth() + 1)
    return items.filter((task) => new Date(task.dueAt) <= end)
  }, [range, tasks])
  const openTasks = filtered.filter((task) => !task.completedAt)
  const completedTasks = filtered.filter((task) => task.completedAt)

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await jsonBody("/api/planner", "POST", { ...draft, dueAt: new Date(draft.dueAt).toISOString() })
      await mutate()
      setOpen(false)
      setDraft({ title: "", subject: "", dueAt: initialDueAt(), estimatedMinutes: 25, priority: "medium" })
      toast.success(t("Task added to your plan.", "أُضيفت المهمة إلى خطتك."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t add this task.", "تعذر إضافة المهمة."))
    } finally {
      setSaving(false)
    }
  }

  async function updateTask(task: StudyTask, changes: { completed?: boolean }) {
    try {
      await jsonBody(`/api/planner/${task.id}`, "PATCH", changes)
      await mutate()
      if (changes.completed) toast.success(t("Task completed.", "اكتملت المهمة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t update this task.", "تعذر تحديث المهمة."))
    }
  }

  async function deleteTask(taskId: string) {
    try {
      await apiRequest(`/api/planner/${taskId}`, { method: "DELETE" })
      await mutate()
      toast.success(t("Task removed.", "تم حذف المهمة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t remove this task.", "تعذر حذف المهمة."))
    }
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Plan with intention", "خطط بتركيز")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Study planner", "مخطط الدراسة")}</h1><p className="mt-2 text-muted-foreground">{t("Small, timed tasks make revision easier to start.", "المهام القصيرة والمحددة تجعل المراجعة أسهل.")}</p></div><Button onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Add study task", "أضف مهمة دراسة")}</Button></div>
      <Card><CardHeader className="flex-row items-center justify-between gap-3"><div><CardTitle>{t("Your plan", "خطتك")}</CardTitle><CardDescription>{t("Set a subject, deadline, and realistic time block.", "حدد المادة والموعد ووقتًا واقعيًا للمهمة.")}</CardDescription></div><CalendarDays className="size-5 text-primary" /></CardHeader><CardContent>
        <Tabs value={range} onValueChange={(value) => setRange(value as Range)}>
          <TabsList aria-label={t("Filter tasks by date", "تصفية المهام حسب التاريخ")}><TabsTrigger value="today">{t("Today", "اليوم")}</TabsTrigger><TabsTrigger value="week">{t("7 days", "٧ أيام")}</TabsTrigger><TabsTrigger value="month">{t("30 days", "٣٠ يومًا")}</TabsTrigger><TabsTrigger value="all">{t("All", "الكل")}</TabsTrigger></TabsList>
        </Tabs>
        {error && <p role="alert" className="mt-4 text-sm text-destructive">{t("Tasks couldn’t be loaded. Try refreshing.", "تعذر تحميل المهام. حاول تحديث الصفحة.")}</p>}
        {isLoading ? <p className="py-8 text-sm text-muted-foreground">{t("Loading your plan…", "جارٍ تحميل خطتك…")}</p> : openTasks.length ? <div className="mt-4 flex flex-col divide-y">{openTasks.map((task) => <div key={task.id} className="flex items-center gap-3 py-4"><Button variant="outline" size="icon" aria-label={`${t("Complete task", "إكمال المهمة")}: ${task.title}`} onClick={() => updateTask(task, { completed: true })}><Check className="size-4" /></Button><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{task.title}</p><p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><span>{task.subject || t("General study", "دراسة عامة")}</span><span aria-hidden="true">·</span><span>{formatDateTime(task.dueAt, locale)}</span><span aria-hidden="true">·</span><span className="inline-flex items-center gap-1"><Clock3 className="size-3" />{task.estimatedMinutes} {t("min", "دقيقة")}</span></p></div><Badge variant={task.priority === "high" ? "default" : "secondary"}>{t(task.priority, task.priority === "high" ? "عالية" : task.priority === "medium" ? "متوسطة" : "منخفضة")}</Badge><Button variant="ghost" size="icon" aria-label={`${t("Delete task", "حذف المهمة")}: ${task.title}`} onClick={() => deleteTask(task.id)}><Trash2 className="size-4 text-muted-foreground" /></Button></div>)}</div> : <div className="mt-4 rounded-xl border border-dashed px-5 py-9 text-center"><p className="font-medium">{t("No open tasks in this period.", "لا توجد مهام مفتوحة في هذه الفترة.")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Add one small task to give your next study session a clear start.", "أضف مهمة قصيرة لتبدأ جلسة الدراسة بوضوح.")}</p><Button variant="outline" className="mt-4" onClick={() => setOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Create a task", "أنشئ مهمة")}</Button></div>}
        {completedTasks.length > 0 && <details className="mt-5 rounded-xl border px-4"><summary className="cursor-pointer py-3 text-sm font-medium">{t("Completed", "مكتملة")} · {completedTasks.length}</summary><div className="flex flex-col divide-y">{completedTasks.map((task) => <div key={task.id} className="flex items-center gap-3 py-3"><Button variant="secondary" size="icon" aria-label={`${t("Reopen task", "إعادة فتح المهمة")}: ${task.title}`} onClick={() => updateTask(task, { completed: false })}><Check className="size-4" /></Button><p className="min-w-0 flex-1 truncate text-sm text-muted-foreground line-through">{task.title}</p><Button variant="ghost" size="icon" aria-label={`${t("Delete task", "حذف المهمة")}: ${task.title}`} onClick={() => deleteTask(task.id)}><Trash2 className="size-4" /></Button></div>)}</div></details>}
      </CardContent></Card>

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"><DialogHeader><DialogTitle>{t("Add a study task", "إضافة مهمة دراسة")}</DialogTitle><DialogDescription>{t("Tasks are private to your account.", "المهام خاصة بحسابك.")}</DialogDescription></DialogHeader><form onSubmit={createTask} className="flex flex-col gap-5"><FieldGroup>
        <Field><FieldLabel htmlFor="task-title">{t("Task", "المهمة")}</FieldLabel><Input id="task-title" maxLength={160} required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder={t("e.g. Revise chapter 2", "مثال: مراجعة الفصل الثاني")} /></Field>
        <Field><FieldLabel htmlFor="task-subject">{t("Subject", "المادة")}</FieldLabel><Input id="task-subject" maxLength={60} value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} /></Field>
        <Field><FieldLabel htmlFor="task-due">{t("Due date and time", "موعد التسليم")}</FieldLabel><Input id="task-due" type="datetime-local" required value={draft.dueAt} onChange={(event) => setDraft({ ...draft, dueAt: event.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="task-minutes">{t("Study minutes", "دقائق الدراسة")}</FieldLabel><Input id="task-minutes" type="number" min={5} max={480} step={5} required value={draft.estimatedMinutes} onChange={(event) => setDraft({ ...draft, estimatedMinutes: Number(event.target.value) })} /></Field><Field><FieldLabel>{t("Priority", "الأولوية")}</FieldLabel><Select value={draft.priority} onValueChange={(value) => value && setDraft({ ...draft, priority: value as TaskDraft["priority"] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="low">{t("Low", "منخفضة")}</SelectItem><SelectItem value="medium">{t("Medium", "متوسطة")}</SelectItem><SelectItem value="high">{t("High", "عالية")}</SelectItem></SelectGroup></SelectContent></Select></Field></div>
      </FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={saving}>{saving ? t("Saving…", "جارٍ الحفظ…") : t("Save task", "حفظ المهمة")}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  )
}
