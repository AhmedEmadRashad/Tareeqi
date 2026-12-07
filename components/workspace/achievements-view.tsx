"use client"

import useSWR from "swr"
import { Award, BookOpen, Flame, LockKeyhole, Sparkles, Target } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { fetcher } from "@/components/workspace/data"
import type { DashboardData } from "@/components/workspace/types"

export function AchievementsView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data, isLoading } = useSWR<DashboardData>("/api/dashboard", fetcher)
  const metrics = data?.metrics
  const t = (en: string, ar: string) => isArabic ? ar : en
  const milestones = [
    { title: t("First steps", "البداية"), description: t("Complete your first flashcard review.", "أكمل أول مراجعة بطاقة."), goal: 1, value: metrics?.totalReviews ?? 0, icon: BookOpen, unit: t("reviews", "مراجعات") },
    { title: t("Three-day rhythm", "إيقاع ثلاثة أيام"), description: t("Build a three-day study streak.", "حافظ على سلسلة دراسة لثلاثة أيام."), goal: 3, value: metrics?.streak ?? 0, icon: Flame, unit: t("days", "أيام") },
    { title: t("Ten cards strong", "عشر بطاقات"), description: t("Add ten cards to your learning library.", "أضف عشر بطاقات إلى مكتبتك."), goal: 10, value: metrics?.totalCards ?? 0, icon: Target, unit: t("cards", "بطاقات") },
    { title: t("Focused hour", "ساعة تركيز"), description: t("Record sixty minutes of study sessions.", "سجل ستين دقيقة من جلسات الدراسة."), goal: 60, value: metrics?.minutesThisWeek ?? 0, icon: Sparkles, unit: t("minutes this week", "دقيقة هذا الأسبوع") },
  ]
  const challenges = [
    { title: t("Daily focus", "تركيز اليوم"), description: t("Complete five card reviews today.", "أكمل خمس مراجعات بطاقات اليوم."), goal: 5, value: metrics?.reviewsToday ?? 0, unit: t("reviews today", "مراجعات اليوم") },
    { title: t("Weekly rhythm", "إيقاع الأسبوع"), description: t("Complete 25 card reviews this week.", "أكمل ٢٥ مراجعة بطاقة هذا الأسبوع."), goal: 25, value: metrics?.reviewsThisWeek ?? 0, unit: t("reviews this week", "مراجعات هذا الأسبوع") },
  ]

  return <div className="flex flex-col gap-7"><div><p className="text-sm font-medium text-primary">{t("Progress worth celebrating", "تقدم يستحق الاحتفال")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Achievements", "الإنجازات")}</h1><p className="mt-2 text-muted-foreground">{t("Milestones unlock from your real study activity.", "تُفتح الإنجازات بناءً على نشاطك الدراسي الفعلي.")}</p></div>
    {isLoading ? <div className="grid gap-4 sm:grid-cols-2">{[1,2,3,4].map((item) => <Skeleton key={item} className="h-36 rounded-2xl" />)}</div> : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{milestones.map((item) => { const unlocked = item.value >= item.goal; const Icon = unlocked ? item.icon : LockKeyhole; return <Card key={item.title} className={unlocked ? "border-primary/25 bg-primary/5" : ""}><CardHeader><div className="flex items-start justify-between gap-3"><span className={`flex size-11 items-center justify-center rounded-xl ${unlocked ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}><Icon className="size-5" /></span><Badge variant={unlocked ? "secondary" : "outline"}>{unlocked ? t("Earned", "مكتسب") : t("In progress", "قيد التقدم")}</Badge></div><CardTitle className="pt-3 text-base">{item.title}</CardTitle><CardDescription>{item.description}</CardDescription></CardHeader><CardContent><p className="text-xs text-muted-foreground">{Math.min(item.value, item.goal)} / {item.goal} {item.unit}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.min(100, Math.round((item.value / item.goal) * 100))}%` }} /></div></CardContent></Card>})}</div>}
    <Card><CardHeader><CardTitle>{t("Learning challenges", "تحديات التعلم")}</CardTitle><CardDescription>{t("Progress updates from your completed reviews.", "يتحدث التقدم بناءً على مراجعاتك المكتملة.")}</CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">{challenges.map((challenge) => { const complete = challenge.value >= challenge.goal; const percent = Math.min(100, Math.round((challenge.value / challenge.goal) * 100)); return <div key={challenge.title} className="rounded-xl border bg-background p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-semibold">{challenge.title}</p><p className="mt-1 text-sm text-muted-foreground">{challenge.description}</p></div><Badge variant={complete ? "secondary" : "outline"}>{complete ? t("Complete", "مكتمل") : t("In progress", "قيد التقدم")}</Badge></div><div className="mt-4 flex justify-between text-xs text-muted-foreground"><span>{Math.min(challenge.value, challenge.goal)} / {challenge.goal}</span><span>{challenge.unit}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${percent}%` }} /></div></div> })}</CardContent></Card>
    <Card><CardHeader><CardTitle>{t("Your learning level", "مستوى تعلمك")}</CardTitle><CardDescription>{t("Level and XP are based on completed study actions.", "يعتمد المستوى والنقاط على أنشطة الدراسة المكتملة.")}</CardDescription></CardHeader><CardContent><div className="flex items-center gap-4"><div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><Award className="size-6" /></div><div><p className="text-xl font-semibold">{t("Level", "المستوى")} {Math.max(1, Math.floor((metrics?.totalReviews ?? 0) / 25) + 1)}</p><p className="text-sm text-muted-foreground">{(metrics?.totalReviews ?? 0) * 10} XP {t("earned from your reviews", "مكتسبة من مراجعاتك")}</p></div></div></CardContent></Card>
  </div>
}
