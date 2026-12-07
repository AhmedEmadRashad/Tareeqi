import mongoose, { Schema } from "mongoose"

const profileSchema = new Schema({
  userId: { type: String, required: true, unique: true, index: true },
  studentCode: { type: String, required: true, unique: true, index: true },
  displayName: { type: String, required: true, maxlength: 80 },
  locale: { type: String, enum: ["en", "ar"], default: "en" },
  theme: { type: String, enum: ["light", "dark", "system"], default: "light" },
  dailyGoalMinutes: { type: Number, min: 5, max: 240, default: 30 },
  favoriteSubjects: { type: [String], default: [] },
  notificationPreferences: {
    studyReminders: { type: Boolean, default: true },
    examReminders: { type: Boolean, default: true },
    communityUpdates: { type: Boolean, default: true },
  },
}, { timestamps: true })

const cardSchema = new Schema({
  userId: { type: String, required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 60 },
  topic: { type: String, required: true, trim: true, maxlength: 100 },
  question: { type: String, required: true, trim: true, maxlength: 2000 },
  answer: { type: String, required: true, trim: true, maxlength: 4000 },
  easeFactor: { type: Number, min: 1.3, default: 2.5 },
  intervalDays: { type: Number, min: 0, default: 1 },
  repetitions: { type: Number, min: 0, default: 0 },
  dueAt: { type: Date, default: Date.now, index: true },
  lastReviewedAt: { type: Date, default: null },
}, { timestamps: true })
cardSchema.index({ userId: 1, dueAt: 1 })
cardSchema.index({ userId: 1, subject: 1, topic: 1 })

const reviewSchema = new Schema({
  userId: { type: String, required: true, index: true },
  cardId: { type: Schema.Types.ObjectId, required: true, index: true },
  clientReviewId: { type: String, required: true },
  subject: { type: String, required: true, maxlength: 60 },
  topic: { type: String, required: true, maxlength: 100 },
  rating: { type: String, enum: ["missed", "hard", "easy"], required: true },
  reviewedAt: { type: Date, default: Date.now, index: true },
  responseTimeSeconds: { type: Number, min: 0, max: 3600, default: 0 },
}, { timestamps: false })
reviewSchema.index({ userId: 1, reviewedAt: -1 })
reviewSchema.index({ userId: 1, clientReviewId: 1 }, { unique: true })

const taskSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  subject: { type: String, trim: true, maxlength: 60, default: "" },
  dueAt: { type: Date, required: true, index: true },
  estimatedMinutes: { type: Number, min: 5, max: 480, default: 25 },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  completedAt: { type: Date, default: null },
}, { timestamps: true })
taskSchema.index({ userId: 1, dueAt: 1 })

const noteSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  content: { type: String, required: true, maxlength: 30000 },
  subject: { type: String, trim: true, maxlength: 60, default: "" },
  folder: { type: String, trim: true, maxlength: 80, default: "General" },
  isFavorite: { type: Boolean, default: false },
}, { timestamps: true })
noteSchema.index({ userId: 1, updatedAt: -1 })

const examSchema = new Schema({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 60 },
  examAt: { type: Date, default: null, index: true },
  difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
  durationMinutes: { type: Number, min: 5, max: 180, default: 20 },
  questions: [{
    prompt: { type: String, required: true, maxlength: 1200 },
    options: { type: [String], required: true },
    correctAnswerIndex: { type: Number, required: true, min: 0, max: 5 },
    explanation: { type: String, required: true, maxlength: 1500 },
  }],
  attempts: [{
    answers: { type: [Number], default: [] },
    score: { type: Number, required: true, min: 0, max: 100 },
    completedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true })
examSchema.index({ userId: 1, createdAt: -1 })

const sessionSchema = new Schema({
  userId: { type: String, required: true, index: true },
  mode: { type: String, enum: ["study", "commute", "exam"], default: "study" },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  cardsReviewed: { type: Number, min: 0, default: 0 },
  activeSeconds: { type: Number, min: 0, default: 0 },
}, { timestamps: true })
sessionSchema.index({ userId: 1, startedAt: -1 })

const conversationSchema = new Schema({
  userId: { type: String, required: true, index: true },
  conversationId: { type: String, required: true },
  title: { type: String, maxlength: 100, default: "New study session" },
  messages: [{
    messageId: { type: String, required: true },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 12000 },
    createdAt: { type: Date, default: Date.now },
  }],
  lastActivityAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true })
conversationSchema.index({ userId: 1, conversationId: 1 }, { unique: true })
conversationSchema.index({ userId: 1, lastActivityAt: -1 })

const communityPostSchema = new Schema({
  userId: { type: String, required: true, index: true },
  studentCode: { type: String, required: true, maxlength: 24 },
  subject: { type: String, required: true, trim: true, maxlength: 60 },
  content: { type: String, required: true, trim: true, maxlength: 1800 },
  reportCount: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ["visible", "under-review", "hidden"], default: "visible", index: true },
}, { timestamps: true })
communityPostSchema.index({ status: 1, createdAt: -1 })

const reportSchema = new Schema({
  postId: { type: Schema.Types.ObjectId, required: true, index: true },
  reporterId: { type: String, required: true },
  reason: { type: String, enum: ["spam", "harassment", "unsafe", "other"], required: true },
  createdAt: { type: Date, default: Date.now },
}, { timestamps: false })
reportSchema.index({ postId: 1, reporterId: 1 }, { unique: true })

const questionBankSchema = new Schema({
  teacherId: { type: String, required: true, index: true },
  classId: { type: Schema.Types.ObjectId, required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 60 },
  topic: { type: String, required: true, trim: true, maxlength: 100 },
  question: { type: String, required: true, trim: true, maxlength: 2000 },
  answer: { type: String, required: true, trim: true, maxlength: 4000 },
}, { timestamps: true })
questionBankSchema.index({ teacherId: 1, classId: 1, createdAt: -1 })

const classSchema = new Schema({
  teacherId: { type: String, required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  subject: { type: String, required: true, trim: true, maxlength: 60 },
  inviteCode: { type: String, required: true, unique: true, index: true },
  studentIds: { type: [String], default: [] },
}, { timestamps: true })

const teacherRequestSchema = new Schema({
  userId: { type: String, required: true, unique: true, index: true },
  message: { type: String, trim: true, maxlength: 500, default: "" },
  status: { type: String, enum: ["pending", "approved", "denied"], default: "pending" },
}, { timestamps: true })

const notificationSchema = new Schema({
  userId: { type: String, required: true, index: true },
  kind: { type: String, enum: ["study", "exam", "achievement", "community", "teacher", "deadline"], required: true },
  title: { type: String, required: true, maxlength: 120 },
  body: { type: String, required: true, maxlength: 500 },
  sourceKey: { type: String, maxlength: 160 },
  readAt: { type: Date, default: null },
}, { timestamps: true })
notificationSchema.index({ userId: 1, createdAt: -1 })
notificationSchema.index({ userId: 1, sourceKey: 1 }, { unique: true, partialFilterExpression: { sourceKey: { $type: "string" } } })

const routeBookmarkSchema = new Schema({
  userId: { type: String, required: true, index: true },
  from: { type: String, required: true, maxlength: 80 },
  to: { type: String, required: true, maxlength: 80 },
}, { timestamps: true })
routeBookmarkSchema.index({ userId: 1, from: 1, to: 1 }, { unique: true })

const routeReportSchema = new Schema({
  userId: { type: String, required: true, index: true },
  from: { type: String, required: true, maxlength: 80 },
  to: { type: String, required: true, maxlength: 80 },
  details: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ["received", "reviewed", "resolved"], default: "received" },
}, { timestamps: true })

const rateLimitSchema = new Schema({
  userId: { type: String, required: true },
  action: { type: String, required: true },
  windowStart: { type: Date, required: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true },
}, { timestamps: false })
rateLimitSchema.index({ userId: 1, action: 1, windowStart: 1 }, { unique: true })
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

function modelFor(name: string, schema: Schema) {
  return mongoose.models[name] ?? mongoose.model(name, schema)
}

export const Profile = modelFor("TareeqiProfile", profileSchema)
export const StudyCard = modelFor("TareeqiStudyCard", cardSchema)
export const Review = modelFor("TareeqiReview", reviewSchema)
export const StudyTask = modelFor("TareeqiStudyTask", taskSchema)
export const StudyNote = modelFor("TareeqiStudyNote", noteSchema)
export const Exam = modelFor("TareeqiExam", examSchema)
export const StudySession = modelFor("TareeqiStudySession", sessionSchema)
export const Conversation = modelFor("TareeqiConversation", conversationSchema)
export const CommunityPost = modelFor("TareeqiCommunityPost", communityPostSchema)
export const CommunityReport = modelFor("TareeqiCommunityReport", reportSchema)
export const StudyClass = modelFor("TareeqiStudyClass", classSchema)
export const QuestionBankItem = modelFor("TareeqiQuestionBankItem", questionBankSchema)
export const TeacherAccessRequest = modelFor("TareeqiTeacherAccessRequest", teacherRequestSchema)
export const Notification = modelFor("TareeqiNotification", notificationSchema)
export const CommuteReport = modelFor("TareeqiCommuteReport", routeReportSchema)
export const RouteBookmark = modelFor("TareeqiRouteBookmark", routeBookmarkSchema)
export const RateLimit = modelFor("TareeqiRateLimit", rateLimitSchema)
