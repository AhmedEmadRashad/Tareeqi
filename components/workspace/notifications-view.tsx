"use client"

import useSWR from "swr"
import { Bell, Check, CheckCheck, Inbox } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { fetcher, formatDateTime } from "@/components/workspace/data"
import { jsonBody } from "@/lib/client-api"

type NotificationItem = { id: string; kind: string; title: string; body: string; readAt: string | null; createdAt: string }

export function NotificationsView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: items, error, isLoading, mutate } = useSWR<NotificationItem[]>("/api/notifications", fetcher)
  const unread = items?.filter((item) => !item.readAt).length ?? 0
  const t = (en: string, ar: string) => isArabic ? ar : en

  async function markRead(id?: string) {
    try {
      await jsonBody("/api/notifications", "PATCH", id ? { id } : { markAllRead: true })
      await mutate()
      toast.success(t("Notifications updated.", "تم تحديث الإشعارات."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t update notifications.", "تعذر تحديث الإشعارات."))
    }
  }

  return <div className="flex flex-col gap-7"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Stay in the loop", "تابع جديدك")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Notifications", "الإشعارات")}</h1><p className="mt-2 text-muted-foreground">{t("Study reminders and updates from your Tareeqi activity.", "تذكيرات الدراسة وتحديثات نشاطك في طريقي.")}</p></div>{unread > 0 && <Button variant="outline" onClick={() => markRead()}><CheckCheck className="size-4" data-icon="inline-start" />{t("Mark all read", "تحديد الكل كمقروء")}</Button>}</div>
    <Card><CardHeader><CardTitle>{t("Your inbox", "صندوق الوارد")}</CardTitle><CardDescription>{unread} {t("unread", "غير مقروء")}</CardDescription></CardHeader><CardContent>{isLoading ? <p className="py-6 text-sm text-muted-foreground">{t("Loading notifications…", "جارٍ تحميل الإشعارات…")}</p> : error ? <p role="alert" className="text-sm text-destructive">{t("Notifications couldn’t load.", "تعذر تحميل الإشعارات.")}</p> : items?.length ? <div className="flex flex-col divide-y">{items.map((item) => <div key={item.id} className={`flex items-start gap-3 py-4 ${!item.readAt ? "" : "opacity-70"}`}><span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${item.readAt ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}><Bell className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{item.title}</p>{!item.readAt && <Badge variant="secondary">{t("New", "جديد")}</Badge>}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.body}</p><p className="mt-2 text-xs text-muted-foreground">{formatDateTime(item.createdAt, locale)}</p></div>{!item.readAt && <Button variant="ghost" size="icon" aria-label={t("Mark as read", "تحديد كمقروء")} onClick={() => markRead(item.id)}><Check className="size-4" /></Button>}</div>)}</div> : <div className="flex min-h-56 flex-col items-center justify-center text-center"><Inbox className="size-7 text-muted-foreground" /><p className="mt-3 font-medium">{t("You’re all caught up.", "لا توجد إشعارات جديدة.")}</p><p className="mt-1 text-sm text-muted-foreground">{t("New study and account updates will appear here.", "ستظهر هنا تحديثات الدراسة والحساب.")}</p></div>}</CardContent></Card>
  </div>
}
