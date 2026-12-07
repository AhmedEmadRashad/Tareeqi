"use client"

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import useSWR, { useSWRConfig } from "swr"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type UIMessage } from "ai"
import { toast } from "sonner"
import { ArrowUp, BookOpen, FileText, LoaderCircle, MessageCircle, Plus, Sparkles, StopCircle, Upload, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from "@/components/ui/input-group"
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker"
import { Message, MessageAvatar, MessageContent, MessageGroup, MessageHeader } from "@/components/ui/message"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@/components/ui/message-scroller"
import { apiRequest, jsonBody } from "@/lib/client-api"
import { fetcher } from "@/components/workspace/data"

export type TutorConversationSummary = { id: string; title: string; lastActivityAt: string }
type TutorHistory = { conversationId: string; title: string; messages: UIMessage[] }
type MaterialResult = { summary: string; cards: Array<{ id: string; topic: string; question: string; answer: string }> }

export function TutorView({ locale = "en" }: { locale?: "en" | "ar" }) {
  const isArabic = locale === "ar"
  const { data: conversations, mutate: mutateConversations } = useSWR<TutorConversationSummary[]>("/api/ai/chat", fetcher)
  const [conversationId, setConversationId] = useState("")
  const [pdfOpen, setPdfOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [subject, setSubject] = useState("")
  const [material, setMaterial] = useState<MaterialResult | null>(null)
  const [processing, setProcessing] = useState(false)
  const { mutate } = useSWRConfig()
  const t = (en: string, ar: string) => isArabic ? ar : en

  useEffect(() => {
    if (conversationId || !conversations) return
    setConversationId(conversations[0]?.id ?? crypto.randomUUID())
  }, [conversationId, conversations])

  const activeConversation = useMemo(() => conversations?.find((item) => item.id === conversationId), [conversations, conversationId])
  const { data: history } = useSWR<TutorHistory>(conversationId ? `/api/ai/chat?conversationId=${conversationId}` : null, fetcher)

  function newConversation() {
    setConversationId(crypto.randomUUID())
    setMaterial(null)
  }

  async function analyzePdf(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) return
    setProcessing(true)
    const body = new FormData()
    body.set("file", file)
    body.set("subject", subject)
    try {
      const result = await apiRequest<MaterialResult>("/api/ai/material", { method: "POST", body })
      setMaterial(result)
      setPdfOpen(false)
      setFile(null)
      await mutate("/api/cards")
      toast.success(t(`${result.cards.length} flashcards saved from the PDF.`, `تم حفظ ${result.cards.length} بطاقة من ملف PDF.`))
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : t("Couldn’t analyze that PDF.", "تعذر تحليل ملف PDF."))
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="text-sm font-medium text-primary">{t("Your personal study assistant", "مساعدك الدراسي الشخصي")}</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("AI tutor", "المعلم الذكي")}</h1><p className="mt-2 text-muted-foreground">{t("Ask a question, unpack a concept, or make revision material from a lesson.", "اسأل عن مفهوم أو حوّل الدرس إلى مواد للمراجعة.")}</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => setPdfOpen(true)}><Upload className="size-4" data-icon="inline-start" />{t("Analyze PDF", "حلل ملف PDF")}</Button><Button onClick={newConversation}><Plus className="size-4" data-icon="inline-start" />{t("New session", "جلسة جديدة")}</Button></div></div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
        <TutorChat key={conversationId} conversationId={conversationId} initialMessages={history?.messages ?? []} historyReady={Boolean(history)} locale={locale} onFinished={() => { void mutateConversations() }} />
        <aside className="flex flex-col gap-4">
          <Card><CardHeader><CardTitle className="text-base">{t("Study material", "مواد الدراسة")}</CardTitle><CardDescription>{t("Analyze a PDF into a short summary and flashcards.", "حلل ملف PDF لإنشاء ملخص وبطاقات.")}</CardDescription></CardHeader><CardContent><Button variant="outline" className="w-full" onClick={() => setPdfOpen(true)}><FileText className="size-4" data-icon="inline-start" />{t("Upload a PDF", "ارفع ملف PDF")}</Button>{material && <div className="mt-4 rounded-xl bg-muted/50 p-3"><p className="text-xs font-semibold">{t("Latest summary", "آخر ملخص")}</p><p className="mt-2 line-clamp-5 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{material.summary}</p><Button variant="link" size="sm" className="mt-2 h-auto px-0" onClick={() => toast.message(t(`${material.cards.length} cards are in your flashcard library.`, `لديك ${material.cards.length} بطاقة في مكتبتك.`))}>{t("View generated cards", "عرض البطاقات المُنشأة")}</Button></div>}</CardContent></Card>
          <Card><CardHeader><div className="flex items-center justify-between gap-2"><div><CardTitle className="text-base">{t("Recent sessions", "الجلسات الأخيرة")}</CardTitle><CardDescription>{t("Private to your account", "خاصة بحسابك")}</CardDescription></div><MessageCircle className="size-4 text-primary" /></div></CardHeader><CardContent>{conversations?.length ? <div className="flex flex-col gap-1">{conversations.map((item) => <button key={item.id} type="button" aria-current={item.id === conversationId ? "true" : undefined} onClick={() => setConversationId(item.id)} className={`rounded-lg px-3 py-2 text-start text-sm transition-colors hover:bg-muted ${item.id === conversationId ? "bg-primary/8 text-primary" : "text-muted-foreground"}`}><span className="block truncate font-medium">{item.title}</span><span className="mt-1 block text-[11px]">{new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en-GB", { dateStyle: "medium" }).format(new Date(item.lastActivityAt))}</span></button>)}</div> : <p className="text-sm text-muted-foreground">{t("Your saved tutor sessions will appear here.", "ستظهر جلساتك المحفوظة هنا.")}</p>}</CardContent></Card>
          <Card className="bg-muted/50"><CardContent className="p-4"><p className="text-sm font-semibold">{t("Try asking", "جرّب أن تسأل")}</p><div className="mt-3 flex flex-col gap-2 text-xs text-muted-foreground"><p>“{t("Explain this in simple steps.", "اشرح هذا بخطوات بسيطة.")}”</p><p>“{t("Quiz me on the key ideas.", "اختبرني في الأفكار الأساسية.")}”</p><p>“{t("Give me an example from daily life.", "أعطني مثالًا من الحياة اليومية.")}”</p></div></CardContent></Card>
        </aside>
      </div>

      <Dialog open={pdfOpen} onOpenChange={setPdfOpen}><DialogContent className="sm:max-w-lg"><DialogHeader><DialogTitle>{t("Analyze a study PDF", "تحليل ملف دراسي PDF")}</DialogTitle><DialogDescription>{t("The PDF is processed for text, then discarded. Extracted content is used only for your summary and cards.", "يُحلل الملف لاستخراج النص ثم يُحذف. يُستخدم النص لإنشاء ملخص وبطاقات فقط.")}</DialogDescription></DialogHeader><form onSubmit={analyzePdf} className="flex flex-col gap-5"><FieldGroup><Field><FieldLabel htmlFor="pdf-subject">{t("Subject", "المادة")}</FieldLabel><Input id="pdf-subject" required maxLength={60} value={subject} onChange={(event) => setSubject(event.target.value)} placeholder={t("e.g. Physics", "مثال: الفيزياء")} /></Field><Field><FieldLabel htmlFor="pdf-file">{t("PDF file", "ملف PDF")}</FieldLabel><Input id="pdf-file" type="file" required accept="application/pdf,.pdf" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">{t("Maximum file size: 8 MB. Text-based PDFs only.", "الحجم الأقصى ٨ ميغابايت. ملفات PDF النصية فقط.")}</p></Field></FieldGroup><DialogFooter><Button type="button" variant="outline" onClick={() => setPdfOpen(false)}>{t("Cancel", "إلغاء")}</Button><Button type="submit" disabled={processing || !file}>{processing ? <><LoaderCircle className="size-4 animate-spin" data-icon="inline-start" />{t("Analyzing…", "جارٍ التحليل…")}</> : <><Sparkles className="size-4" data-icon="inline-start" />{t("Analyze material", "حلل المادة")}</>}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  )
}

function TutorChat({ conversationId, initialMessages, historyReady, locale, onFinished }: { conversationId: string; initialMessages: UIMessage[]; historyReady: boolean; locale: "en" | "ar"; onFinished: () => void }) {
  const isArabic = locale === "ar"
  const [input, setInput] = useState("")
  const t = (en: string, ar: string) => isArabic ? ar : en
  const transport = useMemo(() => new DefaultChatTransport({ api: "/api/ai/chat" }), [])
  const { messages, sendMessage, setMessages, status, stop, error } = useChat({
    id: conversationId,
    messages: initialMessages,
    transport,
    onFinish: onFinished,
  })
  const hydratedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!historyReady || hydratedFor.current === conversationId) return
    setMessages(initialMessages)
    hydratedFor.current = conversationId
  }, [conversationId, historyReady, initialMessages, setMessages])
  const busy = status === "submitted" || status === "streaming" || !historyReady

  function send(text: string) {
    const value = text.trim()
    if (!value || busy) return
    sendMessage({ text: value }, { body: { conversationId } })
    setInput("")
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    send(input)
  }

  return (
    <Card className="flex min-h-[620px] flex-col overflow-hidden xl:h-[min(760px,calc(100dvh-180px))]">
      <CardHeader className="border-b bg-card py-4"><div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-4" /></span><div><CardTitle className="text-base">{t("Tareeqi study tutor", "المعلم الدراسي طريقي")}</CardTitle><CardDescription>{t("Replies are generated from your question and shared study material.", "تُنشأ الإجابات حسب سؤالك والمواد التي تشاركها.")}</CardDescription></div></div><Badge variant="secondary">{t("AI Gateway", "مساعد ذكي")}</Badge></div></CardHeader>
      <MessageScrollerProvider>
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport aria-label={t("Tutor conversation", "محادثة المعلم") }>
            <MessageScrollerContent className="gap-5 px-4 py-5 sm:px-6">
              {messages.length === 0 ? <MessageScrollerItem className="flex min-h-[350px] items-center justify-center"><div className="mx-auto max-w-md text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><BookOpen className="size-6" /></span><h2 className="mt-4 font-semibold">{t("What are you studying today?", "ماذا تدرس اليوم؟")}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t("Ask for a clear explanation, a worked example, or a quick recap.", "اطلب شرحًا واضحًا أو مثالًا محلولًا أو مراجعة سريعة.")}</p><div className="mt-5 flex flex-wrap justify-center gap-2"><Button size="sm" variant="outline" onClick={() => send(t("Explain a difficult concept in simple steps.", "اشرح مفهومًا صعبًا بخطوات بسيطة."))}>{t("Explain a concept", "اشرح مفهومًا")}</Button><Button size="sm" variant="outline" onClick={() => send(t("Quiz me on the key ideas in my last lesson.", "اختبرني في أهم أفكار درسي الأخير."))}>{t("Quiz me", "اختبرني")}</Button></div></div></MessageScrollerItem> : messages.map((message, messageIndex) => {
                const isUser = message.role === "user"
                const text = message.parts.filter((part) => part.type === "text").map((part) => part.text).join("\n")
                return <MessageScrollerItem key={message.id} scrollAnchor={messageIndex === messages.length - 1}><Message align={isUser ? "end" : "start"}><MessageAvatar className={isUser ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground"}>{isUser ? <UserRound className="size-4" /> : <BookOpen className="size-4" />}</MessageAvatar><MessageContent className="max-w-[88%]"><MessageHeader>{isUser ? t("You", "أنت") : t("Tareeqi tutor", "معلم طريقي")}</MessageHeader><Bubble align={isUser ? "end" : "start"} variant={isUser ? "default" : "tinted"}><BubbleContent className="whitespace-pre-wrap">{text}</BubbleContent></Bubble></MessageContent></Message></MessageScrollerItem>
              })}
              {busy && <MessageScrollerItem><Marker><MarkerIcon><LoaderCircle className="size-3.5 animate-spin" /></MarkerIcon><MarkerContent>{t("Tutor is thinking…", "المعلم يفكر…")}</MarkerContent></Marker></MessageScrollerItem>}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      {error && <p role="alert" className="border-t bg-destructive/5 px-4 py-2 text-sm text-destructive">{t("The tutor couldn’t respond. Please try again.", "تعذر على المعلم الرد. حاول مرة أخرى.")}</p>}
      <form onSubmit={submit} className="border-t bg-background p-3 sm:p-4">
        <InputGroup className="min-h-14 h-auto items-end rounded-xl">
          <InputGroupTextarea aria-label={t("Message the AI tutor", "أرسل رسالة إلى المعلم الذكي")} rows={1} maxLength={4000} value={input} onChange={(event) => setInput(event.target.value)} placeholder={t("Ask a study question…", "اكتب سؤالًا دراسيًا…")} className="min-h-12 max-h-36 py-3" disabled={busy} />
          <InputGroupAddon align="inline-end" className="pb-1.5"><InputGroupButton type="submit" aria-label={t("Send message", "إرسال الرسالة")} disabled={!input.trim() || busy} variant="default" size="icon-sm"><ArrowUp className="size-4" /></InputGroupButton></InputGroupAddon>
        </InputGroup>
        <div className="mt-2 flex items-center justify-between gap-3"><p className="text-[11px] leading-relaxed text-muted-foreground">{t("Check important facts against your course material.", "تحقق من المعلومات المهمة بالرجوع إلى مقررك الدراسي.")}</p>{busy && <Button type="button" variant="ghost" size="sm" onClick={() => stop()}><StopCircle className="size-3.5" data-icon="inline-start" />{t("Stop", "إيقاف")}</Button>}</div>
      </form>
    </Card>
  )
}
