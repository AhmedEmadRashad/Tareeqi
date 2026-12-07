"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import Link from "next/link"
import useSWR from "swr"
import { toast } from "sonner"
import { BookOpen, Check, Clock3, CloudOff, Edit3, Plus, RotateCcw, Sparkles, Trash2, Volume2, Wifi, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { cacheStudyCard, cacheStudyCards, getCachedStudyCards, getQueuedReviews, queueReview, syncQueuedReviews, type CachedStudyCard, type QueuedReview } from "@/lib/offline-cache"
import { fetcher } from "@/components/workspace/data"
import type { CardItem, DashboardData } from "@/components/workspace/types"

const seedSubjects = ["Physics", "Chemistry", "Arabic"]
type CardForm = { subject: string; topic: string; question: string; answer: string }

export function FlashcardsView({ userId, locale = "en", commuteLimit }: { userId: string; locale?: "en" | "ar"; commuteLimit?: number }) {
  const isArabic = locale === "ar"
  const { data, error, isLoading, mutate } = useSWR<CardItem[]>("/api/cards", fetcher, { revalidateOnFocus: false })
  const { data: profile } = useSWR<{ studentCode: string }>("/api/profile", fetcher, { revalidateOnFocus: false })
  const { data: dashboard } = useSWR<DashboardData>("/api/dashboard", fetcher, { revalidateOnFocus: false })
  const [cachedCards, setCachedCards] = useState<CardItem[]>([])
  const [online, setOnline] = useState(true)
  const [pendingCount, setPendingCount] = useState(0)
  const [subject, setSubject] = useState("all")
  const [revealed, setRevealed] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set())
  const [formOpen, setFormOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [savingCard, setSavingCard] = useState(false)
  const responseStartedAt = useRef<number>(Date.now())
  const sessionIdRef = useRef<string | null>(null)
  const sessionStartPromiseRef = useRef<Promise<void> | null>(null)
  const [form, setForm] = useState<CardForm>({ subject: "Physics", topic: "", question: "", answer: "" })
  const t = (en: string, ar: string) => isArabic ? ar : en
  const cards = data ?? cachedCards
  const subjects = useMemo(() => [...new Set([...seedSubjects, ...cards.map((card) => card.subject)])], [cards])
  const dueCards = cards.filter((card) => (subject === "all" || card.subject === subject) && new Date(card.dueAt).getTime() <= Date.now() && !reviewedIds.has(card.id))
  const sessionCards = commuteLimit ? dueCards.slice(0, commuteLimit) : dueCards
  const active = sessionCards[0]

  useEffect(() => {
    setOnline(navigator.onLine)
    const update = () => setOnline(navigator.onLine)
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [])

  useEffect(() => {
    if (!userId) return
    void getCachedStudyCards(userId).then((items) => setCachedCards(items as CardItem[])).catch(() => undefined)
    void getQueuedReviews(userId).then((items) => setPendingCount(items.length)).catch(() => undefined)
  }, [userId])

  useEffect(() => {
    if (!data || !userId) return
    void cacheStudyCards(userId, data as CachedStudyCard[]).catch(() => undefined)
    setCachedCards(data)
  }, [data, userId])

  useEffect(() => {
    setRevealed(false)
    responseStartedAt.current = Date.now()
    if ("speechSynthesis" in window) window.speechSynthesis.cancel()
  }, [active?.id])

  const finishStudySession = useCallback(async () => {
    await sessionStartPromiseRef.current
    const sessionId = sessionIdRef.current
    if (!sessionId) return
    sessionIdRef.current = null
    await fetch("/api/sessions", {
      method: "PATCH",
      credentials: "same-origin",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId }),
    }).catch(() => undefined)
  }, [])

  useEffect(() => {
    window.addEventListener("pagehide", finishStudySession)
    return () => {
      window.removeEventListener("pagehide", finishStudySession)
      void finishStudySession()
    }
  }, [finishStudySession])

  async function beginStudySession() {
    if (sessionIdRef.current || !navigator.onLine) return
    if (sessionStartPromiseRef.current) return sessionStartPromiseRef.current
    const startPromise = (async () => {
      try {
        const result = await jsonBody<{ id: string }>("/api/sessions", "POST", { mode: commuteLimit ? "commute" : "study" })
        sessionIdRef.current = result.id
      } catch {
        // Keep reviewing available even if session tracking is temporarily unavailable.
      }
    })()
    sessionStartPromiseRef.current = startPromise
    await startPromise
    sessionStartPromiseRef.current = null
  }

  function speakText(text: string) {
    if (!("speechSynthesis" in window)) {
      toast.error(t("Audio playback isn’t available in this browser.", "تشغيل الصوت غير متاح في هذا المتصفح."))
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = isArabic ? "ar-EG" : "en-US"
    window.speechSynthesis.speak(utterance)
  }

  async function submitCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingCard) return
    setSavingCard(true)
    try {
      const payload = { ...form, subject: form.subject.trim(), topic: form.topic.trim(), question: form.question.trim(), answer: form.answer.trim() }
      if (editingId) await jsonBody(`/api/cards/${editingId}`, "PATCH", payload)
      else await jsonBody("/api/cards", "POST", payload)
      await mutate()
      setFormOpen(false)
      setEditingId(null)
      setForm({ subject: "Physics", topic: "", question: "", answer: "" })
      toast.success(t("Card saved.", "تم حفظ البطاقة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t save the card.", "تعذر حفظ البطاقة."))
    } finally {
      setSavingCard(false)
    }
  }

  function openNewCard() {
    setEditingId(null)
    setForm({ subject: "Physics", topic: "", question: "", answer: "" })
    setFormOpen(true)
  }

  function openEditCard(card: CardItem) {
    setEditingId(card.id)
    setForm({ subject: card.subject, topic: card.topic, question: card.question, answer: card.answer })
    setFormOpen(true)
  }

  async function deleteCard() {
    if (!deleteId) return
    try {
      await apiRequest(`/api/cards/${deleteId}`, { method: "DELETE" })
      await mutate()
      setDeleteId(null)
      toast.success(t("Card deleted.", "تم حذف البطاقة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t delete the card.", "تعذر حذف البطاقة."))
    }
  }

  function nextDueDate(card: CardItem, rating: QueuedReview["rating"]) {
    const interval = card.intervalDays || 1
    const nextInterval = rating === "missed" ? 1 / 1440 : rating === "hard" ? Math.max(1, interval) * 1.2 : Math.max(1, interval) * 2.5
    return new Date(Date.now() + nextInterval * 86400000).toISOString()
  }

  async function rateCard(rating: QueuedReview["rating"]) {
    if (!active || reviewing) return
    await beginStudySession()
    setReviewing(true)
    const review: QueuedReview = {
      cardId: active.id,
      clientReviewId: crypto.randomUUID(),
      rating,
      responseTimeSeconds: Math.max(0, Math.min(3600, Math.round((Date.now() - responseStartedAt.current) / 1000))),
    }
    try {
      await jsonBody("/api/reviews", "POST", review)
      toast.success(rating === "easy" ? t("Good recall. Nice work.", "تذكر جيد. أحسنت.") : t("Review saved.", "تم حفظ المراجعة."))
      void mutate()
      void dashboard?.metrics
    } catch (cause) {
      if (!navigator.onLine) {
        await queueReview(userId, review)
        const updatedCard = { ...active, dueAt: nextDueDate(active, rating) }
        await cacheStudyCard(userId, updatedCard as CachedStudyCard)
        setCachedCards((existing) => existing.map((card) => card.id === active.id ? updatedCard : card))
        setPendingCount((count) => count + 1)
        toast.success(t("Saved offline. Sync when you’re back online.", "حُفظت دون اتصال. زامن عند عودة الإنترنت."))
      } else {
        toast.error(cause instanceof Error ? cause.message : t("Couldn’t save this review.", "تعذر حفظ المراجعة."))
        setReviewing(false)
        return
      }
    }
    setReviewedIds((previous) => new Set(previous).add(active.id))
    void finishStudySession()
    setRevealed(false)
    setReviewing(false)
  }

  async function syncPending() {
    if (!online || pendingCount === 0) return
    try {
      const result = await syncQueuedReviews(userId)
      setPendingCount(result.remaining)
      await mutate()
      toast.success(t(`${result.synced} offline reviews synced.`, `تمت مزامنة ${result.synced} مراجعة.`))
    } catch {
      toast.error(t("Couldn’t sync yet. Check your connection.", "تعذرت المزامنة. تحقق من الاتصال."))
    }
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p className="text-sm font-medium text-primary">{t("Flashcard review", "مراجعة البطاقات")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{commuteLimit ? t("Commute review", "مراجعة أثناء الرحلة") : t("Focus session", "جلسة تركيز")}</h1><p className="mt-2 text-muted-foreground">{commuteLimit ? t(`A short set of up to ${commuteLimit} cards for your ride.`, `مجموعة قصيرة تصل إلى ${commuteLimit} بطاقة لرحلتك.`) : t("Recall first, reveal second. Your ratings schedule the next review.", "حاول التذكر أولًا، ثم اكشف الإجابة. تقييمك يحدد موعد المراجعة التالية.")}</p></div>
        <Button onClick={openNewCard}><Plus className="size-4" data-icon="inline-start" />{t("Add card", "أضف بطاقة")}</Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><span><span className="font-semibold">{dashboard?.metrics.dueToday ?? (data ? dueCards.length : 0)}</span> <span className="text-muted-foreground">{t("due today", "مستحقة اليوم")}</span></span><span><span className="font-semibold">{dashboard?.metrics.streak ?? 0}</span> <span className="text-muted-foreground">{t("day streak", "يوم متواصل")}</span></span><span className="flex items-center gap-1.5 text-xs text-muted-foreground">{online ? <Wifi className="size-3.5 text-primary" /> : <CloudOff className="size-3.5" />}{online ? t("Online", "متصل") : t("Offline review", "مراجعة دون اتصال")}</span></div>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && <Button variant="outline" size="sm" onClick={syncPending} disabled={!online}><RotateCcw className="size-3.5" data-icon="inline-start" />{t(`Sync ${pendingCount}`, `زامن ${pendingCount}`)}</Button>}
          <Select value={subject} onValueChange={(value) => { setSubject(value ?? "all"); setReviewedIds(new Set()) }}>
            <SelectTrigger className="h-9 w-40" aria-label={t("Filter by subject", "تصفية حسب المادة")}><SelectValue placeholder={t("All subjects", "كل المواد")} /></SelectTrigger>
            <SelectContent><SelectGroup><SelectItem value="all">{t("All subjects", "كل المواد")}</SelectItem>{subjects.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectGroup></SelectContent>
          </Select>
        </div>
      </div>

      {isLoading && !cachedCards.length ? <Card><CardContent className="p-6"><div className="flex flex-col gap-4"><Skeleton className="h-5 w-40" /><Skeleton className="h-12 w-full" /><Skeleton className="h-24 w-full" /><Skeleton className="h-11 w-40" /></div></CardContent></Card> : error && !cachedCards.length ? <Card><CardContent className="flex min-h-56 flex-col items-center justify-center text-center"><CloudOff className="size-7 text-muted-foreground" /><p className="mt-3 font-medium">{t("Cards couldn’t be loaded.", "تعذر تحميل البطاقات.")}</p><p className="mt-1 text-sm text-muted-foreground">{t("Reconnect to load your saved cards.", "اتصل بالإنترنت لتحميل بطاقاتك المحفوظة.")}</p></CardContent></Card> : active ? <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/60 px-5 py-4 sm:px-7">
          <div><p className="text-xs text-muted-foreground">{t("Card", "بطاقة")} {reviewedIds.size + 1}{commuteLimit ? ` ${t("of", "من")} ${Math.min(commuteLimit, dueCards.length + reviewedIds.size)}` : ` ${t("of", "من")} ${dueCards.length + reviewedIds.size}`}</p><h2 className="mt-1 font-semibold">{t("Remember before you reveal", "تذكر قبل أن تكشف")}</h2></div>
          <Badge variant="secondary">{active.subject} · {active.topic}</Badge>
        </div>
        <CardContent className="flex min-h-[320px] flex-col justify-between gap-8 p-5 sm:min-h-[360px] sm:p-8">
          <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Clock3 className="size-3.5" />{t("Due for review", "حان وقت المراجعة")}</span><div className="flex items-center gap-2"><span>{Math.max(1, Math.round(active.intervalDays))} {t("day interval", "يوم بين المراجعات")}</span>{commuteLimit && <Button variant="outline" size="sm" onClick={() => speakText(active.question)}><Volume2 className="size-4" data-icon="inline-start" />{t("Listen", "استمع")}</Button>}</div></div>
          <div className="mx-auto w-full max-w-3xl text-center"><p className="text-pretty text-2xl font-semibold leading-relaxed tracking-tight sm:text-3xl">{active.question}</p>{revealed && <div className="mx-auto mt-6 max-w-2xl rounded-2xl bg-primary/5 px-5 py-5 text-lg leading-relaxed text-foreground"><p>{active.answer}</p>{commuteLimit && <Button variant="ghost" size="sm" className="mt-3" onClick={() => speakText(active.answer)}><Volume2 className="size-4" data-icon="inline-start" />{t("Listen to answer", "استمع إلى الإجابة")}</Button>}</div>}</div>
          <div className="flex flex-col gap-3">
            {!revealed ? <Button onClick={() => { setRevealed(true); void beginStudySession() }} size="lg" className="h-12 w-full">{t("Show answer", "اعرض الإجابة")}</Button> : <div className="grid gap-2 sm:grid-cols-3"><Button variant="outline" className="h-12 border-destructive/30 text-destructive hover:bg-destructive/5" onClick={() => rateCard("missed")} disabled={reviewing}><X className="size-4" data-icon="inline-start" />{t("Missed · 1 min", "لم أتذكر · دقيقة")}</Button><Button variant="secondary" className="h-12" onClick={() => rateCard("hard")} disabled={reviewing}>{t("Hard · 1.2×", "صعب · ١٫٢×")}</Button><Button className="h-12" onClick={() => rateCard("easy")} disabled={reviewing}><Check className="size-4" data-icon="inline-start" />{t("Easy · 2.5×", "سهل · ٢٫٥×")}</Button></div>}
            {commuteLimit && <p className="text-center text-xs text-muted-foreground">{t("Commute session limit", "حد جلسة الرحلة")}: {commuteLimit} {t("cards", "بطاقات")}</p>}
          </div>
        </CardContent>
      </Card> : <Card><CardContent className="flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center"><span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Check className="size-6" /></span><h2 className="mt-4 text-lg font-semibold">{cards.length === 0 ? t("Your first card is one step away.", "أول بطاقة على بُعد خطوة.") : t("You’re all caught up.", "أكملت مراجعاتك المستحقة.")}</h2><p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{cards.length === 0 ? t("Add a card, or ask the AI tutor to create one from your study material.", "أضف بطاقة أو اطلب من المعلم الذكي إعدادها من موادك الدراسية.") : t("There are no cards due in this subject right now. New cards become due as you review.", "لا توجد بطاقات مستحقة في هذه المادة الآن. ستظهر مراجعات جديدة بعد الدراسة.")}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={openNewCard}><Plus className="size-4" data-icon="inline-start" />{t("Add card", "أضف بطاقة")}</Button><Button render={<Link href="/tutor" />} variant="outline"><Sparkles className="size-4" data-icon="inline-start" />{t("Generate with tutor", "أنشئ مع المعلم")}</Button></div></CardContent></Card>}

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3"><div><CardTitle>{t("Your cards", "بطاقاتك")}</CardTitle><CardDescription>{cards.length} {t("saved cards", "بطاقات محفوظة")}{pendingCount ? ` · ${pendingCount} ${t("offline reviews waiting to sync", "مراجعة دون اتصال بانتظار المزامنة")}` : ""}</CardDescription></div><Button variant="outline" size="sm" onClick={openNewCard}><Plus className="size-4" data-icon="inline-start" />{t("New card", "بطاقة جديدة")}</Button></CardHeader>
        <CardContent>
          {cards.length ? <div className="flex flex-col divide-y">{cards.slice(0, 8).map((card) => <div key={card.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"><div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><BookOpen className="size-4" /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{card.question}</p><p className="truncate text-xs text-muted-foreground">{card.subject} · {card.topic}</p></div><div className="flex shrink-0 items-center gap-1"><Button variant="ghost" size="icon" aria-label={`${t("Edit card", "تعديل البطاقة")}: ${card.topic}`} onClick={() => openEditCard(card)}><Edit3 className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={`${t("Delete card", "حذف البطاقة")}: ${card.topic}`} onClick={() => setDeleteId(card.id)}><Trash2 className="size-4 text-muted-foreground" /></Button></div></div>)}</div> : <p className="text-sm text-muted-foreground">{t("Cards you create or generate will appear here.", "ستظهر هنا البطاقات التي تنشئها أو تولدها.")}</p>}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader><DialogTitle>{editingId ? t("Edit flashcard", "تعديل البطاقة") : t("Add a flashcard", "إضافة بطاقة مراجعة")}</DialogTitle><DialogDescription>{t("Keep one idea per card. You can organize it by subject and topic.", "ضع فكرة واحدة في كل بطاقة، ونظمها حسب المادة والموضوع.")}</DialogDescription></DialogHeader>
          <form onSubmit={submitCard} className="flex flex-col gap-5">
            <FieldGroup>
              <Field><FieldLabel htmlFor="card-subject">{t("Subject", "المادة")}</FieldLabel><Input id="card-subject" list="tareeqi-subjects" maxLength={60} required value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /><datalist id="tareeqi-subjects">{subjects.map((item) => <option key={item} value={item} />)}</datalist></Field>
              <Field><FieldLabel htmlFor="card-topic">{t("Topic", "الموضوع")}</FieldLabel><Input id="card-topic" maxLength={100} required value={form.topic} onChange={(event) => setForm({ ...form, topic: event.target.value })} /></Field>
              <Field><FieldLabel htmlFor="card-question">{t("Question", "السؤال")}</FieldLabel><Textarea id="card-question" maxLength={2000} rows={3} required value={form.question} onChange={(event) => setForm({ ...form, question: event.target.value })} /></Field>
              <Field><FieldLabel htmlFor="card-answer">{t("Answer", "الإجابة")}</FieldLabel><Textarea id="card-answer" maxLength={4000} rows={4} required value={form.answer} onChange={(event) => setForm({ ...form, answer: event.target.value })} /></Field>
            </FieldGroup>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setFormOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={savingCard}>{savingCard ? t("Saving…", "جارٍ الحفظ…") : t("Save card", "حفظ البطاقة")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteId)} onOpenChange={(open) => { if (!open) setDeleteId(null) }}>
        <DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>{t("Delete this card?", "هل تريد حذف البطاقة؟")}</DialogTitle><DialogDescription>{t("Its review history will also be removed. This can’t be undone.", "سيُحذف سجل مراجعتها أيضًا. لا يمكن التراجع عن ذلك.")}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setDeleteId(null)}>{t("Keep card", "احتفظ بالبطاقة")}</Button><Button variant="destructive" onClick={deleteCard}><Trash2 className="size-4" data-icon="inline-start" />{t("Delete", "حذف")}</Button></DialogFooter></DialogContent>
      </Dialog>
    </div>
  )
}
