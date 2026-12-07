"use client"

import Link from "next/link"
import useSWR from "swr"
import { ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3, Plus, Sparkles, Target, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts"
import { fetcher, formatDate, todayLabel } from "@/components/workspace/data"
import type { DashboardData } from "@/components/workspace/types"

export function DashboardView({ locale = "en", userName }: { locale?: "en" | "ar"; userName?: string }) {
  const isArabic = locale === "ar"
  const { data, error, isLoading } = useSWR<DashboardData>("/api/dashboard", fetcher)
  const t = (english: string, arabic: string) => isArabic ? arabic : english
  const metrics = data?.metrics
  const statCards = [
    { label: t("Due today", "مستحق اليوم"), value: metrics?.dueToday ?? 0, icon: BookOpen, helper: t("cards ready to review", "بطاقات جاهزة للمراجعة") },
    { label: t("Current streak", "سلسلة التعلم"), value: `${metrics?.streak ?? 0} ${t("days", "أيام")}`, icon: Trophy, helper: t("based on completed reviews", "حسب المراجعات المكتملة") },
    { label: t("This week", "هذا الأسبوع"), value: metrics?.accuracy == null ? t("No reviews yet", "لا توجد مراجعات") : `${metrics.accuracy}%`, icon: Sparkles, helper: `${metrics?.reviewsThisWeek ?? 0} ${t("reviews", "مراجعات")}` },
  ]

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-primary">{todayLabel(locale)}</p>
          <h1 className="mt-2 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{userName ? t(`Welcome back, ${userName.split(" ")[0]}.`, `مرحبًا بعودتك، ${userName.split(" ")[0]}.`) : t("A little progress adds up.", "التقدم البسيط يصنع فرقًا.")}</h1>
          <p className="mt-2 text-muted-foreground">{t("Pick up where you left off, or start with one small review.", "تابع من حيث توقفت أو ابدأ بمراجعة قصيرة.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button render={<Link href="/tutor" />} variant="outline"><Sparkles className="size-4" data-icon="inline-start" />{t("Ask your tutor", "اسأل المعلم")}</Button>
          <Button render={<Link href="/flashcards" />}><BookOpen className="size-4" data-icon="inline-start" />{t("Review cards", "راجع البطاقات")}</Button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{t("Your dashboard couldn’t load. Check your connection and try again.", "تعذر تحميل لوحة التعلم. تحقق من الاتصال وحاول مجددًا.")}</p>}

      <section aria-label={t("Learning summary", "ملخص التعلم")} className="grid gap-3 sm:grid-cols-3">
        {statCards.map(({ label, value, icon: Icon, helper }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3 p-4 sm:p-5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden="true" /></span>
              <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p>{isLoading ? <Skeleton className="mt-2 h-5 w-28" /> : <p className="mt-1 truncate text-lg font-semibold">{value}</p>}<p className="mt-0.5 truncate text-xs text-muted-foreground">{helper}</p></div>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Target className="size-5" /></span>
            <div><p className="font-semibold">{t("Your daily goal", "هدفك اليومي")}</p><p className="mt-1 text-sm text-muted-foreground">{t("A small session is enough to keep learning moving.", "جلسة قصيرة تكفي لمواصلة التعلم.")}</p><p className="mt-2 text-xs text-muted-foreground">{metrics?.minutesToday ?? 0} {t("minutes today", "دقيقة اليوم")}</p></div>
          </div>
          <div className="w-full sm:max-w-56">
            <div className="mb-2 flex justify-between text-xs"><span>{t("Today’s progress", "تقدم اليوم")}</span><span>{metrics?.goalProgress ?? 0}%</span></div>
            <Progress value={metrics?.goalProgress ?? 0} aria-label={t("Daily goal progress", "التقدم نحو الهدف اليومي")} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.85fr]">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4">
            <div><CardTitle>{t("Your learning rhythm", "إيقاع تعلمك")}</CardTitle><CardDescription>{t("Reviews completed over the last seven days", "المراجعات المكتملة خلال الأيام السبعة الماضية")}</CardDescription></div>
            <Button render={<Link href="/analytics" />} variant="ghost" size="sm">{t("Details", "التفاصيل")}<ArrowRight className="size-4" data-icon="inline-end" /></Button>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-56 w-full" /> : data?.activity.some((day) => day.count > 0) ? <div className="h-56 w-full" role="img" aria-label={t("Bar chart of reviews completed each day this week", "مخطط مراجعات كل يوم هذا الأسبوع")}><ResponsiveContainer width="100%" height="100%"><BarChart data={data.activity} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis dataKey="date" tickFormatter={(date) => formatDate(date, locale)} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--popover)", color: "var(--popover-foreground)", borderColor: "var(--border)", borderRadius: 12 }} /><Bar dataKey="count" name={t("Reviews", "مراجعات")} fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={34} /></BarChart></ResponsiveContainer></div> : <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed bg-muted/40 px-6 text-center"><Clock3 className="size-6 text-muted-foreground" /><p className="mt-3 font-medium">{t("Your first study session will appear here.", "ستظهر جلستك الأولى هنا.")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Complete a few flashcard reviews to see your weekly rhythm.", "أكمل بعض مراجعات البطاقات لمتابعة تقدمك الأسبوعي.")}</p></div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t("Next up", "التالي")}</CardTitle><CardDescription>{t("Tasks and exams you’ve added", "المهام والاختبارات التي أضفتها")}</CardDescription></CardHeader>
          <CardContent className="flex flex-col gap-5">
            {isLoading ? <><Skeleton className="h-14 w-full" /><Skeleton className="h-14 w-full" /></> : <>
              {data?.upcomingExams.map((exam) => <div key={exam.id} className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><CalendarDays className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{exam.title}</p><p className="text-xs text-muted-foreground">{exam.subject} · {formatDate(exam.examAt, locale)}</p></div><Badge variant="secondary">{t("Exam", "اختبار")}</Badge></div>)}
              {data?.nextTasks.map((task) => <div key={task.id} className="flex items-start gap-3"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><CheckCircle2 className="size-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{task.title}</p><p className="text-xs text-muted-foreground">{task.subject || t("Study task", "مهمة دراسة")} · {formatDate(task.dueAt, locale)}</p></div><Badge variant="outline">{task.priority}</Badge></div>)}
              {!data?.upcomingExams.length && !data?.nextTasks.length && <div className="rounded-xl border border-dashed px-4 py-5 text-center"><p className="text-sm font-medium">{t("Nothing scheduled yet.", "لا يوجد شيء مجدول بعد.")}</p><p className="mt-1 text-xs text-muted-foreground">{t("Add an exam date or a study task when you’re ready.", "أضف موعد اختبار أو مهمة عندما تكون مستعدًا.")}</p></div>}
              <div className="flex flex-wrap gap-2"><Button render={<Link href="/planner" />} variant="outline" size="sm"><Plus className="size-4" data-icon="inline-start" />{t("Add a task", "أضف مهمة")}</Button><Button render={<Link href="/exams" />} variant="ghost" size="sm">{t("Open exams", "الاختبارات")}<ArrowRight className="size-4" data-icon="inline-end" /></Button></div>
            </>}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader><CardTitle>{t("Topics to revisit", "موضوعات للمراجعة")}</CardTitle><CardDescription>{t("Based on your recent card ratings", "حسب تقييمات بطاقاتك الأخيرة")}</CardDescription></CardHeader>
          <CardContent>
            {data?.weakTopics.length ? <div className="flex flex-col divide-y">{data.weakTopics.map((item) => <div key={`${item.subject}-${item.topic}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.topic}</p><p className="text-xs text-muted-foreground">{item.subject} · {item.reviews} {t("reviews", "مراجعات")}</p></div><Badge variant="outline">{item.accuracy}%</Badge></div>)}</div> : <div className="rounded-xl border border-dashed px-4 py-5 text-sm text-muted-foreground">{t("Review cards to discover which topics need a little more practice.", "راجع البطاقات لمعرفة الموضوعات التي تحتاج إلى تدريب إضافي.")}</div>}
          </CardContent>
        </Card>
        <Card className="bg-muted/50">
          <CardContent className="flex h-full flex-col justify-between gap-5 p-5 sm:p-6">
            <div><p className="text-sm font-medium text-primary">{t("Make the ride count", "استفد من وقت الرحلة")}</p><h2 className="mt-2 text-xl font-semibold tracking-tight">{t("A few cards fit into a short trip.", "يمكنك مراجعة بعض البطاقات في رحلة قصيرة.")}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("Open commute mode for a focused, hands-free-friendly review session.", "افتح وضع الرحلة لجلسة مراجعة قصيرة ومناسبة للتنقل.")}</p></div>
            <Button render={<Link href="/commute" />} variant="outline" className="w-fit">{t("Open commute mode", "افتح وضع الرحلة")}<ArrowRight className="size-4" data-icon="inline-end" /></Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
