"use client"

import { useMemo, useState, type FormEvent } from "react"
import dynamic from "next/dynamic"
import Link from "next/link"
import useSWR from "swr"
import { toast } from "sonner"
import { AlertCircle, ArrowDown, Bookmark, BusFront, Clock3, MapPin, Navigation, Plus, Route, Send, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher } from "@/components/workspace/data"
import type { CardItem } from "@/components/workspace/types"

const RouteMap = dynamic(() => import("@/components/route-map").then((module) => module.RouteMap), { ssr: false, loading: () => <div className="h-[300px] animate-pulse rounded-2xl bg-muted" aria-label="Loading route map" /> })
const stops = ["Sohag University", "Sohag Station", "Corniche", "Souq", "Akhmim", "Tahta"]
type BookmarkItem = { id: string; from: string; to: string; updatedAt: string }

export function CommuteView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: dueCards } = useSWR<CardItem[]>("/api/cards?due=true", fetcher)
  const { data: bookmarks, mutate: mutateBookmarks } = useSWR<BookmarkItem[]>("/api/commute/bookmarks", fetcher)
  const [from, setFrom] = useState(stops[0])
  const [to, setTo] = useState(stops[2])
  const [routeReady, setRouteReady] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [report, setReport] = useState("")
  const [busy, setBusy] = useState(false)
  const t = (en: string, ar: string) => isArabic ? ar : en
  const fromIndex = stops.indexOf(from)
  const toIndex = stops.indexOf(to)
  const routeStops = useMemo(() => {
    const start = Math.min(fromIndex, toIndex)
    const end = Math.max(fromIndex, toIndex)
    const segment = stops.slice(start, end + 1)
    return fromIndex <= toIndex ? segment : segment.reverse()
  }, [fromIndex, toIndex])
  const distanceStops = Math.abs(toIndex - fromIndex)
  const rideMinutes = Math.max(6, 4 + distanceStops * 5)
  const cardCount = Math.min(12, dueCards?.length ?? 0, Math.floor((rideMinutes * 60) / 40))
  const isBookmarked = bookmarks?.some((bookmark) => bookmark.from === from && bookmark.to === to) ?? false
  const displayStop = (name: string) => isArabic ? ({ "Sohag University": "جامعة سوهاج", "Sohag Station": "محطة سوهاج", Corniche: "الكورنيش", Souq: "السوق", Akhmim: "أخميم", Tahta: "طهطا" }[name] ?? name) : name

  function findRide() {
    if (from === to) {
      toast.error(t("Choose two different stops.", "اختر محطتين مختلفتين."))
      return
    }
    setRouteReady(true)
  }

  async function saveRoute() {
    try {
      await jsonBody("/api/commute/bookmarks", "POST", { from, to })
      await mutateBookmarks()
      toast.success(t("Route saved to your account.", "تم حفظ المسار في حسابك."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t save that route.", "تعذر حفظ المسار."))
    }
  }

  async function removeBookmark(id: string) {
    try {
      await apiRequest(`/api/commute/bookmarks/${id}`, { method: "DELETE" })
      await mutateBookmarks()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t remove that route.", "تعذر حذف المسار."))
    }
  }

  async function sendReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      await jsonBody("/api/commute/reports", "POST", { from, to, details: report.trim() })
      setReport("")
      setReportOpen(false)
      toast.success(t("Thanks. Your route report was saved for review.", "شكرًا. تم حفظ البلاغ لمراجعته."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t send that report.", "تعذر إرسال البلاغ."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-7">
      <div><p className="text-sm font-medium text-primary">{t("Sohag routes", "مسارات سوهاج")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Turn travel time into study time.", "حوّل وقت الرحلة إلى وقت للدراسة.")}</h1><p className="mt-2 text-muted-foreground">{t("Plan a route and review a short set of cards while you ride.", "خطط لمسارك وراجع مجموعة قصيرة من البطاقات أثناء الرحلة.")}</p></div>
      <div role="note" className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"><AlertCircle className="mt-0.5 size-4 shrink-0 text-primary" /><p><span className="font-semibold">{t("Unverified sample route data.", "بيانات مسار تجريبية غير مؤكدة.")}</span> {t("Stops, timing, and fare ranges are illustrative only. Confirm details locally before travelling.", "المحطات والوقت ونطاق الأجرة للتوضيح فقط. تحقق من التفاصيل محليًا قبل السفر.")}</p></div>

      <Card><CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_1fr_auto]"><Field><FieldLabel htmlFor="commute-from">{t("From", "من")}</FieldLabel><select id="commute-from" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={from} onChange={(event) => { setFrom(event.target.value); setRouteReady(false) }}>{stops.map((stop) => <option key={stop} value={stop}>{displayStop(stop)}</option>)}</select></Field><Field><FieldLabel htmlFor="commute-to">{t("To", "إلى")}</FieldLabel><select id="commute-to" className="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={to} onChange={(event) => { setTo(event.target.value); setRouteReady(false) }}>{stops.map((stop) => <option key={stop} value={stop}>{displayStop(stop)}</option>)}</select></Field><Button className="self-end" onClick={findRide}><Route className="size-4" data-icon="inline-start" />{t("Find my ride", "ابحث عن مساري")}</Button></CardContent></Card>

      <Card><CardHeader><div className="flex items-start justify-between gap-4"><div><CardTitle>{t("Sohag stop map", "خريطة محطات سوهاج")}</CardTitle><CardDescription>{t("The line follows the selected sample stops.", "يعرض الخط المحطات التجريبية المختارة.")}</CardDescription></div><Badge variant="outline">{t("Demo", "تجريبي")}</Badge></div></CardHeader><CardContent><RouteMap from={from} to={to} rtl={isArabic} /></CardContent></Card>

      {routeReady && <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card><CardHeader className="flex-row items-start justify-between gap-4"><div><CardTitle>{t("Suggested sample route", "المسار التجريبي المقترح")}</CardTitle><CardDescription>{t("Illustrative local route · not verified transit advice", "مسار محلي للتوضيح · ليس إرشادًا مؤكدًا للمواصلات")}</CardDescription></div><Button variant="outline" size="sm" onClick={saveRoute} disabled={isBookmarked}><Bookmark className="size-4" data-icon="inline-start" />{isBookmarked ? t("Saved", "محفوظ") : t("Save route", "احفظ المسار")}</Button></CardHeader><CardContent>
          <div className="flex items-center gap-3 rounded-xl bg-muted/50 p-4"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><BusFront className="size-5" /></span><div className="min-w-0 flex-1"><p className="font-semibold">{t("Local minibus · sample", "ميكروباص محلي · تجريبي")}</p><p className="mt-0.5 truncate text-sm text-muted-foreground">{displayStop(from)} → {displayStop(to)}</p></div></div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">{t("Estimated ride time", "وقت الرحلة التقديري")}</p><p className="mt-1 flex items-center gap-2 text-lg font-semibold"><Clock3 className="size-4 text-primary" />{rideMinutes} {t("min", "دقيقة")}</p></div><div className="rounded-xl border p-4"><p className="text-xs text-muted-foreground">{t("Illustrative fare range", "نطاق أجرة توضيحي")}</p><p className="mt-1 text-lg font-semibold">EGP {Math.max(5, 5 + distanceStops * 2)}–{Math.max(8, 8 + distanceStops * 3)}</p></div></div>
          <div className="mt-5"><p className="mb-3 text-sm font-semibold">{t("Stops in order", "المحطات بالترتيب")}</p><ol className="flex flex-col gap-2">{routeStops.map((stop, index) => <li key={stop} className="flex items-center gap-3"><span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{index + 1}</span><span className="text-sm">{displayStop(stop)}</span>{index < routeStops.length - 1 && <ArrowDown className="ms-auto size-4 text-muted-foreground" />}</li>)}</ol></div>
          <Button variant="ghost" size="sm" className="mt-4 px-0" onClick={() => setReportOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Report a stop or fare change", "أبلغ عن تغيير محطة أو أجرة")}</Button>
        </CardContent></Card>

        <Card className="border-primary/20 bg-primary/5"><CardHeader><CardTitle>{t("Review on the ride", "راجع أثناء الرحلة")}</CardTitle><CardDescription>{t("About 40 seconds per card. Uses only cards currently due.", "حوالي ٤٠ ثانية لكل بطاقة. يستخدم البطاقات المستحقة فقط.")}</CardDescription></CardHeader><CardContent><div className="flex items-end gap-2"><p className="text-4xl font-semibold tracking-tight">{cardCount}</p><p className="pb-1 text-sm text-muted-foreground">{t("cards available for this ride", "بطاقات متاحة لهذه الرحلة")}</p></div><div className="mt-4 flex items-start gap-2 text-sm text-muted-foreground"><Clock3 className="mt-0.5 size-4 shrink-0" /><p>{t(`${rideMinutes} minutes at about 40 seconds each.`, `${rideMinutes} دقيقة، بمعدل ٤٠ ثانية تقريبًا للبطاقة.`)}</p></div>{cardCount > 0 ? <Button render={<Link href={`/flashcards?mode=commute&limit=${cardCount}`} />} className="mt-5 w-full"><Navigation className="size-4" data-icon="inline-start" />{t("Start commute review", "ابدأ مراجعة الرحلة")}</Button> : <p className="mt-5 rounded-xl border border-dashed px-3 py-4 text-sm text-muted-foreground">{dueCards ? t("No cards are due right now. You can review later or add new cards.", "لا توجد بطاقات مستحقة الآن. يمكنك المراجعة لاحقًا أو إضافة بطاقات.") : t("Loading due cards…", "جارٍ تحميل البطاقات المستحقة…")}</p>}</CardContent></Card>
      </div>}

      <Card><CardHeader><CardTitle>{t("Saved routes", "المسارات المحفوظة")}</CardTitle><CardDescription>{t("Your route bookmarks are private to your account.", "المسارات المحفوظة خاصة بحسابك.")}</CardDescription></CardHeader><CardContent>{bookmarks?.length ? <div className="flex flex-col divide-y">{bookmarks.map((bookmark) => <div key={bookmark.id} className="flex items-center gap-3 py-3"><MapPin className="size-4 shrink-0 text-primary" /><button type="button" className="min-w-0 flex-1 truncate text-start text-sm font-medium hover:text-primary" onClick={() => { setFrom(bookmark.from); setTo(bookmark.to); setRouteReady(true) }}>{displayStop(bookmark.from)} → {displayStop(bookmark.to)}</button><Button variant="ghost" size="icon" aria-label={t("Remove saved route", "حذف المسار المحفوظ")} onClick={() => removeBookmark(bookmark.id)}><Trash2 className="size-4" /></Button></div>)}</div> : <p className="text-sm text-muted-foreground">{t("Save a route to find it again quickly.", "احفظ مسارًا لتجده بسرعة لاحقًا.")}</p>}</CardContent></Card>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{t("Report a route change", "الإبلاغ عن تحديث للمسار")}</DialogTitle><DialogDescription>{t("Reports are community-submitted and unverified until reviewed.", "البلاغات يرسلها المجتمع وتبقى غير مؤكدة حتى مراجعتها.")}</DialogDescription></DialogHeader><form onSubmit={sendReport} className="flex flex-col gap-5"><FieldGroup><Field><FieldLabel htmlFor="route-report">{t("What changed?", "ما الذي تغير؟")}</FieldLabel><Textarea id="route-report" required minLength={5} maxLength={500} rows={4} value={report} onChange={(event) => setReport(event.target.value)} placeholder={t("Stop, timing, or fare details…", "تفاصيل المحطة أو الوقت أو الأجرة…")} /></Field></FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setReportOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}><Send className="size-4" data-icon="inline-start" />{busy ? t("Sending…", "جارٍ الإرسال…") : t("Send report", "أرسل البلاغ")}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  )
}
