"use client"

import { useEffect, useMemo, useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import useSWR from "swr"
import {
  Activity, Award, Bell, BookOpen, BusFront, CalendarDays, ChartColumn,
  CheckSquare, ChevronRight, CircleHelp, ClipboardCheck, FileText, GraduationCap,
  Languages, LayoutDashboard, LogOut, Menu, Moon, MoreHorizontal, NotebookPen,
  Settings, Sparkles, Sun, Users,
} from "lucide-react"
import { toast } from "sonner"
import { authClient } from "@/lib/auth-client"
import { clearOfflineUserCache } from "@/lib/offline-cache"
import { WorkspaceProvider } from "@/components/workspace/context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"

type AppUser = { id: string; name: string; email: string; role: string }
type Profile = { studentCode: string; displayName: string; locale: "en" | "ar"; theme: "light" | "dark" | "system" }
type NavEntry = { href: string; label: string; icon: typeof BookOpen }

const navigation: NavEntry[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/learning", label: "My learning", icon: BookOpen },
  { href: "/tutor", label: "AI tutor", icon: Sparkles },
  { href: "/flashcards", label: "Flashcards", icon: NotebookPen },
  { href: "/exams", label: "Exams & quizzes", icon: ClipboardCheck },
  { href: "/planner", label: "Study planner", icon: CalendarDays },
  { href: "/notes", label: "Smart notes", icon: FileText },
  { href: "/commute", label: "Commute mode", icon: BusFront },
  { href: "/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/community", label: "Community", icon: Users },
]
const bottomNavigation = ["/dashboard", "/flashcards", "/tutor", "/commute"]
const labels: Record<string, string> = {
  Dashboard: "لوحة التعلم", "My learning": "تعلمي", "AI tutor": "المعلم الذكي",
  Flashcards: "البطاقات", "Exams & quizzes": "الاختبارات", "Study planner": "خطة الدراسة",
  "Smart notes": "الملاحظات", "Commute mode": "وضع الرحلة", Analytics: "التحليلات",
  Achievements: "الإنجازات", Community: "المجتمع", Notifications: "الإشعارات",
  Settings: "الإعدادات", Teacher: "للمعلمين", More: "المزيد", "Sign out": "تسجيل الخروج",
  "Keep your streak going": "حافظ على استمراريتك", "Open navigation": "فتح القائمة",
}

async function fetcher(url: string) {
  const response = await fetch(url, { credentials: "same-origin" })
  if (!response.ok) throw new Error("Could not load account settings")
  return response.json()
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Tareeqi dashboard">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><BookOpen className="size-5" aria-hidden="true" /></span>
      {!compact && <span className="min-w-0"><span className="block truncate text-sm font-semibold tracking-tight">Tareeqi</span><span className="block text-[10px] uppercase tracking-[0.17em] text-muted-foreground">Learn. Ride. Grow.</span></span>}
    </Link>
  )
}

export function WorkspaceShell({ user, children }: { user: AppUser; children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: profile } = useSWR<Profile>("/api/profile", fetcher, { revalidateOnFocus: false })
  const [theme, setTheme] = useState<Profile["theme"]>("light")
  const [locale, setLocale] = useState<Profile["locale"]>("en")
  const [moreOpen, setMoreOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const isArabic = locale === "ar"
  const current = pathname.split("/").filter(Boolean)[0] ?? "dashboard"
  const currentTitle = useMemo(() => navigation.find((item) => item.href === `/${current}`)?.label ?? (current === "teacher" ? "Teacher" : current === "settings" ? "Settings" : current === "notifications" ? "Notifications" : "Dashboard"), [current])
  const displayName = profile?.displayName || user.name || "Learner"
  const teacherEnabled = user.role === "teacher" || user.role === "admin"

  useEffect(() => {
    if (profile?.theme) setTheme(profile.theme)
    if (profile?.locale) setLocale(profile.locale)
  }, [profile?.theme, profile?.locale])

  useEffect(() => {
    const root = document.documentElement
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)")
    const applyTheme = () => root.classList.toggle("dark", theme === "dark" || (theme === "system" && systemDark.matches))
    applyTheme()
    if (theme === "system") {
      systemDark.addEventListener("change", applyTheme)
      return () => systemDark.removeEventListener("change", applyTheme)
    }
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr"
  }, [locale])

  async function savePreference(changes: Partial<Pick<Profile, "theme" | "locale">>) {
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(changes),
      })
      if (!response.ok) throw new Error("Preference update failed")
    } catch {
      toast.error(isArabic ? "تعذر حفظ التفضيل. حاول مرة أخرى." : "Couldn’t save that preference. Try again.")
    }
  }

  async function toggleLanguage() {
    const next = locale === "en" ? "ar" : "en"
    setLocale(next)
    await savePreference({ locale: next })
  }

  async function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark"
    setTheme(next)
    await savePreference({ theme: next })
  }

  async function signOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await authClient.signOut()
      await clearOfflineUserCache(user.id).catch(() => undefined)
      router.replace("/sign-in")
      router.refresh()
    } catch {
      toast.error(isArabic ? "تعذر تسجيل الخروج." : "Couldn’t sign out. Try again.")
      setSigningOut(false)
    }
  }

  const mainNav = teacherEnabled ? [...navigation, { href: "/teacher", label: "Teacher", icon: GraduationCap }] : navigation
  const mobileNav = mainNav.filter((item) => bottomNavigation.includes(item.href))
  const moreNav = mainNav.filter((item) => !bottomNavigation.includes(item.href)).concat([
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/settings", label: "Settings", icon: Settings },
  ])

  return (
    <div className={`min-h-screen bg-background text-foreground ${isArabic ? "font-arabic" : ""}`} dir={isArabic ? "rtl" : "ltr"}>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow-lg">{isArabic ? "انتقل إلى المحتوى" : "Skip to content"}</a>
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside className="sticky top-0 hidden h-screen w-[270px] shrink-0 flex-col border-e bg-sidebar px-5 py-6 lg:flex">
          <Brand />
          <p className="mb-3 mt-9 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{isArabic ? "مساحة التعلم" : "Learning space"}</p>
          <nav aria-label={isArabic ? "التنقل الرئيسي" : "Main navigation"} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
            {mainNav.slice(0, 4).map((item) => <NavigationLink key={item.href} item={item} current={current} locale={locale} />)}
            <Separator className="my-3" />
            {mainNav.slice(4).map((item) => <NavigationLink key={item.href} item={item} current={current} locale={locale} />)}
            {moreNav.filter((item) => item.href === "/notifications" || item.href === "/settings").map((item) => <NavigationLink key={item.href} item={item} current={current} locale={locale} />)}
          </nav>
          <div className="mt-4 rounded-2xl bg-primary/8 p-4">
            <p className="text-sm font-semibold">{isArabic ? "حافظ على استمراريتك" : "Keep your streak going"}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{isArabic ? "جلسة قصيرة اليوم تساعدك على الاستمرار." : "A short session today helps you keep moving."}</p>
            <div className="mt-3 flex items-center gap-2 text-primary"><Activity className="size-4" /><span className="font-mono text-xs font-semibold">{profile?.studentCode ?? "SH—"}</span></div>
          </div>
          <div className="mt-4 flex items-center gap-3 border-t pt-4">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground" aria-hidden="true">{displayName.slice(0, 1).toUpperCase()}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{displayName}</p><p className="truncate text-xs text-muted-foreground">{profile?.studentCode ?? (isArabic ? "جاري التحميل" : "Loading profile")}</p></div>
            <Button variant="ghost" size="icon" aria-label={isArabic ? "تسجيل الخروج" : "Sign out"} onClick={signOut} disabled={signingOut}><LogOut className="size-4" /></Button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
          <header className="sticky top-0 z-30 flex min-h-[68px] items-center justify-between border-b bg-background/95 px-4 backdrop-blur-md sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <div className="lg:hidden"><Brand compact /></div>
              <span className="hidden h-7 w-px bg-border lg:block" />
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{labels[currentTitle] && isArabic ? labels[currentTitle] : currentTitle}</p><p className="hidden truncate text-xs text-muted-foreground sm:block">{displayName}{profile?.studentCode ? ` · ${profile.studentCode}` : ""}</p></div>
            </div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <Button variant="ghost" size="icon" aria-label={isArabic ? "التبديل إلى الإنجليزية" : "Switch to Arabic"} title={isArabic ? "English" : "العربية"} onClick={toggleLanguage}><Languages className="size-4" /></Button>
              <Button variant="ghost" size="icon" aria-label={isArabic ? "تبديل المظهر" : "Toggle color theme"} onClick={toggleTheme}>{theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}</Button>
              <Link href="/notifications" aria-label={isArabic ? "الإشعارات" : "Notifications"} className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><Bell className="size-4" /></Link>
              <Button variant="outline" size="sm" className="hidden rounded-full sm:inline-flex"><span className="size-2 rounded-full bg-primary" aria-hidden="true" />{profile?.studentCode ?? (isArabic ? "الحساب" : "My account")}</Button>
            </div>
          </header>
          <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-9"><WorkspaceProvider value={{ userId: user.id, role: user.role, locale, userName: user.name, userEmail: user.email }}>{children}</WorkspaceProvider></main>
        </div>
      </div>

      <nav aria-label={isArabic ? "تنقل الهاتف" : "Mobile navigation"} className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t bg-background/95 px-2 pb-[env(safe-area-inset-bottom)] pt-2 backdrop-blur-md lg:hidden">
        {mobileNav.map((item) => <MobileLink key={item.href} item={item} current={current} locale={locale} />)}
        <Button variant="ghost" className={`flex h-auto min-w-14 flex-col gap-1 rounded-xl px-2 py-2 text-[10px] ${moreOpen ? "text-primary" : "text-muted-foreground"}`} onClick={() => setMoreOpen(true)} aria-label={isArabic ? "المزيد من الصفحات" : "More pages"} aria-expanded={moreOpen}><MoreHorizontal className="size-5" /><span>{isArabic ? labels.More : "More"}</span></Button>
      </nav>

      <Dialog open={moreOpen} onOpenChange={setMoreOpen}>
        <DialogContent className="max-h-[82dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>{isArabic ? "المزيد من مساحة التعلم" : "More in your learning space"}</DialogTitle><DialogDescription>{isArabic ? "انتقل إلى أدواتك وإعدادات حسابك." : "Go to your tools and account settings."}</DialogDescription></DialogHeader>
          <div className="grid grid-cols-2 gap-2">
            {moreNav.map((item) => <Link key={item.href} href={item.href} onClick={() => setMoreOpen(false)} className={`flex min-h-14 items-center gap-3 rounded-xl border px-3 text-sm transition-colors hover:bg-muted ${current === item.href.slice(1) ? "border-primary/30 bg-primary/5 text-primary" : "border-border"}`}><item.icon className="size-4 shrink-0" /><span className="min-w-0 flex-1">{isArabic ? labels[item.label] ?? item.label : item.label}</span><ChevronRight className="size-4 text-muted-foreground" /></Link>)}
          </div>
          {!teacherEnabled && <Link href="/teacher" onClick={() => setMoreOpen(false)} className="mt-2 flex min-h-12 items-center gap-3 rounded-xl border border-dashed px-3 text-sm text-muted-foreground hover:bg-muted"><GraduationCap className="size-4" />{isArabic ? "طلب صلاحية المعلم" : "Request teacher access"}<ChevronRight className="ms-auto size-4" /></Link>}
          <Button variant="outline" className="mt-2 w-full" onClick={signOut} disabled={signingOut}><LogOut className="size-4" data-icon="inline-start" />{isArabic ? labels["Sign out"] : "Sign out"}</Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function NavigationLink({ item, current, locale }: { item: NavEntry; current: string; locale: "en" | "ar" }) {
  const active = current === item.href.slice(1)
  const label = locale === "ar" ? labels[item.label] ?? item.label : item.label
  return <Link href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><item.icon className="size-4 shrink-0" aria-hidden="true" /><span className="truncate">{label}</span></Link>
}

function MobileLink({ item, current, locale }: { item: NavEntry; current: string; locale: "en" | "ar" }) {
  const active = current === item.href.slice(1)
  const label = locale === "ar" ? labels[item.label] ?? item.label : item.label
  return <Link href={item.href} aria-current={active ? "page" : undefined} className={`flex min-w-14 flex-col items-center gap-1 rounded-xl px-2 py-2 text-[10px] font-medium transition-colors ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}><item.icon className="size-5" aria-hidden="true" /><span className="max-w-16 truncate">{label}</span></Link>
}
