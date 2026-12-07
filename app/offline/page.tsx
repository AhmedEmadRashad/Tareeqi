import Link from "next/link"
import { WifiOff, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <section className="w-full max-w-md text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><WifiOff className="size-6" aria-hidden="true" /></div>
        <p className="mt-6 text-sm font-medium text-primary">Tareeqi offline</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">No connection right now.</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">Previously opened flashcards can remain available during a study session. Reconnect to sync reviews and open your account.</p>
        <Button render={<Link href="/dashboard" />} className="mt-7"><RefreshCw className="size-4" data-icon="inline-start" />Try again</Button>
      </section>
    </main>
  )
}
