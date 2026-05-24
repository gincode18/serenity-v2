import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
  check,
} from "drizzle-orm/sqlite-core";

// Helpers --------------------------------------------------------------
const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());

const createdAt = () =>
  integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

const updatedAt = () =>
  integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date());

// users (replaces auth.users) -----------------------------------------
export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: createdAt(),
});

// journals -------------------------------------------------------------
export const journals = sqliteTable(
  "journals",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title"),
    content: text("content").notNull(),
    summary: text("summary"),
    moodTags: text("mood_tags", { mode: "json" }).$type<string[]>(),
    song: text("song").default("https://www.youtube.com/watch?v=F-6qLrgbjKo"),
    keywords: text("keywords", { mode: "json" }).$type<string[]>(),
    latestArticles: text("latest_articles", { mode: "json" }),
    nearbyPlaces: text("nearby_places", { mode: "json" }),
    sentences: text("sentences", { mode: "json" }).$type<string[]>(),
    tags: text("tags", { mode: "json" }).$type<string[]>(),
    isProcessing: integer("is_processing", { mode: "boolean" }).notNull().default(false),
    location: text("location"),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_journals_user_id").on(t.userId),
    index("idx_journals_is_processing").on(t.isProcessing),
    index("idx_journals_created_at").on(t.createdAt),
  ],
);

// activities (catalog, not user-scoped) -------------------------------
export const activities = sqliteTable("activities", {
  id: id(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category"),
  recommendedMoods: text("recommended_moods", { mode: "json" }).$type<string[]>(),
  difficultyLevel: text("difficulty_level"),
  estimatedDuration: integer("estimated_duration"),
  tags: text("tags", { mode: "json" }).$type<string[]>(),
  createdAt: createdAt(),
}, (t) => [
  check(
    "activities_difficulty_check",
    sql`${t.difficultyLevel} IS NULL OR ${t.difficultyLevel} IN ('beginner','intermediate','advanced')`,
  ),
]);

// user_activities ------------------------------------------------------
export const userActivities = sqliteTable(
  "user_activities",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    activityId: text("activity_id")
      .notNull()
      .references(() => activities.id, { onDelete: "cascade" }),
    status: text("status").notNull(),
    notes: text("notes"),
    plannedAt: integer("planned_at", { mode: "timestamp_ms" }),
    completedAt: integer("completed_at", { mode: "timestamp_ms" }),
    difficultyRating: integer("difficulty_rating"),
    reflection: text("reflection"),
  },
  (t) => [
    index("idx_user_activities_user_id").on(t.userId),
    check(
      "user_activities_status_check",
      sql`${t.status} IN ('planned','in_progress','completed','skipped')`,
    ),
    check(
      "user_activities_difficulty_rating_check",
      sql`${t.difficultyRating} IS NULL OR (${t.difficultyRating} BETWEEN 1 AND 5)`,
    ),
  ],
);

// chats ----------------------------------------------------------------
export const chats = sqliteTable(
  "chats",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("idx_chats_user_id").on(t.userId)],
);

// chat_messages --------------------------------------------------------
export const chatMessages = sqliteTable(
  "chat_messages",
  {
    id: id(),
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    role: text("role").notNull(),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_chat_messages_chat_id").on(t.chatId),
    check("chat_messages_role_check", sql`${t.role} IN ('user','assistant')`),
  ],
);

// telegram_users -------------------------------------------------------
export const telegramUsers = sqliteTable("telegram_users", {
  id: id(),
  telegramId: text("telegram_id").notNull().unique(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  firstName: text("first_name"),
  lastName: text("last_name"),
  username: text("username"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// telegram_messages ----------------------------------------------------
export const telegramMessages = sqliteTable(
  "telegram_messages",
  {
    id: id(),
    telegramChatId: text("telegram_chat_id").notNull(),
    telegramUserId: text("telegram_user_id").notNull(),
    messageId: integer("message_id"),
    content: text("content").notNull(),
    isBot: integer("is_bot", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_telegram_messages_chat_id").on(t.telegramChatId),
    index("idx_telegram_messages_created_at").on(t.createdAt),
  ],
);

// mood_feedback --------------------------------------------------------
export const moodFeedback = sqliteTable(
  "mood_feedback",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    moodTag: text("mood_tag").notNull(),
    accuracyRating: integer("accuracy_rating"),
    feedbackComment: text("feedback_comment"),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_mood_feedback_user_id").on(t.userId),
    check(
      "mood_feedback_rating_check",
      sql`${t.accuracyRating} IS NULL OR (${t.accuracyRating} BETWEEN 1 AND 5)`,
    ),
  ],
);

// user_context ---------------------------------------------------------
export const userContext = sqliteTable(
  "user_context",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    entityName: text("entity_name").notNull(),
    entityType: text("entity_type").notNull(),
    information: text("information", { mode: "json" }).notNull(),
    relevanceScore: real("relevance_score"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("idx_user_context_user_id").on(t.userId),
    index("idx_user_context_entity_name").on(t.entityName),
    index("idx_user_context_entity_type").on(t.entityType),
  ],
);

// user_profiles --------------------------------------------------------
const DEFAULT_PREFERENCES = {
  mood_match_weight: 0.5,
  activity_match_weight: 0.3,
  context_match_weight: 0.2,
};

export const userProfiles = sqliteTable(
  "user_profiles",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: "cascade" }),
    displayName: text("display_name"),
    bio: text("bio"),
    interests: text("interests", { mode: "json" }).$type<string[]>(),
    profilePictureUrl: text("profile_picture_url"),
    isDiscoverable: integer("is_discoverable", { mode: "boolean" }).notNull().default(true),
    sharedMoodData: integer("shared_mood_data", { mode: "boolean" }).notNull().default(true),
    sharedActivityData: integer("shared_activity_data", { mode: "boolean" }).notNull().default(true),
    sharedContextData: integer("shared_context_data", { mode: "boolean" }).notNull().default(true),
    connectionPreferences: text("connection_preferences", { mode: "json" })
      .$type<typeof DEFAULT_PREFERENCES>()
      .$defaultFn(() => DEFAULT_PREFERENCES),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("idx_user_profiles_discoverable").on(t.isDiscoverable)],
);

// user_recommendations -------------------------------------------------
export const userRecommendations = sqliteTable(
  "user_recommendations",
  {
    id: id(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recommendedUserId: text("recommended_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    matchScore: real("match_score").notNull(),
    moodSimilarity: real("mood_similarity"),
    activitySimilarity: real("activity_similarity"),
    contextSimilarity: real("context_similarity"),
    isApproved: integer("is_approved", { mode: "boolean" }).notNull().default(false),
    isRejected: integer("is_rejected", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("idx_user_recommendations_pair").on(t.userId, t.recommendedUserId),
    index("idx_user_recommendations_user_id").on(t.userId),
    index("idx_user_recommendations_recommended_user_id").on(t.recommendedUserId),
    index("idx_user_recommendations_match_score").on(t.matchScore),
  ],
);

// user_connections -----------------------------------------------------
export const userConnections = sqliteTable(
  "user_connections",
  {
    id: id(),
    user1Id: text("user1_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    user2Id: text("user2_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    connectionStatus: text("connection_status").notNull(),
    initiatorId: text("initiator_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("idx_user_connections_pair").on(t.user1Id, t.user2Id),
    index("idx_user_connections_user1_id").on(t.user1Id),
    index("idx_user_connections_user2_id").on(t.user2Id),
    index("idx_user_connections_status").on(t.connectionStatus),
    check(
      "user_connections_status_check",
      sql`${t.connectionStatus} IN ('pending','connected','rejected')`,
    ),
  ],
);

// connection_messages --------------------------------------------------
export const connectionMessages = sqliteTable(
  "connection_messages",
  {
    id: id(),
    connectionId: text("connection_id")
      .notNull()
      .references(() => userConnections.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    index("idx_connection_messages_connection_id").on(t.connectionId),
    index("idx_connection_messages_sender_id").on(t.senderId),
    index("idx_connection_messages_created_at").on(t.createdAt),
  ],
);

// Inferred row types ---------------------------------------------------
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Journal = typeof journals.$inferSelect;
export type NewJournal = typeof journals.$inferInsert;
export type Activity = typeof activities.$inferSelect;
export type NewActivity = typeof activities.$inferInsert;
export type UserActivity = typeof userActivities.$inferSelect;
export type NewUserActivity = typeof userActivities.$inferInsert;
export type Chat = typeof chats.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type TelegramUser = typeof telegramUsers.$inferSelect;
export type TelegramMessage = typeof telegramMessages.$inferSelect;
export type MoodFeedback = typeof moodFeedback.$inferSelect;
export type UserContext = typeof userContext.$inferSelect;
export type UserProfile = typeof userProfiles.$inferSelect;
export type UserRecommendation = typeof userRecommendations.$inferSelect;
export type UserConnection = typeof userConnections.$inferSelect;
export type ConnectionMessage = typeof connectionMessages.$inferSelect;
