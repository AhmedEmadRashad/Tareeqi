"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BookOpen, LoaderCircle } from "lucide-react"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

type AuthMode = "sign-in" | "sign-up"

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const isSignUp = mode === "sign-up"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError("")
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: name.trim(), email: email.trim(), password })
        : await authClient.signIn.email({ email: email.trim(), password })
      if (result.error) {
        setError(isSignUp ? "We couldn’t create your account. Check the details and try again." : "We couldn’t sign you in. Check your email and password and try again.")
        return
      }
      router.replace("/dashboard")
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again in a moment.")
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1fr)_minmax(440px,0.82fr)]">
      <section className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between xl:p-16">
        <Link href="/" className="flex w-fit items-center gap-3" aria-label="Tareeqi home">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-primary-foreground/15"><BookOpen className="size-5" /></span>
          <span><span className="block font-semibold tracking-tight">Tareeqi</span><span className="text-[10px] uppercase tracking-[0.2em] text-primary-foreground/70">Learn. Ride. Grow.</span></span>
        </Link>
        <div className="max-w-xl pb-8">
          <p className="mb-4 text-sm font-medium text-primary-foreground/70">A steadier way to learn</p>
          <h1 className="text-balance text-5xl font-semibold leading-tight tracking-tight xl:text-6xl">Make every minute a learning opportunity.</h1>
          <p className="mt-6 max-w-md text-pretty leading-relaxed text-primary-foreground/75">Keep your cards, plans, and progress together. Pick up a lesson at your desk or on the ride home.</p>
        </div>
        <p className="text-xs text-primary-foreground/60">Built for focused study, wherever the day takes you.</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-10 flex w-fit items-center gap-3 lg:hidden" aria-label="Tareeqi home">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><BookOpen className="size-5" /></span>
            <span><span className="block font-semibold tracking-tight">Tareeqi</span><span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Learn. Ride. Grow.</span></span>
          </Link>
          <Card className="border-0 shadow-none sm:border sm:shadow-sm">
            <CardHeader className="px-0 pb-6 sm:px-6 sm:pt-6">
              <p className="text-sm font-medium text-primary">Your learning space</p>
              <CardTitle className="text-3xl tracking-tight">{isSignUp ? "Create your account" : "Welcome back"}</CardTitle>
              <CardDescription>{isSignUp ? "Start with a few details. Your study data stays private to your account." : "Sign in to continue your study session."}</CardDescription>
            </CardHeader>
            <CardContent className="px-0 sm:px-6 sm:pb-6">
              <form onSubmit={submit} className="flex flex-col gap-5">
                <FieldGroup>
                  {isSignUp && <Field><FieldLabel htmlFor="name">Name</FieldLabel><Input id="name" autoComplete="name" maxLength={80} required value={name} onChange={(event) => setName(event.target.value)} /></Field>}
                  <Field><FieldLabel htmlFor="email">Email</FieldLabel><Input id="email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
                  <Field><FieldLabel htmlFor="password">Password</FieldLabel><Input id="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} required minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} /><FieldDescription>Use at least 8 characters.</FieldDescription></Field>
                </FieldGroup>
                {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{error}</p>}
                <Button type="submit" size="lg" className="h-11 w-full" disabled={pending}>
                  {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : null}
                  {pending ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
                </Button>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                {isSignUp ? "Already have an account? " : "New to Tareeqi? "}
                <Link className="font-medium text-primary underline-offset-4 hover:underline" href={isSignUp ? "/sign-in" : "/sign-up"}>{isSignUp ? "Sign in" : "Create an account"}</Link>
              </p>
              <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">By continuing, you agree to use Tareeqi responsibly. Your account data is not shared with teachers or other students unless you choose to share it.</p>
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  )
}
