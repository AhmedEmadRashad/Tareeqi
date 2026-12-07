"use client"

import { useState, type FormEvent } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { Flag, MessageSquareText, Plus, Send, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { jsonBody } from "@/lib/client-api"
import { fetcher, formatDateTime } from "@/components/workspace/data"

type Post = { id: string; studentCode: string; subject: string; content: string; createdAt: string; isOwn: boolean }
type ReportReason = "spam" | "harassment" | "unsafe" | "other"

export function CommunityView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: posts, error, isLoading, mutate } = useSWR<Post[]>("/api/community", fetcher)
  const [composerOpen, setComposerOpen] = useState(false)
  const [reportId, setReportId] = useState<string | null>(null)
  const [reason, setReason] = useState<ReportReason>("other")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [busy, setBusy] = useState(false)
  const t = (en: string, ar: string) => isArabic ? ar : en

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      await jsonBody("/api/community", "POST", { subject, content })
      await mutate()
      setSubject("")
      setContent("")
      setComposerOpen(false)
      toast.success(t("Your post is now shared with the community.", "تمت مشاركة منشورك مع المجتمع."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t publish this post.", "تعذر نشر المنشور."))
    } finally {
      setBusy(false)
    }
  }

  async function submitReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reportId) return
    setBusy(true)
    try {
      await jsonBody(`/api/community/${reportId}/report`, "POST", { reason })
      setReportId(null)
      toast.success(t("Report received. The post may be hidden while reviewed.", "تم استلام البلاغ. قد يُخفى المنشور أثناء المراجعة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t submit the report.", "تعذر إرسال البلاغ."))
    } finally {
      setBusy(false)
    }
  }

  return <div className="flex flex-col gap-7">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Learn together", "نتعلم معًا")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Student community", "مجتمع الطلاب")}</h1><p className="mt-2 text-muted-foreground">{t("Share study questions and helpful ideas using your anonymous student code.", "شارك الأسئلة والأفكار الدراسية باستخدام رمزك المجهول.")}</p></div><Button onClick={() => setComposerOpen(true)}><Plus className="size-4" data-icon="inline-start" />{t("Ask the community", "اسأل المجتمع")}</Button></div>
    <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm"><Users className="mt-0.5 size-4 shrink-0 text-primary" /><p>{t("Posts show only an anonymous student code. Don’t include personal contact details or private information.", "تظهر المنشورات برمز طالب مجهول فقط. لا تكتب بيانات اتصال أو معلومات خاصة.")}</p></div>
    <section aria-label={t("Community posts", "منشورات المجتمع")} className="flex flex-col gap-4">
      {isLoading && <Card><CardContent className="p-5 text-sm text-muted-foreground">{t("Loading posts…", "جارٍ تحميل المنشورات…")}</CardContent></Card>}
      {error && <p role="alert" className="text-sm text-destructive">{t("Community posts couldn’t load.", "تعذر تحميل منشورات المجتمع.")}</p>}
      {!isLoading && posts?.length === 0 && <Card><CardContent className="flex min-h-56 flex-col items-center justify-center px-6 py-10 text-center"><MessageSquareText className="size-7 text-primary" /><h2 className="mt-3 font-semibold">{t("Start a study conversation.", "ابدأ نقاشًا دراسيًا.")}</h2><p className="mt-1 max-w-sm text-sm text-muted-foreground">{t("Ask a subject question or share a study tip. Posts are moderated by community reports.", "اسأل عن مادة أو شارك نصيحة دراسية. تُراجع البلاغات المجتمعية.")}</p><Button variant="outline" className="mt-4" onClick={() => setComposerOpen(true)}>{t("Write a post", "اكتب منشورًا")}</Button></CardContent></Card>}
      {posts?.map((post) => <Card key={post.id}><CardHeader className="flex-row items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground">{post.studentCode.slice(-2)}</span><div><CardTitle className="text-sm">{post.studentCode}</CardTitle><CardDescription>{post.subject} · {formatDateTime(post.createdAt, locale)}</CardDescription></div></div><div className="flex items-center gap-2"><Badge variant="secondary">{post.subject}</Badge>{!post.isOwn && <Button variant="ghost" size="icon" aria-label={t("Report post", "الإبلاغ عن المنشور")} onClick={() => setReportId(post.id)}><Flag className="size-4" /></Button>}</div></CardHeader><CardContent><p className="whitespace-pre-wrap text-sm leading-relaxed">{post.content}</p></CardContent></Card>)}
    </section>

    <Dialog open={composerOpen} onOpenChange={setComposerOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{t("Share with students", "شارك مع الطلاب")}</DialogTitle><DialogDescription>{t("Your post is public to signed-in Tareeqi students and uses your anonymous code.", "منشورك متاح لطلاب طريقي المسجلين ويظهر برمزك المجهول.")}</DialogDescription></DialogHeader><form onSubmit={publish} className="flex flex-col gap-5"><FieldGroup><Field><FieldLabel htmlFor="post-subject">{t("Subject", "المادة")}</FieldLabel><Input id="post-subject" required maxLength={60} value={subject} onChange={(event) => setSubject(event.target.value)} /></Field><Field><FieldLabel htmlFor="post-content">{t("Question or study tip", "سؤال أو نصيحة دراسية")}</FieldLabel><Textarea id="post-content" required minLength={8} maxLength={1800} rows={5} value={content} onChange={(event) => setContent(event.target.value)} /></Field></FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setComposerOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}><Send className="size-4" data-icon="inline-start" />{busy ? t("Publishing…", "جارٍ النشر…") : t("Publish", "نشر")}</Button></DialogFooter></form></DialogContent></Dialog>
    <Dialog open={Boolean(reportId)} onOpenChange={(open) => { if (!open) setReportId(null) }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{t("Report this post", "الإبلاغ عن المنشور")}</DialogTitle><DialogDescription>{t("Choose the closest reason. Reports are private and help moderators review content.", "اختر السبب الأقرب. البلاغات خاصة وتساعد في مراجعة المحتوى.")}</DialogDescription></DialogHeader><form onSubmit={submitReport} className="flex flex-col gap-5"><Field><FieldLabel>{t("Reason", "السبب")}</FieldLabel><Select value={reason} onValueChange={(value) => value && setReason(value as ReportReason)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="spam">{t("Spam", "رسائل مزعجة")}</SelectItem><SelectItem value="harassment">{t("Harassment", "مضايقة")}</SelectItem><SelectItem value="unsafe">{t("Unsafe content", "محتوى غير آمن")}</SelectItem><SelectItem value="other">{t("Other", "أخرى")}</SelectItem></SelectGroup></SelectContent></Select></Field><DialogFooter><Button type="button" variant="outline" onClick={() => setReportId(null)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" variant="destructive" disabled={busy}><Flag className="size-4" data-icon="inline-start" />{t("Send report", "أرسل البلاغ")}</Button></DialogFooter></form></DialogContent></Dialog>
  </div>
}
