import { betterAuth } from "better-auth"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { mongoClient, mongoDb, connectMongo } from "@/lib/mongo"
import { CommunityPost, CommunityReport, CommuteReport, Conversation, Exam, Notification, Profile, QuestionBankItem, RateLimit, Review, RouteBookmark, StudyCard, StudyClass, StudyNote, StudySession, StudyTask, TeacherAccessRequest } from "@/lib/models"

const configuredOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS
  ?.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean) ?? []

const developmentOrigins = [
  "http://localhost:3000",
  process.env.V0_RUNTIME_URL,
  process.env.V0_DEV_APP_URL,
  process.env.V0_BUILD_URL,
  process.env.V0_SANDBOX_URL,
].filter((origin): origin is string => Boolean(origin))

const productionOrigins = [
  process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined,
].filter((origin): origin is string => Boolean(origin))

export const auth = betterAuth({
  database: mongodbAdapter(mongoDb, { client: mongoClient }),
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "student",
        input: false,
      },
    },
    deleteUser: {
      enabled: true,
      beforeDelete: async (user) => {
        await connectMongo()
        const [ownedPosts, ownedClasses] = await Promise.all([
          CommunityPost.find({ userId: user.id }).select("_id").lean(),
          StudyClass.find({ teacherId: user.id }).select("_id").lean(),
        ])
        const postIds = ownedPosts.map((post) => post._id)
        const classIds = ownedClasses.map((studyClass) => studyClass._id)
        await Promise.all([
          Profile.deleteMany({ userId: user.id }),
          StudyCard.deleteMany({ userId: user.id }),
          Review.deleteMany({ userId: user.id }),
          StudyTask.deleteMany({ userId: user.id }),
          StudyNote.deleteMany({ userId: user.id }),
          Exam.deleteMany({ userId: user.id }),
          StudySession.deleteMany({ userId: user.id }),
          Conversation.deleteMany({ userId: user.id }),
          CommunityPost.deleteMany({ userId: user.id }),
          CommunityReport.deleteMany({ $or: [{ reporterId: user.id }, { postId: { $in: postIds } }] }),
          CommuteReport.deleteMany({ userId: user.id }),
          RouteBookmark.deleteMany({ userId: user.id }),
          Notification.deleteMany({ userId: user.id }),
          TeacherAccessRequest.deleteMany({ userId: user.id }),
          QuestionBankItem.deleteMany({ $or: [{ teacherId: user.id }, { classId: { $in: classIds } }] }),
          RateLimit.deleteMany({ userId: user.id }),
        ])
        await StudyClass.deleteMany({ teacherId: user.id })
        await StudyClass.updateMany({ studentIds: user.id }, { $pull: { studentIds: user.id } })
      },
    },
  },
  trustedOrigins: [
    ...new Set([
      ...configuredOrigins,
      ...(process.env.NODE_ENV === "development" ? developmentOrigins : []),
      ...(process.env.NODE_ENV === "production" ? productionOrigins : []),
    ]),
  ],
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === "development"
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: "none" as const,
            secure: true,
          },
        },
      }
    : {}),
})
