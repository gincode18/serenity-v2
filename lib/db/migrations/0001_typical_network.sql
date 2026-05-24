CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`category` text,
	`recommended_moods` text,
	`difficulty_level` text,
	`estimated_duration` integer,
	`tags` text,
	`created_at` integer NOT NULL,
	CONSTRAINT "activities_difficulty_check" CHECK("activities"."difficulty_level" IS NULL OR "activities"."difficulty_level" IN ('beginner','intermediate','advanced'))
);
--> statement-breakpoint
CREATE TABLE `chat_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`chat_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`chat_id`) REFERENCES `chats`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chat_messages_role_check" CHECK("chat_messages"."role" IN ('user','assistant'))
);
--> statement-breakpoint
CREATE INDEX `idx_chat_messages_chat_id` ON `chat_messages` (`chat_id`);--> statement-breakpoint
CREATE TABLE `chats` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_chats_user_id` ON `chats` (`user_id`);--> statement-breakpoint
CREATE TABLE `connection_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`connection_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`content` text NOT NULL,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`connection_id`) REFERENCES `user_connections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_connection_messages_connection_id` ON `connection_messages` (`connection_id`);--> statement-breakpoint
CREATE INDEX `idx_connection_messages_sender_id` ON `connection_messages` (`sender_id`);--> statement-breakpoint
CREATE INDEX `idx_connection_messages_created_at` ON `connection_messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `journals` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`title` text,
	`content` text NOT NULL,
	`summary` text,
	`mood_tags` text,
	`song` text DEFAULT 'https://www.youtube.com/watch?v=F-6qLrgbjKo',
	`keywords` text,
	`latest_articles` text,
	`nearby_places` text,
	`sentences` text,
	`tags` text,
	`is_processing` integer DEFAULT false NOT NULL,
	`location` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_journals_user_id` ON `journals` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_journals_is_processing` ON `journals` (`is_processing`);--> statement-breakpoint
CREATE INDEX `idx_journals_created_at` ON `journals` (`created_at`);--> statement-breakpoint
CREATE TABLE `mood_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`mood_tag` text NOT NULL,
	`accuracy_rating` integer,
	`feedback_comment` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "mood_feedback_rating_check" CHECK("mood_feedback"."accuracy_rating" IS NULL OR ("mood_feedback"."accuracy_rating" BETWEEN 1 AND 5))
);
--> statement-breakpoint
CREATE INDEX `idx_mood_feedback_user_id` ON `mood_feedback` (`user_id`);--> statement-breakpoint
CREATE TABLE `telegram_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`telegram_chat_id` text NOT NULL,
	`telegram_user_id` text NOT NULL,
	`message_id` integer,
	`content` text NOT NULL,
	`is_bot` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_telegram_messages_chat_id` ON `telegram_messages` (`telegram_chat_id`);--> statement-breakpoint
CREATE INDEX `idx_telegram_messages_created_at` ON `telegram_messages` (`created_at`);--> statement-breakpoint
CREATE TABLE `telegram_users` (
	`id` text PRIMARY KEY NOT NULL,
	`telegram_id` text NOT NULL,
	`user_id` text,
	`first_name` text,
	`last_name` text,
	`username` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_users_telegram_id_unique` ON `telegram_users` (`telegram_id`);--> statement-breakpoint
CREATE TABLE `user_activities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`activity_id` text NOT NULL,
	`status` text NOT NULL,
	`notes` text,
	`planned_at` integer,
	`completed_at` integer,
	`difficulty_rating` integer,
	`reflection` text,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`activity_id`) REFERENCES `activities`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_activities_status_check" CHECK("user_activities"."status" IN ('planned','in_progress','completed','skipped')),
	CONSTRAINT "user_activities_difficulty_rating_check" CHECK("user_activities"."difficulty_rating" IS NULL OR ("user_activities"."difficulty_rating" BETWEEN 1 AND 5))
);
--> statement-breakpoint
CREATE INDEX `idx_user_activities_user_id` ON `user_activities` (`user_id`);--> statement-breakpoint
CREATE TABLE `user_connections` (
	`id` text PRIMARY KEY NOT NULL,
	`user1_id` text NOT NULL,
	`user2_id` text NOT NULL,
	`connection_status` text NOT NULL,
	`initiator_id` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user1_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user2_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`initiator_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_connections_status_check" CHECK("user_connections"."connection_status" IN ('pending','connected','rejected'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_user_connections_pair` ON `user_connections` (`user1_id`,`user2_id`);--> statement-breakpoint
CREATE INDEX `idx_user_connections_user1_id` ON `user_connections` (`user1_id`);--> statement-breakpoint
CREATE INDEX `idx_user_connections_user2_id` ON `user_connections` (`user2_id`);--> statement-breakpoint
CREATE INDEX `idx_user_connections_status` ON `user_connections` (`connection_status`);--> statement-breakpoint
CREATE TABLE `user_context` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`entity_name` text NOT NULL,
	`entity_type` text NOT NULL,
	`information` text NOT NULL,
	`relevance_score` real,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_user_context_user_id` ON `user_context` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_context_entity_name` ON `user_context` (`entity_name`);--> statement-breakpoint
CREATE INDEX `idx_user_context_entity_type` ON `user_context` (`entity_type`);--> statement-breakpoint
CREATE TABLE `user_profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`display_name` text,
	`bio` text,
	`interests` text,
	`profile_picture_url` text,
	`is_discoverable` integer DEFAULT true NOT NULL,
	`shared_mood_data` integer DEFAULT true NOT NULL,
	`shared_activity_data` integer DEFAULT true NOT NULL,
	`shared_context_data` integer DEFAULT true NOT NULL,
	`connection_preferences` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_profiles_user_id_unique` ON `user_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_profiles_discoverable` ON `user_profiles` (`is_discoverable`);--> statement-breakpoint
CREATE TABLE `user_recommendations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`recommended_user_id` text NOT NULL,
	`match_score` real NOT NULL,
	`mood_similarity` real,
	`activity_similarity` real,
	`context_similarity` real,
	`is_approved` integer DEFAULT false NOT NULL,
	`is_rejected` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`recommended_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_user_recommendations_pair` ON `user_recommendations` (`user_id`,`recommended_user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_recommendations_user_id` ON `user_recommendations` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_recommendations_recommended_user_id` ON `user_recommendations` (`recommended_user_id`);--> statement-breakpoint
CREATE INDEX `idx_user_recommendations_match_score` ON `user_recommendations` (`match_score`);