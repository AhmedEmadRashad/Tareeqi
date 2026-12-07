import { randomBytes } from "node:crypto"
import { NextResponse } from "next/server"
import { z } from "zod"
import { getAuthorizedUser, badRequest, serverError, unauthorized } from "@/lib/api"
import { Profile } from "@/lib/models"

const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1).max(80).optional(),
  locale: z.enum(["en", "ar"]).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  dailyGoalMinutes: z.number().int().min(5).max(240).optional(),
  favoriteSubjects: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  notificationPreferences: z.object({
    studyReminders: z.boolean().optional(),
    examReminders: z.boolean().optional(),
    communityUpdates: z.boolean().optional(),
  }).strict().optional(),
}).strict()

function studentCode() {
  return `SH-${randomBytes(3).toString("hex").toUpperCase()}`
}

async function ensureProfile(user: { id: string; name: string }) {
  return Profile.findOneAndUpdate(
    { userId: user.id },
    { $setOnInsert: { userId: user.id, studentCode: studentCode(), displayName: user.name || "Learner" } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean()
}

function safeProfile(profile: Record<string, unknown> | null) {
  if (!profile) return null
  return {
    studentCode: profile.studentCode,
    displayName: profile.displayName,
    locale: profile.locale,
    theme: profile.theme,
    dailyGoalMinutes: profile.dailyGoalMinutes,
    favoriteSubjects: profile.favoriteSubjects,
    notificationPreferences: profile.notificationPreferences,
  }
}

export async function GET(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const profile = await ensureProfile({ id: user.id, name: user.name })
    return NextResponse.json(safeProfile(profile as Record<string, unknown> | null))
  } catch {
    return serverError()
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getAuthorizedUser(request)
    if (!user) return unauthorized()
    const parsed = profilePatchSchema.safeParse(await request.json())
    if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) return badRequest()
    await ensureProfile({ id: user.id, name: user.name })
    const changes = parsed.data
    const update: Record<string, unknown> = { ...changes }
    if (changes.notificationPreferences) {
      const existing = await Profile.findOne({ userId: user.id }).select("notificationPreferences").lean()
      update.notificationPreferences = { ...(existing?.notificationPreferences ?? {}), ...changes.notificationPreferences }
    }
    const profile = await Profile.findOneAndUpdate({ userId: user.id }, { $set: update }, { new: true }).lean()
    return NextResponse.json(safeProfile(profile as Record<string, unknown> | null))
  } catch {
    return serverError()
  }
}
