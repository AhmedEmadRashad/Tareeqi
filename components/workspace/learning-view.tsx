"use client"

import Link from "next/link"
import useSWR from "swr"
import { ArrowRight, BookOpen, Plus, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { fetcher } from "@/components/workspace/data"
import type { CardItem, StudyTask } from "@/components/workspace/types"

export function LearningView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: cards, isLoading } = useSWR<CardItem[]>("/api/cards", fetcher)
  const { data: tasks } = useSWR<StudyTask[]>("/api/planner", fetcher)
  const groups = (cards ?? []).reduce<Record<string, { count: number; due: number; topics: Set<string> }>>((result, card) => {
    const group = result[card.subject] ?? { count: 0, due: 0, topics: new Set<string>() }
    group.count += 1
    group.topics.add(card.topic)
    if (new Date(card.dueAt).getTime() <= Date.now()) group.due += 1
    result[card.subject] = group
    return result
  }, {})
  const subjects = Object.entries(groups)
  const t = (en: string, ar: string) => isArabic ? ar : en

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-primary">{t("Your subjects", "موادك")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("My learning", "تعلمي")}</h1><p className="mt-2 text-muted-foreground">{t("Your cards and study tasks, organized by subject.", "بطاقاتك ومهامك مرتبة حسب المادة.")}</p></div>
        <div className="flex gap-2"><Button render={<Link href="/flashcards" />} variant="outline"><BookOpen className="size-4" data-icon="inline-start" />{t("Flashcards", "البطاقات")}</Button><Button render={<Link href="/tutor" />}><Sparkles className="size-4" data-icon="inline-start" />{t("AI tutor", "المعلم الذكي")}</Button></div>
      </div>
      {isLoading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1,2,3].map((key) => <Skeleton key={key} className="h-40 rounded-2xl" />)}</div> : subjects.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{subjects.map(([subject, group]) => <Card key={subject}><CardHeader className="flex-row items-start justify-between"><div><CardTitle>{subject}</CardTitle><CardDescription>{group.count} {t("cards", "بطاقات")} · {group.topics.size} {t("topics", "موضوعات")}</CardDescription></div><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="size-5" /></span></CardHeader><CardContent className="flex items-center justify-between gap-4"><Badge variant={group.due ? "default" : "secondary"}>{group.due} {t("due now", "مستحقة الآن")}</Badge><Button render={<Link href="/flashcards" />} variant="ghost" size="sm">{t("Review", "مراجعة")}<ArrowRight className="size-4" data-icon="inline-end" /></Button></CardContent></Card>)}</div> : <Card><CardContent className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center"><span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><BookOpen className="size-6" /></span><h2 className="mt-4 font-semibold">{t("Your learning library is ready.", "مكتبتك جاهزة.")}</h2><p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{t("Add your first flashcard or ask the tutor to create a set from your notes. Your subjects will appear here.", "أضف أول بطاقة أو اطلب من المعلم إعداد بطاقات من ملاحظاتك. ستظهر موادك هنا.")}</p><Button render={<Link href="/flashcards" />} className="mt-5"><Plus className="size-4" data-icon="inline-start" />{t("Add your first card", "أضف أول بطاقة")}</Button></CardContent></Card>}
      <Card><CardHeader><CardTitle>{t("Study plan", "خطة الدراسة")}</CardTitle><CardDescription>{t("Open tasks you’ve planned", "المهام المفتوحة في خطتك")}</CardDescription></CardHeader><CardContent>{tasks?.filter((task) => !task.completedAt).length ? <div className="flex flex-col divide-y">{tasks.filter((task) => !task.completedAt).slice(0, 5).map((task) => <div key={task.id} className="flex items-center gap-3 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{task.title}</p><p className="text-xs text-muted-foreground">{task.subject || t("General study", "دراسة عامة")} · {new Date(task.dueAt).toLocaleDateString(isArabic ? "ar-EG" : "en-GB")}</p></div><Badge variant="outline">{task.priority}</Badge></div>)}</div> : <p className="text-sm text-muted-foreground">{t("No planned tasks yet.", "لا توجد مهام مخططة بعد.")}</p>}<Button render={<Link href="/planner" />} variant="ghost" size="sm" className="mt-3">{t("Open planner", "افتح المخطط")}<ArrowRight className="size-4" data-icon="inline-end" /></Button></CardContent></Card>
    </div>
  )
}
