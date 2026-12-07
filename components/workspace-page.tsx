"use client"

import { DashboardView } from "@/components/workspace/dashboard-view"
import { LearningView } from "@/components/workspace/learning-view"
import { FlashcardsView } from "@/components/workspace/flashcards-view"
import { TutorView } from "@/components/workspace/tutor-view"
import { ExamsView } from "@/components/workspace/exams-view"
import { PlannerView } from "@/components/workspace/planner-view"
import { NotesView } from "@/components/workspace/notes-view"
import { CommuteView } from "@/components/workspace/commute-view"
import { AnalyticsView } from "@/components/workspace/analytics-view"
import { AchievementsView } from "@/components/workspace/achievements-view"
import { CommunityView } from "@/components/workspace/community-view"
import { NotificationsView } from "@/components/workspace/notifications-view"
import { SettingsView } from "@/components/workspace/settings-view"
import { TeacherView } from "@/components/workspace/teacher-view"
import { useWorkspace } from "@/components/workspace/context"

export function WorkspacePage({ section, commuteLimit }: { section: string; commuteLimit?: number }) {
  const { userId, role, locale, userName, userEmail } = useWorkspace()
  switch (section) {
    case "dashboard": return <DashboardView locale={locale} userName={userName} />
    case "learning": return <LearningView locale={locale} />
    case "flashcards": return <FlashcardsView userId={userId} locale={locale} commuteLimit={commuteLimit} />
    case "tutor": return <TutorView locale={locale} />
    case "exams": return <ExamsView locale={locale} />
    case "planner": return <PlannerView locale={locale} />
    case "notes": return <NotesView locale={locale} />
    case "commute": return <CommuteView locale={locale} />
    case "analytics": return <AnalyticsView locale={locale} />
    case "achievements": return <AchievementsView locale={locale} />
    case "community": return <CommunityView locale={locale} />
    case "notifications": return <NotificationsView locale={locale} />
    case "settings": return <SettingsView userName={userName} userEmail={userEmail} locale={locale} />
    case "teacher": return <TeacherView role={role} locale={locale} />
    default: return null
  }
}
