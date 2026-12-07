"use client"

import { useEffect, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import useSWR, { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Download, Languages, LoaderCircle, Moon, ShieldCheck, Sun, Trash2, UserRound } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { clearOfflineUserCache } from "@/lib/offline-cache"
import { useWorkspace } from "@/components/workspace/context"
import { fetcher } from "@/components/workspace/data"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

type Profile = {
  studentCode: string
  displayName: string
  locale: "en" | "ar"
  theme: "light" | "dark" | "system"
  dailyGoalMinutes: number
  favoriteSubjects: string[]
  notificationPreferences: { studyReminders: boolean; examReminders: boolean; communityUpdates: boolean }
}

export function SettingsView({ userName, userEmail, locale = "en" }: { userName: string; userEmail: string; locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const router = useRouter()
  const { userId } = useWorkspace()
  const { data: profile, error, isLoading, mutate } = useSWR<Profile>("/api/profile", fetcher)
  const { mutate: mutateCache } = useSWRConfig()
  const [displayName, setDisplayName] = useState(userName)
  const [goal, setGoal] = useState(30)
  const [subjects, setSubjects] = useState("")
  const [localeSetting, setLocaleSetting] = useState<Profile["locale"]>(locale)
  const [theme, setTheme] = useState<Profile["theme"]>("light")
  const [notifications, setNotifications] = useState<Profile["notificationPreferences"]>({ studyReminders: true, examReminders: true, communityUpdates: true })
  const [saving, setSaving] = useState(false)
  const [deletionOpen, setDeletionOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState("")
  const [deleteConfirm, setDeleteConfirm] = useState("")
  const [deleting, setDeleting] = useState(false)
  const t = (en: string, ar: string) => isArabic ? ar : en

  useEffect(() => {
    if (!profile) return
    setDisplayName(profile.displayName)
    setGoal(profile.dailyGoalMinutes)
    setSubjects(profile.favoriteSubjects.join(", "))
    setLocaleSetting(profile.locale)
    setTheme(profile.theme)
    setNotifications(profile.notificationPreferences)
  }, [profile])

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    try {
      await jsonBody("/api/profile", "PATCH", {
        displayName: displayName.trim(),
        dailyGoalMinutes: goal,
        favoriteSubjects: [...new Set(subjects.split(",").map((value) => value.trim()).filter(Boolean))].slice(0, 20),
        locale: localeSetting,
        theme,
        notificationPreferences: notifications,
      })
      await mutate()
      await mutateCache("/api/profile")
      toast.success(t("Settings saved.", "تم حفظ الإعدادات."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t save settings.", "تعذر حفظ الإعدادات."))
    } finally {
      setSaving(false)
    }
  }

  async function exportData() {
    try {
      const response = await fetch("/api/profile/export", { credentials: "same-origin" })
      if (!response.ok) throw new Error(t("Couldn’t export your data.", "تعذر تصدير بياناتك."))
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "tareeqi-data-export.json"
      link.click()
      URL.revokeObjectURL(url)
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t export your data.", "تعذر تصدير بياناتك."))
    }
  }

  async function deleteAccount() {
    if (deleteConfirm !== "DELETE" || !deletePassword) return
    setDeleting(true)
    try {
      const result = await authClient.deleteUser({ password: deletePassword })
      if (result.error) throw new Error(t("Account deletion failed. Check your password and try again.", "تعذر حذف الحساب. تحقق من كلمة المرور وحاول مجددًا."))
      await clearOfflineUserCache(userId).catch(() => undefined)
      router.replace("/sign-up")
      router.refresh()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Account deletion failed.", "تعذر حذف الحساب."))
    } finally {
      setDeleting(false)
    }
  }

  return <div className="flex flex-col gap-7">
    <div><p className="text-sm font-medium text-primary">{t("Make Tareeqi yours", "خصص طريقي")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Profile & settings", "الملف الشخصي والإعدادات")}</h1><p className="mt-2 text-muted-foreground">{t("Manage your private profile, learning preferences, and data.", "أدر ملفك الخاص وتفضيلات التعلم وبياناتك.")}</p></div>
    {error && <p role="alert" className="text-sm text-destructive">{t("Settings couldn’t load.", "تعذر تحميل الإعدادات.")}</p>}
    <div className="grid gap-5 xl:grid-cols-[1fr_0.65fr]">
      <Card><CardHeader><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserRound className="size-5" /></span><div><CardTitle>{t("Account profile", "ملف الحساب")}</CardTitle><CardDescription>{t("Private account details", "تفاصيل الحساب الخاصة")}</CardDescription></div></div></CardHeader><CardContent>
        {isLoading ? <p className="py-6 text-sm text-muted-foreground">{t("Loading settings…", "جارٍ تحميل الإعدادات…")}</p> : <form onSubmit={saveSettings} className="flex flex-col gap-6"><FieldGroup><div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="profile-name">{t("Display name", "الاسم المعروض")}</FieldLabel><Input id="profile-name" required maxLength={80} value={displayName} onChange={(event) => setDisplayName(event.target.value)} /></Field><Field><FieldLabel htmlFor="profile-code">{t("Anonymous student ID", "معرّف الطالب المجهول")}</FieldLabel><Input id="profile-code" readOnly value={profile?.studentCode ?? ""} /></Field></div><Field><FieldLabel htmlFor="profile-email">{t("Email", "البريد الإلكتروني")}</FieldLabel><Input id="profile-email" type="email" readOnly value={userEmail} /><FieldDescription>{t("Used to sign in. Email changes require verification.", "يُستخدم لتسجيل الدخول. يتطلب تغيير البريد التحقق منه.")}</FieldDescription></Field><Field><FieldLabel htmlFor="profile-subjects">{t("Favorite subjects", "المواد المفضلة")}</FieldLabel><Input id="profile-subjects" maxLength={500} value={subjects} onChange={(event) => setSubjects(event.target.value)} placeholder={t("Physics, Chemistry, Arabic", "الفيزياء، الكيمياء، العربية")} /><FieldDescription>{t("Separate subjects with commas.", "افصل بين المواد بفواصل.")}</FieldDescription></Field><Field><FieldLabel htmlFor="profile-goal">{t("Daily study goal (minutes)", "هدف الدراسة اليومي بالدقائق")}</FieldLabel><Input id="profile-goal" type="number" min={5} max={240} step={5} required value={goal} onChange={(event) => setGoal(Number(event.target.value))} /></Field></FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel>{t("Language", "اللغة")}</FieldLabel><Select value={localeSetting} onValueChange={(value) => value && setLocaleSetting(value as Profile["locale"])}><SelectTrigger aria-label={t("Language", "اللغة")}><Languages className="size-4" /><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="en">English</SelectItem><SelectItem value="ar">العربية</SelectItem></SelectGroup></SelectContent></Select></Field><Field><FieldLabel>{t("Theme", "المظهر")}</FieldLabel><Select value={theme} onValueChange={(value) => value && setTheme(value as Profile["theme"])}><SelectTrigger aria-label={t("Theme", "المظهر")}><SelectValue /></SelectTrigger><SelectContent><SelectGroup><SelectItem value="light">{t("Light", "فاتح")}</SelectItem><SelectItem value="dark">{t("Dark", "داكن")}</SelectItem><SelectItem value="system">{t("System", "النظام")}</SelectItem></SelectGroup></SelectContent></Select></Field></div>
          <fieldset className="flex flex-col gap-4 rounded-xl border p-4"><legend className="px-1 text-sm font-medium">{t("Notification preferences", "تفضيلات الإشعارات")}</legend>{([
            ["studyReminders", t("Study reminders", "تذكيرات الدراسة"), t("In-app reminders for study tasks.", "تذكيرات داخل التطبيق لمهام الدراسة.")],
            ["examReminders", t("Exam reminders", "تذكيرات الاختبارات"), t("In-app reminders for upcoming exam dates.", "تذكيرات داخل التطبيق لمواعيد الاختبارات.")],
            ["communityUpdates", t("Community updates", "تحديثات المجتمع"), t("Updates about your community activity.", "تحديثات حول نشاطك في المجتمع.")],
          ] as const).map(([key, label, description]) => <Field key={key} orientation="horizontal"><FieldContent><FieldLabel htmlFor={`pref-${key}`}>{label}</FieldLabel><FieldDescription>{description}</FieldDescription></FieldContent><Switch id={`pref-${key}`} checked={notifications[key]} onCheckedChange={(checked) => setNotifications((previous) => ({ ...previous, [key]: checked }))} /></Field>)}</fieldset>
          <Button type="submit" disabled={saving}>{saving ? t("Saving…", "جارٍ الحفظ…") : t("Save settings", "حفظ الإعدادات")}</Button>
        </form>}
      </CardContent></Card>

      <div className="flex flex-col gap-5"><Card><CardHeader><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><ShieldCheck className="size-5" /></span><div><CardTitle>{t("Privacy & data", "الخصوصية والبيانات")}</CardTitle><CardDescription>{t("Your records stay private by default.", "بياناتك خاصة افتراضيًا.")}</CardDescription></div></div></CardHeader><CardContent className="flex flex-col gap-3"><p className="text-sm leading-relaxed text-muted-foreground">{t("Teachers only see anonymized class-level summaries after you join a class. Your notes and AI conversations remain private.", "لا يرى المعلمون سوى ملخصات مجهولة للصف بعد انضمامك. تبقى ملاحظاتك ومحادثاتك خاصة.")}</p><Button variant="outline" onClick={exportData}><Download className="size-4" data-icon="inline-start" />{t("Export my data", "تصدير بياناتي")}</Button></CardContent></Card>
        <Card className="border-destructive/25"><CardHeader><CardTitle className="text-destructive">{t("Delete account", "حذف الحساب")}</CardTitle><CardDescription>{t("Permanently remove your account and Tareeqi study data.", "احذف حسابك وبيانات الدراسة نهائيًا.")}</CardDescription></CardHeader><CardContent><Button variant="destructive" onClick={() => setDeletionOpen(true)}><Trash2 className="size-4" data-icon="inline-start" />{t("Delete my account", "احذف حسابي")}</Button></CardContent></Card></div>
    </div>
    <Dialog open={deletionOpen} onOpenChange={(open) => { if (!open) { setDeletionOpen(false); setDeletePassword(""); setDeleteConfirm("") } }}><DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{t("Permanently delete your account?", "هل تريد حذف حسابك نهائيًا؟")}</DialogTitle><DialogDescription>{t("Your cards, notes, reviews, sessions, and other private records will be removed. This cannot be undone.", "ستُحذف بطاقاتك وملاحظاتك ومراجعاتك وجلساتك وسجلاتك الخاصة. لا يمكن التراجع عن ذلك.")}</DialogDescription></DialogHeader><div className="flex flex-col gap-4"><Field><FieldLabel htmlFor="delete-password">{t("Current password", "كلمة المرور الحالية")}</FieldLabel><Input id="delete-password" type="password" autoComplete="current-password" required value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} /></Field><Field><FieldLabel htmlFor="delete-confirm">{t("Type DELETE to confirm", "اكتب DELETE للتأكيد")}</FieldLabel><Input id="delete-confirm" autoComplete="off" value={deleteConfirm} onChange={(event) => setDeleteConfirm(event.target.value)} /></Field></div><DialogFooter><Button variant="outline" onClick={() => setDeletionOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button variant="destructive" onClick={deleteAccount} disabled={deleting || deleteConfirm !== "DELETE" || !deletePassword}>{deleting ? <><LoaderCircle className="size-4 animate-spin" data-icon="inline-start" />{t("Deleting…", "جارٍ الحذف…")}</> : <><Trash2 className="size-4" data-icon="inline-start" />{t("Delete permanently", "احذف نهائيًا")}</>}</Button></DialogFooter></DialogContent></Dialog>
  </div>
}
