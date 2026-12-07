"use client"

import { useMemo, useState, type FormEvent } from "react"
import useSWR, { useSWRConfig } from "swr"
import { toast } from "sonner"
import { Bookmark, Download, FileText, Pencil, Plus, Search, Sparkles, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher, formatDate } from "@/components/workspace/data"
import type { StudyNote } from "@/components/workspace/types"

type NoteDraft = Pick<StudyNote, "title" | "content" | "subject" | "folder" | "isFavorite">

export function NotesView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: notes, error, isLoading, mutate } = useSWR<StudyNote[]>("/api/notes", fetcher)
  const { mutate: mutateCache } = useSWRConfig()
  const [search, setSearch] = useState("")
  const [activeId, setActiveId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [summary, setSummary] = useState("")
  const [draft, setDraft] = useState<NoteDraft>({ title: "", content: "", subject: "", folder: "General", isFavorite: false })
  const t = (en: string, ar: string) => isArabic ? ar : en
  const filtered = useMemo(() => (notes ?? []).filter((note) => `${note.title} ${note.content} ${note.subject} ${note.folder}`.toLowerCase().includes(search.toLowerCase())), [notes, search])
  const active = filtered.find((note) => note.id === activeId) ?? filtered[0]

  function openCreate() {
    setEditingId(null)
    setDraft({ title: "", content: "", subject: "", folder: "General", isFavorite: false })
    setOpen(true)
  }

  function openEdit(note: StudyNote) {
    setEditingId(note.id)
    setDraft({ title: note.title, content: note.content, subject: note.subject, folder: note.folder, isFavorite: note.isFavorite })
    setOpen(true)
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      if (editingId) await jsonBody(`/api/notes/${editingId}`, "PATCH", draft)
      else await jsonBody("/api/notes", "POST", draft)
      await mutate()
      setOpen(false)
      setSummary("")
      toast.success(t("Note saved.", "تم حفظ الملاحظة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t save the note.", "تعذر حفظ الملاحظة."))
    } finally {
      setBusy(false)
    }
  }

  async function toggleFavorite(note: StudyNote) {
    try {
      await jsonBody(`/api/notes/${note.id}`, "PATCH", { isFavorite: !note.isFavorite })
      await mutate()
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t update that note.", "تعذر تحديث الملاحظة."))
    }
  }

  async function deleteNote() {
    if (!deleteId) return
    try {
      await apiRequest(`/api/notes/${deleteId}`, { method: "DELETE" })
      if (activeId === deleteId) setActiveId(null)
      await mutate()
      setDeleteId(null)
      toast.success(t("Note deleted.", "تم حذف الملاحظة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t delete that note.", "تعذر حذف الملاحظة."))
    }
  }

  async function generate(kind: "summary" | "flashcards") {
    if (!active) return
    setBusy(true)
    setSummary("")
    try {
      const result = await jsonBody<{ summary?: string; cards?: unknown[] }>("/api/ai/generate", "POST", { task: kind, subject: active.subject || t("General", "عام"), text: active.content, count: 5 })
      if (kind === "summary" && result.summary) setSummary(result.summary)
      if (kind === "flashcards") {
        await mutateCache("/api/cards")
        toast.success(t(`${result.cards?.length ?? 0} flashcards created.`, `تم إنشاء ${result.cards?.length ?? 0} بطاقة.`))
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("AI couldn’t process this note.", "تعذر على الذكاء الاصطناعي معالجة الملاحظة."))
    } finally {
      setBusy(false)
    }
  }

  async function saveSummary() {
    if (!active || !summary) return
    try {
      await jsonBody("/api/notes", "POST", { title: `${active.title} — ${t("Summary", "ملخص")}`, content: summary, subject: active.subject, folder: active.folder, isFavorite: false })
      await mutate()
      setSummary("")
      toast.success(t("Summary saved as a new note.", "تم حفظ الملخص كملاحظة جديدة."))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t save the summary.", "تعذر حفظ الملخص."))
    }
  }

  function exportNotes() {
    if (!notes?.length) return
    const markdown = notes.map((note) => `# ${note.title}\n\n${note.subject ? `**${note.subject}** · ${note.folder}\n\n` : ""}${note.content}`).join("\n\n---\n\n")
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "tareeqi-notes.md"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Your study library", "مكتبتك الدراسية")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("Smart notes", "الملاحظات الذكية")}</h1><p className="mt-2 text-muted-foreground">{t("Capture ideas, organize by subject, and turn notes into revision material.", "سجل أفكارك ونظمها حسب المادة وحولها إلى مواد للمراجعة.")}</p></div><div className="flex gap-2"><Button variant="outline" onClick={exportNotes} disabled={!notes?.length}><Download className="size-4" data-icon="inline-start" />{t("Export notes", "تصدير الملاحظات")}</Button><Button onClick={openCreate}><Plus className="size-4" data-icon="inline-start" />{t("New note", "ملاحظة جديدة")}</Button></div></div>
      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="min-w-0"><CardHeader><CardTitle>{t("Your notes", "ملاحظاتك")}</CardTitle><CardDescription>{notes?.length ?? 0} {t("saved notes", "ملاحظات محفوظة")}</CardDescription><div className="relative mt-2"><Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label={t("Search notes", "ابحث في الملاحظات")} className="ps-9" placeholder={t("Search by title, subject, or text", "ابحث بالعنوان أو المادة أو النص")} value={search} onChange={(event) => setSearch(event.target.value)} /></div></CardHeader><CardContent>
          {isLoading ? <div className="flex flex-col gap-3">{[1,2,3].map((key) => <Skeleton key={key} className="h-16 w-full" />)}</div> : error ? <p role="alert" className="text-sm text-destructive">{t("Notes couldn’t load.", "تعذر تحميل الملاحظات.")}</p> : filtered.length ? <div className="flex flex-col gap-2">{filtered.map((note) => <button key={note.id} type="button" onClick={() => { setActiveId(note.id); setSummary("") }} className={`w-full rounded-xl border p-3 text-start transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active?.id === note.id ? "border-primary/35 bg-primary/5" : "border-border"}`}><span className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate text-sm font-medium">{note.title}</span>{note.isFavorite && <Bookmark className="size-3.5 fill-primary text-primary" aria-label={t("Favorite", "مفضلة")} />}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{note.subject || t("No subject", "دون مادة")} · {note.folder} · {formatDate(note.updatedAt, locale)}</span><span className="mt-2 block line-clamp-2 text-xs leading-relaxed text-muted-foreground">{note.content || t("Empty note", "ملاحظة فارغة")}</span></button>)}</div> : <div className="rounded-xl border border-dashed px-4 py-8 text-center"><FileText className="mx-auto size-5 text-muted-foreground" /><p className="mt-3 text-sm font-medium">{search ? t("No matching notes.", "لا توجد ملاحظات مطابقة.") : t("No notes yet.", "لا توجد ملاحظات بعد.")}</p><Button variant="outline" size="sm" className="mt-3" onClick={openCreate}><Plus className="size-4" data-icon="inline-start" />{t("Create a note", "أنشئ ملاحظة")}</Button></div>}
        </CardContent></Card>

        <Card className="min-w-0"><CardHeader className="flex-row items-start justify-between gap-3"><div><CardTitle>{active?.title ?? t("Note preview", "معاينة الملاحظة")}</CardTitle><CardDescription>{active ? `${active.subject || t("General", "عام")} · ${active.folder}` : t("Select a note from your library.", "اختر ملاحظة من مكتبتك.")}</CardDescription></div>{active && <div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={t("Toggle favorite", "تبديل المفضلة")} onClick={() => toggleFavorite(active)}><Bookmark className={`size-4 ${active.isFavorite ? "fill-primary text-primary" : ""}`} /></Button><Button variant="ghost" size="icon" aria-label={t("Edit note", "تعديل الملاحظة")} onClick={() => openEdit(active)}><Pencil className="size-4" /></Button><Button variant="ghost" size="icon" aria-label={t("Delete note", "حذف الملاحظة")} onClick={() => setDeleteId(active.id)}><Trash2 className="size-4" /></Button></div>}</CardHeader><CardContent>
          {active ? <><div className="min-h-64 whitespace-pre-wrap rounded-xl bg-muted/40 p-4 text-sm leading-relaxed">{active.content || t("This note is empty. Edit it to add your study material.", "هذه الملاحظة فارغة. عدّلها لإضافة موادك الدراسية.")}</div><div className="mt-4 flex flex-wrap gap-2"><Button variant="outline" onClick={() => generate("summary")} disabled={busy || active.content.length < 40}><Sparkles className="size-4" data-icon="inline-start" />{t("Summarize with AI", "لخص بالذكاء الاصطناعي")}</Button><Button onClick={() => generate("flashcards")} disabled={busy || active.content.length < 40}><Sparkles className="size-4" data-icon="inline-start" />{t("Make flashcards", "أنشئ بطاقات")}</Button></div>{active.content.length < 40 && <p className="mt-2 text-xs text-muted-foreground">{t("Add at least 40 characters before using AI tools.", "أضف ٤٠ حرفًا على الأقل قبل استخدام أدوات الذكاء الاصطناعي.")}</p>}{summary && <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4"><p className="text-sm font-semibold">{t("AI summary", "ملخص الذكاء الاصطناعي")}</p><p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{summary}</p><Button variant="outline" size="sm" className="mt-3" onClick={saveSummary}>{t("Save as a new note", "احفظ كملاحظة جديدة")}</Button></div>}</> : <div className="flex min-h-64 flex-col items-center justify-center text-center text-sm text-muted-foreground"><FileText className="size-6" /><p className="mt-3">{t("Your selected note will appear here.", "ستظهر الملاحظة التي تختارها هنا.")}</p></div>}
        </CardContent></Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{editingId ? t("Edit note", "تعديل الملاحظة") : t("Create a note", "إنشاء ملاحظة")}</DialogTitle><DialogDescription>{t("Notes are private to your account and saved when you choose Save.", "ملاحظاتك خاصة بحسابك وتُحفظ عند الضغط على حفظ.")}</DialogDescription></DialogHeader><form onSubmit={saveNote} className="flex flex-col gap-5"><FieldGroup>
        <Field><FieldLabel htmlFor="note-title">{t("Title", "العنوان")}</FieldLabel><Input id="note-title" maxLength={160} required value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></Field>
        <div className="grid gap-4 sm:grid-cols-2"><Field><FieldLabel htmlFor="note-subject">{t("Subject", "المادة")}</FieldLabel><Input id="note-subject" maxLength={60} value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} /></Field><Field><FieldLabel htmlFor="note-folder">{t("Folder", "المجلد")}</FieldLabel><Input id="note-folder" maxLength={80} value={draft.folder} onChange={(event) => setDraft({ ...draft, folder: event.target.value })} /></Field></div>
        <Field><FieldLabel htmlFor="note-content">{t("Your notes", "ملاحظاتك")}</FieldLabel><Textarea id="note-content" maxLength={30000} rows={12} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} placeholder={t("Write or paste your study notes…", "اكتب ملاحظاتك أو الصقها هنا…")} /></Field>
      </FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={busy}>{busy ? t("Saving…", "جارٍ الحفظ…") : t("Save note", "حفظ الملاحظة")}</Button></DialogFooter></form></DialogContent></Dialog>
      <Dialog open={Boolean(deleteId)} onOpenChange={(value) => { if (!value) setDeleteId(null) }}><DialogContent className="sm:max-w-sm"><DialogHeader><DialogTitle>{t("Delete this note?", "هل تريد حذف الملاحظة؟")}</DialogTitle><DialogDescription>{t("This action cannot be undone.", "لا يمكن التراجع عن هذا الإجراء.")}</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setDeleteId(null)}>{t("Cancel", "إلغاء")}</Button><Button variant="destructive" onClick={deleteNote}><Trash2 className="size-4" data-icon="inline-start" />{t("Delete", "حذف")}</Button></DialogFooter></DialogContent></Dialog>
    </div>
  )
}
