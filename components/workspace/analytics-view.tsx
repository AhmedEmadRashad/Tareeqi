"use client"

import { useState } from "react"
import useSWR from "swr"
import { Activity, BarChart3, BookOpen, Clock3, Target } from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fetcher, formatDate } from "@/components/workspace/data"
import type { AnalyticsData } from "@/components/workspace/types"

type Period = "daily" | "weekly" | "monthly" | "yearly"

export function AnalyticsView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data, error, isLoading } = useSWR<AnalyticsData>("/api/analytics", fetcher)
  const [period, setPeriod] = useState<Period>("weekly")
  const t = (en: string, ar: string) => isArabic ? ar : en
  const series = period === "daily" ? data?.dailyReviews : period === "weekly" ? data?.weeklyReviews : period === "monthly" ? data?.monthlyReviews : data?.yearlyReviews
  const labels: Record<Period, string> = { daily: t("Daily", "يومي"), weekly: t("Weekly", "أسبوعي"), monthly: t("Monthly", "شهري"), yearly: t("Yearly", "سنوي") }

  return (
    <div className="flex flex-col gap-7">
      <div><p className="text-sm font-medium text-primary">{t("Your learning rhythm", "إيقاع تعلمك")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Progress & analytics", "التقدم والتحليلات")}</h1><p className="mt-2 text-muted-foreground">{t("See what’s improving and where another review may help.", "تابع ما يتحسن والموضوعات التي تحتاج إلى مراجعة إضافية.")}</p></div>
      {error && <p role="alert" className="text-sm text-destructive">{t("Analytics couldn’t load.", "تعذر تحميل التحليلات.")}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric icon={BookOpen} label={t("Cards in library", "البطاقات في المكتبة")} value={data?.totalCards ?? 0} loading={isLoading} />
        <Metric icon={Activity} label={t("Reviews recorded", "المراجعات المسجلة")} value={data?.reviewsCount ?? 0} loading={isLoading} />
        <Metric icon={Clock3} label={t("Study minutes", "دقائق الدراسة")} value={data?.studyMinutes ?? 0} loading={isLoading} />
        <Metric icon={Target} label={t("Average exam score", "متوسط نتائج الاختبارات")} value={data?.averageExamScore == null ? t("No attempts", "لا توجد محاولات") : `${data.averageExamScore}%`} loading={isLoading} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <Card><CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><CardTitle>{t("Study activity", "نشاط الدراسة")}</CardTitle><CardDescription>{t("Your completed review events", "مراجعاتك المكتملة")}</CardDescription></div><Tabs value={period} onValueChange={(value) => setPeriod(value as Period)}><TabsList aria-label={t("Activity chart period", "فترة مخطط النشاط")}><TabsTrigger value="daily">{t("Day", "يوم")}</TabsTrigger><TabsTrigger value="weekly">{t("Week", "أسبوع")}</TabsTrigger><TabsTrigger value="monthly">{t("Month", "شهر")}</TabsTrigger><TabsTrigger value="yearly">{t("Year", "سنة")}</TabsTrigger></TabsList></Tabs></CardHeader><CardContent>
          {isLoading ? <Skeleton className="h-72 w-full" /> : series?.length ? <div className="h-72 w-full" role="img" aria-label={`${labels[period]} ${t("review activity chart", "مخطط نشاط المراجعات")}`}><ResponsiveContainer width="100%" height="100%"><BarChart data={series} margin={{ top: 12, right: 8, left: 0, bottom: 6 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis dataKey="period" tickFormatter={(value) => period === "daily" ? formatDate(value, locale) : value} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--popover)", color: "var(--popover-foreground)", borderColor: "var(--border)", borderRadius: 12 }} /><Bar dataKey="count" name={t("Reviews", "مراجعات")} fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={34} /></BarChart></ResponsiveContainer></div> : <Empty text={t("Complete a few card reviews to build your progress history.", "أكمل بعض مراجعات البطاقات لبناء سجل تقدمك.")} />}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>{t("Accuracy by topic", "الدقة حسب الموضوع")}</CardTitle><CardDescription>{t("Topics with the most room to grow appear first.", "تظهر الموضوعات التي تحتاج إلى دعم أولًا.")}</CardDescription></CardHeader><CardContent>
          {isLoading ? <Skeleton className="h-64 w-full" /> : data?.topicAccuracy.length ? <div className="h-72 w-full" role="img" aria-label={t("Weakest topic accuracy bar chart", "مخطط دقة الموضوعات الأضعف")}><ResponsiveContainer width="100%" height="100%"><BarChart data={data.topicAccuracy.slice(0, 8)} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}><CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis type="number" domain={[0, 100]} tickFormatter={(value) => `${value}%`} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }} /><YAxis dataKey="topic" type="category" width={90} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} /><Tooltip contentStyle={{ background: "var(--popover)", color: "var(--popover-foreground)", borderColor: "var(--border)", borderRadius: 12 }} formatter={(value) => [`${value}%`, t("Accuracy", "الدقة")]} /><Bar dataKey="accuracy" fill="var(--primary)" radius={[0, 6, 6, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div> : <Empty text={t("Topic accuracy appears after you rate flashcards.", "تظهر دقة الموضوعات بعد تقييم البطاقات.")} />}
        </CardContent></Card>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>{t("Subject performance", "الأداء حسب المادة")}</CardTitle><CardDescription>{t("Calculated from your own card reviews", "محسوب من مراجعات بطاقاتك")}</CardDescription></CardHeader><CardContent>{data?.subjectPerformance.length ? <div className="flex flex-col divide-y">{data.subjectPerformance.map((subject) => <div key={subject.subject} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{subject.subject}</p><p className="text-xs text-muted-foreground">{subject.reviews} {t("reviews", "مراجعات")}</p></div><Badge variant="secondary">{subject.accuracy}%</Badge></div>)}</div> : <Empty text={t("Your subject breakdown will appear after a few reviews.", "سيظهر ملخص المواد بعد بعض المراجعات.")} />}</CardContent></Card>
        <Card><CardHeader><CardTitle>{t("Exam history", "سجل الاختبارات")}</CardTitle><CardDescription>{t("Your latest submitted results", "أحدث نتائجك المسجلة")}</CardDescription></CardHeader><CardContent>{data?.examHistory.length ? <div className="flex flex-col divide-y">{[...data.examHistory].reverse().slice(0, 6).map((attempt, index) => <div key={`${attempt.completedAt}-${index}`} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{attempt.subject}</p><p className="text-xs text-muted-foreground">{formatDate(attempt.completedAt, locale)}</p></div><Badge variant={attempt.score >= 70 ? "secondary" : "outline"}>{attempt.score}%</Badge></div>)}</div> : <Empty text={t("Submitted exam scores will appear here.", "ستظهر نتائج الاختبارات التي أرسلتها هنا.")} />}</CardContent></Card>
      </div>
    </div>
  )
}

function Metric({ icon: Icon, label, value, loading }: { icon: typeof BookOpen; label: string; value: string | number; loading: boolean }) {
  return <Card><CardContent className="flex items-center gap-3 p-4"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" /></span><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p>{loading ? <Skeleton className="mt-1 h-5 w-20" /> : <p className="mt-1 truncate font-semibold">{value}</p>}</div></CardContent></Card>
}

function Empty({ text }: { text: string }) {
  return <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed px-5 text-center text-sm text-muted-foreground">{text}</div>
}
