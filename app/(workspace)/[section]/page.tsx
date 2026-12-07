import { notFound } from "next/navigation"
import { WorkspacePage } from "@/components/workspace-page"

const sections = new Set([
  "dashboard", "learning", "tutor", "flashcards", "exams", "planner", "notes",
  "commute", "analytics", "achievements", "community", "notifications", "settings", "teacher",
])

export default async function SectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>
  searchParams: Promise<{ mode?: string; limit?: string }>
}) {
  const [{ section }, query] = await Promise.all([params, searchParams])
  if (!sections.has(section)) notFound()
  const requestedLimit = Number(query.limit)
  const commuteLimit = query.mode === "commute" && Number.isInteger(requestedLimit)
    ? Math.max(1, Math.min(12, requestedLimit))
    : undefined
  return <WorkspacePage section={section} commuteLimit={commuteLimit} />
}
